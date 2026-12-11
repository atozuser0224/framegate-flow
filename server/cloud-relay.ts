import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { WebSocket } from "ws";
import type {
  CloudRelayStatus,
  WSClientMessage,
  WSServerMessage
} from "../shared/figma-schema.js";
import { DESIGN_DIR } from "./doc-store.js";

export const DEFAULT_ORACLE_RELAY_URL =
  process.env.FRAMEGATE_RELAY_URL?.trim() ||
  "https://framegate.168-107-20-114.sslip.io";

const CLOUD_CONFIG_PATH = path.join(DESIGN_DIR, "cloud-relay.json");

interface SavedCloudRelayConfig {
  relayUrl: string;
  relayToken: string;
  account: { id: string; email: string; name: string };
  device: { id: string; name: string };
}

let savedConfig: SavedCloudRelayConfig | null = loadSavedConfig();
let cloudSocket: WebSocket | null = null;
let reconnectTimer: NodeJS.Timeout | null = null;
let authPollTimer: NodeJS.Timeout | null = null;
let statusChangeCb: ((status: CloudRelayStatus) => void) | null = null;
let mobileMsgCb: ((msg: WSClientMessage) => Promise<void> | void) | null = null;
let latestDocSyncGetter: (() => WSServerMessage | null) | null = null;

let currentStatus: CloudRelayStatus = {
  relayUrl: savedConfig?.relayUrl || DEFAULT_ORACLE_RELAY_URL,
  connected: false,
  status: savedConfig ? "connecting" : "disconnected",
  ...(savedConfig
    ? {
        account: savedConfig.account,
        device: savedConfig.device,
        message: "오라클 릴레이 연결 준비 중..."
      }
    : {})
};

function loadSavedConfig(): SavedCloudRelayConfig | null {
  try {
    if (!fs.existsSync(CLOUD_CONFIG_PATH)) return null;
    const parsed = JSON.parse(
      fs.readFileSync(CLOUD_CONFIG_PATH, "utf-8")
    ) as SavedCloudRelayConfig;
    if (parsed?.relayToken && parsed?.relayUrl && parsed?.account?.id) {
      return parsed;
    }
  } catch {
    // ignore corrupt config
  }
  return null;
}

function writeSavedConfig(cfg: SavedCloudRelayConfig | null): void {
  fs.mkdirSync(DESIGN_DIR, { recursive: true });
  if (!cfg) {
    if (fs.existsSync(CLOUD_CONFIG_PATH)) fs.unlinkSync(CLOUD_CONFIG_PATH);
    return;
  }
  const tmp = `${CLOUD_CONFIG_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2), "utf-8");
  fs.renameSync(tmp, CLOUD_CONFIG_PATH);
}

function updateStatus(patch: Partial<CloudRelayStatus>): CloudRelayStatus {
  currentStatus = { ...currentStatus, ...patch };
  statusChangeCb?.(currentStatus);
  return currentStatus;
}

export function getCloudRelayStatus(): CloudRelayStatus {
  return currentStatus;
}

export function initCloudRelayClient(opts: {
  onStatusChange: (status: CloudRelayStatus) => void;
  onMobileMessage: (msg: WSClientMessage) => Promise<void> | void;
  getLatestSyncPayload: () => WSServerMessage | null;
}): void {
  statusChangeCb = opts.onStatusChange;
  mobileMsgCb = opts.onMobileMessage;
  latestDocSyncGetter = opts.getLatestSyncPayload;

  if (savedConfig) {
    connectCloudSocket();
  }
}

export function forwardToCloudRelay(msg: WSServerMessage): void {
  if (!cloudSocket || cloudSocket.readyState !== WebSocket.OPEN) return;
  try {
    cloudSocket.send(JSON.stringify({ type: "RELAY_BROADCAST", payload: msg }));
  } catch {
    // ignore transient send errors
  }
}

export function connectCloudSocket(): void {
  if (!savedConfig) return;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (
    cloudSocket &&
    (cloudSocket.readyState === WebSocket.OPEN ||
      cloudSocket.readyState === WebSocket.CONNECTING)
  ) {
    return;
  }

  const baseHttp = savedConfig.relayUrl.replace(/\/$/, "");
  const wsBase = baseHttp.replace(/^http:/i, "ws:").replace(/^https:/i, "wss:");
  const wsUrl = `${wsBase}/ws?token=${encodeURIComponent(savedConfig.relayToken)}`;

  updateStatus({
    relayUrl: baseHttp,
    status: "connecting",
    connected: false,
    account: savedConfig.account,
    device: savedConfig.device,
    message: `오라클 릴레이(${baseHttp})에 연결 중...`
  });

  const ws = new WebSocket(wsUrl);
  cloudSocket = ws;

  ws.on("open", () => {
    updateStatus({
      connected: true,
      status: "connected",
      account: savedConfig?.account,
      device: savedConfig?.device,
      verificationUrl: undefined,
      sessionId: undefined,
      message: `Google 연동 완료 (${savedConfig?.account.email})`
    });
    const syncPayload = latestDocSyncGetter?.();
    if (syncPayload) {
      forwardToCloudRelay(syncPayload);
    }
  });

  ws.on("message", async (raw) => {
    try {
      const parsed = JSON.parse(raw.toString("utf-8")) as {
        type?: string;
        payload?: WSClientMessage;
      };
      if (parsed?.type === "RELAY_FROM_MOBILE" && parsed.payload) {
        await mobileMsgCb?.(parsed.payload);
      }
    } catch {
      // ignore invalid relay frame
    }
  });

  ws.on("close", (code) => {
    if (cloudSocket === ws) cloudSocket = null;
    if (code === 4002) {
      // Logged out
      savedConfig = null;
      writeSavedConfig(null);
      updateStatus({
        connected: false,
        status: "disconnected",
        account: undefined,
        device: undefined,
        message: "Google 계정 연동이 해제되었습니다."
      });
      return;
    }
    if (savedConfig) {
      updateStatus({
        connected: false,
        status: "connecting",
        message: "오라클 릴레이 재연결 대기 중..."
      });
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connectCloudSocket();
      }, 3000);
    }
  });

  ws.on("error", (err) => {
    updateStatus({
      connected: false,
      status: savedConfig ? "connecting" : "error",
      message: err.message
    });
  });
}

export async function startCloudGoogleAuth(
  relayUrl?: string,
  deviceName?: string
): Promise<CloudRelayStatus> {
  const baseUrl = (relayUrl?.trim() || DEFAULT_ORACLE_RELAY_URL).replace(/\/$/, "");
  const name = deviceName?.trim() || `FrameGate PC (${os.hostname()})`;

  if (authPollTimer) {
    clearInterval(authPollTimer);
    authPollTimer = null;
  }

  const res = await fetch(`${baseUrl}/api/auth/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "pc", name })
  });
  const data = (await res.json()) as {
    ok?: boolean;
    sessionId?: string;
    verificationUrl?: string;
    error?: string;
  };
  if (!res.ok || !data.ok || !data.sessionId || !data.verificationUrl) {
    return updateStatus({
      relayUrl: baseUrl,
      connected: false,
      status: "error",
      message: data.error || "Google 인증 세션을 시작하지 못했습니다."
    });
  }

  const sessionId = data.sessionId;
  updateStatus({
    relayUrl: baseUrl,
    connected: false,
    status: "pending_auth",
    sessionId,
    verificationUrl: data.verificationUrl,
    message: "브라우저에서 Google 계정 로그인 후 '이 기기 승인'을 눌러주세요."
  });

  let attempts = 0;
  authPollTimer = setInterval(async () => {
    attempts += 1;
    if (attempts > 150) {
      if (authPollTimer) {
        clearInterval(authPollTimer);
        authPollTimer = null;
      }
      updateStatus({
        status: "disconnected",
        sessionId: undefined,
        verificationUrl: undefined,
        message: "Google 인증 시간이 만료되었습니다. 다시 시도해 주세요."
      });
      return;
    }
    const done = await pollCloudGoogleAuth(baseUrl, sessionId);
    if (done) {
      if (authPollTimer) {
        clearInterval(authPollTimer);
        authPollTimer = null;
      }
    }
  }, 2200);

  return getCloudRelayStatus();
}

export async function pollCloudGoogleAuth(
  relayUrl?: string,
  sessionId?: string
): Promise<boolean> {
  const targetSession = sessionId || currentStatus.sessionId;
  const baseUrl = (
    relayUrl?.trim() ||
    currentStatus.relayUrl ||
    DEFAULT_ORACLE_RELAY_URL
  ).replace(/\/$/, "");
  if (!targetSession) return false;

  try {
    const res = await fetch(`${baseUrl}/api/auth/poll`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: targetSession })
    });
    const data = (await res.json()) as {
      ok?: boolean;
      pending?: boolean;
      relayToken?: string;
      account?: { id: string; email: string; name: string };
      device?: { id: string; name: string };
    };
    if (res.status === 202 || data.pending) return false;
    if (res.ok && data.ok && data.relayToken && data.account && data.device) {
      savedConfig = {
        relayUrl: baseUrl,
        relayToken: data.relayToken,
        account: data.account,
        device: data.device
      };
      writeSavedConfig(savedConfig);
      connectCloudSocket();
      return true;
    }
  } catch {
    // ignore transient poll errors
  }
  return false;
}

export async function logoutCloudGoogleAuth(): Promise<void> {
  if (authPollTimer) {
    clearInterval(authPollTimer);
    authPollTimer = null;
  }
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  const cfg = savedConfig;
  savedConfig = null;
  writeSavedConfig(null);
  if (cloudSocket) {
    try {
      cloudSocket.close(4002, "logged_out");
    } catch {
      // ignore
    }
    cloudSocket = null;
  }
  if (cfg) {
    try {
      await fetch(`${cfg.relayUrl.replace(/\/$/, "")}/api/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${cfg.relayToken}` }
      });
    } catch {
      // ignore
    }
  }
  updateStatus({
    connected: false,
    status: "disconnected",
    account: undefined,
    device: undefined,
    verificationUrl: undefined,
    sessionId: undefined,
    message: "Google 계정 연동이 해제되었습니다."
  });
}

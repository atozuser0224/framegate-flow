import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { WebSocket, WebSocketServer } from "ws";

const PORT = Number(process.env.PORT ?? 18745);
const BIND_HOST = process.env.BIND_HOST ?? "0.0.0.0";
const ACCOUNT_RELAY_URL = (
  process.env.ACCOUNT_RELAY_URL ?? "http://account-relay:18742"
).replace(/\/$/, "");
const STATE_PATH = path.resolve(
  process.env.STATE_PATH ?? path.join(process.cwd(), "data", "relay-state.json")
);
const PUBLIC_DIR = path.resolve(
  process.env.PUBLIC_DIR ?? path.join(process.cwd(), "public")
);
const TOKEN_TTL_MS = 90 * 24 * 60 * 60 * 1000;
const AUTH_SESSION_TTL_MS = 10 * 60 * 1000;
const MAX_WS_BYTES = 8 * 1024 * 1024;

function randomId(bytes = 24) {
  return crypto.randomBytes(bytes).toString("base64url");
}

function sha256Hex(val) {
  return crypto.createHash("sha256").update(String(val)).digest("hex");
}

function sha256Base64Url(val) {
  return crypto.createHash("sha256").update(String(val)).digest("base64url");
}

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

function sendJson(res, status, payload) {
  setCors(res);
  const buf = Buffer.from(JSON.stringify(payload));
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": buf.length,
    "Cache-Control": "no-store"
  });
  res.end(buf);
}

function getMimeType(filePath) {
  switch (path.extname(filePath).toLowerCase()) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".js":
    case ".mjs":
      return "application/javascript; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".json":
    case ".webmanifest":
      return "application/json; charset=utf-8";
    case ".svg":
      return "image/svg+xml";
    case ".png":
      return "image/png";
    case ".ico":
      return "image/x-icon";
    default:
      return "application/octet-stream";
  }
}

async function readJsonBody(req, limit = 32 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > limit) throw new Error("body_too_large");
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf-8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function loadState() {
  try {
    if (fs.existsSync(STATE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_PATH, "utf-8"));
      if (Array.isArray(parsed.devices)) return parsed;
    }
  } catch {
    // ignore corrupt state
  }
  return { devices: [] };
}

let state = loadState();

function saveState() {
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  const tmp = `${STATE_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), "utf-8");
  fs.renameSync(tmp, STATE_PATH);
}

function findDeviceByToken(rawToken) {
  if (!rawToken || typeof rawToken !== "string") return null;
  const hash = sha256Hex(rawToken);
  const now = Date.now();
  const dev = state.devices.find((d) => d.tokenHash === hash);
  if (!dev || dev.revokedAt || dev.expiresAt <= now) return null;
  return dev;
}

function readBearer(req) {
  const h = req.headers.authorization;
  if (typeof h !== "string" || !h.startsWith("Bearer ")) return null;
  return h.slice(7).trim();
}

function extractClientIp(req) {
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.trim()) {
    return xff.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "127.0.0.1";
}

// Pending Google device auth sessions held server-side (verifier never sent to browser)
const pendingAuthSessions = new Map();
// Active WebSockets
const pcPeers = new Map(); // deviceId -> { ws, googleId, deviceId, deviceName, email, connectedAt }
const mobilePeers = new Map(); // socketId -> { ws, googleId, deviceId, deviceName, targetPcId }
const latestDocSyncByPc = new Map(); // pcDeviceId -> serverMessageObj

function prunePendingAuth() {
  const now = Date.now();
  for (const [id, sess] of pendingAuthSessions.entries()) {
    if (sess.expiresAt <= now) pendingAuthSessions.delete(id);
  }
}

function listPcsForAccount(googleId) {
  const now = Date.now();
  return state.devices
    .filter(
      (d) =>
        d.googleId === googleId &&
        d.kind === "pc" &&
        !d.revokedAt &&
        d.expiresAt > now
    )
    .map((d) => ({
      id: d.deviceId,
      name: d.deviceName,
      online: pcPeers.get(d.deviceId)?.ws.readyState === WebSocket.OPEN,
      lastSeenAt: new Date(d.lastSeenAt || d.createdAt).toISOString()
    }))
    .sort((a, b) => Number(b.online) - Number(a.online));
}

function pickDefaultPcForAccount(googleId, preferredPcId) {
  const pcs = listPcsForAccount(googleId);
  if (preferredPcId) {
    const exact = pcs.find((p) => p.id === preferredPcId);
    if (exact) return exact.id;
  }
  const online = pcs.find((p) => p.online);
  return online?.id ?? pcs[0]?.id ?? null;
}

function notifyAccountMobiles(googleId, payload) {
  const encoded = JSON.stringify(payload);
  for (const peer of mobilePeers.values()) {
    if (peer.googleId === googleId && peer.ws.readyState === WebSocket.OPEN) {
      peer.ws.send(encoded);
    }
  }
}

const server = http.createServer(async (req, res) => {
  setCors(res);
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqUrl = new URL(req.url ?? "/", `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && reqUrl.pathname === "/health") {
    return sendJson(res, 200, {
      ok: true,
      service: "framegate-relay",
      onlinePcs: pcPeers.size,
      onlineMobiles: mobilePeers.size
    });
  }

  if (req.method === "POST" && reqUrl.pathname === "/api/auth/start") {
    prunePendingAuth();
    try {
      const body = await readJsonBody(req);
      const kind = body.kind === "pc" ? "pc" : "mobile";
      const rawName = typeof body.name === "string" ? body.name.trim() : "";
      const name = (rawName || (kind === "pc" ? "FrameGate PC" : "FrameGate Mobile")).slice(0, 72);
      const verifier = randomId(32); // 43 chars base64url
      const challenge = sha256Base64Url(verifier);

      const upstreamRes = await fetch(`${ACCOUNT_RELAY_URL}/v1/auth/device`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Forwarded-For": extractClientIp(req)
        },
        body: JSON.stringify({
          kind: kind === "pc" ? "pc" : "phone",
          name,
          challenge
        })
      });
      const upstreamData = await upstreamRes.json();
      if (!upstreamRes.ok || !upstreamData?.ok) {
        return sendJson(res, upstreamRes.status || 502, {
          ok: false,
          error: upstreamData?.error || "upstream_auth_start_failed"
        });
      }

      pendingAuthSessions.set(upstreamData.requestId, {
        requestId: upstreamData.requestId,
        verifier,
        kind,
        name,
        expiresAt: Date.now() + AUTH_SESSION_TTL_MS
      });

      return sendJson(res, 201, {
        ok: true,
        sessionId: upstreamData.requestId,
        verificationUrl: upstreamData.verificationUrl,
        expiresAt: upstreamData.expiresAt,
        intervalMs: upstreamData.intervalMs ?? 2000
      });
    } catch (err) {
      return sendJson(res, 500, {
        ok: false,
        error: err instanceof Error ? err.message : "auth_start_failed"
      });
    }
  }

  if (req.method === "POST" && reqUrl.pathname === "/api/auth/poll") {
    prunePendingAuth();
    try {
      const body = await readJsonBody(req);
      const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
      const sess = pendingAuthSessions.get(sessionId);
      if (!sess) {
        return sendJson(res, 404, { ok: false, error: "session_not_found" });
      }

      const upstreamRes = await fetch(`${ACCOUNT_RELAY_URL}/v1/auth/poll`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Forwarded-For": extractClientIp(req)
        },
        body: JSON.stringify({
          requestId: sess.requestId,
          verifier: sess.verifier
        })
      });
      const upstreamData = await upstreamRes.json();
      if (upstreamRes.status === 202 || upstreamData?.pending) {
        return sendJson(res, 202, { ok: true, pending: true });
      }
      if (!upstreamRes.ok || !upstreamData?.ok || !upstreamData?.account) {
        return sendJson(res, upstreamRes.status || 400, {
          ok: false,
          error: upstreamData?.error || "auth_poll_failed"
        });
      }

      pendingAuthSessions.delete(sessionId);
      const relayToken = randomId(32);
      const now = Date.now();
      const record = {
        deviceId: upstreamData.device?.id || randomId(18),
        kind: sess.kind,
        deviceName: upstreamData.device?.name || sess.name,
        googleId: upstreamData.account.id,
        email: upstreamData.account.email,
        accountName: upstreamData.account.name || upstreamData.account.email,
        tokenHash: sha256Hex(relayToken),
        createdAt: now,
        lastSeenAt: now,
        expiresAt: now + TOKEN_TTL_MS,
        revokedAt: null
      };
      state.devices.push(record);
      saveState();

      return sendJson(res, 200, {
        ok: true,
        relayToken,
        account: {
          id: record.googleId,
          email: record.email,
          name: record.accountName
        },
        device: {
          id: record.deviceId,
          kind: record.kind,
          name: record.deviceName
        },
        pcs: listPcsForAccount(record.googleId)
      });
    } catch (err) {
      return sendJson(res, 500, {
        ok: false,
        error: err instanceof Error ? err.message : "auth_poll_failed"
      });
    }
  }

  if (req.method === "GET" && reqUrl.pathname === "/api/account") {
    const dev = findDeviceByToken(readBearer(req));
    if (!dev) return sendJson(res, 401, { ok: false, error: "unauthorized" });
    dev.lastSeenAt = Date.now();
    return sendJson(res, 200, {
      ok: true,
      account: { id: dev.googleId, email: dev.email, name: dev.accountName },
      device: { id: dev.deviceId, kind: dev.kind, name: dev.deviceName },
      pcs: listPcsForAccount(dev.googleId)
    });
  }

  if (req.method === "GET" && reqUrl.pathname === "/api/pcs") {
    const dev = findDeviceByToken(readBearer(req));
    if (!dev) return sendJson(res, 401, { ok: false, error: "unauthorized" });
    return sendJson(res, 200, {
      ok: true,
      pcs: listPcsForAccount(dev.googleId)
    });
  }

  if (req.method === "POST" && reqUrl.pathname === "/api/auth/logout") {
    const dev = findDeviceByToken(readBearer(req));
    if (!dev) return sendJson(res, 401, { ok: false, error: "unauthorized" });
    dev.revokedAt = Date.now();
    saveState();

    const pcEntry = pcPeers.get(dev.deviceId);
    if (pcEntry) {
      pcEntry.ws.close(4002, "logged_out");
      pcPeers.delete(dev.deviceId);
    }
    for (const [sid, m] of mobilePeers.entries()) {
      if (m.deviceId === dev.deviceId) {
        m.ws.close(4002, "logged_out");
        mobilePeers.delete(sid);
      }
    }
    return sendJson(res, 200, { ok: true });
  }

  // Serve built FrameGate web/mobile SPA cleanly
  if (fs.existsSync(path.join(PUBLIC_DIR, "index.html"))) {
    const cleanRel = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, "");
    const candidate = cleanRel
      ? path.resolve(PUBLIC_DIR, cleanRel)
      : path.join(PUBLIC_DIR, "index.html");
    const safeFile =
      candidate.startsWith(PUBLIC_DIR) &&
      fs.existsSync(candidate) &&
      fs.statSync(candidate).isFile()
        ? candidate
        : path.join(PUBLIC_DIR, "index.html");
    res.writeHead(200, { "Content-Type": getMimeType(safeFile) });
    fs.createReadStream(safeFile).pipe(res);
    return;
  }

  sendJson(res, 404, { ok: false, error: "not_found" });
});

const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_WS_BYTES });

server.on("upgrade", (req, socket, head) => {
  const reqUrl = new URL(req.url ?? "/", `http://${req.headers.host || "localhost"}`);
  if (reqUrl.pathname !== "/ws") {
    socket.end("HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n");
    return;
  }

  const rawToken = reqUrl.searchParams.get("token") || readBearer(req);
  const dev = findDeviceByToken(rawToken);
  if (!dev) {
    socket.end("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n");
    return;
  }

  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit("connection", ws, reqUrl, dev);
  });
});

wss.on("connection", (ws, reqUrl, dev) => {
  dev.lastSeenAt = Date.now();
  saveState();

  if (dev.kind === "pc") {
    const prev = pcPeers.get(dev.deviceId);
    if (prev && prev.ws !== ws) {
      try {
        prev.ws.close(4001, "replaced");
      } catch {
        // ignore
      }
    }

    pcPeers.set(dev.deviceId, {
      ws,
      googleId: dev.googleId,
      deviceId: dev.deviceId,
      deviceName: dev.deviceName,
      email: dev.email,
      connectedAt: Date.now()
    });

    ws.send(
      JSON.stringify({
        type: "RELAY_PC_READY",
        account: { id: dev.googleId, email: dev.email, name: dev.accountName },
        device: { id: dev.deviceId, name: dev.deviceName }
      })
    );

    notifyAccountMobiles(dev.googleId, {
      type: "RELAY_PCS_CHANGED",
      pcs: listPcsForAccount(dev.googleId)
    });

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(raw.toString("utf-8"));
        if (msg?.type === "RELAY_BROADCAST" && msg.payload) {
          if (msg.payload.type === "DOC_SYNC") {
            latestDocSyncByPc.set(dev.deviceId, msg.payload);
          }
          const encodedPayload = JSON.stringify(msg.payload);
          for (const m of mobilePeers.values()) {
            if (
              m.googleId === dev.googleId &&
              m.targetPcId === dev.deviceId &&
              m.ws.readyState === WebSocket.OPEN
            ) {
              m.ws.send(encodedPayload);
            }
          }
        }
      } catch {
        // ignore malformed upstream message
      }
    });

    ws.on("close", () => {
      const current = pcPeers.get(dev.deviceId);
      if (current && current.ws === ws) {
        pcPeers.delete(dev.deviceId);
        notifyAccountMobiles(dev.googleId, {
          type: "RELAY_PCS_CHANGED",
          pcs: listPcsForAccount(dev.googleId)
        });
      }
    });
    return;
  }

  // Mobile client connection
  const socketId = randomId(12);
  const preferredPcId = reqUrl.searchParams.get("pcId") || undefined;
  const targetPcId = pickDefaultPcForAccount(dev.googleId, preferredPcId);
  const mobilePeer = {
    ws,
    googleId: dev.googleId,
    deviceId: dev.deviceId,
    deviceName: dev.deviceName,
    targetPcId
  };
  mobilePeers.set(socketId, mobilePeer);

  ws.send(
    JSON.stringify({
      type: "RELAY_MOBILE_READY",
      account: { id: dev.googleId, email: dev.email, name: dev.accountName },
      device: { id: dev.deviceId, name: dev.deviceName },
      targetPcId,
      pcs: listPcsForAccount(dev.googleId)
    })
  );

  if (targetPcId && latestDocSyncByPc.has(targetPcId)) {
    ws.send(JSON.stringify(latestDocSyncByPc.get(targetPcId)));
  }

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString("utf-8"));
      if (msg?.type === "RELAY_SELECT_PC" && typeof msg.pcId === "string") {
        const nextPcId = pickDefaultPcForAccount(dev.googleId, msg.pcId);
        mobilePeer.targetPcId = nextPcId;
        ws.send(
          JSON.stringify({
            type: "RELAY_MOBILE_READY",
            account: { id: dev.googleId, email: dev.email, name: dev.accountName },
            device: { id: dev.deviceId, name: dev.deviceName },
            targetPcId: nextPcId,
            pcs: listPcsForAccount(dev.googleId)
          })
        );
        if (nextPcId && latestDocSyncByPc.has(nextPcId)) {
          ws.send(JSON.stringify(latestDocSyncByPc.get(nextPcId)));
        }
        return;
      }

      const activePcId =
        mobilePeer.targetPcId ?? pickDefaultPcForAccount(dev.googleId, undefined);
      mobilePeer.targetPcId = activePcId;
      const pcPeer = activePcId ? pcPeers.get(activePcId) : null;
      if (!pcPeer || pcPeer.ws.readyState !== WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: "ERROR",
            message:
              "같은 Google 계정에 연결된 PC가 오프라인입니다. PC에서 FrameGate Flow를 실행한 뒤 오라클 연동을 켜주세요."
          })
        );
        return;
      }

      pcPeer.ws.send(
        JSON.stringify({
          type: "RELAY_FROM_MOBILE",
          fromDeviceId: dev.deviceId,
          payload: msg
        })
      );
    } catch {
      // ignore invalid message
    }
  });

  ws.on("close", () => {
    mobilePeers.delete(socketId);
  });
});

setInterval(() => {
  for (const pc of pcPeers.values()) {
    if (pc.ws.readyState === WebSocket.OPEN) pc.ws.ping();
  }
  for (const m of mobilePeers.values()) {
    if (m.ws.readyState === WebSocket.OPEN) m.ws.ping();
  }
}, 25000).unref();

server.listen(PORT, BIND_HOST, () => {
  console.log(`[FrameGate Relay] Listening on http://${BIND_HOST}:${PORT}`);
});

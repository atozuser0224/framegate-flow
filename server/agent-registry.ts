import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type {
  AgentConfig,
  AgentInfo,
  AgentProviderId
} from "../shared/figma-schema.js";
import { DESIGN_DIR } from "./doc-store.js";

export const AGENT_CONFIG_PATH = path.join(DESIGN_DIR, "agent-config.json");

interface AgentDescriptor {
  id: AgentProviderId;
  name: string;
  cliCommand: string;
  badge: string;
  description: string;
  recommended?: boolean;
}

const AGENT_DESCRIPTORS: AgentDescriptor[] = [
  {
    id: "pi-deepseek",
    name: "Pi · DeepSeek v4.1 Flash",
    cliCommand: "pi",
    badge: "초고속 · 추천",
    description:
      "DeepSeek v4.1 Flash를 Pi CLI로 호출해 컴포넌트 수정·레퍼런스 생성·맞춤 제안을 빠르게 처리합니다.",
    recommended: true
  },
  {
    id: "claude-code",
    name: "Claude Code CLI",
    cliCommand: "claude",
    badge: "Anthropic",
    description:
      "로컬 Claude Code 에이전트를 호출해 구조적 UI 설계와 정밀한 디자인 토큰 패치를 생성합니다."
  },
  {
    id: "codex-cli",
    name: "OpenAI Codex CLI",
    cliCommand: "codex",
    badge: "OpenAI",
    description:
      "Codex CLI를 통해 컴포넌트 리팩토링, 인터랙션 흐름, 모션 스펙을 자동 생성합니다."
  },
  {
    id: "opencode",
    name: "OpenCode CLI",
    cliCommand: "opencode",
    badge: "Multi-Model",
    description:
      "OpenCode에 설정된 기본 프로바이더/모델을 그대로 사용해 씬 그래프를 제어합니다."
  },
  {
    id: "gemini-cli",
    name: "Gemini CLI",
    cliCommand: "gemini",
    badge: "Google",
    description:
      "Gemini CLI를 백엔드로 연결해 디자인 레퍼런스 팔레트와 UI 제안을 생성합니다."
  },
  {
    id: "local-fallback",
    name: "로컬 초고속 규칙 엔진 (오프라인)",
    cliCommand: "builtin",
    badge: "0ms 오프라인",
    description:
      "외부 API 과금이나 네트워크 지연 없이 즉시 실행되는 내장 결정론적 디자인/모션 엔진입니다."
  }
];

let cachedAgents: AgentInfo[] | null = null;

function isBinaryInstalled(cmd: string): boolean {
  if (cmd === "builtin") return true;
  try {
    const checker = process.platform === "win32" ? "where.exe" : "which";
    execFileSync(checker, [cmd], { stdio: "ignore", windowsHide: true });
    return true;
  } catch {
    return false;
  }
}

export function detectAvailableAgents(forceRefresh = false): AgentInfo[] {
  if (cachedAgents && !forceRefresh) return cachedAgents;
  cachedAgents = AGENT_DESCRIPTORS.map((d) => ({
    id: d.id,
    name: d.name,
    cliCommand: d.cliCommand,
    badge: d.badge,
    description: d.description,
    installed: isBinaryInstalled(d.cliCommand),
    recommended: d.recommended
  }));
  return cachedAgents;
}

export function readAgentConfig(): AgentConfig | null {
  try {
    if (!fs.existsSync(AGENT_CONFIG_PATH)) return null;
    const raw = fs.readFileSync(AGENT_CONFIG_PATH, "utf-8");
    const parsed = JSON.parse(raw) as AgentConfig;
    if (parsed && parsed.selectedAgent) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function getEffectiveAgentId(): AgentProviderId {
  const cfg = readAgentConfig();
  if (cfg) return cfg.selectedAgent;
  const available = detectAvailableAgents();
  const preferred = available.find((a) => a.id !== "local-fallback" && a.installed);
  return preferred?.id ?? "local-fallback";
}

export function getAgentDisplayName(id: AgentProviderId): string {
  return (
    AGENT_DESCRIPTORS.find((d) => d.id === id)?.name ??
    "로컬 AI 엔진"
  );
}

export function saveAgentConfig(
  selectedAgent: AgentProviderId,
  customModel?: string
): AgentConfig {
  fs.mkdirSync(DESIGN_DIR, { recursive: true });
  const config: AgentConfig = {
    selectedAgent,
    ...(customModel && customModel.trim() ? { customModel: customModel.trim() } : {}),
    configuredAt: new Date().toISOString()
  };
  const tmp = `${AGENT_CONFIG_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(config, null, 2), "utf-8");
  try {
    fs.renameSync(tmp, AGENT_CONFIG_PATH);
  } catch {
    fs.writeFileSync(AGENT_CONFIG_PATH, JSON.stringify(config, null, 2), "utf-8");
  }
  return config;
}

export function extractFirstJsonObject(text: string): Record<string, unknown> | null {
  const cleaned = text.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function buildCliArgsForAgent(
  agentId: AgentProviderId,
  flatPrompt: string,
  customModel?: string
): { bin: string; args: string[]; useStdin?: boolean } | null {
  switch (agentId) {
    case "pi-deepseek":
      return {
        bin: "pi",
        useStdin: true,
        args: [
          "--model",
          customModel || "opencode-go/deepseek-v4.1-flash",
          "--thinking",
          "off",
          "--no-extensions",
          "--no-mcp",
          "--no-session",
          "--no-tools",
          "--mode",
          "text",
          "-p",
          "Follow the task instructions from stdin strictly and output ONLY valid JSON."
        ]
      };
    case "claude-code":
      return {
        bin: "claude",
        useStdin: true,
        args: ["-p", "Follow stdin instructions and output ONLY valid JSON.", "--output-format", "text"]
      };
    case "codex-cli":
      return {
        bin: "codex",
        args: ["exec", flatPrompt]
      };
    case "opencode":
      return {
        bin: "opencode",
        args: ["run", flatPrompt]
      };
    case "gemini-cli":
      return {
        bin: "gemini",
        useStdin: true,
        args: ["-p", "Follow stdin instructions and output ONLY valid JSON."]
      };
    case "local-fallback":
    default:
      return null;
  }
}

export async function runAgentJsonPrompt(
  prompt: string,
  timeoutMs = 20000
): Promise<{
  json: Record<string, unknown> | null;
  agentId: AgentProviderId;
  agentLabel: string;
}> {
  const cfg = readAgentConfig();
  const agentId = getEffectiveAgentId();
  const label = getAgentDisplayName(agentId);

  if (agentId === "local-fallback") {
    return { json: null, agentId, agentLabel: label };
  }

  const available = detectAvailableAgents();
  const info = available.find((a) => a.id === agentId);
  if (info && !info.installed) {
    return { json: null, agentId, agentLabel: label };
  }

  // Windows cmd/argv fallback sanitization when stdin isn't used
  const flatPrompt = prompt
    .replace(/\r?\n+/g, " | ")
    .replace(/"/g, "'")
    .trim();

  const spec = buildCliArgsForAgent(agentId, flatPrompt, cfg?.customModel);
  if (!spec) {
    return { json: null, agentId, agentLabel: label };
  }

  const parsed = await new Promise<Record<string, unknown> | null>((resolve) => {
    const command = process.platform === "win32" ? "cmd" : spec.bin;
    const args =
      process.platform === "win32" ? ["/c", spec.bin, ...spec.args] : spec.args;

    const child = spawn(command, args, {
      stdio: [spec.useStdin ? "pipe" : "ignore", "pipe", "pipe"],
      windowsHide: true
    });

    if (spec.useStdin && child.stdin) {
      child.stdin.on("error", () => {});
      child.stdin.write(prompt);
      child.stdin.end();
    }

    let stdout = "";
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try {
          child.kill();
        } catch {
          // ignore
        }
        resolve(null);
      }
    }, timeoutMs);

    child.stdout?.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf-8");
    });

    child.on("error", () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(null);
      }
    });

    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (code !== 0) {
        resolve(null);
        return;
      }
      resolve(extractFirstJsonObject(stdout));
    });
  });

  return { json: parsed, agentId, agentLabel: label };
}

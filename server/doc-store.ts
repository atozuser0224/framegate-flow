import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { FigmaDocument, StudioPrefs } from "../shared/figma-schema.js";
import { createEmptyChatDocument } from "../shared/seed-document.js";

function resolveDesignDir(): string {
  const envDir = process.env.FRAMEGATE_DESIGN_DIR?.trim();
  if (envDir) return path.resolve(envDir);
  // 소스 리포지토리 루트에서 실행될 때는 프로젝트 로컬 .design 사용, 패키지 앱 등 외부 cwd에서는 홈 디렉터리 사용
  if (fs.existsSync(path.resolve(process.cwd(), "package.json"))) {
    return path.resolve(process.cwd(), ".design");
  }
  return path.join(os.homedir(), ".framegate-flow");
}

export const DESIGN_DIR = resolveDesignDir();
export const DOC_FILE_PATH = path.join(DESIGN_DIR, "figma-doc.json");
const TMP_FILE_PATH = path.join(DESIGN_DIR, "figma-doc.json.tmp");
const HISTORY_FILE_PATH = path.join(DESIGN_DIR, "figma-history.json");
const HEARTBEAT_FILE_PATH = path.join(DESIGN_DIR, "mcp-heartbeat.json");
const PREFS_FILE_PATH = path.join(DESIGN_DIR, "studio-prefs.json");

export function readStudioPrefs(): StudioPrefs {
  try {
    if (fs.existsSync(PREFS_FILE_PATH)) {
      const parsed = JSON.parse(
        fs.readFileSync(PREFS_FILE_PATH, "utf-8")
      ) as StudioPrefs;
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted prefs file
  }
  return {};
}

export function saveStudioPrefs(patch: Partial<StudioPrefs>): StudioPrefs {
  fs.mkdirSync(DESIGN_DIR, { recursive: true });
  const next: StudioPrefs = {
    ...readStudioPrefs(),
    ...patch
  };
  const tmp = PREFS_FILE_PATH + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2), "utf-8");
  try {
    fs.renameSync(tmp, PREFS_FILE_PATH);
  } catch {
    fs.writeFileSync(PREFS_FILE_PATH, JSON.stringify(next, null, 2), "utf-8");
  }
  return next;
}

export function clearProjectSessionPrefs(): StudioPrefs {
  return saveStudioPrefs({
    selectedNodeId: null,
    chatMentions: [],
    chatDraft: "",
    inspectorDraft: "",
    pageHistory: [],
    chatDrawerOpen: false
  });
}

const MAX_HISTORY = 25;

interface PersistedHistory {
  past: FigmaDocument[];
  future: FigmaDocument[];
}

function readHistory(): PersistedHistory {
  try {
    if (fs.existsSync(HISTORY_FILE_PATH)) {
      const parsed = JSON.parse(
        fs.readFileSync(HISTORY_FILE_PATH, "utf-8")
      ) as PersistedHistory;
      if (Array.isArray(parsed.past) && Array.isArray(parsed.future)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted history file
  }
  return { past: [], future: [] };
}

function writeHistory(history: PersistedHistory): void {
  fs.mkdirSync(DESIGN_DIR, { recursive: true });
  const tmp = HISTORY_FILE_PATH + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(history), "utf-8");
  try {
    fs.renameSync(tmp, HISTORY_FILE_PATH);
  } catch {
    fs.writeFileSync(HISTORY_FILE_PATH, JSON.stringify(history), "utf-8");
  }
}

export function getHistoryState(): {
  canUndo: boolean;
  canRedo: boolean;
  historyCount: number;
} {
  const h = readHistory();
  return {
    canUndo: h.past.length > 0,
    canRedo: h.future.length > 0,
    historyCount: h.past.length
  };
}

export function recordMcpHeartbeat(agentName = "MCP Client"): void {
  try {
    fs.mkdirSync(DESIGN_DIR, { recursive: true });
    fs.writeFileSync(
      HEARTBEAT_FILE_PATH,
      JSON.stringify({ agentName, lastSeenAt: new Date().toISOString() }),
      "utf-8"
    );
  } catch {
    // non-fatal
  }
}

export function getMcpStatus(): { mcpConnected: boolean; mcpAgentName?: string } {
  try {
    if (!fs.existsSync(HEARTBEAT_FILE_PATH)) return { mcpConnected: false };
    const data = JSON.parse(
      fs.readFileSync(HEARTBEAT_FILE_PATH, "utf-8")
    ) as { agentName?: string; lastSeenAt?: string };
    const ts = data.lastSeenAt ? Date.parse(data.lastSeenAt) : 0;
    const recent = Date.now() - ts < 120_000;
    return {
      mcpConnected: recent,
      mcpAgentName: recent ? data.agentName : undefined
    };
  } catch {
    return { mcpConnected: false };
  }
}

export function ensureDocFile(): FigmaDocument {
  fs.mkdirSync(DESIGN_DIR, { recursive: true });
  if (!fs.existsSync(DOC_FILE_PATH)) {
    const emptyChat = createEmptyChatDocument();
    writeDocAtomic(emptyChat);
    return emptyChat;
  }
  return readDoc();
}

export function readDoc(): FigmaDocument {
  if (!fs.existsSync(DOC_FILE_PATH)) {
    return ensureDocFile();
  }
  const raw = fs.readFileSync(DOC_FILE_PATH, "utf-8");
  return JSON.parse(raw) as FigmaDocument;
}

function cloneDoc(doc: FigmaDocument): FigmaDocument {
  return JSON.parse(JSON.stringify(doc)) as FigmaDocument;
}

export function writeDocAtomic(
  doc: FigmaDocument,
  options: { recordHistory?: boolean; prevDocSnapshot?: FigmaDocument } = {}
): void {
  fs.mkdirSync(DESIGN_DIR, { recursive: true });

  if (options.recordHistory) {
    try {
      const prev =
        options.prevDocSnapshot ??
        (fs.existsSync(DOC_FILE_PATH) ? readDoc() : null);
      if (prev) {
        const hist = readHistory();
        hist.past.push(cloneDoc(prev));
        if (hist.past.length > MAX_HISTORY) {
          hist.past = hist.past.slice(-MAX_HISTORY);
        }
        hist.future = [];
        writeHistory(hist);
      }
    } catch {
      // non-fatal history save error
    }
  }

  const serialized = JSON.stringify(doc, null, 2);
  fs.writeFileSync(TMP_FILE_PATH, serialized, "utf-8");

  // Windows에서 파일 감시기가 찰나에 잠근 경우 짧게 재시도 후 원자적 교체
  let lastErr: unknown;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      fs.renameSync(TMP_FILE_PATH, DOC_FILE_PATH);
      return;
    } catch (err) {
      lastErr = err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15);
    }
  }
  throw lastErr;
}

export function undoDoc(): FigmaDocument | null {
  const hist = readHistory();
  if (hist.past.length === 0) return null;
  const current = readDoc();
  const prev = hist.past.pop()!;
  hist.future.push(cloneDoc(current));
  if (hist.future.length > MAX_HISTORY) {
    hist.future = hist.future.slice(-MAX_HISTORY);
  }
  writeHistory(hist);
  writeDocAtomic(prev, { recordHistory: false });
  return prev;
}

export function redoDoc(): FigmaDocument | null {
  const hist = readHistory();
  if (hist.future.length === 0) return null;
  const current = readDoc();
  const next = hist.future.pop()!;
  hist.past.push(cloneDoc(current));
  if (hist.past.length > MAX_HISTORY) {
    hist.past = hist.past.slice(-MAX_HISTORY);
  }
  writeHistory(hist);
  writeDocAtomic(next, { recordHistory: false });
  return next;
}

let mutationTail: Promise<unknown> = Promise.resolve();

export function mutateDocSerialized<T>(
  mutator: (doc: FigmaDocument) => Promise<T> | T
): Promise<T> {
  const run = mutationTail.then(async () => {
    const doc = readDoc();
    return await mutator(doc);
  });
  mutationTail = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

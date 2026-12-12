import { create } from "zustand";
import type { BlockPresetId } from "../../../shared/design-blocks";
import {
  findNodeRootPageId,
  type ActionBinding,
  type AgentConfig,
  type AgentInfo,
  type AgentProviderId,
  type AutoLayoutConfig,
  type ChatMentionItem,
  type CloudRelayStatus,
  type FigmaDocument,
  type FlowchartSpec,
  type LintReport,
  type NodeAiSuggestions,
  type NodeMotionConfig,
  type NodeSize,
  type NodeVisualMeta,
  type PreviewState,
  type ProjectTemplateId,
  type StudioPrefs,
  type StyleTokens,
  type TransitionPreset,
  type ViewportPreset,
  type WorkspaceStage,
  type WSClientMessage,
  type WSServerMessage
} from "../../../shared/figma-schema";

export type ChatMention = ChatMentionItem;

export interface FlowStepEntry {
  id: string;
  pageId: string;
  nodeId: string;
  label: string;
  viaButtonLabel?: string;
  isModal?: boolean;
}

export interface ApiExecutionResult {
  nodeId: string;
  nodeName: string;
  method: string;
  endpoint: string;
  status: "running" | "ok" | "simulated" | "error";
  httpStatus?: number;
  summary: string;
  responsePreview?: string;
  executedAt: string;
}

const LOCAL_PREFS_KEY = "framegate-studio-prefs-v1";
const PC_WS_URL_KEY = "framegate-pc-ws-url-v1";
const RECENT_PC_URLS_KEY = "framegate-pc-ws-history-v1";
const MOBILE_CLOUD_AUTH_KEY = "framegate-mobile-cloud-auth-v1";
export const DEFAULT_ORACLE_RELAY_URL = "https://framegate.168-107-20-114.sslip.io";

export interface MobileCloudAuthState {
  relayUrl: string;
  relayToken: string;
  account: { id: string; email: string; name: string };
  device: { id: string; name: string };
}

export interface MobileCloudPcInfo {
  id: string;
  name: string;
  online: boolean;
  lastSeenAt: string;
}

export function loadMobileCloudAuth(): MobileCloudAuthState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(MOBILE_CLOUD_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MobileCloudAuthState;
    return parsed?.relayToken && parsed?.relayUrl ? parsed : null;
  } catch {
    return null;
  }
}

function buildCloudWsUrl(relayUrl: string, token: string, pcId?: string): string {
  const wsBase = relayUrl
    .trim()
    .replace(/\/$/, "")
    .replace(/^http:/i, "ws:")
    .replace(/^https:/i, "wss:");
  const params = new URLSearchParams({ token });
  if (pcId) params.set("pcId", pcId);
  return `${wsBase}/ws?${params.toString()}`;
}

export function isNativeMobileApp(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export function normalizeWsUrl(raw: string): string {
  let trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) {
    trimmed = trimmed.replace(/^http:/i, "ws:").replace(/^https:/i, "wss:");
  } else if (!/^wss?:\/\//i.test(trimmed)) {
    trimmed = `ws://${trimmed}`;
  }
  try {
    const u = new URL(trimmed);
    if (!u.port && u.protocol === "ws:") u.port = "4821";
    return `${u.protocol}//${u.host}${u.pathname === "/" ? "" : u.pathname}${u.search}`;
  } catch {
    return trimmed;
  }
}

function loadInitialPcWsUrl(): string {
  if (typeof window === "undefined") return "ws://localhost:4821";
  try {
    const params = new URLSearchParams(window.location.search);
    const fromParam = params.get("ws") || params.get("host");
    if (fromParam) {
      const normalized = normalizeWsUrl(fromParam);
      if (normalized) {
        window.localStorage.setItem(PC_WS_URL_KEY, normalized);
        return normalized;
      }
    }
    const cloudAuth = loadMobileCloudAuth();
    if (cloudAuth) {
      return buildCloudWsUrl(cloudAuth.relayUrl, cloudAuth.relayToken);
    }
    const rawHost = window.location.hostname || "localhost";
    if (rawHost.includes("sslip.io")) return "";
    const saved = window.localStorage.getItem(PC_WS_URL_KEY);
    if (saved) return saved;
    if (isNativeMobileApp()) return "";
  } catch {
    // ignore storage/url errors
  }
  const rawHost = window.location.hostname || "localhost";
  const wsHost = rawHost.includes("tauri") ? "localhost" : rawHost;
  const wsPort =
    (import.meta as { env?: Record<string, string> }).env?.VITE_WS_PORT || "4821";
  return `ws://${wsHost}:${wsPort}`;
}

function loadRecentPcUrls(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_PC_URLS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function loadLocalPrefs(): StudioPrefs {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StudioPrefs;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalPrefs(patch: Partial<StudioPrefs>): void {
  if (typeof window === "undefined") return;
  try {
    const next = { ...loadLocalPrefs(), ...patch };
    window.localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

const initialLocalPrefs = loadLocalPrefs();

interface ChatProgress {
  status: "idle" | "generating" | "done" | "error";
  stage: string;
  message: string;
}

interface ExtractStatus {
  status: "idle" | "started" | "done" | "error";
  message: string;
}

interface AiJobStatus {
  requestId: string;
  status: "idle" | "running" | "done" | "error";
  message: string;
}

interface FigmaStoreState {
  doc: FigmaDocument | null;
  lintReport: LintReport | null;
  connected: boolean;
  pcWsUrl: string;
  recentPcUrls: string[];
  mobileConnectModalOpen: boolean;
  uiModeOverride: "auto" | "mobile" | "desktop";
  cloudRelayStatus: CloudRelayStatus | null;
  mobileCloudAuth: MobileCloudAuthState | null;
  mobileCloudPending: { relayUrl: string; sessionId: string; verificationUrl: string } | null;
  mobileCloudPcs: MobileCloudPcInfo[];
  mobileTargetPcId: string | null;
  canUndo: boolean;
  canRedo: boolean;
  historyCount: number;
  mcpConnected: boolean;
  mcpAgentName?: string;

  agentConfig: AgentConfig | null | undefined;
  availableAgents: AgentInfo[];
  agentPickerOpen: boolean;
  chatDrawerOpen: boolean;
  chatMentions: ChatMention[];
  chatDraft: string;
  inspectorDraft: string;
  exportStyleFormat: "inline" | "tailwind";
  rightLinksExpanded: boolean;
  layersTreeExpanded: boolean;
  chatProgress: ChatProgress;

  selectedNodeId: string | null;
  flowNavigateMode: boolean;
  flowWalkthroughOpen: boolean;
  flowInteractionMode: "play" | "inspect";
  flowStepTrail: FlowStepEntry[];
  inspectorOpenSection: "layout" | "action" | null;
  protoActiveModalId: string | null;
  protoFilterKeyword: string;
  protoActiveTab: string;
  protoInputValues: Record<string, string>;
  lastApiExecution: ApiExecutionResult | null;
  autoHarmonize: boolean;
  exportModalOpen: boolean;
  motionModalOpen: boolean;
  extractStatus: ExtractStatus;
  aiJobStatus: AiJobStatus;
  nodeSuggestions: Record<string, NodeAiSuggestions>;
  loadingSuggestionsFor: string | null;
  errorMessage: string | null;
  toastMessage: string | null;

  viewportPreset: ViewportPreset;
  layersOpen: boolean;
  moodboardOpen: boolean;
  inspectorOpen: boolean;
  blocksOpen: boolean;
  draggingBlockId: BlockPresetId | null;
  dropTargetNodeId: string | null;
  pendingBlockPromptNodeId: string | null;
  blockInstructionDraft: string;
  draggingNodeId: string | null;
  nodeDropTargetId: string | null;
  nodeDropPlacement: "inside" | "before" | "after";
  contextMenu: { nodeId: string; x: number; y: number } | null;

  zoom: number;
  pan: { x: number; y: number };
  pageHistory: string[];
  motionReplayKey: number;
  lastTransitionPreset: TransitionPreset;

  connect: () => void;
  connectToPcHost: (rawHost: string) => void;
  setMobileConnectModalOpen: (open: boolean) => void;
  setUiModeOverride: (mode: "auto" | "mobile" | "desktop") => void;
  startPcCloudAuth: (relayUrl?: string, deviceName?: string) => void;
  pollPcCloudAuth: (sessionId?: string) => void;
  logoutPcCloudAuth: () => void;
  startMobileGoogleAuth: (relayUrl?: string, deviceName?: string) => Promise<string | null>;
  logoutMobileGoogleAuth: () => Promise<void>;
  selectMobileCloudPc: (pcId: string) => void;
  sendMessage: (msg: WSClientMessage) => void;
  setSelectedNodeId: (id: string | null) => void;
  setFlowNavigateMode: (enabled: boolean) => void;
  toggleFlowWalkthrough: (open?: boolean) => void;
  setFlowInteractionMode: (mode: "play" | "inspect") => void;
  setInspectorOpenSection: (section: "layout" | "action" | null) => void;
  openActionConfigForNode: (nodeId: string) => void;
  setProtoInputValue: (nodeId: string, val: string) => void;
  clearProtoFilter: () => void;
  jumpToFlowStep: (stepIndex: number) => void;
  executeNodeInteraction: (nodeId: string) => Promise<void>;
  testNodeBackendAction: (nodeId: string) => Promise<void>;
  setAutoHarmonize: (enabled: boolean) => void;
  setDraggingNodeId: (id: string | null) => void;
  setNodeDropTargetId: (id: string | null, placement?: "inside" | "before" | "after") => void;
  setContextMenu: (menu: { nodeId: string; x: number; y: number } | null) => void;
  moveRootNode: (nodeId: string, position: { x: number; y: number }, commit?: boolean) => void;
  reorderOrReparentNode: (nodeId: string, targetParentId: string, insertIndex?: number) => void;
  resizeNode: (nodeId: string, size: Partial<NodeSize>) => void;
  updateNodeProperties: (
    nodeId: string,
    patch: {
      name?: string;
      visible?: boolean;
      textContent?: string;
      placeholder?: string;
      autoLayout?: Partial<AutoLayoutConfig>;
      styleTokens?: Partial<StyleTokens>;
      size?: Partial<NodeSize>;
      visual?: Partial<NodeVisualMeta>;
      actionBinding?: ActionBinding;
    },
    autoHarmonize?: boolean
  ) => void;
  duplicateNode: (nodeId: string) => void;
  deleteNode: (nodeId: string) => void;
  nudgeNode: (nodeId: string, dx: number, dy: number) => void;
  harmonizeAroundNode: (nodeId: string) => void;
  setExportModalOpen: (open: boolean) => void;
  setMotionModalOpen: (open: boolean) => void;
  setAgentPickerOpen: (open: boolean) => void;
  setChatDrawerOpen: (open: boolean) => void;
  toggleChatDrawerOpen: () => void;
  setViewportPreset: (preset: ViewportPreset) => void;
  toggleLayersOpen: () => void;
  toggleMoodboardOpen: () => void;
  toggleInspectorOpen: () => void;
  toggleBlocksOpen: () => void;
  setDraggingBlockId: (id: BlockPresetId | null) => void;
  setDropTargetNodeId: (id: string | null) => void;
  setPendingBlockPromptNodeId: (id: string | null) => void;
  setBlockInstructionDraft: (draft: string) => void;
  hydrateBlockWithDescription: (nodeId: string, description: string) => void;
  insertDesignBlock: (
    blockId: BlockPresetId,
    targetNodeId?: string | null,
    targetPageId?: string,
    dropPosition?: { x: number; y: number },
    instruction?: string
  ) => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  clearError: () => void;
  showToast: (msg: string) => void;
  replayMotion: () => void;

  focusWireframeNode: (
    nodeId: string,
    pageId?: string,
    transitionPreset?: TransitionPreset
  ) => void;
  fitGraphOverview: () => void;
  autoArrangeGraph: () => void;
  goBackPage: () => void;

  undo: () => void;
  redo: () => void;
  resetTemplate: (templateId: ProjectTemplateId) => void;

  selectAgent: (agentId: AgentProviderId, customModel?: string) => void;
  generateAiReferences: (prompt: string, count?: number) => void;
  requestNodeSuggestions: (nodeId: string, forceRefresh?: boolean) => void;
  tagNodeInChat: (nodeId: string) => void;
  removeChatMention: (nodeId: string) => void;
  setChatDraft: (draft: string) => void;
  setInspectorDraft: (draft: string) => void;
  setExportStyleFormat: (format: "inline" | "tailwind") => void;
  setRightLinksExpanded: (expanded: boolean) => void;
  setLayersTreeExpanded: (expanded: boolean) => void;
  sendStudioChat: (message: string, targetNodeIds?: string[]) => void;
  updateFlowchart: (flowchart: FlowchartSpec) => void;
  buildWireframeFromFlowchart: () => void;
  applyDesignSkin: (stylePrompt?: string) => void;
  startNewChatProject: () => void;
  setWorkspaceStage: (stage: WorkspaceStage) => void;

  applyThemeMode: (modeId: string) => void;
  toggleNodeLock: (nodeId: string, locked?: boolean) => void;
  updateNodeMotion: (nodeId: string, motion: NodeMotionConfig | undefined) => void;
  applyAiMotionPrompt: (nodeId: string, prompt: string) => void;
  setPreviewState: (previewState: PreviewState) => void;
  setActivePage: (pageId: string) => void;
  extractUrlReference: (url: string, title?: string) => void;
  submitAiRequest: (
    targetNodeId: string | null,
    pageId: string,
    prompt: string,
    autoRun?: boolean
  ) => void;
  runAiRequestNow: (requestId: string) => void;
  resolveAiRequest: (requestId: string) => void;
}

function computeOverviewCamera(
  doc: FigmaDocument | null | undefined,
  _moodboardOpen: boolean
): { zoom: number; pan: { x: number; y: number } } {
  const roots = doc
    ? Array.from(new Set(doc.pages.flatMap((p) => p.rootNodeIds)))
        .map((id) => doc.nodes[id])
        .filter(Boolean)
    : [];
  const maxW = roots.reduce((m, n) => Math.max(m, n.size?.width ?? 0), 0);
  const maxRight = roots.reduce(
    (m, n) => Math.max(m, (n.position?.x ?? 0) + (n.size?.width ?? 0)),
    0
  );
  if (maxRight >= 3000) {
    return {
      zoom: 0.28,
      pan: { x: 24, y: 62 }
    };
  }
  if (maxW >= 1100) {
    return {
      zoom: 0.34,
      pan: { x: 30, y: 62 }
    };
  }
  return {
    zoom: 0.46,
    pan: { x: 40, y: 70 }
  };
}

let socket: WebSocket | null = null;
let reconnectTimer: number | null = null;
let toastTimer: number | null = null;
let prefsHydrated = false;
let prefsFlushTimer: number | null = null;
let pendingServerPrefs: Partial<StudioPrefs> = {};
let mobileAuthPollTimer: number | null = null;

function sendOrQueuePrefs(
  patch: Partial<StudioPrefs>,
  debounce = false
): void {
  saveLocalPrefs(patch);
  pendingServerPrefs = { ...pendingServerPrefs, ...patch };
  const flush = () => {
    prefsFlushTimer = null;
    if (
      socket &&
      socket.readyState === WebSocket.OPEN &&
      Object.keys(pendingServerPrefs).length > 0
    ) {
      socket.send(
        JSON.stringify({
          type: "SAVE_STUDIO_PREFS",
          patch: pendingServerPrefs
        } satisfies WSClientMessage)
      );
      pendingServerPrefs = {};
    }
  };
  if (debounce) {
    if (prefsFlushTimer !== null) window.clearTimeout(prefsFlushTimer);
    prefsFlushTimer = window.setTimeout(flush, 120);
  } else {
    if (prefsFlushTimer !== null) {
      window.clearTimeout(prefsFlushTimer);
      prefsFlushTimer = null;
    }
    flush();
  }
}

export const useFigmaStore = create<FigmaStoreState>((set, get) => ({
  doc: null,
  lintReport: null,
  connected: false,
  pcWsUrl: loadInitialPcWsUrl(),
  recentPcUrls: loadRecentPcUrls(),
  mobileConnectModalOpen: false,
  uiModeOverride: "auto",
  cloudRelayStatus: null,
  mobileCloudAuth: loadMobileCloudAuth(),
  mobileCloudPending: null,
  mobileCloudPcs: [],
  mobileTargetPcId: null,
  canUndo: false,
  canRedo: false,
  historyCount: 0,
  mcpConnected: false,
  mcpAgentName: undefined,

  agentConfig: undefined,
  availableAgents: [],
  agentPickerOpen: false,
  chatDrawerOpen: initialLocalPrefs.chatDrawerOpen ?? false,
  chatMentions: initialLocalPrefs.chatMentions ?? [],
  chatDraft: initialLocalPrefs.chatDraft ?? "",
  inspectorDraft: initialLocalPrefs.inspectorDraft ?? "",
  exportStyleFormat: initialLocalPrefs.exportStyleFormat ?? "inline",
  rightLinksExpanded: initialLocalPrefs.rightLinksExpanded ?? false,
  layersTreeExpanded: initialLocalPrefs.layersTreeExpanded ?? false,
  chatProgress: { status: "idle", stage: "", message: "" },

  selectedNodeId: initialLocalPrefs.selectedNodeId ?? "Artboard_Dashboard",
  flowNavigateMode: initialLocalPrefs.flowNavigateMode ?? true,
  flowWalkthroughOpen: false,
  flowInteractionMode: "play",
  flowStepTrail: [],
  inspectorOpenSection: null,
  protoActiveModalId: null,
  protoFilterKeyword: "",
  protoActiveTab: "",
  protoInputValues: {},
  lastApiExecution: null,
  autoHarmonize: initialLocalPrefs.autoHarmonize ?? true,
  exportModalOpen: false,
  motionModalOpen: false,
  extractStatus: { status: "idle", message: "" },
  aiJobStatus: { requestId: "", status: "idle", message: "" },
  nodeSuggestions: {},
  loadingSuggestionsFor: null,
  errorMessage: null,
  toastMessage: null,

  viewportPreset: initialLocalPrefs.viewportPreset ?? "desktop",
  layersOpen: initialLocalPrefs.layersOpen ?? false,
  moodboardOpen:
    typeof window !== "undefined" &&
    window.innerWidth < 1760 &&
    (initialLocalPrefs.inspectorOpen ?? true)
      ? false
      : initialLocalPrefs.moodboardOpen ?? false,
  inspectorOpen: initialLocalPrefs.inspectorOpen ?? true,
  blocksOpen: initialLocalPrefs.blocksOpen ?? false,
  draggingBlockId: null,
  dropTargetNodeId: null,
  pendingBlockPromptNodeId: null,
  blockInstructionDraft: "",
  draggingNodeId: null,
  nodeDropTargetId: null,
  nodeDropPlacement: "inside",
  contextMenu: null,

  // 캔버스 중심 레이아웃: 80% 이상 캔버스 확보
  zoom: initialLocalPrefs.zoom ?? 0.48,
  pan: initialLocalPrefs.pan ?? { x: 44, y: 74 },
  pageHistory: initialLocalPrefs.pageHistory ?? [],
  motionReplayKey: 0,
  lastTransitionPreset: "SMART_ANIMATE",

  connect: () => {
    const targetUrl = get().pcWsUrl;
    if (!targetUrl) return;
    if (
      socket &&
      (socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const ws = new WebSocket(targetUrl);
    socket = ws;

    ws.onopen = () => {
      set({ connected: true, errorMessage: null });
      if (Object.keys(pendingServerPrefs).length > 0) {
        sendOrQueuePrefs({}, false);
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as WSServerMessage;
        if (msg.type === "DOC_SYNC") {
          const prevPagesCount = get().doc?.pages.length ?? 0;
          const sp = !prefsHydrated ? msg.studioPrefs : undefined;
          if (!prefsHydrated) {
            prefsHydrated = true;
            if (sp) {
              saveLocalPrefs(sp);
            }
          }

          const enteredCanvasFromEmpty =
            get().doc !== null &&
            prevPagesCount === 0 &&
            msg.doc.pages.length > 0 &&
            sp?.zoom === undefined;
          const autoOverviewCam = enteredCanvasFromEmpty
            ? computeOverviewCamera(msg.doc, get().moodboardOpen)
            : null;

          const candidateSelected =
            sp && sp.selectedNodeId !== undefined
              ? sp.selectedNodeId
              : get().selectedNodeId;
          const nextSelected =
            candidateSelected && msg.doc.nodes[candidateSelected]
              ? candidateSelected
              : candidateSelected === null && sp?.selectedNodeId === null
                ? null
                : msg.doc.pages.find((p) => p.id === msg.doc.activePageId)
                    ?.rootNodeIds[0] ?? null;

          const nextMentions = (
            sp?.chatMentions !== undefined ? sp.chatMentions : get().chatMentions
          ).filter((m) => Boolean(msg.doc.nodes[m.nodeId]));

          const incomingConfig =
            msg.agentConfig === undefined ? get().agentConfig : msg.agentConfig;
          const shouldOpenOnboarding =
            msg.agentConfig === null && get().agentConfig === undefined;

          set({
            doc: msg.doc,
            lintReport: msg.lintReport,
            selectedNodeId: nextSelected,
            chatMentions: nextMentions,
            ...(enteredCanvasFromEmpty
              ? typeof window !== "undefined" && window.innerWidth < 1760
                ? { moodboardOpen: true, inspectorOpen: false }
                : { moodboardOpen: true }
              : {}),
            ...(sp
              ? {
                  ...(sp.flowNavigateMode !== undefined
                    ? { flowNavigateMode: sp.flowNavigateMode }
                    : {}),
                  ...(sp.autoHarmonize !== undefined
                    ? { autoHarmonize: sp.autoHarmonize }
                    : {}),
                  ...(sp.viewportPreset !== undefined
                    ? { viewportPreset: sp.viewportPreset }
                    : {}),
                  ...(sp.layersOpen !== undefined
                    ? { layersOpen: sp.layersOpen }
                    : {}),
                  ...(sp.moodboardOpen !== undefined
                    ? { moodboardOpen: sp.moodboardOpen }
                    : {}),
                  ...(sp.inspectorOpen !== undefined
                    ? { inspectorOpen: sp.inspectorOpen }
                    : {}),
                  ...(sp.blocksOpen !== undefined
                    ? { blocksOpen: sp.blocksOpen }
                    : {}),
                  ...(sp.chatDrawerOpen !== undefined
                    ? { chatDrawerOpen: sp.chatDrawerOpen }
                    : {}),
                  ...(sp.chatDraft !== undefined
                    ? { chatDraft: sp.chatDraft }
                    : {}),
                  ...(sp.inspectorDraft !== undefined
                    ? { inspectorDraft: sp.inspectorDraft }
                    : {}),
                  ...(sp.zoom !== undefined ? { zoom: sp.zoom } : {}),
                  ...(sp.pan !== undefined ? { pan: sp.pan } : {}),
                  ...(sp.pageHistory !== undefined
                    ? { pageHistory: sp.pageHistory }
                    : {}),
                  ...(sp.exportStyleFormat !== undefined
                    ? { exportStyleFormat: sp.exportStyleFormat }
                    : {}),
                  ...(sp.rightLinksExpanded !== undefined
                    ? { rightLinksExpanded: sp.rightLinksExpanded }
                    : {}),
                  ...(sp.layersTreeExpanded !== undefined
                    ? { layersTreeExpanded: sp.layersTreeExpanded }
                    : {})
                }
              : {}),
            ...(autoOverviewCam ? autoOverviewCam : {}),
            canUndo: Boolean(msg.canUndo),
            canRedo: Boolean(msg.canRedo),
            historyCount: msg.historyCount ?? 0,
            mcpConnected: Boolean(msg.mcpConnected),
            mcpAgentName: msg.mcpAgentName,
            agentConfig: incomingConfig,
            availableAgents:
              msg.availableAgents && msg.availableAgents.length > 0
                ? msg.availableAgents
                : get().availableAgents,
            ...(msg.cloudRelayStatus ? { cloudRelayStatus: msg.cloudRelayStatus } : {}),
            ...(shouldOpenOnboarding ? { agentPickerOpen: true } : {})
          });

          if (
            nextSelected &&
            incomingConfig &&
            !get().nodeSuggestions[nextSelected] &&
            get().loadingSuggestionsFor !== nextSelected
          ) {
            get().requestNodeSuggestions(nextSelected, false);
          }
        } else if (msg.type === "STUDIO_PREFS_UPDATED") {
          const sp = msg.studioPrefs;
          const doc = get().doc;
          saveLocalPrefs(sp);
          set((s) => ({
            ...(sp.selectedNodeId !== undefined &&
            (sp.selectedNodeId === null || doc?.nodes[sp.selectedNodeId])
              ? { selectedNodeId: sp.selectedNodeId }
              : {}),
            ...(sp.flowNavigateMode !== undefined
              ? { flowNavigateMode: sp.flowNavigateMode }
              : {}),
            ...(sp.viewportPreset !== undefined
              ? { viewportPreset: sp.viewportPreset }
              : {}),
            ...(sp.layersOpen !== undefined
              ? { layersOpen: sp.layersOpen }
              : {}),
            ...(sp.moodboardOpen !== undefined
              ? { moodboardOpen: sp.moodboardOpen }
              : {}),
            ...(sp.inspectorOpen !== undefined
              ? { inspectorOpen: sp.inspectorOpen }
              : {}),
            ...(sp.blocksOpen !== undefined
              ? { blocksOpen: sp.blocksOpen }
              : {}),
            ...(sp.chatDrawerOpen !== undefined
              ? { chatDrawerOpen: sp.chatDrawerOpen }
              : {}),
            ...(sp.chatMentions !== undefined
              ? {
                  chatMentions: sp.chatMentions.filter(
                    (m) => !doc || Boolean(doc.nodes[m.nodeId])
                  )
                }
              : {}),
            ...(sp.chatDraft !== undefined ? { chatDraft: sp.chatDraft } : {}),
            ...(sp.inspectorDraft !== undefined
              ? { inspectorDraft: sp.inspectorDraft }
              : {}),
            ...(sp.zoom !== undefined ? { zoom: sp.zoom } : {}),
            ...(sp.pan !== undefined ? { pan: sp.pan } : {}),
            ...(sp.pageHistory !== undefined
              ? { pageHistory: sp.pageHistory }
              : {}),
            ...(sp.exportStyleFormat !== undefined
              ? { exportStyleFormat: sp.exportStyleFormat }
              : {}),
            ...(sp.rightLinksExpanded !== undefined
              ? { rightLinksExpanded: sp.rightLinksExpanded }
              : {}),
            ...(sp.layersTreeExpanded !== undefined
              ? { layersTreeExpanded: sp.layersTreeExpanded }
              : {}),
            errorMessage: s.errorMessage
          }));
        } else if (msg.type === "AGENT_CONFIG_UPDATED") {
          set({
            agentConfig: msg.agentConfig,
            agentPickerOpen: false,
            nodeSuggestions: {}
          });
          const sel = get().selectedNodeId;
          if (sel) {
            get().requestNodeSuggestions(sel, true);
          }
        } else if (msg.type === "NODE_SUGGESTIONS_RESULT") {
          set((s) => ({
            nodeSuggestions: {
              ...s.nodeSuggestions,
              [msg.nodeId]: {
                nodeId: msg.nodeId,
                editSuggestions: msg.editSuggestions,
                motionSuggestions: msg.motionSuggestions,
                engine: msg.engine,
                generatedAt: msg.generatedAt
              }
            },
            loadingSuggestionsFor:
              s.loadingSuggestionsFor === msg.nodeId
                ? null
                : s.loadingSuggestionsFor
          }));
        } else if (msg.type === "EXTRACT_STATUS") {
          set({
            extractStatus: { status: msg.status, message: msg.message }
          });
        } else if (msg.type === "AI_JOB_STATUS") {
          set({
            aiJobStatus: {
              requestId: msg.requestId,
              status: msg.status,
              message: msg.message
            }
          });
          if (msg.status === "done" || msg.status === "error") {
            get().showToast(msg.message);
          }
        } else if (msg.type === "CHAT_PROGRESS") {
          set({
            chatProgress: {
              status: msg.status,
              stage: msg.stage,
              message: msg.message
            }
          });
          if (msg.status === "done") {
            if (
              msg.stage === "wireframe" ||
              (msg.stage === "styled_design" && msg.message.includes("완성했어요"))
            ) {
              const cam = computeOverviewCamera(get().doc, get().moodboardOpen);
              set(cam);
              sendOrQueuePrefs(cam, false);
            }
            get().showToast(msg.message);
          } else if (msg.status === "error") {
            get().showToast(msg.message);
          }
        } else if (msg.type === "BLOCK_INSERTED") {
          set({
            selectedNodeId: msg.nodeId,
            pendingBlockPromptNodeId: msg.hydrated ? null : msg.nodeId
          });
          sendOrQueuePrefs({ selectedNodeId: msg.nodeId });
        } else if (msg.type === "CLOUD_RELAY_STATUS") {
          set({ cloudRelayStatus: msg.cloudRelay });
          if (msg.cloudRelay.status === "connected" && msg.cloudRelay.account) {
            get().showToast(`오라클 릴레이 Google 연동 완료 (${msg.cloudRelay.account.email})`);
          }
        } else if ((msg as unknown as { type: string }).type === "RELAY_MOBILE_READY") {
          const r = msg as unknown as {
            pcs?: MobileCloudPcInfo[];
            targetPcId?: string | null;
          };
          set({
            mobileCloudPcs: r.pcs ?? [],
            mobileTargetPcId: r.targetPcId ?? null
          });
        } else if ((msg as unknown as { type: string }).type === "RELAY_PCS_CHANGED") {
          const r = msg as unknown as { pcs?: MobileCloudPcInfo[] };
          const nextPcs = r.pcs ?? [];
          const curTarget = get().mobileTargetPcId;
          set({
            mobileCloudPcs: nextPcs,
            mobileTargetPcId:
              curTarget && nextPcs.some((p) => p.id === curTarget)
                ? curTarget
                : nextPcs.find((p) => p.online)?.id ?? nextPcs[0]?.id ?? null
          });
        } else if (msg.type === "ERROR") {
          set({ errorMessage: msg.message, loadingSuggestionsFor: null });
        }
      } catch {
        // ignore malformed frames
      }
    };

    ws.onclose = () => {
      set({ connected: false });
      socket = null;
      if (reconnectTimer === null) {
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = null;
          get().connect();
        }, 1200);
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  },

  sendMessage: (msg) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(msg));
    }
  },
  connectToPcHost: (rawHost) => {
    const normalized = normalizeWsUrl(rawHost);
    if (!normalized) return;
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (socket) {
      try {
        socket.onclose = null;
        socket.close();
      } catch {
        // ignore
      }
      socket = null;
    }
    const nextHistory = [
      normalized,
      ...get().recentPcUrls.filter((u) => u !== normalized)
    ].slice(0, 5);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(PC_WS_URL_KEY, normalized);
        window.localStorage.setItem(RECENT_PC_URLS_KEY, JSON.stringify(nextHistory));
      } catch {
        // ignore
      }
    }
    set({
      pcWsUrl: normalized,
      recentPcUrls: nextHistory,
      connected: false,
      errorMessage: null
    });
    get().connect();
  },
  setMobileConnectModalOpen: (mobileConnectModalOpen) => set({ mobileConnectModalOpen }),
  setUiModeOverride: (uiModeOverride) => set({ uiModeOverride }),
  startPcCloudAuth: (relayUrl, deviceName) => {
    get().sendMessage({ type: "CLOUD_AUTH_START", relayUrl, deviceName });
  },
  pollPcCloudAuth: (sessionId) => {
    get().sendMessage({ type: "CLOUD_AUTH_POLL", sessionId });
  },
  logoutPcCloudAuth: () => {
    get().sendMessage({ type: "CLOUD_AUTH_LOGOUT" });
  },
  selectMobileCloudPc: (pcId) => {
    set({ mobileTargetPcId: pcId });
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: "RELAY_SELECT_PC", pcId }));
    }
  },
  startMobileGoogleAuth: async (relayUrl, deviceName) => {
    const baseUrl = (relayUrl?.trim() || DEFAULT_ORACLE_RELAY_URL).replace(/\/$/, "");
    if (mobileAuthPollTimer !== null) {
      window.clearInterval(mobileAuthPollTimer);
      mobileAuthPollTimer = null;
    }
    try {
      const res = await fetch(`${baseUrl}/api/auth/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "mobile",
          name: deviceName?.trim() || "FrameGate Mobile"
        })
      });
      const data = (await res.json()) as {
        ok?: boolean;
        sessionId?: string;
        verificationUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.sessionId || !data.verificationUrl) {
        set({ errorMessage: data.error || "오라클 Google 로그인 시작에 실패했어요." });
        return null;
      }

      const sessionId = data.sessionId;
      set({
        mobileCloudPending: {
          relayUrl: baseUrl,
          sessionId,
          verificationUrl: data.verificationUrl
        },
        errorMessage: null
      });

      let tries = 0;
      mobileAuthPollTimer = window.setInterval(async () => {
        tries += 1;
        if (tries > 150) {
          if (mobileAuthPollTimer !== null) {
            window.clearInterval(mobileAuthPollTimer);
            mobileAuthPollTimer = null;
          }
          set({ mobileCloudPending: null });
          return;
        }
        try {
          const pollRes = await fetch(`${baseUrl}/api/auth/poll`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId })
          });
          const pollData = (await pollRes.json()) as {
            ok?: boolean;
            pending?: boolean;
            relayToken?: string;
            account?: { id: string; email: string; name: string };
            device?: { id: string; name: string };
            pcs?: MobileCloudPcInfo[];
          };
          if (pollRes.status === 202 || pollData.pending) return;
          if (pollRes.ok && pollData.ok && pollData.relayToken && pollData.account && pollData.device) {
            if (mobileAuthPollTimer !== null) {
              window.clearInterval(mobileAuthPollTimer);
              mobileAuthPollTimer = null;
            }
            const savedAuth: MobileCloudAuthState = {
              relayUrl: baseUrl,
              relayToken: pollData.relayToken,
              account: pollData.account,
              device: pollData.device
            };
            try {
              window.localStorage.setItem(MOBILE_CLOUD_AUTH_KEY, JSON.stringify(savedAuth));
            } catch {
              // ignore storage errors
            }
            const nextWsUrl = buildCloudWsUrl(baseUrl, pollData.relayToken);
            set({
              mobileCloudAuth: savedAuth,
              mobileCloudPending: null,
              mobileCloudPcs: pollData.pcs ?? [],
              errorMessage: null
            });
            get().connectToPcHost(nextWsUrl);
          }
        } catch {
          // ignore transient poll error
        }
      }, 2200);

      return data.verificationUrl;
    } catch (err) {
      set({
        errorMessage:
          err instanceof Error
            ? `오라클 릴레이 접속 실패: ${err.message}`
            : "오라클 릴레이 접속에 실패했어요."
      });
      return null;
    }
  },
  logoutMobileGoogleAuth: async () => {
    if (mobileAuthPollTimer !== null) {
      window.clearInterval(mobileAuthPollTimer);
      mobileAuthPollTimer = null;
    }
    const auth = get().mobileCloudAuth;
    if (auth) {
      try {
        await fetch(`${auth.relayUrl.replace(/\/$/, "")}/api/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${auth.relayToken}` }
        });
      } catch {
        // ignore
      }
    }
    try {
      window.localStorage.removeItem(MOBILE_CLOUD_AUTH_KEY);
    } catch {
      // ignore
    }
    if (socket) {
      try {
        socket.onclose = null;
        socket.close();
      } catch {
        // ignore
      }
      socket = null;
    }
    set({
      mobileCloudAuth: null,
      mobileCloudPending: null,
      mobileCloudPcs: [],
      mobileTargetPcId: null,
      pcWsUrl: "",
      connected: false,
      doc: null
    });
  },

  setSelectedNodeId: (id) => {
    set({ selectedNodeId: id });
    sendOrQueuePrefs({ selectedNodeId: id });
    if (id && get().agentConfig && !get().nodeSuggestions[id]) {
      get().requestNodeSuggestions(id, false);
    }
  },
  setFlowNavigateMode: (enabled) => {
    set({ flowNavigateMode: enabled });
    sendOrQueuePrefs({ flowNavigateMode: enabled });
  },
  toggleFlowWalkthrough: (open) => {
    const next = open ?? !get().flowWalkthroughOpen;
    const doc = get().doc;
    if (next && doc) {
      const curPage =
        doc.pages.find((p) => p.id === doc.activePageId) ?? doc.pages[0];
      const rootId = curPage?.rootNodeIds[0];
      const seedTrail: FlowStepEntry[] = curPage && rootId
        ? [
            {
              id: `step-${curPage.id}-${Date.now().toString(36)}`,
              pageId: curPage.id,
              nodeId: rootId,
              label: curPage.name
            }
          ]
        : [];
      set({
        flowWalkthroughOpen: true,
        flowNavigateMode: true,
        flowInteractionMode: "play",
        flowStepTrail: seedTrail,
        protoActiveModalId: null,
        protoFilterKeyword: ""
      });
      if (rootId && curPage) {
        get().focusWireframeNode(rootId, curPage.id);
      }
      get().showToast("흐름 따라가기 모드: 버튼을 눌러 화면을 체험하고 마음에 안 드는 파트를 바로 수정하세요.");
    } else {
      set({
        flowWalkthroughOpen: false,
        protoActiveModalId: null
      });
    }
  },
  setFlowInteractionMode: (flowInteractionMode) => set({ flowInteractionMode }),
  setInspectorOpenSection: (inspectorOpenSection) => set({ inspectorOpenSection }),
  openActionConfigForNode: (nodeId) => {
    set({
      selectedNodeId: nodeId,
      inspectorOpen: true,
      inspectorOpenSection: "action"
    });
    sendOrQueuePrefs({ selectedNodeId: nodeId, inspectorOpen: true });
    if (get().agentConfig && !get().nodeSuggestions[nodeId]) {
      get().requestNodeSuggestions(nodeId, false);
    }
  },
  setProtoInputValue: (nodeId, val) => {
    set((s) => ({
      protoInputValues: { ...s.protoInputValues, [nodeId]: val }
    }));
  },
  clearProtoFilter: () => set({ protoFilterKeyword: "" }),
  jumpToFlowStep: (stepIndex) => {
    const step = get().flowStepTrail[stepIndex];
    if (!step) return;
    set((s) => ({
      flowStepTrail: s.flowStepTrail.slice(0, stepIndex + 1),
      protoActiveModalId: step.isModal ? step.nodeId : null
    }));
    get().focusWireframeNode(step.nodeId, step.pageId);
  },
  testNodeBackendAction: async (nodeId) => {
    const doc = get().doc;
    const node = doc?.nodes[nodeId];
    const binding = node?.actionBinding;
    if (!node || !binding) return;

    const method = binding.backend?.method ?? "POST";
    const endpoint = binding.backend?.endpoint?.trim() || "/api/items";
    const inputs = get().protoInputValues;
    const rawTpl = binding.backend?.payloadTemplate?.trim() ?? "";

    let parsedPayload: unknown = {
      nodeId: node.id,
      actionId: binding.actionId,
      inputs
    };
    if (rawTpl) {
      const firstInputVal = Object.values(inputs)[0] ?? "";
      const interpolated = rawTpl.replace(/\{\{\s*([a-zA-Z0-9_-]+)\s*\}\}/g, (_, k: string) =>
        k === "searchQuery" ? firstInputVal : inputs[k] ?? ""
      );
      try {
        parsedPayload = JSON.parse(interpolated);
      } catch {
        parsedPayload = { raw: interpolated, inputs };
      }
    }

    set({
      lastApiExecution: {
        nodeId: node.id,
        nodeName: node.textContent || node.name,
        method,
        endpoint,
        status: "running",
        summary: `${method} ${endpoint} 요청 중...`,
        executedAt: new Date().toISOString()
      }
    });

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: method === "GET" || method === "DELETE" ? undefined : JSON.stringify(parsedPayload),
        signal: controller.signal
      });
      window.clearTimeout(timer);
      const ct = res.headers.get("content-type") ?? "";
      const bodyText = await res.text();
      const isViteHtmlFallback =
        endpoint.startsWith("/") && ct.includes("text/html") && bodyText.includes("<title>");

      if (isViteHtmlFallback) {
        const simMsg = `로컬 백엔드 미구동 → 시뮬레이션 완료 (${method} ${endpoint})`;
        set({
          lastApiExecution: {
            nodeId: node.id,
            nodeName: node.textContent || node.name,
            method,
            endpoint,
            status: "simulated",
            httpStatus: 200,
            summary: simMsg,
            responsePreview: JSON.stringify({ ok: true, simulated: true, sent: parsedPayload }),
            executedAt: new Date().toISOString()
          }
        });
        get().showToast(simMsg);
        return;
      }

      if (!res.ok) {
        const errMsg = `API 응답 오류: HTTP ${res.status} (${method} ${endpoint})`;
        set({
          lastApiExecution: {
            nodeId: node.id,
            nodeName: node.textContent || node.name,
            method,
            endpoint,
            status: "error",
            httpStatus: res.status,
            summary: errMsg,
            responsePreview: bodyText.slice(0, 220),
            executedAt: new Date().toISOString()
          }
        });
        get().showToast(errMsg);
        return;
      }

      const okMsg = `실제 백엔드 연결 성공: ${method} ${endpoint} → ${res.status}`;
      set({
        lastApiExecution: {
          nodeId: node.id,
          nodeName: node.textContent || node.name,
          method,
          endpoint,
          status: "ok",
          httpStatus: res.status,
          summary: okMsg,
          responsePreview: bodyText.slice(0, 260),
          executedAt: new Date().toISOString()
        }
      });
      get().showToast(okMsg);
    } catch {
      window.clearTimeout(timer);
      const simMsg = `백엔드 서버 미연결 → 시뮬레이션 응답 (${method} ${endpoint})`;
      set({
        lastApiExecution: {
          nodeId: node.id,
          nodeName: node.textContent || node.name,
          method,
          endpoint,
          status: "simulated",
          httpStatus: 200,
          summary: simMsg,
          responsePreview: JSON.stringify({ ok: true, simulated: true, sent: parsedPayload }),
          executedAt: new Date().toISOString()
        }
      });
      get().showToast(simMsg);
    }
  },
  executeNodeInteraction: async (nodeId) => {
    const doc = get().doc;
    const node = doc?.nodes[nodeId];
    if (!doc || !node || !node.actionBinding) return;

    const binding = node.actionBinding;
    const btnLabel = (node.textContent || node.name || "").trim();

    if (binding.behavior === "API_REQUEST" || binding.backend?.enabled) {
      await get().testNodeBackendAction(nodeId);
    }

    if (binding.behavior === "NAVIGATE_PAGE") {
      const targetPageId =
        binding.targetPageId ??
        findNodeRootPageId(doc, binding.targetNodeId) ??
        doc.activePageId;
      const targetPage = doc.pages.find((p) => p.id === targetPageId);
      set((s) => ({
        protoActiveModalId: null,
        flowStepTrail: [
          ...s.flowStepTrail.slice(-7),
          {
            id: `step-${Date.now().toString(36)}`,
            pageId: targetPageId,
            nodeId: binding.targetNodeId,
            label: targetPage?.name ?? binding.targetNodeId,
            viaButtonLabel: btnLabel
          }
        ]
      }));
      get().focusWireframeNode(binding.targetNodeId, targetPageId, binding.transitionPreset);
      if (!binding.backend?.enabled) {
        get().showToast(binding.feedbackText || `${targetPage?.name ?? "화면"}으로 이동했어요.`);
      }
      return;
    }

    if (binding.behavior === "OPEN_MODAL") {
      const modalNode = doc.nodes[binding.targetNodeId];
      const modalPageId = findNodeRootPageId(doc, binding.targetNodeId) ?? doc.activePageId;
      set((s) => ({
        protoActiveModalId: binding.targetNodeId,
        flowStepTrail: [
          ...s.flowStepTrail.slice(-7),
          {
            id: `step-${Date.now().toString(36)}`,
            pageId: modalPageId,
            nodeId: binding.targetNodeId,
            label: `${modalNode?.name ?? "모달"} (MODAL)`,
            viaButtonLabel: btnLabel,
            isModal: true
          }
        ]
      }));
      get().focusWireframeNode(binding.targetNodeId, modalPageId, "MODAL_POP");
      if (!binding.backend?.enabled) {
        get().showToast(binding.feedbackText || "모달을 열었어요.");
      }
      return;
    }

    if (binding.behavior === "CLOSE_MODAL") {
      const trail = get().flowStepTrail;
      const prevNonModal = [...trail].reverse().find((t) => !t.isModal);
      const returnPageId = prevNonModal?.pageId ?? doc.activePageId;
      const returnPage = doc.pages.find((p) => p.id === returnPageId) ?? doc.pages[0];
      const returnRoot = prevNonModal?.nodeId ?? returnPage?.rootNodeIds[0];
      set({ protoActiveModalId: null });
      if (returnRoot && returnPage) {
        get().focusWireframeNode(returnRoot, returnPage.id, "DISSOLVE");
      }
      get().showToast(binding.feedbackText || "모달을 닫고 이전 화면으로 돌아왔어요.");
      return;
    }

    if (binding.behavior === "FILTER_DATA") {
      const firstToken = btnLabel.split(/[\s·,/]+/)[0]?.replace(/만|보기/g, "").trim().toLowerCase() ?? "";
      const nextKw = get().protoFilterKeyword === firstToken ? "" : firstToken;
      set({ protoFilterKeyword: nextKw });
      get().showToast(nextKw ? `필터 적용: '${nextKw}'` : "필터 해제 (전체 보기)");
      return;
    }

    if (binding.behavior === "SWITCH_TAB") {
      set({ protoActiveTab: binding.targetNodeId });
      get().showToast(binding.feedbackText || `'${btnLabel}' 탭으로 전환했어요.`);
      return;
    }

    if (binding.behavior === "MUTATE_ITEM") {
      const modalActive = get().protoActiveModalId;
      if (modalActive) {
        const trail = get().flowStepTrail;
        const prevNonModal = [...trail].reverse().find((t) => !t.isModal);
        const returnPage = doc.pages.find((p) => p.id === (prevNonModal?.pageId ?? doc.activePageId)) ?? doc.pages[0];
        const returnRoot = prevNonModal?.nodeId ?? returnPage?.rootNodeIds[0];
        set({ protoActiveModalId: null });
        if (returnRoot && returnPage) {
          get().focusWireframeNode(returnRoot, returnPage.id, "SMART_ANIMATE");
        }
      }
      if (!binding.backend?.enabled) {
        get().showToast(binding.feedbackText || `'${btnLabel}' 작업을 반영했어요.`);
      }
      return;
    }

    if (binding.behavior !== "API_REQUEST" && !binding.backend?.enabled) {
      get().showToast(binding.feedbackText || `'${btnLabel}' 실행 완료`);
    }
  },
  setExportModalOpen: (open) => set({ exportModalOpen: open }),
  setMotionModalOpen: (open) => set({ motionModalOpen: open }),
  setAgentPickerOpen: (open) => set({ agentPickerOpen: open }),
  setChatDrawerOpen: (chatDrawerOpen) => {
    set({ chatDrawerOpen });
    sendOrQueuePrefs({ chatDrawerOpen });
  },
  toggleChatDrawerOpen: () => {
    const next = !get().chatDrawerOpen;
    set({ chatDrawerOpen: next });
    sendOrQueuePrefs({ chatDrawerOpen: next });
  },
  setViewportPreset: (viewportPreset) => {
    set({ viewportPreset });
    sendOrQueuePrefs({ viewportPreset });
  },
  toggleLayersOpen: () => {
    const next = !get().layersOpen;
    const patch: Partial<StudioPrefs> = { layersOpen: next };
    if (next && get().blocksOpen) {
      patch.blocksOpen = false;
      set({ layersOpen: next, blocksOpen: false });
    } else {
      set({ layersOpen: next });
    }
    sendOrQueuePrefs(patch);
  },
  toggleMoodboardOpen: () => {
    const next = !get().moodboardOpen;
    const patch: Partial<StudioPrefs> = { moodboardOpen: next };
    const isNarrowRight = typeof window !== "undefined" && window.innerWidth < 1760;
    const isNarrowLeft = typeof window !== "undefined" && window.innerWidth < 1560;
    if (next && isNarrowRight && get().inspectorOpen) {
      patch.inspectorOpen = false;
    }
    if (next && isNarrowLeft && get().blocksOpen) {
      patch.blocksOpen = false;
    }
    set({
      moodboardOpen: next,
      ...(patch.inspectorOpen === false ? { inspectorOpen: false } : {}),
      ...(patch.blocksOpen === false ? { blocksOpen: false } : {})
    });
    sendOrQueuePrefs(patch);
  },
  toggleInspectorOpen: () => {
    const next = !get().inspectorOpen;
    const patch: Partial<StudioPrefs> = { inspectorOpen: next };
    const isNarrowRight = typeof window !== "undefined" && window.innerWidth < 1760;
    if (next && isNarrowRight && get().moodboardOpen) {
      patch.moodboardOpen = false;
    }
    set({
      inspectorOpen: next,
      ...(patch.moodboardOpen === false ? { moodboardOpen: false } : {})
    });
    sendOrQueuePrefs(patch);
  },
  toggleBlocksOpen: () => {
    const next = !get().blocksOpen;
    const patch: Partial<StudioPrefs> = { blocksOpen: next };
    const isNarrow = typeof window !== "undefined" && window.innerWidth < 1560;
    if (next && get().layersOpen) {
      patch.layersOpen = false;
    }
    if (next && isNarrow && get().moodboardOpen) {
      patch.moodboardOpen = false;
    }
    set({
      blocksOpen: next,
      ...(patch.layersOpen === false ? { layersOpen: false } : {}),
      ...(patch.moodboardOpen === false ? { moodboardOpen: false } : {})
    });
    sendOrQueuePrefs(patch);
  },
  setDraggingBlockId: (draggingBlockId) => set({ draggingBlockId }),
  setDropTargetNodeId: (dropTargetNodeId) => set({ dropTargetNodeId }),
  setPendingBlockPromptNodeId: (pendingBlockPromptNodeId) => set({ pendingBlockPromptNodeId }),
  setBlockInstructionDraft: (blockInstructionDraft) => set({ blockInstructionDraft }),
  hydrateBlockWithDescription: (nodeId, description) => {
    const trimmed = description.trim();
    if (!trimmed) return;
    set({ pendingBlockPromptNodeId: null });
    get().submitAiRequest(nodeId, get().doc?.activePageId ?? "page-dashboard", trimmed, true);
  },
  insertDesignBlock: (blockId, targetNodeId, targetPageId, dropPosition, instruction) => {
    const effectiveInstruction = (instruction ?? get().blockInstructionDraft).trim();
    set({
      draggingBlockId: null,
      dropTargetNodeId: null,
      ...(effectiveInstruction ? { blockInstructionDraft: "" } : {})
    });
    get().sendMessage({
      type: "INSERT_DESIGN_BLOCK",
      blockId,
      targetNodeId,
      targetPageId: targetPageId ?? get().doc?.activePageId,
      dropPosition,
      ...(effectiveInstruction ? { instruction: effectiveInstruction } : {})
    });
  },
  setZoom: (zoom) => {
    const next = Math.min(3, Math.max(0.15, Number(zoom.toFixed(3))));
    set({ zoom: next });
    sendOrQueuePrefs({ zoom: next }, true);
  },
  setPan: (pan) => {
    set({ pan });
    sendOrQueuePrefs({ pan }, true);
  },
  clearError: () => set({ errorMessage: null }),

  showToast: (msg) => {
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    set({ toastMessage: msg });
    toastTimer = window.setTimeout(() => {
      toastTimer = null;
      set({ toastMessage: null });
    }, 2800);
  },

  replayMotion: () => {
    set((s) => ({ motionReplayKey: s.motionReplayKey + 1 }));
    get().showToast("씬 그래프 모션을 처음부터 다시 재생했어요.");
  },

  focusWireframeNode: (nodeId, explicitPageId, transitionPreset) => {
    const doc = get().doc;
    if (!doc) return;

    let targetRoot = doc.nodes[nodeId];
    while (targetRoot && targetRoot.parentId && doc.nodes[targetRoot.parentId]) {
      targetRoot = doc.nodes[targetRoot.parentId];
    }
    if (!targetRoot) return;

    const targetPageId =
      explicitPageId ?? findNodeRootPageId(doc, targetRoot.id) ?? doc.activePageId;
    const prevPageId = doc.activePageId;

    const nextHistory =
      prevPageId && prevPageId !== targetPageId
        ? [...get().pageHistory.slice(-12), prevPageId]
        : get().pageHistory;

    const moodboardOffset = 44;
    const isModal = targetRoot.type === "MODAL";
    const targetZoom = isModal
      ? 0.78
      : targetRoot.size.width >= 1100
        ? get().flowWalkthroughOpen
          ? 0.62
          : 0.56
        : targetRoot.size.width > 900
          ? 0.68
          : 0.82;
    const targetPanX = moodboardOffset - targetRoot.position.x * targetZoom;
    const targetPanY =
      (get().flowWalkthroughOpen ? 132 : 76) - targetRoot.position.y * targetZoom;

    const targetPan = { x: targetPanX, y: targetPanY };
    set((s) => ({
      selectedNodeId: targetRoot.id,
      zoom: targetZoom,
      pan: targetPan,
      pageHistory: nextHistory,
      motionReplayKey: s.motionReplayKey + 1,
      lastTransitionPreset: transitionPreset ?? "SMART_ANIMATE"
    }));
    sendOrQueuePrefs({
      selectedNodeId: targetRoot.id,
      zoom: targetZoom,
      pan: targetPan,
      pageHistory: nextHistory
    });

    if (get().agentConfig && !get().nodeSuggestions[targetRoot.id]) {
      get().requestNodeSuggestions(targetRoot.id, false);
    }

    if (targetPageId && targetPageId !== doc.activePageId) {
      get().sendMessage({ type: "SET_ACTIVE_PAGE", pageId: targetPageId });
    }
  },

  fitGraphOverview: () => {
    const cam = computeOverviewCamera(get().doc, get().moodboardOpen);
    set(cam);
    sendOrQueuePrefs(cam);
  },

  autoArrangeGraph: () => {
    const cam = computeOverviewCamera(get().doc, get().moodboardOpen);
    get().sendMessage({ type: "AUTO_ARRANGE_GRAPH" });
    set(cam);
    sendOrQueuePrefs(cam);
    get().showToast("버튼과 페이지 연결 기준으로 그래프를 깔끔하게 정렬했어요.");
  },

  goBackPage: () => {
    const doc = get().doc;
    const history = get().pageHistory;
    if (!doc || history.length === 0) return;

    const prevPageId = history[history.length - 1];
    const prevPage = doc.pages.find((p) => p.id === prevPageId);
    const rootId = prevPage?.rootNodeIds[0];
    const nextHistory = history.slice(0, -1);

    set({ pageHistory: nextHistory });
    if (rootId) {
      const targetRoot = doc.nodes[rootId];
      if (targetRoot) {
        const moodboardOffset = 44;
        const targetZoom = targetRoot.size.width > 900 ? 0.68 : 0.78;
        const nextPan = {
          x: moodboardOffset - targetRoot.position.x * targetZoom,
          y: 56 - targetRoot.position.y * targetZoom
        };
        set({
          selectedNodeId: targetRoot.id,
          zoom: targetZoom,
          pan: nextPan
        });
        sendOrQueuePrefs({
          selectedNodeId: targetRoot.id,
          zoom: targetZoom,
          pan: nextPan,
          pageHistory: nextHistory
        });
      }
    } else {
      sendOrQueuePrefs({ pageHistory: nextHistory });
    }
    get().sendMessage({ type: "SET_ACTIVE_PAGE", pageId: prevPageId });
  },

  undo: () => {
    get().sendMessage({ type: "UNDO_DOC" });
  },

  redo: () => {
    get().sendMessage({ type: "REDO_DOC" });
  },

  resetTemplate: (templateId) => {
    get().sendMessage({ type: "RESET_TO_TEMPLATE", templateId });
    const pan = { x: 44, y: 44 };
    set({
      pageHistory: [],
      nodeSuggestions: {},
      chatMentions: [],
      chatDraft: "",
      inspectorDraft: "",
      zoom: 0.48,
      pan
    });
    sendOrQueuePrefs({
      pageHistory: [],
      chatMentions: [],
      chatDraft: "",
      inspectorDraft: "",
      zoom: 0.48,
      pan
    });
    get().showToast(`프로젝트 템플릿(${templateId})으로 새 시작을 열었어요.`);
  },

  selectAgent: (agentId, customModel) => {
    get().sendMessage({ type: "SELECT_AGENT", agentId, customModel });
    const found = get().availableAgents.find((a) => a.id === agentId);
    get().showToast(`AI 에이전트 '${found?.name ?? agentId}'가 선택되었습니다.`);
  },

  generateAiReferences: (prompt, count = 2) => {
    get().sendMessage({ type: "GENERATE_AI_REFERENCES", prompt, count });
  },

  requestNodeSuggestions: (nodeId, forceRefresh = false) => {
    set({ loadingSuggestionsFor: nodeId });
    get().sendMessage({
      type: "REQUEST_NODE_SUGGESTIONS",
      nodeId,
      forceRefresh
    });
  },

  tagNodeInChat: (nodeId) => {
    const doc = get().doc;
    const node = doc?.nodes[nodeId];
    if (!node) return;
    const rawLabel = (node.textContent || node.placeholder || node.name || node.id).trim();
    const existing = get().chatMentions;
    const alreadyTagged = existing.some((m) => m.nodeId === nodeId);
    const nextMentions = alreadyTagged
      ? existing
      : [...existing, { nodeId, label: rawLabel, nodeType: node.type }];

    set({
      selectedNodeId: nodeId,
      chatDrawerOpen: true,
      chatMentions: nextMentions
    });
    sendOrQueuePrefs({
      selectedNodeId: nodeId,
      chatDrawerOpen: true,
      chatMentions: nextMentions
    });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("fg-focus-studio-chat"));
    }
  },

  removeChatMention: (nodeId) => {
    const nextMentions = get().chatMentions.filter((m) => m.nodeId !== nodeId);
    set({ chatMentions: nextMentions });
    sendOrQueuePrefs({ chatMentions: nextMentions });
  },

  setChatDraft: (chatDraft) => {
    set({ chatDraft });
    sendOrQueuePrefs({ chatDraft }, true);
  },

  setInspectorDraft: (inspectorDraft) => {
    set({ inspectorDraft });
    sendOrQueuePrefs({ inspectorDraft }, true);
  },

  setExportStyleFormat: (exportStyleFormat) => {
    set({ exportStyleFormat });
    sendOrQueuePrefs({ exportStyleFormat });
  },

  setRightLinksExpanded: (rightLinksExpanded) => {
    set({ rightLinksExpanded });
    sendOrQueuePrefs({ rightLinksExpanded });
  },

  setLayersTreeExpanded: (layersTreeExpanded) => {
    set({ layersTreeExpanded });
    sendOrQueuePrefs({ layersTreeExpanded });
  },

  sendStudioChat: (message, targetNodeIds) => {
    const trimmed = message.trim();
    if (!trimmed) return;
    const resolvedIds =
      targetNodeIds && targetNodeIds.length > 0
        ? targetNodeIds
        : get().chatMentions.map((m) => m.nodeId);
    set({
      chatMentions: [],
      chatDraft: "",
      chatProgress: {
        status: "generating",
        stage: resolvedIds.length > 0 ? "editing" : "planning",
        message:
          resolvedIds.length > 0
            ? "태그된 컴포넌트에 요청하신 수정 사항을 적용하는 중..."
            : "기획을 분석해 와이어프레임과 흐름 그래프를 생성하는 중..."
      }
    });
    sendOrQueuePrefs({ chatMentions: [], chatDraft: "" });
    get().sendMessage({
      type: "SEND_STUDIO_CHAT",
      message: trimmed,
      targetNodeIds: resolvedIds.length > 0 ? resolvedIds : undefined
    });
  },

  applyDesignSkin: (stylePrompt) => {
    set({
      chatProgress: {
        status: "generating",
        stage: "styling",
        message: "와이어프레임에 어울리는 AI 레퍼런스 테마를 적용하는 중..."
      }
    });
    get().sendMessage({ type: "APPLY_DESIGN_SKIN", stylePrompt });
  },

  startNewChatProject: () => {
    set({
      pageHistory: [],
      nodeSuggestions: {},
      chatDrawerOpen: false,
      chatMentions: [],
      chatDraft: "",
      inspectorDraft: "",
      chatProgress: { status: "idle", stage: "", message: "" }
    });
    sendOrQueuePrefs({
      selectedNodeId: null,
      pageHistory: [],
      chatDrawerOpen: false,
      chatMentions: [],
      chatDraft: "",
      inspectorDraft: ""
    });
    get().sendMessage({ type: "START_NEW_CHAT_PROJECT" });
  },

  updateFlowchart: (flowchart) => {
    set((state) => ({
      doc: state.doc
        ? {
            ...state.doc,
            flowchart
          }
        : state.doc
    }));
    get().sendMessage({ type: "UPDATE_FLOWCHART", flowchart });
  },

  buildWireframeFromFlowchart: () => {
    set({
      chatProgress: {
        status: "generating",
        stage: "wireframe",
        message: "확정된 흐름도로 전 페이지 와이어프레임을 생성하고 있습니다..."
      }
    });
    get().sendMessage({ type: "BUILD_WIREFRAME_FROM_FLOWCHART" });
  },

  setWorkspaceStage: (stage) => {
    get().sendMessage({ type: "SET_WORKSPACE_STAGE", stage });
  },

  applyThemeMode: (modeId) => {
    get().sendMessage({ type: "APPLY_THEME_MODE", modeId });
  },

  toggleNodeLock: (nodeId, locked) => {
    get().sendMessage({ type: "TOGGLE_NODE_LOCK", nodeId, locked });
  },

  updateNodeMotion: (nodeId, motion) => {
    get().sendMessage({ type: "UPDATE_NODE_MOTION", nodeId, motion });
  },

  applyAiMotionPrompt: (nodeId, prompt) => {
    get().sendMessage({ type: "APPLY_AI_MOTION_PROMPT", nodeId, prompt });
  },

  setPreviewState: (previewState) => {
    get().sendMessage({ type: "SET_PREVIEW_STATE", previewState });
  },

  setActivePage: (pageId) => {
    const doc = get().doc;
    const targetPage = doc?.pages.find((p) => p.id === pageId);
    const rootId = targetPage?.rootNodeIds[0];
    if (rootId) {
      get().focusWireframeNode(rootId, pageId);
    } else {
      get().sendMessage({ type: "SET_ACTIVE_PAGE", pageId });
    }
  },

  extractUrlReference: (url, title) => {
    get().sendMessage({ type: "EXTRACT_URL_REFERENCE", url, title });
  },

  submitAiRequest: (targetNodeId, pageId, prompt, autoRun = false) => {
    get().sendMessage({
      type: "SUBMIT_AI_REQUEST",
      targetNodeId,
      pageId,
      prompt,
      autoRun
    });
    if (!autoRun) {
      get().showToast("AI 수정 요청을 대기열에 등록하고 지시문을 복사했어요.");
    }
  },

  runAiRequestNow: (requestId) => {
    get().sendMessage({ type: "RUN_AI_REQUEST_NOW", requestId });
  },

  resolveAiRequest: (requestId) => {
    get().sendMessage({ type: "RESOLVE_AI_REQUEST", requestId });
  },

  setAutoHarmonize: (enabled) => {
    set({ autoHarmonize: enabled });
    sendOrQueuePrefs({ autoHarmonize: enabled });
  },

  setDraggingNodeId: (draggingNodeId) => {
    set({
      draggingNodeId,
      ...(draggingNodeId ? {} : { nodeDropTargetId: null, nodeDropPlacement: "inside" })
    });
  },

  setNodeDropTargetId: (nodeDropTargetId, nodeDropPlacement = "inside") => {
    set({ nodeDropTargetId, nodeDropPlacement });
  },

  setContextMenu: (contextMenu) => {
    set({ contextMenu });
  },

  moveRootNode: (nodeId, position, commit = true) => {
    const cur = get().doc;
    if (cur && cur.nodes[nodeId]) {
      const nextNodes = {
        ...cur.nodes,
        [nodeId]: { ...cur.nodes[nodeId], position }
      };
      set({ doc: { ...cur, nodes: nextNodes } });
    }
    if (commit) {
      get().sendMessage({ type: "MOVE_ROOT_NODE", nodeId, position });
    }
  },

  reorderOrReparentNode: (nodeId, targetParentId, insertIndex) => {
    set({ draggingNodeId: null, nodeDropTargetId: null });
    get().sendMessage({
      type: "REORDER_OR_REPARENT_NODE",
      nodeId,
      targetParentId,
      insertIndex,
      autoHarmonize: get().autoHarmonize
    });
  },

  resizeNode: (nodeId, size) => {
    get().sendMessage({
      type: "RESIZE_NODE",
      nodeId,
      size,
      autoHarmonize: get().autoHarmonize
    });
  },

  updateNodeProperties: (nodeId, patch, autoHarmonize) => {
    get().sendMessage({
      type: "UPDATE_NODE_PROPERTIES",
      nodeId,
      patch,
      autoHarmonize: autoHarmonize ?? get().autoHarmonize
    });
  },

  duplicateNode: (nodeId) => {
    get().sendMessage({ type: "DUPLICATE_NODE", nodeId });
  },

  deleteNode: (nodeId) => {
    get().sendMessage({ type: "DELETE_NODE", nodeId });
  },

  nudgeNode: (nodeId, dx, dy) => {
    get().sendMessage({ type: "NUDGE_NODE", nodeId, dx, dy });
  },

  harmonizeAroundNode: (nodeId) => {
    get().sendMessage({ type: "HARMONIZE_AROUND_NODE", nodeId });
  }
}));

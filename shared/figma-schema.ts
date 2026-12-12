export type NodeType = "FRAME" | "TEXT" | "BUTTON" | "INPUT" | "BADGE" | "MODAL";

export type SizeMode = "FIXED" | "FILL" | "HUG";

export type AlignMain = "START" | "CENTER" | "END" | "SPACE_BETWEEN";

export type AlignCross = "START" | "CENTER" | "END" | "STRETCH";

export type PreviewState = "normal" | "empty" | "loading" | "error";

export type ActionTrigger = "onClick" | "onChange" | "onSubmit";

export type ActionBehavior =
  | "NAVIGATE_PAGE"
  | "OPEN_MODAL"
  | "CLOSE_MODAL"
  | "FILTER_DATA"
  | "SWITCH_TAB"
  | "MUTATE_ITEM"
  | "API_REQUEST"
  | "SHOW_TOAST";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface BackendActionConfig {
  enabled: boolean;
  method: HttpMethod;
  endpoint: string;
  handlerName?: string;
  payloadTemplate?: string;
  responseTargetState?: "toast" | "createdItems" | "navigateOnSuccess" | "none";
  authRequired?: boolean;
  headersJson?: string;
}

export type MotionPreset =
  | "NONE"
  | "FADE_UP"
  | "FADE_DOWN"
  | "SCALE_POP"
  | "SLIDE_LEFT"
  | "SLIDE_RIGHT"
  | "SPRING_BOUNCE"
  | "PULSE_GLOW"
  | "FLOAT_BOB"
  | "SHAKE_WIGGLE"
  | "FLIP_IN"
  | "STAGGER_CHILDREN";

export type MotionTrigger =
  | "ON_MOUNT"
  | "ON_HOVER"
  | "ON_PRESS"
  | "ON_PAGE_ENTER"
  | "LOOP_AMBIENT";

export type TransitionPreset =
  | "INSTANT"
  | "DISSOLVE"
  | "SLIDE_OVER"
  | "SMART_ANIMATE"
  | "MODAL_POP";

export const DEFAULT_MOTION_TOKENS = {
  "motion.duration.fast": 160,
  "motion.duration.normal": 280,
  "motion.duration.slow": 480,
  "motion.easing.standard": "cubic-bezier(0.22, 1, 0.36, 1)",
  "motion.easing.spring": "cubic-bezier(0.34, 1.56, 0.64, 1)"
} as const;

export const STANDARD_TOKEN_KEYS = [
  "color.bg.canvas",
  "color.bg.surface",
  "color.border",
  "color.brand.primary",
  "color.text.primary",
  "color.text.secondary",
  "color.text.onBrand",
  "color.danger",
  "font.family.sans",
  "font.size.title",
  "font.size.heading",
  "font.size.body",
  "font.size.caption",
  "space.padding.card",
  "space.padding.buttonX",
  "space.padding.buttonY",
  "space.gap.md",
  "space.gap.sm",
  "space.none",
  "radius.card",
  "radius.button",
  "radius.badge",
  "radius.none"
] as const;

export type StandardTokenKey = (typeof STANDARD_TOKEN_KEYS)[number];

export type TokenMap = Record<string, string | number>;

export type DesignStyleLanguage =
  | "glassmorphism"
  | "material"
  | "neobrutalism"
  | "minimal"
  | "soft_bento";

export interface ThemeMode {
  modeId: string;
  name: string;
  sourceReferenceId?: string;
  isDark: boolean;
  styleLanguage?: DesignStyleLanguage;
  tokens: TokenMap;
}

export interface ReferenceCard {
  id: string;
  title: string;
  url: string;
  themeModeId: string;
  summary: string;
  layoutPattern: "SIDEBAR_DASHBOARD" | "TOP_KPI_GRID" | "MINIMAL_WORKSPACE";
  swatches: string[];
  metrics: {
    paddingCard: number;
    gapMd: number;
    radiusCard: number;
    fontBody: number;
  };
  extractedAt: string;
}

export interface NodeSize {
  width: number;
  height: number;
  widthMode: SizeMode;
  heightMode: SizeMode;
}

export interface AutoLayoutConfig {
  enabled: boolean;
  direction: "HORIZONTAL" | "VERTICAL";
  gapToken: string;
  paddingXToken: string;
  paddingYToken: string;
  alignMain: AlignMain;
  alignCross: AlignCross;
}

export interface StyleTokens {
  fillToken?: string;
  strokeToken?: string;
  radiusToken?: string;
  textColorToken?: string;
  fontSizeToken?: string;
  fontWeight?: number | string;
}

export interface StateVariantOverride {
  visible?: boolean;
  textOverride?: string;
}

export interface NodeMotionConfig {
  preset: MotionPreset;
  trigger: MotionTrigger;
  durationToken?: string;
  easingToken?: string;
  durationMs?: number;
  easingCustom?: string;
  delayMs?: number;
  staggerMs?: number;
  distancePx?: number;
  scaleFrom?: number;
  rotateDeg?: number;
  repeat?: "once" | "infinite";
}

export interface ActionBinding {
  actionId: string;
  trigger: ActionTrigger;
  behavior: ActionBehavior;
  targetNodeId: string;
  targetPageId?: string;
  transitionPreset?: TransitionPreset;
  feedbackText: string;
  backend?: BackendActionConfig;
}

export interface AIRequestItem {
  id: string;
  targetNodeId: string | null;
  pageId: string;
  prompt: string;
  status: "pending" | "running" | "resolved" | "failed";
  resultSummary?: string;
  createdAt: string;
}

export type ProjectTemplateId = "devops" | "saas-crm" | "blank" | "framegate-self";

export type ViewportPreset = "desktop" | "tablet" | "mobile";

export type AgentProviderId =
  | "pi-deepseek"
  | "claude-code"
  | "codex-cli"
  | "opencode"
  | "gemini-cli"
  | "local-fallback";

export interface AgentInfo {
  id: AgentProviderId;
  name: string;
  cliCommand: string;
  badge: string;
  description: string;
  installed: boolean;
  recommended?: boolean;
}

export interface AgentConfig {
  selectedAgent: AgentProviderId;
  customModel?: string;
  configuredAt: string;
}

export interface NodeAiSuggestions {
  nodeId: string;
  editSuggestions: string[];
  motionSuggestions: string[];
  engine: string;
  generatedAt: string;
}

export interface FlowEdge {
  edgeId: string;
  sourceNodeId: string;
  sourceNodeName: string;
  sourcePageId: string;
  targetNodeId: string;
  targetNodeName: string;
  targetPageId: string;
  behavior: ActionBehavior;
  transitionPreset?: TransitionPreset;
  label: string;
}

export type VisualAccentTone = "brand" | "emerald" | "amber" | "rose" | "cyan" | "neutral";

export interface VisualBarPoint {
  label: string;
  value: number;
  highlight?: boolean;
}

export interface NodeVisualMeta {
  variant?:
    | "hero"
    | "card"
    | "chart"
    | "metric"
    | "nav_active"
    | "nav_item"
    | "row"
    | "logo"
    | "toolbar"
    | "chrome"
    | "canvas_stage";
  iconName?: string;
  eyebrow?: string;
  subtext?: string;
  metricRight?: string;
  accentTone?: VisualAccentTone;
  progressPct?: number;
  sparkline?: number[];
  bars?: VisualBarPoint[];
  shortcutHint?: string;
  avatarText?: string;
}

export interface FigmaNode {
  id: string;
  name: string;
  type: NodeType;
  parentId: string | null;
  childrenIds: string[];
  locked: boolean;
  visible: boolean;
  position: {
    x: number;
    y: number;
  };
  size: NodeSize;
  autoLayout: AutoLayoutConfig;
  styleTokens: StyleTokens;
  motion?: NodeMotionConfig;
  visual?: NodeVisualMeta;
  textContent?: string;
  placeholder?: string;
  stateVariants?: Partial<Record<PreviewState, StateVariantOverride>>;
  actionBinding?: ActionBinding;
}

export interface FigmaPage {
  id: string;
  name: string;
  rootNodeIds: string[];
}

export interface AICursorState {
  active: boolean;
  agentName: string;
  targetNodeId: string | null;
  x: number;
  y: number;
  statusMessage: string;
  updatedAt: string;
}

export type LintRuleId =
  | "R1_NO_DEAD_BUTTON"
  | "R2_STRICT_TOKEN_BINDING"
  | "R3_MODAL_ESCAPE_HATCH"
  | "R4_SINGLE_PRIMARY_CTA"
  | "R5_FOUR_STATES_REQUIRED"
  | "R6_NO_EMPTY_FRAME"
  | "R7_VALID_ACTION_TARGET"
  | "R8_REAL_CONTENT_REQUIRED";

export interface LintViolation {
  ruleId: LintRuleId;
  severity: "error";
  nodeId?: string;
  nodeName?: string;
  message: string;
  fixHint: string;
}

export interface LintReport {
  passed: boolean;
  totalRules: number;
  passedRules: number;
  violations: LintViolation[];
  checkedAt: string;
}

export type WorkspaceStage =
  | "chat_onboarding"
  | "flowchart"
  | "wireframe"
  | "styled_design";

export type FlowchartLayoutKind =
  | "chat_onboarding"
  | "workspace_editor"
  | "gallery_compare"
  | "audit_checklist"
  | "mobile_relay"
  | "ledger_split";

export interface FlowchartNodeSpec {
  id: string;
  pageName: string;
  roleSummary: string;
  layoutKind: FlowchartLayoutKind;
  features: string[];
  modalTitle?: string;
  nextIds: string[];
  entryPoint?: boolean;
  position?: { x: number; y: number };
}

export interface FlowchartSpec {
  projectName: string;
  planPrompt: string;
  summary: string;
  nodes: FlowchartNodeSpec[];
  updatedAt: string;
}

export interface ChatPromptOption {
  id: string;
  label: string;
  description: string;
  value: string;
  stylePreview?: DesignStyleLanguage;
  swatches?: string[];
}

export interface DesignInterviewState {
  active: boolean;
  step: 0 | 1 | 2 | 3;
  planPrompt: string;
  researchedSummary?: string;
  styleLanguage?: DesignStyleLanguage;
  colorMood?: string;
  densityMotion?: string;
  questionTitle?: string;
  options?: ChatPromptOption[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt: string;
  stage?: WorkspaceStage;
  summary?: string;
}

export interface FigmaDocument {
  version: string;
  projectName: string;
  workspaceStage?: WorkspaceStage;
  flowchart?: FlowchartSpec;
  designInterview?: DesignInterviewState;
  chatHistory?: ChatMessage[];
  activePageId: string;
  activeThemeModeId: string;
  previewState: PreviewState;
  themeModes: ThemeMode[];
  references: ReferenceCard[];
  pages: FigmaPage[];
  nodes: Record<string, FigmaNode>;
  aiCursor: AICursorState;
  aiRequests?: AIRequestItem[];
  lastLintReport?: LintReport;
}

export interface ChatMentionItem {
  nodeId: string;
  label: string;
  nodeType: string;
}

export interface StudioPrefs {
  selectedNodeId?: string | null;
  flowNavigateMode?: boolean;
  autoHarmonize?: boolean;
  viewportPreset?: "desktop" | "tablet" | "mobile";
  layersOpen?: boolean;
  moodboardOpen?: boolean;
  inspectorOpen?: boolean;
  blocksOpen?: boolean;
  chatDrawerOpen?: boolean;
  chatMentions?: ChatMentionItem[];
  chatDraft?: string;
  inspectorDraft?: string;
  zoom?: number;
  pan?: { x: number; y: number };
  pageHistory?: string[];
  exportStyleFormat?: "inline" | "tailwind";
  rightLinksExpanded?: boolean;
  layersTreeExpanded?: boolean;
}

export interface CloudRelayStatus {
  relayUrl: string;
  connected: boolean;
  status: "disconnected" | "pending_auth" | "connecting" | "connected" | "error";
  account?: {
    id: string;
    email: string;
    name: string;
  };
  device?: {
    id: string;
    name: string;
  };
  verificationUrl?: string;
  sessionId?: string;
  message?: string;
}

export type WSServerMessage =
  | {
      type: "DOC_SYNC";
      doc: FigmaDocument;
      lintReport: LintReport;
      canUndo?: boolean;
      canRedo?: boolean;
      historyCount?: number;
      mcpConnected?: boolean;
      mcpAgentName?: string;
      agentConfig?: AgentConfig | null;
      availableAgents?: AgentInfo[];
      studioPrefs?: StudioPrefs;
      cloudRelayStatus?: CloudRelayStatus;
    }
  | { type: "CLOUD_RELAY_STATUS"; cloudRelay: CloudRelayStatus }
  | { type: "STUDIO_PREFS_UPDATED"; studioPrefs: StudioPrefs }
  | { type: "EXTRACT_STATUS"; status: "started" | "done" | "error"; message: string }
  | {
      type: "AI_JOB_STATUS";
      requestId: string;
      status: "running" | "done" | "error";
      message: string;
    }
  | {
      type: "NODE_SUGGESTIONS_RESULT";
      nodeId: string;
      editSuggestions: string[];
      motionSuggestions: string[];
      engine: string;
      generatedAt: string;
    }
  | { type: "AGENT_CONFIG_UPDATED"; agentConfig: AgentConfig }
  | {
      type: "CHAT_PROGRESS";
      status: "idle" | "generating" | "done" | "error";
      stage: string;
      message: string;
    }
  | {
      type: "BLOCK_INSERTED";
      nodeId: string;
      label: string;
      hydrated: boolean;
    }
  | { type: "ERROR"; message: string };

export type WSClientMessage =
  | { type: "APPLY_THEME_MODE"; modeId: string }
  | { type: "TOGGLE_NODE_LOCK"; nodeId: string; locked?: boolean }
  | { type: "SET_PREVIEW_STATE"; previewState: PreviewState }
  | { type: "SET_ACTIVE_PAGE"; pageId: string }
  | { type: "EXTRACT_URL_REFERENCE"; url: string; title?: string }
  | { type: "GENERATE_AI_REFERENCES"; prompt: string; count?: number }
  | { type: "SEND_STUDIO_CHAT"; message: string; targetNodeIds?: string[] }
  | {
      type: "INSERT_DESIGN_BLOCK";
      blockId: string;
      targetNodeId?: string | null;
      targetPageId?: string;
      dropPosition?: { x: number; y: number };
      instruction?: string;
    }
  | { type: "SAVE_STUDIO_PREFS"; patch: Partial<StudioPrefs> }
  | { type: "APPLY_DESIGN_SKIN"; stylePrompt?: string }
  | { type: "UPDATE_FLOWCHART"; flowchart: FlowchartSpec }
  | { type: "BUILD_WIREFRAME_FROM_FLOWCHART" }
  | { type: "START_NEW_CHAT_PROJECT" }
  | { type: "SET_WORKSPACE_STAGE"; stage: WorkspaceStage }
  | {
      type: "REQUEST_NODE_SUGGESTIONS";
      nodeId: string;
      forceRefresh?: boolean;
    }
  | { type: "SELECT_AGENT"; agentId: AgentProviderId; customModel?: string }
  | {
      type: "UPDATE_NODE_MOTION";
      nodeId: string;
      motion: NodeMotionConfig | undefined;
    }
  | { type: "APPLY_AI_MOTION_PROMPT"; nodeId: string; prompt: string }
  | { type: "AUTO_ARRANGE_GRAPH" }
  | { type: "UNDO_DOC" }
  | { type: "REDO_DOC" }
  | { type: "RESET_TO_TEMPLATE"; templateId: ProjectTemplateId }
  | {
      type: "MOVE_ROOT_NODE";
      nodeId: string;
      position: { x: number; y: number };
    }
  | {
      type: "REORDER_OR_REPARENT_NODE";
      nodeId: string;
      targetParentId: string;
      insertIndex?: number;
      autoHarmonize?: boolean;
    }
  | {
      type: "RESIZE_NODE";
      nodeId: string;
      size: Partial<NodeSize>;
      autoHarmonize?: boolean;
    }
  | {
      type: "UPDATE_NODE_PROPERTIES";
      nodeId: string;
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
      };
      autoHarmonize?: boolean;
    }
  | {
      type: "DUPLICATE_NODE";
      nodeId: string;
    }
  | {
      type: "DELETE_NODE";
      nodeId: string;
    }
  | {
      type: "NUDGE_NODE";
      nodeId: string;
      dx: number;
      dy: number;
    }
  | {
      type: "HARMONIZE_AROUND_NODE";
      nodeId: string;
    }
  | {
      type: "SUBMIT_AI_REQUEST";
      targetNodeId: string | null;
      pageId: string;
      prompt: string;
      autoRun?: boolean;
    }
  | { type: "RUN_AI_REQUEST_NOW"; requestId: string }
  | { type: "RESOLVE_AI_REQUEST"; requestId: string }
  | { type: "CLOUD_AUTH_START"; relayUrl?: string; deviceName?: string }
  | { type: "CLOUD_AUTH_POLL"; sessionId?: string }
  | { type: "CLOUD_AUTH_LOGOUT" };

export function findNodeRootPageId(
  doc: FigmaDocument,
  nodeId: string
): string | null {
  let cur: FigmaNode | undefined = doc.nodes[nodeId];
  const seen = new Set<string>();
  while (cur && cur.parentId && doc.nodes[cur.parentId]) {
    if (seen.has(cur.id)) break;
    seen.add(cur.id);
    cur = doc.nodes[cur.parentId];
  }
  const rootId = cur?.id ?? nodeId;
  const page = doc.pages.find((p) => p.rootNodeIds.includes(rootId));
  return page?.id ?? null;
}

export function extractFlowEdges(doc: FigmaDocument): FlowEdge[] {
  const edges: FlowEdge[] = [];
  for (const node of Object.values(doc.nodes)) {
    const binding = node.actionBinding;
    if (!binding) continue;
    if (
      binding.behavior !== "NAVIGATE_PAGE" &&
      binding.behavior !== "OPEN_MODAL" &&
      binding.behavior !== "CLOSE_MODAL"
    ) {
      continue;
    }
    const targetNode = doc.nodes[binding.targetNodeId];
    if (!targetNode) continue;

    const sourcePageId = findNodeRootPageId(doc, node.id) ?? doc.activePageId;
    const targetPageId =
      binding.targetPageId ??
      findNodeRootPageId(doc, binding.targetNodeId) ??
      sourcePageId;

    edges.push({
      edgeId: `${node.id}->${binding.targetNodeId}`,
      sourceNodeId: node.id,
      sourceNodeName: node.textContent || node.name,
      sourcePageId,
      targetNodeId: binding.targetNodeId,
      targetNodeName: targetNode.name,
      targetPageId,
      behavior: binding.behavior,
      transitionPreset: binding.transitionPreset,
      label:
        binding.behavior === "NAVIGATE_PAGE"
          ? `${node.textContent || node.name} → 페이지 이동`
          : binding.behavior === "OPEN_MODAL"
            ? `${node.textContent || node.name} → 모달 열기`
            : `${node.textContent || node.name} → 모달 닫기`
    });
  }
  return edges;
}

export function resolveTokenValue(
  themeMode: ThemeMode | undefined,
  tokenKey: string | undefined
): string | number | undefined {
  if (!themeMode || !tokenKey) return undefined;
  return themeMode.tokens[tokenKey];
}

export function getActiveThemeMode(doc: FigmaDocument): ThemeMode | undefined {
  return (
    doc.themeModes.find((m) => m.modeId === doc.activeThemeModeId) ??
    doc.themeModes[0]
  );
}

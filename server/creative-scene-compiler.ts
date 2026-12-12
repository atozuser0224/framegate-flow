import {
  type ActionBehavior,
  type FigmaDocument,
  type FigmaNode,
  type FigmaPage,
  type FlowchartLayoutKind,
  type FlowchartNodeSpec,
  type FlowchartSpec,
  type HttpMethod,
  type NodeMotionConfig,
  type NodeVisualMeta,
  type SizeMode
} from "../shared/figma-schema.js";
import { computeGraphLayoutPositions } from "../shared/graph-layout.js";
import { createSeedThemeModes } from "../shared/seed-document.js";
import { getEffectiveAgentId, runAgentJsonPrompt } from "./agent-registry.js";

export type CreativeFill = "canvas" | "surface" | "brand" | "danger" | "none";
export type CreativeStroke = "border" | "brand" | "danger" | "none";
export type CreativeRadius = "none" | "button" | "card" | "badge";
export type CreativeGap = "none" | "sm" | "md" | "lg";
export type CreativePadX = "none" | "sm" | "card" | "btnX";
export type CreativePadY = "none" | "sm" | "card" | "btnY";
export type CreativeTextColor = "primary" | "secondary" | "onBrand" | "brand" | "danger";
export type CreativeFontSize = "caption" | "body" | "heading" | "title";

export interface CreativeActionSpec {
  behavior?: ActionBehavior;
  targetScreenIdx?: number;
  openModal?: boolean;
  feedback?: string;
  method?: HttpMethod;
  endpoint?: string;
}

export interface CreativeNodeSpec {
  type: "FRAME" | "TEXT" | "BUTTON" | "INPUT" | "BADGE";
  name?: string;
  dir?: "ROW" | "COL";
  w?: "FILL" | "HUG" | number;
  h?: "FILL" | "HUG" | number;
  gap?: CreativeGap;
  padX?: CreativePadX;
  padY?: CreativePadY;
  alignMain?: "START" | "CENTER" | "END" | "SPACE_BETWEEN";
  alignCross?: "START" | "CENTER" | "END" | "STRETCH";
  fill?: CreativeFill;
  stroke?: CreativeStroke;
  radius?: CreativeRadius;
  textColor?: CreativeTextColor;
  fontSize?: CreativeFontSize;
  fontWeight?: 400 | 500 | 600 | 700;
  text?: string;
  placeholder?: string;
  visual?: NodeVisualMeta;
  action?: CreativeActionSpec;
  motion?: NodeMotionConfig;
  fourStates?: boolean;
  children?: CreativeNodeSpec[];
}

export interface CreativeModalSpec {
  title: string;
  description: string;
  inputPlaceholder: string;
  submitLabel: string;
}

export interface CreativeScreenTree {
  key: string;
  pageName: string;
  layoutKind?: FlowchartLayoutKind;
  root: CreativeNodeSpec;
  modal: CreativeModalSpec;
  emptyMessage: string;
  loadingMessage: string;
  errorMessage: string;
}

const GAP_MAP: Record<CreativeGap, string> = {
  none: "space.none",
  sm: "space.gap.sm",
  md: "space.gap.md",
  lg: "space.gap.md"
};

const PAD_X_MAP: Record<CreativePadX, string> = {
  none: "space.none",
  sm: "space.gap.sm",
  card: "space.padding.card",
  btnX: "space.padding.buttonX"
};

const PAD_Y_MAP: Record<CreativePadY, string> = {
  none: "space.none",
  sm: "space.gap.sm",
  card: "space.padding.card",
  btnY: "space.padding.buttonY"
};

const FILL_MAP: Record<Exclude<CreativeFill, "none">, string> = {
  canvas: "color.bg.canvas",
  surface: "color.bg.surface",
  brand: "color.brand.primary",
  danger: "color.danger"
};

const STROKE_MAP: Record<Exclude<CreativeStroke, "none">, string> = {
  border: "color.border",
  brand: "color.brand.primary",
  danger: "color.danger"
};

const RADIUS_MAP: Record<CreativeRadius, string> = {
  none: "radius.none",
  button: "radius.button",
  card: "radius.card",
  badge: "radius.badge"
};

const TEXT_COLOR_MAP: Record<CreativeTextColor, string> = {
  primary: "color.text.primary",
  secondary: "color.text.secondary",
  onBrand: "color.text.onBrand",
  brand: "color.brand.primary",
  danger: "color.danger"
};

const FONT_SIZE_MAP: Record<CreativeFontSize, string> = {
  caption: "font.size.caption",
  body: "font.size.body",
  heading: "font.size.heading",
  title: "font.size.title"
};

const VALID_BAR_TONES = new Set(["brand", "emerald", "amber", "rose", "cyan", "neutral"]);
const BANNED_COPY_RE =
  /주문\s*결제|장바구니|요일별\s*일정|화\s*·\s*목\s*집중|이번\s*주\s*진척도\s*84%|lorem\s+ipsum|Sarah\s+Chen|Acme\s+Corp/i;

function sanitizeCopy(text: string | undefined, fallback: string): string {
  const clean = typeof text === "string" ? text.trim() : "";
  if (!clean || BANNED_COPY_RE.test(clean)) return fallback;
  return clean;
}

function parseDim(
  raw: unknown,
  fallbackMode: "FILL" | "HUG" | "FIXED",
  minPx = 28,
  maxPx = 1200
): { mode: "FILL" | "HUG" | "FIXED"; px: number } {
  if (raw === "FILL" || raw === "HUG") {
    return { mode: raw, px: 0 };
  }
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return {
      mode: "FIXED",
      px: Math.round(Math.min(maxPx, Math.max(minPx, raw)))
    };
  }
  return { mode: fallbackMode, px: 0 };
}

function normalizeCreativeNode(raw: unknown, depth = 0): CreativeNodeSpec | null {
  if (!raw || typeof raw !== "object" || depth > 8) return null;
  const o = raw as Record<string, unknown>;
  const rawType = typeof o.type === "string" ? o.type.toUpperCase() : "FRAME";
  const type: CreativeNodeSpec["type"] =
    rawType === "TEXT" ||
    rawType === "BUTTON" ||
    rawType === "INPUT" ||
    rawType === "BADGE"
      ? rawType
      : "FRAME";

  const dir: "ROW" | "COL" = o.dir === "ROW" || o.dir === "HORIZONTAL" ? "ROW" : "COL";
  const children: CreativeNodeSpec[] = [];
  if (type === "FRAME" && Array.isArray(o.children)) {
    for (const c of o.children.slice(0, 14)) {
      const nc = normalizeCreativeNode(c, depth + 1);
      if (nc) children.push(nc);
    }
  }

  let visual: NodeVisualMeta | undefined;
  if (o.visual && typeof o.visual === "object") {
    const vo = o.visual as Record<string, unknown>;
    const nextV: NodeVisualMeta = {};
    if (
      typeof vo.variant === "string" &&
      ["hero", "card", "chart", "metric", "nav_active", "nav_item", "row", "logo", "toolbar", "chrome", "canvas_stage"].includes(vo.variant)
    ) {
      nextV.variant = vo.variant as NodeVisualMeta["variant"];
    }
    if (typeof vo.iconName === "string" && vo.iconName.trim()) {
      nextV.iconName = vo.iconName.trim();
    }
    if (typeof vo.eyebrow === "string" && vo.eyebrow.trim() && !BANNED_COPY_RE.test(vo.eyebrow)) {
      nextV.eyebrow = vo.eyebrow.trim();
    }
    if (typeof vo.subtext === "string" && vo.subtext.trim() && !BANNED_COPY_RE.test(vo.subtext)) {
      nextV.subtext = vo.subtext.trim();
    }
    if (typeof vo.metricRight === "string" && vo.metricRight.trim()) {
      nextV.metricRight = vo.metricRight.trim();
    }
    if (typeof vo.accentTone === "string" && VALID_BAR_TONES.has(vo.accentTone)) {
      nextV.accentTone = vo.accentTone as NodeVisualMeta["accentTone"];
    }
    if (typeof vo.progressPct === "number" && Number.isFinite(vo.progressPct)) {
      nextV.progressPct = Math.max(5, Math.min(100, Math.round(vo.progressPct)));
    }
    if (Array.isArray(vo.sparkline)) {
      const nums = vo.sparkline
        .filter((n): n is number => typeof n === "number" && Number.isFinite(n))
        .slice(0, 14);
      if (nums.length >= 3) nextV.sparkline = nums;
    }
    if (Array.isArray(vo.bars)) {
      const bars = vo.bars
        .slice(0, 7)
        .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === "object"))
        .map((b, bi) => ({
          label: typeof b.label === "string" && b.label.trim() ? b.label.trim() : `D${bi + 1}`,
          value:
            typeof b.value === "number" && Number.isFinite(b.value)
              ? Math.max(5, Math.min(100, Math.round(b.value)))
              : 40,
          highlight: Boolean(b.highlight)
        }));
      if (bars.length >= 2) nextV.bars = bars;
    }
    if (typeof vo.shortcutHint === "string" && vo.shortcutHint.trim()) {
      nextV.shortcutHint = vo.shortcutHint.trim();
    }
    if (typeof vo.avatarText === "string" && vo.avatarText.trim()) {
      nextV.avatarText = vo.avatarText.trim().slice(0, 2);
    }
    if (Object.keys(nextV).length > 0) visual = nextV;
  }

  let action: CreativeActionSpec | undefined;
  if (o.action && typeof o.action === "object") {
    const ao = o.action as Record<string, unknown>;
    const rawBeh = typeof ao.behavior === "string" ? ao.behavior : "MUTATE_ITEM";
    const allowedBehaviors = new Set<ActionBehavior>([
      "NAVIGATE_PAGE",
      "OPEN_MODAL",
      "CLOSE_MODAL",
      "FILTER_DATA",
      "SWITCH_TAB",
      "MUTATE_ITEM",
      "API_REQUEST",
      "SHOW_TOAST"
    ]);
    action = {
      behavior: allowedBehaviors.has(rawBeh as ActionBehavior)
        ? (rawBeh as ActionBehavior)
        : "MUTATE_ITEM",
      targetScreenIdx:
        typeof ao.targetScreenIdx === "number" && Number.isInteger(ao.targetScreenIdx)
          ? ao.targetScreenIdx
          : undefined,
      openModal: Boolean(ao.openModal),
      feedback: typeof ao.feedback === "string" ? ao.feedback.trim() : undefined,
      method:
        typeof ao.method === "string" && ["GET", "POST", "PUT", "PATCH", "DELETE"].includes(ao.method)
          ? (ao.method as HttpMethod)
          : ao.backend && typeof ao.backend === "object" && typeof (ao.backend as Record<string, unknown>).method === "string" && ["GET", "POST", "PUT", "PATCH", "DELETE"].includes((ao.backend as Record<string, unknown>).method as string)
            ? ((ao.backend as Record<string, unknown>).method as HttpMethod)
            : undefined,
      endpoint:
        typeof ao.endpoint === "string"
          ? ao.endpoint.trim()
          : ao.backend && typeof ao.backend === "object" && typeof (ao.backend as Record<string, unknown>).endpoint === "string"
            ? ((ao.backend as Record<string, unknown>).endpoint as string).trim()
            : undefined
    };
  }

  const wDim = parseDim(o.w, type === "FRAME" ? "FILL" : "HUG");
  const hDim = parseDim(o.h, "HUG");
  const rawLabel =
    typeof o.text === "string"
      ? o.text
      : typeof o.label === "string"
        ? o.label
        : typeof o.title === "string"
          ? o.title
          : undefined;
  const rawRoleSize =
    typeof o.fontSize === "string" && o.fontSize in FONT_SIZE_MAP
      ? (o.fontSize as CreativeFontSize)
      : typeof o.role === "string" && o.role in FONT_SIZE_MAP
        ? (o.role as CreativeFontSize)
        : undefined;

  return {
    type,
    name: typeof o.name === "string" ? o.name.trim() : undefined,
    dir,
    w: wDim.mode === "FIXED" ? wDim.px : wDim.mode,
    h: hDim.mode === "FIXED" ? hDim.px : hDim.mode,
    gap: o.gap && typeof o.gap === "string" && o.gap in GAP_MAP ? (o.gap as CreativeGap) : "sm",
    padX: o.padX && typeof o.padX === "string" && o.padX in PAD_X_MAP ? (o.padX as CreativePadX) : undefined,
    padY: o.padY && typeof o.padY === "string" && o.padY in PAD_Y_MAP ? (o.padY as CreativePadY) : undefined,
    alignMain:
      o.alignMain === "CENTER" || o.alignMain === "END" || o.alignMain === "SPACE_BETWEEN"
        ? o.alignMain
        : "START",
    alignCross:
      o.alignCross === "START" || o.alignCross === "CENTER" || o.alignCross === "END" || o.alignCross === "STRETCH"
        ? o.alignCross
        : dir === "COL"
          ? "STRETCH"
          : "CENTER",
    fill:
      o.fill && typeof o.fill === "string" && (o.fill === "none" || o.fill in FILL_MAP)
        ? (o.fill as CreativeFill)
        : type === "FRAME"
          ? "surface"
          : type === "BUTTON"
            ? "surface"
            : undefined,
    stroke:
      o.stroke && typeof o.stroke === "string" && (o.stroke === "none" || o.stroke in STROKE_MAP)
        ? (o.stroke as CreativeStroke)
        : undefined,
    radius:
      o.radius && typeof o.radius === "string" && o.radius in RADIUS_MAP
        ? (o.radius as CreativeRadius)
        : type === "FRAME"
          ? "card"
          : type === "BUTTON" || type === "INPUT"
            ? "button"
            : type === "BADGE"
              ? "badge"
              : undefined,
    textColor:
      o.textColor && typeof o.textColor === "string" && o.textColor in TEXT_COLOR_MAP
        ? (o.textColor as CreativeTextColor)
        : undefined,
    fontSize: rawRoleSize,
    fontWeight:
      o.fontWeight === 400 || o.fontWeight === 500 || o.fontWeight === 600 || o.fontWeight === 700
        ? o.fontWeight
        : undefined,
    text: sanitizeCopy(rawLabel, ""),
    placeholder: typeof o.placeholder === "string" ? o.placeholder.trim() : undefined,
    visual,
    action,
    fourStates: Boolean(o.fourStates),
    children
  };
}

function makeTopNavBar(
  screens: Array<{ pageName: string; layoutKind?: FlowchartLayoutKind }>,
  activeIdx: number,
  projectName: string,
  primaryCtaText: string
): CreativeNodeSpec {
  const shortBrand = projectName.split("·")[0].trim() || "FrameGate";
  return {
    type: "FRAME",
    name: "TopBar",
    dir: "ROW",
    w: "FILL",
    h: 54,
    padX: "card",
    padY: "sm",
    gap: "md",
    alignMain: "SPACE_BETWEEN",
    alignCross: "CENTER",
    fill: "surface",
    stroke: "border",
    radius: "card",
    children: [
      {
        type: "FRAME",
        dir: "ROW",
        w: "HUG",
        h: "HUG",
        gap: "md",
        alignMain: "START",
        alignCross: "CENTER",
        fill: "none",
        radius: "none",
        children: [
          {
            type: "TEXT",
            text: shortBrand,
            fontSize: "heading",
            fontWeight: 700,
            textColor: "primary",
            visual: { iconName: "layers", accentTone: "brand" }
          },
          {
            type: "FRAME",
            dir: "ROW",
            w: "HUG",
            h: "HUG",
            gap: "sm",
            alignMain: "START",
            alignCross: "CENTER",
            fill: "none",
            radius: "none",
            children: screens.slice(0, 7).map((sc, idx) => ({
              type: "BUTTON",
              h: 32,
              padX: "sm",
              fill: idx === activeIdx ? "surface" : "canvas",
              stroke: idx === activeIdx ? "brand" : "border",
              radius: "button",
              text: sc.pageName.replace(/^\d+\.\s*/, ""),
              fontSize: "caption",
              fontWeight: idx === activeIdx ? 700 : 500,
              textColor: idx === activeIdx ? "brand" : "secondary",
              visual: idx === activeIdx ? { variant: "nav_active" } : { variant: "nav_item" },
              action: {
                behavior: "NAVIGATE_PAGE",
                targetScreenIdx: idx,
                feedback: `'${sc.pageName}' 화면으로 이동합니다.`
              }
            }))
          }
        ]
      },
      {
        type: "BUTTON",
        h: 36,
        padX: "btnX",
        fill: "brand",
        radius: "button",
        textColor: "onBrand",
        fontSize: "caption",
        fontWeight: 600,
        text: primaryCtaText,
        visual: { iconName: "plus" },
        action: {
          behavior: "OPEN_MODAL",
          openModal: true,
          feedback: `'${primaryCtaText}' 창을 열었어요.`
        }
      }
    ]
  };
}

/**
 * Fallback/local synthesizer producing 6 genuinely distinct architectural UI topologies
 * rather than repeating one fixed sidebar + 2-KPI + 4-row CRUD boilerplate.
 */
export function buildDistinctCreativeFallbackTree(
  node: FlowchartNodeSpec,
  allNodes: FlowchartNodeSpec[],
  idx: number,
  projectName: string
): CreativeScreenTree {
  const cleanTitle = node.pageName.replace(/^\d+\.\s*/, "").trim() || `화면 ${idx + 1}`;
  const features =
    node.features.length > 0
      ? node.features
      : [`${cleanTitle} 핵심 작업`, `${cleanTitle} 상태 점검`, `${cleanTitle} 내보내기`];
  const nextIdxRaw = node.nextIds
    .map((nid) => allNodes.findIndex((c) => c.id === nid))
    .find((ni) => ni >= 0 && ni !== idx);
  const nextIdx = nextIdxRaw ?? (idx + 1) % allNodes.length;
  const nextTarget = allNodes[nextIdx];
  const modalTitle = node.modalTitle?.trim() || `${cleanTitle} 새 항목`;
  const kind: FlowchartLayoutKind = node.layoutKind ?? "workspace_editor";

  let root: CreativeNodeSpec;

  if (kind === "chat_onboarding") {
    // Archetype 1: No Left Sidebar! Clean Top Nav + Editorial Hero Prompt Composer + Live Queue Split
    root = {
      type: "FRAME",
      dir: "COL",
      gap: "md",
      padX: "card",
      padY: "card",
      fill: "canvas",
      stroke: "border",
      radius: "card",
      children: [
        makeTopNavBar(allNodes, idx, projectName, modalTitle),
        {
          type: "FRAME",
          dir: "ROW",
          w: "FILL",
          h: "FILL",
          gap: "md",
          alignCross: "STRETCH",
          fill: "none",
          radius: "none",
          children: [
            // Left Hero Composer Workspace (62%)
            {
              type: "FRAME",
              dir: "COL",
              w: "FILL",
              h: "FILL",
              gap: "md",
              padX: "card",
              padY: "card",
              alignMain: "SPACE_BETWEEN",
              fill: "surface",
              stroke: "border",
              radius: "card",
              visual: { variant: "hero" },
              fourStates: true,
              children: [
                {
                  type: "FRAME",
                  dir: "COL",
                  w: "FILL",
                  h: "HUG",
                  gap: "sm",
                  fill: "none",
                  radius: "none",
                  children: [
                    {
                      type: "BADGE",
                      text: "START WORKSPACE · PROMPT TO FLOW",
                      fill: "canvas",
                      stroke: "border",
                      textColor: "brand",
                      visual: { accentTone: "brand" }
                    },
                    {
                      type: "TEXT",
                      text: cleanTitle,
                      fontSize: "title",
                      fontWeight: 700,
                      textColor: "primary"
                    },
                    {
                      type: "TEXT",
                      w: "FILL",
                      text: node.roleSummary,
                      fontSize: "body",
                      textColor: "secondary"
                    }
                  ]
                },
                {
                  type: "FRAME",
                  dir: "COL",
                  w: "FILL",
                  h: "HUG",
                  gap: "sm",
                  padX: "card",
                  padY: "card",
                  fill: "canvas",
                  stroke: "brand",
                  radius: "card",
                  children: [
                    {
                      type: "INPUT",
                      w: "FILL",
                      h: 44,
                      placeholder: "원하는 화면 구조·흐름·디자인 방향을 자연어로 입력하세요...",
                      visual: { iconName: "search", shortcutHint: "⌘ + Enter" }
                    },
                    {
                      type: "FRAME",
                      dir: "ROW",
                      w: "FILL",
                      h: "HUG",
                      gap: "sm",
                      alignMain: "SPACE_BETWEEN",
                      alignCross: "CENTER",
                      fill: "none",
                      radius: "none",
                      children: [
                        {
                          type: "TEXT",
                          text: "흐름도 검토 → 와이어프레임 수정 → 실제 프로덕션 UI 생성",
                          fontSize: "caption",
                          textColor: "secondary"
                        },
                        {
                          type: "BUTTON",
                          h: 36,
                          padX: "btnX",
                          fill: "surface",
                          stroke: "brand",
                          textColor: "brand",
                          fontSize: "caption",
                          fontWeight: 700,
                          text: `${nextTarget ? nextTarget.pageName.replace(/^\d+\.\s*/, "") : "다음 단계"}로 진행`,
                          action: {
                            behavior: "NAVIGATE_PAGE",
                            targetScreenIdx: nextIdx,
                            feedback: `'${nextTarget?.pageName ?? "다음 화면"}'으로 이동합니다.`
                          }
                        }
                      ]
                    }
                  ]
                },
                // 3 Starter Cards Horizontal Strip
                {
                  type: "FRAME",
                  dir: "ROW",
                  w: "FILL",
                  h: "HUG",
                  gap: "sm",
                  fill: "none",
                  radius: "none",
                  children: features.slice(0, 3).map((feat, fi) => ({
                    type: "FRAME",
                    dir: "COL",
                    w: "FILL",
                    h: "HUG",
                    gap: "sm",
                    padX: "sm",
                    padY: "sm",
                    fill: "canvas",
                    stroke: "border",
                    radius: "button",
                    children: [
                      {
                        type: "TEXT",
                        w: "FILL",
                        text: feat,
                        fontSize: "caption",
                        fontWeight: 600,
                        textColor: "primary",
                        visual: {
                          eyebrow: `예시 #${fi + 1}`,
                          accentTone: fi === 0 ? "brand" : fi === 1 ? "emerald" : "cyan"
                        }
                      },
                      {
                        type: "BUTTON",
                        w: "FILL",
                        h: 30,
                        fill: "surface",
                        stroke: "border",
                        text: "불러오기",
                        fontSize: "caption",
                        fontWeight: 600,
                        action: {
                          behavior: "FILTER_DATA",
                          feedback: `'${feat}' 스타터를 불러왔어요.`
                        }
                      }
                    ]
                  }))
                }
              ]
            },
            // Right Activity / Telemetry Thread (38%)
            {
              type: "FRAME",
              dir: "COL",
              w: 360,
              h: "FILL",
              gap: "md",
              padX: "card",
              padY: "card",
              fill: "surface",
              stroke: "border",
              radius: "card",
              children: [
                {
                  type: "FRAME",
                  dir: "ROW",
                  w: "FILL",
                  h: "HUG",
                  alignMain: "SPACE_BETWEEN",
                  alignCross: "CENTER",
                  fill: "none",
                  radius: "none",
                  children: [
                    {
                      type: "TEXT",
                      text: "설계 세션 활동",
                      fontSize: "heading",
                      fontWeight: 600,
                      textColor: "primary"
                    },
                    {
                      type: "BADGE",
                      text: `${allNodes.length} 화면 연결됨`,
                      fill: "canvas",
                      stroke: "border",
                      textColor: "brand"
                    }
                  ]
                },
                {
                  type: "FRAME",
                  dir: "COL",
                  w: "FILL",
                  h: 120,
                  padX: "sm",
                  padY: "sm",
                  fill: "canvas",
                  stroke: "border",
                  radius: "button",
                  visual: {
                    sparkline: [22, 34, 29, 46, 54, 48, 68, 74, 82],
                    accentTone: "brand"
                  },
                  children: [
                    {
                      type: "TEXT",
                      text: "씬 노드 동기화 추이",
                      fontSize: "caption",
                      fontWeight: 600,
                      textColor: "secondary"
                    }
                  ]
                },
                {
                  type: "FRAME",
                  dir: "COL",
                  w: "FILL",
                  h: "FILL",
                  gap: "sm",
                  fill: "none",
                  radius: "none",
                  children: allNodes.slice(0, 4).map((sNode, si) => ({
                    type: "BUTTON",
                    w: "FILL",
                    h: 40,
                    fill: "canvas",
                    stroke: "border",
                    text: sNode.pageName,
                    fontSize: "caption",
                    fontWeight: 600,
                    visual: { iconName: si === 0 ? "check" : "layers" },
                    action: {
                      behavior: "NAVIGATE_PAGE",
                      targetScreenIdx: si,
                      feedback: `'${sNode.pageName}'으로 바로 이동합니다.`
                    }
                  }))
                }
              ]
            }
          ]
        }
      ]
    };
  } else if (kind === "workspace_editor") {
    // Archetype 2: Edge-to-Edge 3-Pane Figma Canvas Studio (No bloated KPI banner!)
    root = {
      type: "FRAME",
      dir: "COL",
      gap: "sm",
      padX: "sm",
      padY: "sm",
      fill: "canvas",
      stroke: "border",
      radius: "card",
      children: [
        makeTopNavBar(allNodes, idx, projectName, modalTitle),
        {
          type: "FRAME",
          dir: "ROW",
          w: "FILL",
          h: "FILL",
          gap: "sm",
          alignCross: "STRETCH",
          fill: "none",
          radius: "none",
          children: [
            // Left Layers Dock (224px)
            {
              type: "FRAME",
              dir: "COL",
              w: 224,
              h: "FILL",
              gap: "sm",
              padX: "sm",
              padY: "sm",
              fill: "surface",
              stroke: "border",
              radius: "card",
              children: [
                {
                  type: "FRAME",
                  dir: "ROW",
                  w: "FILL",
                  h: "HUG",
                  alignMain: "SPACE_BETWEEN",
                  alignCross: "CENTER",
                  fill: "none",
                  radius: "none",
                  children: [
                    {
                      type: "TEXT",
                      text: "레이어 · 씬 트리",
                      fontSize: "caption",
                      fontWeight: 700,
                      textColor: "secondary"
                    },
                    {
                      type: "BADGE",
                      text: `${features.length}노드`,
                      fill: "canvas",
                      stroke: "border"
                    }
                  ]
                },
                {
                  type: "INPUT",
                  w: "FILL",
                  h: 34,
                  placeholder: "레이어 검색...",
                  visual: { iconName: "search" }
                },
                ...features.slice(0, 5).map((feat, fi) => ({
                  type: "BUTTON" as const,
                  w: "FILL" as const,
                  h: 36,
                  fill: "canvas" as const,
                  stroke: fi === 0 ? ("brand" as const) : ("border" as const),
                  text: feat.split("·")[0].trim(),
                  fontSize: "caption" as const,
                  fontWeight: fi === 0 ? (700 as const) : (500 as const),
                  textColor: fi === 0 ? ("brand" as const) : ("primary" as const),
                  visual: { iconName: fi === 1 ? "zap" : "layers" },
                  action: {
                    behavior: "MUTATE_ITEM" as const,
                    feedback: `'${feat}' 레이어를 캔버스에서 포커스했어요.`
                  }
                }))
              ]
            },
            // Center Full Dot-Grid Infinite Canvas Viewport
            {
              type: "FRAME",
              dir: "COL",
              w: "FILL",
              h: "FILL",
              gap: "md",
              padX: "card",
              padY: "card",
              fill: "canvas",
              stroke: "border",
              radius: "card",
              visual: { variant: "canvas_stage" },
              fourStates: true,
              children: [
                // Floating Mini Tool Pill
                {
                  type: "FRAME",
                  dir: "ROW",
                  w: "FILL",
                  h: "HUG",
                  alignMain: "SPACE_BETWEEN",
                  alignCross: "CENTER",
                  padX: "sm",
                  padY: "sm",
                  fill: "surface",
                  stroke: "border",
                  radius: "button",
                  children: [
                    {
                      type: "FRAME",
                      dir: "ROW",
                      w: "HUG",
                      h: "HUG",
                      gap: "sm",
                      fill: "none",
                      radius: "none",
                      children: [
                        {
                          type: "BUTTON",
                          h: 30,
                          padX: "sm",
                          fill: "canvas",
                          stroke: "brand",
                          textColor: "brand",
                          fontSize: "caption",
                          fontWeight: 700,
                          text: "선택 (V)",
                          action: { behavior: "MUTATE_ITEM", feedback: "선택(V) 도구 활성화" }
                        },
                        {
                          type: "BUTTON",
                          h: 30,
                          padX: "sm",
                          fill: "canvas",
                          stroke: "border",
                          fontSize: "caption",
                          fontWeight: 600,
                          text: "프레임 (F)",
                          action: { behavior: "MUTATE_ITEM", feedback: "프레임(F) 삽입 도구 활성화" }
                        },
                        {
                          type: "BUTTON",
                          h: 30,
                          padX: "sm",
                          fill: "canvas",
                          stroke: "border",
                          fontSize: "caption",
                          fontWeight: 600,
                          text: "Auto-Layout",
                          action: { behavior: "MUTATE_ITEM", feedback: "Auto-Layout 정렬 적용" }
                        }
                      ]
                    },
                    {
                      type: "BADGE",
                      text: "100% · Grid 16px · LIVE",
                      fill: "canvas",
                      stroke: "border",
                      textColor: "brand",
                      visual: { accentTone: "brand" }
                    }
                  ]
                },
                // Live Interactive Artboard Cards Inside Dot-Grid Canvas
                {
                  type: "FRAME",
                  dir: "ROW",
                  w: "FILL",
                  h: "FILL",
                  gap: "md",
                  alignCross: "STRETCH",
                  fill: "none",
                  radius: "none",
                  children: [
                    {
                      type: "FRAME",
                      dir: "COL",
                      w: "FILL",
                      h: "FILL",
                      gap: "md",
                      padX: "card",
                      padY: "card",
                      fill: "surface",
                      stroke: "brand",
                      radius: "card",
                      visual: { variant: "hero" },
                      children: [
                        {
                          type: "FRAME",
                          dir: "ROW",
                          w: "FILL",
                          h: "HUG",
                          alignMain: "SPACE_BETWEEN",
                          alignCross: "CENTER",
                          fill: "none",
                          radius: "none",
                          children: [
                            {
                              type: "BADGE",
                              text: "ACTIVE ARTBOARD · 1280×800",
                              fill: "canvas",
                              stroke: "brand",
                              textColor: "brand"
                            },
                            {
                              type: "TEXT",
                              text: cleanTitle,
                              fontSize: "caption",
                              fontWeight: 600,
                              textColor: "secondary"
                            }
                          ]
                        },
                        {
                          type: "FRAME",
                          dir: "COL",
                          w: "FILL",
                          h: "FILL",
                          gap: "sm",
                          padX: "sm",
                          padY: "sm",
                          fill: "canvas",
                          stroke: "border",
                          radius: "button",
                          visual: {
                            bars: [
                              { label: "Hdr", value: 48 },
                              { label: "Nav", value: 72, highlight: true },
                              { label: "Hero", value: 88, highlight: true },
                              { label: "Grid", value: 64 },
                              { label: "CTA", value: 92, highlight: true }
                            ],
                            accentTone: "brand"
                          },
                          children: [
                            {
                              type: "TEXT",
                              text: node.roleSummary,
                              fontSize: "body",
                              fontWeight: 600,
                              textColor: "primary"
                            }
                          ]
                        },
                        {
                          type: "BUTTON",
                          w: "FILL",
                          h: 34,
                          fill: "canvas",
                          stroke: "brand",
                          textColor: "brand",
                          fontSize: "caption",
                          fontWeight: 700,
                          text: `${nextTarget ? nextTarget.pageName.replace(/^\d+\.\s*/, "") : "흐름"} 연결 편집`,
                          action: {
                            behavior: "NAVIGATE_PAGE",
                            targetScreenIdx: nextIdx,
                            feedback: `'${nextTarget?.pageName ?? "다음 화면"}'으로 이동합니다.`
                          }
                        }
                      ]
                    },
                    {
                      type: "FRAME",
                      dir: "COL",
                      w: 184,
                      h: "FILL",
                      gap: "sm",
                      padX: "sm",
                      padY: "card",
                      alignMain: "SPACE_BETWEEN",
                      fill: "surface",
                      stroke: "border",
                      radius: "card",
                      children: [
                        {
                          type: "BADGE",
                          text: "LINKED MODAL",
                          fill: "canvas",
                          stroke: "border",
                          textColor: "primary"
                        },
                        {
                          type: "TEXT",
                          w: "FILL",
                          text: modalTitle,
                          fontSize: "caption",
                          fontWeight: 600,
                          textColor: "primary"
                        },
                        {
                          type: "BUTTON",
                          w: "FILL",
                          h: 32,
                          fill: "canvas",
                          stroke: "border",
                          text: "모달 미리보기",
                          fontSize: "caption",
                          fontWeight: 600,
                          action: {
                            behavior: "OPEN_MODAL",
                            openModal: true,
                            feedback: `'${modalTitle}' 모달을 열었어요.`
                          }
                        }
                      ]
                    }
                  ]
                }
              ]
            },
            // Right Properties & Tokens Inspector (252px)
            {
              type: "FRAME",
              dir: "COL",
              w: 252,
              h: "FILL",
              gap: "md",
              padX: "card",
              padY: "card",
              alignMain: "SPACE_BETWEEN",
              fill: "surface",
              stroke: "border",
              radius: "card",
              children: [
                {
                  type: "FRAME",
                  dir: "COL",
                  w: "FILL",
                  h: "HUG",
                  gap: "sm",
                  fill: "none",
                  radius: "none",
                  children: [
                    {
                      type: "TEXT",
                      text: "속성 인스펙터",
                      fontSize: "heading",
                      fontWeight: 700,
                      textColor: "primary"
                    },
                    ...[
                      { k: "규격", v: "1280×800 FIXED" },
                      { k: "Auto-Layout", v: "HORIZONTAL · gap 16" },
                      { k: "바인딩 토큰", v: "color.brand.primary" }
                    ].map((row) => ({
                      type: "FRAME" as const,
                      dir: "COL" as const,
                      w: "FILL" as const,
                      h: "HUG" as const,
                      padX: "sm" as const,
                      padY: "sm" as const,
                      fill: "canvas" as const,
                      stroke: "border" as const,
                      radius: "button" as const,
                      children: [
                        {
                          type: "TEXT" as const,
                          text: row.v,
                          fontSize: "caption" as const,
                          fontWeight: 600 as const,
                          textColor: "primary" as const,
                          visual: { eyebrow: row.k }
                        }
                      ]
                    }))
                  ]
                },
                {
                  type: "BUTTON",
                  w: "FILL",
                  h: 36,
                  fill: "canvas",
                  stroke: "border",
                  text: "주변 배치 다듬기",
                  fontSize: "caption",
                  fontWeight: 600,
                  action: { behavior: "MUTATE_ITEM", feedback: "선택 노드 주변 배치를 정돈했어요." }
                }
              ]
            }
          ]
        }
      ]
    };
  } else if (kind === "gallery_compare") {
    // Archetype 3: Visual Bento Showcase Grid (Asymmetric Featured Card + Comparison Cards)
    root = {
      type: "FRAME",
      dir: "COL",
      gap: "md",
      padX: "card",
      padY: "card",
      fill: "canvas",
      stroke: "border",
      radius: "card",
      children: [
        makeTopNavBar(allNodes, idx, projectName, modalTitle),
        {
          type: "FRAME",
          dir: "ROW",
          w: "FILL",
          h: "HUG",
          gap: "md",
          alignMain: "SPACE_BETWEEN",
          alignCross: "CENTER",
          fill: "none",
          radius: "none",
          children: [
            {
              type: "TEXT",
              text: `${cleanTitle} — ${node.roleSummary}`,
              fontSize: "heading",
              fontWeight: 700,
              textColor: "primary"
            },
            {
              type: "FRAME",
              dir: "ROW",
              w: "HUG",
              h: "HUG",
              gap: "sm",
              fill: "none",
              radius: "none",
              children: [
                {
                  type: "INPUT",
                  w: 220,
                  h: 34,
                  placeholder: `${cleanTitle} 검색...`,
                  visual: { iconName: "search" }
                },
                {
                  type: "BUTTON",
                  h: 34,
                  padX: "sm",
                  fill: "surface",
                  stroke: "border",
                  text: "전체 필터",
                  fontSize: "caption",
                  fontWeight: 600,
                  action: { behavior: "FILTER_DATA", feedback: "시안 카드를 필터링했어요." }
                }
              ]
            }
          ]
        },
        // Asymmetric 2-Column Bento Gallery
        {
          type: "FRAME",
          dir: "ROW",
          w: "FILL",
          h: "FILL",
          gap: "md",
          alignCross: "STRETCH",
          fill: "none",
          radius: "none",
          fourStates: true,
          children: [
            // Featured Wide Bento Card (Left 44%)
            {
              type: "FRAME",
              dir: "COL",
              w: 480,
              h: "FILL",
              gap: "md",
              padX: "card",
              padY: "card",
              alignMain: "SPACE_BETWEEN",
              fill: "surface",
              stroke: "brand",
              radius: "card",
              visual: {
                variant: "hero",
                sparkline: [35, 42, 38, 62, 58, 76, 84],
                accentTone: "brand"
              },
              children: [
                {
                  type: "BADGE",
                  text: "RECOMMENDED BENCHMARK",
                  fill: "canvas",
                  stroke: "brand",
                  textColor: "brand"
                },
                {
                  type: "TEXT",
                  w: "FILL",
                  text: features[0],
                  fontSize: "title",
                  fontWeight: 700,
                  textColor: "primary"
                },
                {
                  type: "BUTTON",
                  w: "FILL",
                  h: 38,
                  fill: "canvas",
                  stroke: "brand",
                  textColor: "brand",
                  fontSize: "body",
                  fontWeight: 700,
                  text: "대표 시안 즉시 적용",
                  action: { behavior: "MUTATE_ITEM", feedback: `'${features[0]}' 테마를 적용했어요.` }
                }
              ]
            },
            // Right 2x2 Comparison Bento Grid
            {
              type: "FRAME",
              dir: "COL",
              w: "FILL",
              h: "FILL",
              gap: "md",
              fill: "none",
              radius: "none",
              children: [
                {
                  type: "FRAME",
                  dir: "ROW",
                  w: "FILL",
                  h: "FILL",
                  gap: "md",
                  fill: "none",
                  radius: "none",
                  children: features.slice(1, 3).map((feat, fi) => ({
                    type: "FRAME" as const,
                    dir: "COL" as const,
                    w: "FILL" as const,
                    h: "FILL" as const,
                    gap: "sm" as const,
                    padX: "card" as const,
                    padY: "card" as const,
                    alignMain: "SPACE_BETWEEN" as const,
                    fill: "surface" as const,
                    stroke: "border" as const,
                    radius: "card" as const,
                    visual: { progressPct: 68 + fi * 18, accentTone: fi === 0 ? ("emerald" as const) : ("cyan" as const) },
                    children: [
                      {
                        type: "BADGE" as const,
                        text: `대안 #${fi + 2}`,
                        fill: "canvas" as const,
                        stroke: "border" as const
                      },
                      {
                        type: "TEXT" as const,
                        w: "FILL" as const,
                        text: feat,
                        fontSize: "body" as const,
                        fontWeight: 600 as const,
                        textColor: "primary" as const
                      },
                      {
                        type: "BUTTON" as const,
                        w: "FILL" as const,
                        h: 32,
                        fill: "canvas" as const,
                        stroke: "border" as const,
                        text: "비교 전환",
                        fontSize: "caption" as const,
                        fontWeight: 600 as const,
                        action: { behavior: "MUTATE_ITEM" as const, feedback: `'${feat}' 비교 보기` }
                      }
                    ]
                  }))
                },
                {
                  type: "FRAME",
                  dir: "ROW",
                  w: "FILL",
                  h: "FILL",
                  gap: "md",
                  padX: "card",
                  padY: "card",
                  alignMain: "SPACE_BETWEEN",
                  alignCross: "CENTER",
                  fill: "surface",
                  stroke: "border",
                  radius: "card",
                  children: [
                    {
                      type: "TEXT",
                      w: "FILL",
                      text: features[3] ?? "실시간 변수 스왑 & WCAG 4.5:1 대비 검증",
                      fontSize: "heading",
                      fontWeight: 600,
                      textColor: "primary",
                      visual: { eyebrow: "TOKEN GUARD", accentTone: "emerald" }
                    },
                    {
                      type: "BUTTON",
                      h: 36,
                      padX: "btnX",
                      fill: "canvas",
                      stroke: "border",
                      text: `${nextTarget ? nextTarget.pageName.replace(/^\d+\.\s*/, "") : "다음"} →`,
                      fontSize: "caption",
                      fontWeight: 600,
                      action: {
                        behavior: "NAVIGATE_PAGE",
                        targetScreenIdx: nextIdx,
                        feedback: `'${nextTarget?.pageName ?? "다음"}'으로 이동합니다.`
                      }
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    };
  } else if (kind === "mobile_relay") {
    // Archetype 4: Centered Mobile Phone Device Mirror Stage + Account & Sync Telemetry
    root = {
      type: "FRAME",
      dir: "COL",
      gap: "md",
      padX: "card",
      padY: "card",
      fill: "canvas",
      stroke: "border",
      radius: "card",
      children: [
        makeTopNavBar(allNodes, idx, projectName, modalTitle),
        {
          type: "FRAME",
          dir: "ROW",
          w: "FILL",
          h: "FILL",
          gap: "md",
          alignCross: "STRETCH",
          fill: "none",
          radius: "none",
          fourStates: true,
          children: [
            // Left Connection Card
            {
              type: "FRAME",
              dir: "COL",
              w: "FILL",
              h: "FILL",
              gap: "md",
              padX: "card",
              padY: "card",
              alignMain: "SPACE_BETWEEN",
              fill: "surface",
              stroke: "border",
              radius: "card",
              children: [
                {
                  type: "BADGE",
                  text: "ONLINE · ORACLE RELAY",
                  fill: "canvas",
                  stroke: "border",
                  textColor: "brand",
                  visual: { accentTone: "emerald" }
                },
                {
                  type: "TEXT",
                  w: "FILL",
                  text: cleanTitle,
                  fontSize: "title",
                  fontWeight: 700,
                  textColor: "primary"
                },
                {
                  type: "TEXT",
                  w: "FILL",
                  text: features[0],
                  fontSize: "body",
                  textColor: "secondary",
                  visual: { eyebrow: "HOST PC" }
                },
                {
                  type: "BUTTON",
                  w: "FILL",
                  h: 36,
                  fill: "canvas",
                  stroke: "border",
                  text: "릴레이 재연결",
                  fontSize: "caption",
                  fontWeight: 600,
                  action: { behavior: "MUTATE_ITEM", feedback: "오라클 릴레이 상태를 갱신했어요." }
                }
              ]
            },
            // Center Realistic 380px Phone Device Mockup Frame
            {
              type: "FRAME",
              dir: "COL",
              w: 380,
              h: "FILL",
              gap: "sm",
              padX: "card",
              padY: "card",
              alignMain: "SPACE_BETWEEN",
              fill: "surface",
              stroke: "brand",
              radius: "card",
              visual: { variant: "hero" },
              children: [
                {
                  type: "FRAME",
                  dir: "ROW",
                  w: "FILL",
                  h: "HUG",
                  alignMain: "SPACE_BETWEEN",
                  alignCross: "CENTER",
                  fill: "none",
                  radius: "none",
                  children: [
                    {
                      type: "TEXT",
                      text: "모바일 컴패니언",
                      fontSize: "heading",
                      fontWeight: 700,
                      textColor: "primary"
                    },
                    {
                      type: "BADGE",
                      text: "390×844 VIEW",
                      fill: "canvas",
                      stroke: "brand",
                      textColor: "brand"
                    }
                  ]
                },
                {
                  type: "FRAME",
                  dir: "COL",
                  w: "FILL",
                  h: "FILL",
                  gap: "sm",
                  fill: "none",
                  radius: "none",
                  children: features.slice(0, 3).map((feat, fi) => ({
                    type: "FRAME" as const,
                    dir: "COL" as const,
                    w: "FILL" as const,
                    h: "FILL" as const,
                    gap: "sm" as const,
                    padX: "sm" as const,
                    padY: "sm" as const,
                    fill: "canvas" as const,
                    stroke: "border" as const,
                    radius: "button" as const,
                    children: [
                      {
                        type: "TEXT" as const,
                        w: "FILL" as const,
                        text: feat,
                        fontSize: "caption" as const,
                        fontWeight: 600 as const,
                        textColor: "primary" as const,
                        visual: { eyebrow: `MOBILE CARD #${fi + 1}` }
                      }
                    ]
                  }))
                },
                {
                  type: "BUTTON",
                  w: "FILL",
                  h: 36,
                  fill: "canvas",
                  stroke: "brand",
                  textColor: "brand",
                  fontSize: "caption",
                  fontWeight: 700,
                  text: "모바일 뷰 동기화 테스트",
                  action: { behavior: "SHOW_TOAST", feedback: "모바일 앱과 실시간 동기화 완료!" }
                }
              ]
            },
            // Right Event Telemetry & Next Jump
            {
              type: "FRAME",
              dir: "COL",
              w: "FILL",
              h: "FILL",
              gap: "md",
              padX: "card",
              padY: "card",
              alignMain: "SPACE_BETWEEN",
              fill: "surface",
              stroke: "border",
              radius: "card",
              children: [
                {
                  type: "TEXT",
                  text: "실시간 싱크 패킷",
                  fontSize: "heading",
                  fontWeight: 700,
                  textColor: "primary"
                },
                {
                  type: "FRAME",
                  dir: "COL",
                  w: "FILL",
                  h: "FILL",
                  padX: "sm",
                  padY: "sm",
                  fill: "canvas",
                  stroke: "border",
                  radius: "button",
                  visual: {
                    sparkline: [12, 18, 15, 22, 16, 14, 19, 13],
                    accentTone: "emerald"
                  },
                  children: [
                    {
                      type: "TEXT",
                      text: features[1] ?? "DOC_SYNC WebSocket 18ms",
                      fontSize: "caption",
                      textColor: "secondary"
                    }
                  ]
                },
                {
                  type: "BUTTON",
                  w: "FILL",
                  h: 36,
                  fill: "canvas",
                  stroke: "border",
                  text: `${nextTarget ? nextTarget.pageName.replace(/^\d+\.\s*/, "") : "시작"} →`,
                  fontSize: "caption",
                  fontWeight: 600,
                  action: {
                    behavior: "NAVIGATE_PAGE",
                    targetScreenIdx: nextIdx,
                    feedback: `'${nextTarget?.pageName ?? "다음"}'으로 이동합니다.`
                  }
                }
              ]
            }
          ]
        }
      ]
    };
  } else {
    // Archetype 5 (audit_checklist / ledger_split): Bar-Chart Header + 2-Column Interactive Split Workspace
    root = {
      type: "FRAME",
      dir: "COL",
      gap: "md",
      padX: "card",
      padY: "card",
      fill: "canvas",
      stroke: "border",
      radius: "card",
      children: [
        makeTopNavBar(allNodes, idx, projectName, modalTitle),
        {
          type: "FRAME",
          dir: "ROW",
          w: "FILL",
          h: "FILL",
          gap: "md",
          alignCross: "STRETCH",
          fill: "none",
          radius: "none",
          children: [
            // Left Main Columns (65%)
            {
              type: "FRAME",
              dir: "COL",
              w: "FILL",
              h: "FILL",
              gap: "md",
              padX: "card",
              padY: "card",
              fill: "surface",
              stroke: "border",
              radius: "card",
              fourStates: true,
              children: [
                {
                  type: "FRAME",
                  dir: "ROW",
                  w: "FILL",
                  h: "HUG",
                  alignMain: "SPACE_BETWEEN",
                  alignCross: "CENTER",
                  fill: "none",
                  radius: "none",
                  children: [
                    {
                      type: "TEXT",
                      text: cleanTitle,
                      fontSize: "title",
                      fontWeight: 700,
                      textColor: "primary",
                      visual: { subtext: node.roleSummary }
                    },
                    {
                      type: "BADGE",
                      text: `${features.length}개 항목`,
                      fill: "canvas",
                      stroke: "border",
                      textColor: "brand"
                    }
                  ]
                },
                {
                  type: "FRAME",
                  dir: "ROW",
                  w: "FILL",
                  h: "FILL",
                  gap: "md",
                  alignCross: "STRETCH",
                  fill: "none",
                  radius: "none",
                  children: [
                    {
                      type: "FRAME",
                      dir: "COL",
                      w: "FILL",
                      h: "FILL",
                      gap: "sm",
                      padX: "sm",
                      padY: "sm",
                      fill: "canvas",
                      stroke: "border",
                      radius: "button",
                      children: [
                        {
                          type: "TEXT",
                          text: "진행 · 적용 항목",
                          fontSize: "caption",
                          fontWeight: 700,
                          textColor: "brand"
                        },
                        ...features.slice(0, 2).map((feat) => ({
                          type: "BUTTON" as const,
                          w: "FILL" as const,
                          h: 48,
                          fill: "surface" as const,
                          stroke: "border" as const,
                          text: feat.split("·")[0].trim(),
                          fontSize: "caption" as const,
                          fontWeight: 600 as const,
                          action: { behavior: "MUTATE_ITEM" as const, feedback: `'${feat}' 상태를 점검했어요.` }
                        }))
                      ]
                    },
                    {
                      type: "FRAME",
                      dir: "COL",
                      w: "FILL",
                      h: "FILL",
                      gap: "sm",
                      padX: "sm",
                      padY: "sm",
                      fill: "canvas",
                      stroke: "border",
                      radius: "button",
                      children: [
                        {
                          type: "TEXT",
                          text: "검증 · 완료 항목",
                          fontSize: "caption",
                          fontWeight: 700,
                          textColor: "primary"
                        },
                        ...features.slice(2, 4).map((feat) => ({
                          type: "BUTTON" as const,
                          w: "FILL" as const,
                          h: 48,
                          fill: "surface" as const,
                          stroke: "border" as const,
                          text: feat.split("·")[0].trim(),
                          fontSize: "caption" as const,
                          fontWeight: 600 as const,
                          action: { behavior: "MUTATE_ITEM" as const, feedback: `'${feat}' 검증 통과!` }
                        }))
                      ]
                    }
                  ]
                }
              ]
            },
            // Right Chart + Summary Sidebar (35%)
            {
              type: "FRAME",
              dir: "COL",
              w: 360,
              h: "FILL",
              gap: "md",
              padX: "card",
              padY: "card",
              alignMain: "SPACE_BETWEEN",
              fill: "surface",
              stroke: "border",
              radius: "card",
              children: [
                {
                  type: "TEXT",
                  text: "분포 & 실행 요약",
                  fontSize: "heading",
                  fontWeight: 700,
                  textColor: "primary"
                },
                {
                  type: "FRAME",
                  dir: "COL",
                  w: "FILL",
                  h: 210,
                  padX: "sm",
                  padY: "sm",
                  fill: "canvas",
                  stroke: "border",
                  radius: "button",
                  visual: {
                    bars: [
                      { label: "R1~2", value: 92, highlight: true },
                      { label: "R3~4", value: 86, highlight: true },
                      { label: "R5~6", value: 95, highlight: true },
                      { label: "R7~8", value: 100, highlight: true }
                    ],
                    accentTone: kind === "audit_checklist" ? "emerald" : "brand"
                  },
                  children: [
                    {
                      type: "TEXT",
                      text: "세부 규칙/항목 지표",
                      fontSize: "caption",
                      fontWeight: 600,
                      textColor: "secondary"
                    }
                  ]
                },
                {
                  type: "BUTTON",
                  w: "FILL",
                  h: 38,
                  fill: "canvas",
                  stroke: "brand",
                  textColor: "brand",
                  fontSize: "caption",
                  fontWeight: 700,
                  text: `다음: ${nextTarget ? nextTarget.pageName.replace(/^\d+\.\s*/, "") : "계속"} →`,
                  action: {
                    behavior: "NAVIGATE_PAGE",
                    targetScreenIdx: nextIdx,
                    feedback: `'${nextTarget?.pageName ?? "다음"}'으로 이동합니다.`
                  }
                }
              ]
            }
          ]
        }
      ]
    };
  }

  return {
    key: node.id.replace(/^flow_/, "") || `screen_${idx + 1}`,
    pageName: `${idx + 1}. ${cleanTitle}`,
    layoutKind: kind,
    root,
    modal: {
      title: modalTitle,
      description: `${cleanTitle} 화면에서 '${modalTitle}' 작업을 반영합니다.`,
      inputPlaceholder: `${modalTitle} 입력...`,
      submitLabel: "적용"
    },
    emptyMessage: `${cleanTitle}에 등록된 항목이 없습니다. 상단 버튼으로 추가해 보세요.`,
    loadingMessage: `${cleanTitle} 화면 데이터를 불러오는 중입니다...`,
    errorMessage: `${cleanTitle} 데이터를 불러오지 못했습니다. 다시 시도해 주세요.`
  };
}

/**
 * Invokes the configured AI agent in parallel across all screens to freely architect
 * custom CreativeNodeSpec scene trees tailored to the prompt & screen role, falling back
 * to distinct multi-archetype composers when offline or on parse failure.
 */
export async function designCreativeScreensWithAi(
  flowchart: FlowchartSpec
): Promise<{
  screens: CreativeScreenTree[];
  engine: string;
}> {
  const nodes = flowchart.nodes.slice(0, 8);
  const agentId = getEffectiveAgentId();

  if (agentId === "local-fallback") {
    return {
      screens: nodes.map((n, i) =>
        buildDistinctCreativeFallbackTree(n, nodes, i, flowchart.projectName)
      ),
      engine: "Multi-Archetype Layout Composer"
    };
  }

  const tocSummary = nodes
    .map((n, i) => `[${i}] ${n.pageName} (${n.layoutKind}): ${n.roleSummary}`)
    .join("\n");

  // Batched concurrency (3 at a time) keeps CLI spawning fast and prevents API throttling
  const results: Array<{ screen: CreativeScreenTree; label: string; usedLlm: boolean }> = [];
  for (let start = 0; start < nodes.length; start += 3) {
    const slice = nodes.slice(start, start + 3);
    const chunk = await Promise.all(
      slice.map(async (node, offset) => {
        const idx = start + offset;
        const fb = buildDistinctCreativeFallbackTree(node, nodes, idx, flowchart.projectName);
        const nextTargets = node.nextIds
          .map((id) => nodes.findIndex((c) => c.id === id))
          .filter((ni) => ni >= 0);

        const prompt = [
          "You are a Principal UI/UX Product Designer (Linear/Figma/Stripe/Toss/Framer caliber).",
          "Design ONE creative, bespoke 1280x800 desktop UI screen JSON tree for this specific screen — NOT a repetitive generic CRUD/KPI template!",
          `App Name: ${flowchart.projectName}`,
          `Overall User Plan: ${flowchart.planPrompt}`,
          `All App Screens (use targetScreenIdx 0..${nodes.length - 1} for navigation buttons):\n${tocSummary}`,
          `YOUR TARGET SCREEN [${idx}]: ${node.pageName} (${node.layoutKind}) — ${node.roleSummary}`,
          `Features: ${node.features.join(" | ")} | Next screens: ${JSON.stringify(nextTargets)} | Modal: ${node.modalTitle || fb.modal.title}`,
          "CREATIVE RULES:",
          "- Invent the layout topology that best fits THIS screen's UX (Hero+Bento, 3-pane dot-grid canvas (`visual:{variant:'canvas_stage'}`), DAW/timeline tracks, Kanban columns, asymmetric split + charts, centered 380px Phone Frame, Chat+Preview split, etc.).",
          "- Include real data viz where fitting: visual:{bars:[{label,value,highlight}]} or visual:{sparkline:[...]} or visual:{progressPct:80}.",
          "- Use crisp domain Korean copy (NO 'AI 스마트','올인원','요일별 일정 비중','이번 주 진척도 84%','주문 결제','장바구니','lorem ipsum').",
          "- Keep JSON COMPACT by omitting default fields (only specify fill/stroke/radius/w/h/gap/padX/padY when non-default). Every FRAME must have >=1 child. Put fourStates:true on main content FRAME. Include 1 NAVIGATE_PAGE button + 1 primary fill:'brand' CTA.",
          'Return ONLY compact raw JSON: {"root":{"type":"FRAME","dir":"COL","fill":"canvas","stroke":"border","radius":"card","padX":"card","padY":"card","gap":"md","children":[...]},"modal":{"title":"...","description":"...","inputPlaceholder":"...","submitLabel":"확인"},"emptyMessage":"...","loadingMessage":"...","errorMessage":"..."}'
        ].join("\n");

        const res = await runAgentJsonPrompt(prompt, 55000);
        const j = res.json;
        if (!j || !j.root) {
          return { screen: fb, label: "Fallback", usedLlm: false };
        }
        const normRoot = normalizeCreativeNode(j.root);
        if (!normRoot || normRoot.type !== "FRAME" || !normRoot.children?.length) {
          return { screen: fb, label: "Fallback", usedLlm: false };
        }

        const jm = (j.modal && typeof j.modal === "object" ? j.modal : {}) as Record<string, unknown>;
        return {
          screen: {
            key: fb.key,
            pageName: fb.pageName,
            layoutKind: node.layoutKind,
            root: normRoot,
            modal: {
              title: sanitizeCopy(typeof jm.title === "string" ? jm.title : undefined, fb.modal.title),
              description: sanitizeCopy(
                typeof jm.description === "string" ? jm.description : undefined,
                fb.modal.description
              ),
              inputPlaceholder: sanitizeCopy(
                typeof jm.inputPlaceholder === "string" ? jm.inputPlaceholder : undefined,
                fb.modal.inputPlaceholder
              ),
              submitLabel: sanitizeCopy(
                typeof jm.submitLabel === "string" ? jm.submitLabel : undefined,
                fb.modal.submitLabel
              )
            },
            emptyMessage: sanitizeCopy(
              typeof j.emptyMessage === "string" ? j.emptyMessage : undefined,
              fb.emptyMessage
            ),
            loadingMessage: sanitizeCopy(
              typeof j.loadingMessage === "string" ? j.loadingMessage : undefined,
              fb.loadingMessage
            ),
            errorMessage: sanitizeCopy(
              typeof j.errorMessage === "string" ? j.errorMessage : undefined,
              fb.errorMessage
            )
          } satisfies CreativeScreenTree,
          label: res.agentLabel,
          usedLlm: true
        };
      })
    );
    results.push(...chunk);
  }

  const llmHit = results.find((r) => r.usedLlm);
  return {
    screens: results.map((r) => r.screen),
    engine: llmHit ? `${llmHit.label} (Creative UI Architect)` : "Multi-Archetype Layout Composer"
  };
}

/**
 * Compiles arbitrary CreativeScreenTree objects into a validated 8/8-Lint-clean FigmaDocument.
 */
export function compileCreativeScreenDocument(
  projectName: string,
  screens: CreativeScreenTree[],
  flowchart?: FlowchartSpec,
  existingDoc?: FigmaDocument
): FigmaDocument {
  const themeModes =
    existingDoc?.themeModes && existingDoc.themeModes.length > 0
      ? existingDoc.themeModes
      : createSeedThemeModes();
  const activeModeId = existingDoc?.activeThemeModeId || themeModes[0].modeId;
  const now = new Date().toISOString();

  const safeScreens = screens.slice(0, 10);
  const nodes: Record<string, FigmaNode> = {};
  const pages: FigmaPage[] = [];

  const screenIds = safeScreens.map((_, idx) => `Artboard_Screen_${idx + 1}`);
  const pageIds = safeScreens.map(
    (s, idx) => `page-${idx + 1}-${s.key.replace(/[^a-zA-Z0-9_-]/g, "")}`
  );
  const modalIds = safeScreens.map((_, idx) =>
    idx === 0 ? "Modal_Quick_Create" : `Modal_Screen_${idx + 1}_Dialog`
  );

  safeScreens.forEach((sc, idx) => {
    const artId = screenIds[idx];
    const pageId = pageIds[idx];
    const modalId = modalIds[idx];

    let nodeSeq = 0;
    let primaryUsed = false;
    let fourStatesNodeId: string | null = null;
    const candidateDataFrames: string[] = [];
    const createdButtonIds: string[] = [];
    let hasNavOutEdge = false;
    const nextIdxFallback = (idx + 1) % safeScreens.length;

    const visit = (spec: CreativeNodeSpec, parentId: string | null): string => {
      const id = parentId === null ? artId : `${artId}_N${++nodeSeq}`;
      const isRoot = parentId === null;

      let widthMode: SizeMode =
        spec.w === "FILL" || spec.w === "HUG" ? spec.w : "FIXED";
      let widthPx = typeof spec.w === "number" ? spec.w : 0;
      let heightMode: SizeMode =
        spec.h === "FILL" || spec.h === "HUG" ? spec.h : "FIXED";
      let heightPx = typeof spec.h === "number" ? spec.h : 0;

      if (isRoot) {
        widthMode = "FIXED";
        widthPx = 1280;
        heightMode = "FIXED";
        heightPx = 800;
      }

      const direction = spec.dir === "ROW" ? "HORIZONTAL" : "VERTICAL";

      let resolvedFillToken =
        spec.fill && spec.fill !== "none" ? FILL_MAP[spec.fill] : undefined;
      let resolvedStrokeToken =
        spec.stroke && spec.stroke !== "none" ? STROKE_MAP[spec.stroke] : undefined;
      let resolvedTextColor =
        spec.textColor ? TEXT_COLOR_MAP[spec.textColor] : "color.text.primary";

      if (isRoot) {
        resolvedFillToken = "color.bg.canvas";
        resolvedStrokeToken = "color.border";
      }

      // Enforce R4 Single Primary CTA per non-modal root artboard
      if (spec.type === "BUTTON" && resolvedFillToken === "color.brand.primary") {
        if (primaryUsed) {
          resolvedFillToken = "color.bg.surface";
          resolvedStrokeToken = "color.border";
          if (resolvedTextColor === "color.text.onBrand") {
            resolvedTextColor = "color.text.primary";
          }
        } else {
          primaryUsed = true;
          resolvedTextColor = "color.text.onBrand";
        }
      }

      const styleTokens: FigmaNode["styleTokens"] = {};
      if (resolvedFillToken) {
        styleTokens.fillToken = resolvedFillToken;
      } else if (spec.type === "FRAME" && !isRoot) {
        // transparent layout wrapper convention: fillToken canvas + radius none + no stroke
        styleTokens.fillToken = "color.bg.canvas";
        styleTokens.radiusToken = "radius.none";
      }
      if (resolvedStrokeToken) {
        styleTokens.strokeToken = resolvedStrokeToken;
      }
      if (spec.radius && (spec.fill !== "none" || resolvedStrokeToken)) {
        styleTokens.radiusToken = RADIUS_MAP[spec.radius];
      } else if (isRoot) {
        styleTokens.radiusToken = "radius.card";
      }
      if (spec.type === "TEXT" || spec.type === "BUTTON" || spec.type === "BADGE" || spec.type === "INPUT") {
        styleTokens.textColorToken = resolvedTextColor;
        styleTokens.fontSizeToken = FONT_SIZE_MAP[spec.fontSize ?? "body"];
        styleTokens.fontWeight = spec.fontWeight ?? (spec.type === "BUTTON" ? 600 : 500);
      }

      const childIds: string[] = [];
      if (spec.type === "FRAME") {
        for (const childSpec of spec.children ?? []) {
          childIds.push(visit(childSpec, id));
        }
        // Guard R6: never leave an empty FRAME
        if (childIds.length === 0) {
          const autoTextId = `${id}_AutoLabel`;
          nodes[autoTextId] = {
            id: autoTextId,
            name: autoTextId,
            type: "TEXT",
            parentId: id,
            childrenIds: [],
            locked: false,
            visible: true,
            position: { x: 0, y: 0 },
            size: { width: 0, height: 0, widthMode: "HUG", heightMode: "HUG" },
            autoLayout: {
              enabled: true,
              direction: "HORIZONTAL",
              gapToken: "space.none",
              paddingXToken: "space.none",
              paddingYToken: "space.none",
              alignMain: "START",
              alignCross: "CENTER"
            },
            styleTokens: {
              textColorToken: "color.text.secondary",
              fontSizeToken: "font.size.caption",
              fontWeight: 500
            },
            textContent: spec.text || spec.name || sc.pageName.replace(/^\d+\.\s*/, "")
          };
          childIds.push(autoTextId);
        }
      }

      let actionBinding: FigmaNode["actionBinding"];
      if (spec.type === "BUTTON") {
        createdButtonIds.push(id);
        const btnLabel = spec.text || spec.name || "실행";
        if (
          spec.action?.behavior === "NAVIGATE_PAGE" &&
          typeof spec.action.targetScreenIdx === "number" &&
          safeScreens[spec.action.targetScreenIdx]
        ) {
          const ti = spec.action.targetScreenIdx;
          if (ti !== idx) hasNavOutEdge = true;
          actionBinding = {
            actionId: `act-${id}`,
            trigger: "onClick",
            behavior: "NAVIGATE_PAGE",
            targetNodeId: screenIds[ti],
            targetPageId: pageIds[ti],
            transitionPreset: "SLIDE_OVER",
            feedbackText: spec.action.feedback || `'${safeScreens[ti].pageName}' 화면으로 이동합니다.`
          };
        } else if (spec.action?.openModal || spec.action?.behavior === "OPEN_MODAL") {
          actionBinding = {
            actionId: `act-${id}`,
            trigger: "onClick",
            behavior: "OPEN_MODAL",
            targetNodeId: modalId,
            transitionPreset: "MODAL_POP",
            feedbackText: spec.action?.feedback || `'${sc.modal.title}' 모달을 열었어요.`
          };
        } else if (spec.action?.behavior === "API_REQUEST" && spec.action.endpoint) {
          actionBinding = {
            actionId: `act-${id}`,
            trigger: "onClick",
            behavior: "API_REQUEST",
            targetNodeId: artId,
            feedbackText: spec.action.feedback || `${spec.action.endpoint} 요청을 실행했어요.`,
            backend: {
              enabled: true,
              method: spec.action.method ?? "POST",
              endpoint: spec.action.endpoint,
              responseTargetState: "toast"
            }
          };
        } else {
          actionBinding = {
            actionId: `act-${id}`,
            trigger: "onClick",
            behavior: spec.action?.behavior && spec.action.behavior !== "CLOSE_MODAL"
              ? spec.action.behavior
              : "MUTATE_ITEM",
            targetNodeId: artId,
            feedbackText: spec.action?.feedback || `'${btnLabel}' 작업을 반영했어요.`
          };
        }
      }

      const defaultPadX = isRoot ? "space.padding.card" : spec.padX ? PAD_X_MAP[spec.padX] : spec.type === "BUTTON" ? "space.padding.buttonX" : "space.none";
      const defaultPadY = isRoot ? "space.padding.card" : spec.padY ? PAD_Y_MAP[spec.padY] : spec.type === "BUTTON" ? "space.padding.buttonY" : "space.none";

      nodes[id] = {
        id,
        name: spec.name || id,
        type: spec.type,
        parentId,
        childrenIds: childIds,
        locked: false,
        visible: true,
        position: { x: 40 + idx * 1440, y: 40 },
        size: { width: widthPx, height: heightPx, widthMode, heightMode },
        autoLayout: {
          enabled: true,
          direction,
          gapToken: spec.gap ? GAP_MAP[spec.gap] : "space.gap.sm",
          paddingXToken: defaultPadX,
          paddingYToken: defaultPadY,
          alignMain: spec.alignMain ?? "START",
          alignCross: spec.alignCross ?? (direction === "VERTICAL" ? "STRETCH" : "CENTER")
        },
        styleTokens,
        ...(spec.visual ? { visual: spec.visual } : {}),
        ...(spec.motion ? { motion: spec.motion } : {}),
        ...(spec.type === "TEXT" || spec.type === "BUTTON" || spec.type === "BADGE"
          ? { textContent: (spec.text && spec.text.trim()) || spec.name || (spec.type === "BADGE" ? "상태" : "항목") }
          : {}),
        ...(spec.type === "INPUT"
          ? { placeholder: (spec.placeholder && spec.placeholder.trim()) || "내용 입력..." }
          : {}),
        ...(actionBinding ? { actionBinding } : {})
      };

      if (spec.type === "FRAME" && !isRoot) {
        candidateDataFrames.push(id);
        if (spec.fourStates && !fourStatesNodeId) {
          fourStatesNodeId = id;
        }
      }

      return id;
    };

    visit(sc.root, null);

    // Ensure R5 Four States on every screen
    const stateHostId = fourStatesNodeId ?? candidateDataFrames[0] ?? artId;
    if (nodes[stateHostId]) {
      nodes[stateHostId].stateVariants = {
        normal: { visible: true },
        empty: { visible: true, textOverride: sc.emptyMessage },
        loading: { visible: true, textOverride: sc.loadingMessage },
        error: { visible: true, textOverride: sc.errorMessage }
      };
    }

    // Retarget any non-navigation MUTATE_ITEM buttons to stateHostId instead of artId for clarity
    for (const bid of createdButtonIds) {
      const b = nodes[bid];
      if (b?.actionBinding && b.actionBinding.targetNodeId === artId && b.actionBinding.behavior !== "NAVIGATE_PAGE") {
        b.actionBinding.targetNodeId = stateHostId;
      }
    }

    // Guarantee R7 multi-page flow reachability from every screen (add clean link if LLM omitted navigation)
    if (safeScreens.length > 1 && !hasNavOutEdge) {
      const navStripId = `${artId}_FlowLink`;
      const rootNode = nodes[artId];
      nodes[navStripId] = {
        id: navStripId,
        name: navStripId,
        type: "BUTTON",
        parentId: artId,
        childrenIds: [],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 34, widthMode: "HUG", heightMode: "FIXED" },
        autoLayout: {
          enabled: true,
          direction: "HORIZONTAL",
          gapToken: "space.gap.sm",
          paddingXToken: "space.padding.buttonX",
          paddingYToken: "space.padding.buttonY",
          alignMain: "CENTER",
          alignCross: "CENTER"
        },
        styleTokens: {
          fillToken: "color.bg.surface",
          strokeToken: "color.border",
          radiusToken: "radius.button",
          textColorToken: "color.text.primary",
          fontSizeToken: "font.size.caption",
          fontWeight: 600
        },
        textContent: `다음: ${safeScreens[nextIdxFallback].pageName.replace(/^\d+\.\s*/, "")}`,
        actionBinding: {
          actionId: `act-${navStripId}`,
          trigger: "onClick",
          behavior: "NAVIGATE_PAGE",
          targetNodeId: screenIds[nextIdxFallback],
          targetPageId: pageIds[nextIdxFallback],
          transitionPreset: "SLIDE_OVER",
          feedbackText: `'${safeScreens[nextIdxFallback].pageName}' 화면으로 이동합니다.`
        }
      };
      rootNode.childrenIds.push(navStripId);
    }

    // Screen-Dedicated Modal Dialog (R3 Escape Hatch)
    const mTitleId = `${modalId}_Title`;
    const mInputId = `${modalId}_Input`;
    const mActionsId = `${modalId}_Actions`;
    const mCancelId = `${modalId}_CancelBtn`;
    const mConfirmId = `${modalId}_ConfirmBtn`;

    nodes[modalId] = {
      id: modalId,
      name: modalId,
      type: "MODAL",
      parentId: null,
      childrenIds: [mTitleId, mInputId, mActionsId],
      locked: false,
      visible: true,
      position: { x: 40 + idx * 1440, y: 890 },
      size: { width: 420, height: 0, widthMode: "FIXED", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      }
    };

    nodes[mTitleId] = {
      id: mTitleId,
      name: mTitleId,
      type: "TEXT",
      parentId: modalId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 700
      },
      visual: { subtext: sc.modal.description },
      textContent: sc.modal.title
    };

    nodes[mInputId] = {
      id: mInputId,
      name: mInputId,
      type: "INPUT",
      parentId: modalId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 40, widthMode: "FILL", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body"
      },
      visual: { iconName: "plus" },
      placeholder: sc.modal.inputPlaceholder
    };

    nodes[mActionsId] = {
      id: mActionsId,
      name: mActionsId,
      type: "FRAME",
      parentId: modalId,
      childrenIds: [mCancelId, mConfirmId],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "END",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        radiusToken: "radius.none"
      }
    };

    nodes[mCancelId] = {
      id: mCancelId,
      name: mCancelId,
      type: "BUTTON",
      parentId: mActionsId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 88, height: 38, widthMode: "HUG", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      },
      textContent: "취소",
      actionBinding: {
        actionId: `act-${mCancelId}`,
        trigger: "onClick",
        behavior: "CLOSE_MODAL",
        targetNodeId: modalId,
        feedbackText: "다이얼로그를 닫았어요."
      }
    };

    nodes[mConfirmId] = {
      id: mConfirmId,
      name: mConfirmId,
      type: "BUTTON",
      parentId: mActionsId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 120, height: 38, widthMode: "HUG", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.brand.primary",
        radiusToken: "radius.button",
        textColorToken: "color.text.onBrand",
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      visual: { iconName: "check" },
      textContent: sc.modal.submitLabel,
      actionBinding: {
        actionId: `act-${mConfirmId}`,
        trigger: "onClick",
        behavior: "MUTATE_ITEM",
        targetNodeId: stateHostId,
        feedbackText: `'${sc.modal.title}' 내용을 반영했어요.`
      }
    };

    pages.push({
      id: pageId,
      name: sc.pageName,
      rootNodeIds: [artId, modalId]
    });
  });

  // Guarantee R7 BFS reachability from pageIds[0] to EVERY generated page
  if (pageIds.length > 1) {
    const collectReachable = (): Set<string> => {
      const reach = new Set<string>([pageIds[0]]);
      const q = [pageIds[0]];
      const adj = new Map<string, Set<string>>();
      for (const n of Object.values(nodes)) {
        const ab = n.actionBinding;
        if (!ab || ab.behavior !== "NAVIGATE_PAGE" || !ab.targetPageId) continue;
        let cur: FigmaNode | undefined = n;
        const seen = new Set<string>();
        while (cur?.parentId && nodes[cur.parentId] && !seen.has(cur.id)) {
          seen.add(cur.id);
          cur = nodes[cur.parentId];
        }
        const ownerPage = pages.find((p) => p.rootNodeIds.includes(cur?.id ?? n.id));
        if (!ownerPage) continue;
        if (!adj.has(ownerPage.id)) adj.set(ownerPage.id, new Set());
        adj.get(ownerPage.id)!.add(ab.targetPageId);
      }
      while (q.length > 0) {
        const curP = q.shift()!;
        for (const nxt of adj.get(curP) ?? []) {
          if (!reach.has(nxt)) {
            reach.add(nxt);
            q.push(nxt);
          }
        }
      }
      return reach;
    };

    const reachable = collectReachable();
    for (let k = 1; k < pageIds.length; k++) {
      if (reachable.has(pageIds[k])) continue;
      const srcIdx = k - 1;
      const srcArtId = screenIds[srcIdx];
      const jumpId = `${srcArtId}_ReachLink_${k + 1}`;
      nodes[jumpId] = {
        id: jumpId,
        name: jumpId,
        type: "BUTTON",
        parentId: srcArtId,
        childrenIds: [],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 32, widthMode: "HUG", heightMode: "FIXED" },
        autoLayout: {
          enabled: true,
          direction: "HORIZONTAL",
          gapToken: "space.gap.sm",
          paddingXToken: "space.padding.buttonX",
          paddingYToken: "space.padding.buttonY",
          alignMain: "CENTER",
          alignCross: "CENTER"
        },
        styleTokens: {
          fillToken: "color.bg.surface",
          strokeToken: "color.border",
          radiusToken: "radius.button",
          textColorToken: "color.text.primary",
          fontSizeToken: "font.size.caption",
          fontWeight: 600
        },
        textContent: `${safeScreens[k].pageName.replace(/^\d+\.\s*/, "")} 이동`,
        actionBinding: {
          actionId: `act-${jumpId}`,
          trigger: "onClick",
          behavior: "NAVIGATE_PAGE",
          targetNodeId: screenIds[k],
          targetPageId: pageIds[k],
          transitionPreset: "SLIDE_OVER",
          feedbackText: `'${safeScreens[k].pageName}' 화면으로 이동합니다.`
        }
      };
      nodes[srcArtId].childrenIds.push(jumpId);
      reachable.add(pageIds[k]);
    }
  }

  const doc: FigmaDocument = {
    version: "1.1.0",
    projectName,
    workspaceStage: "wireframe",
    flowchart: flowchart ?? existingDoc?.flowchart,
    chatHistory: existingDoc?.chatHistory ?? [],
    activePageId: pageIds[0],
    activeThemeModeId: activeModeId,
    previewState: "normal",
    themeModes,
    references: existingDoc?.references ?? [],
    pages,
    nodes,
    aiRequests: [],
    aiCursor: {
      active: true,
      agentName: "FrameGate AI",
      targetNodeId: screenIds[0],
      x: 180,
      y: 120,
      statusMessage: `${safeScreens.length}개 맞춤 아키텍처 화면(1280×800) 설계 완료`,
      updatedAt: now
    }
  };

  const positions = computeGraphLayoutPositions(doc);
  for (const [id, pos] of Object.entries(positions)) {
    if (doc.nodes[id]) doc.nodes[id].position = pos;
  }

  return doc;
}

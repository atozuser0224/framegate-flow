import { useRef, useState } from "react";
import type React from "react";
import {
  Activity,
  ArrowUpRight,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  Flame,
  FolderKanban,
  Home,
  Layers,
  Lock,
  MessageSquarePlus,
  Move,
  PieChart,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Wallet,
  Wand2,
  Zap
} from "lucide-react";
import {
  findNodeRootPageId,
  resolveTokenValue,
  type AlignCross,
  type AlignMain,
  type FigmaDocument,
  type FigmaNode,
  type NodeMotionConfig,
  type ThemeMode,
  type VisualAccentTone,
  type VisualBarPoint
} from "../../../shared/figma-schema";
import type { BlockPresetId } from "../../../shared/design-blocks";
import { resolveNodeMotionProps } from "../../../shared/motion-styles";
import { useFigmaStore } from "../store/useFigmaStore";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  calendar: Calendar,
  clock: Clock,
  sparkles: Sparkles,
  trending: TrendingUp,
  award: Award,
  users: Users,
  chart: BarChart3,
  check: CheckCircle2,
  zap: Zap,
  wallet: Wallet,
  card: CreditCard,
  pie: PieChart,
  send: Send,
  shield: ShieldCheck,
  layers: Layers,
  settings: Settings,
  search: Search,
  filter: SlidersHorizontal,
  bell: Bell,
  plus: Plus,
  book: BookOpen,
  target: Target,
  activity: Activity,
  kanban: FolderKanban,
  home: Home,
  compass: Compass,
  flame: Flame
};

function renderVisualIcon(
  iconName: string | undefined,
  color: string,
  sizePx = 14
): React.ReactNode {
  if (!iconName) return null;
  const IconComp = ICON_MAP[iconName.toLowerCase()];
  if (!IconComp) return null;
  return (
    <IconComp
      style={{
        width: sizePx,
        height: sizePx,
        color,
        flexShrink: 0,
        strokeWidth: 2
      }}
    />
  );
}

function resolveToneColors(
  tone: VisualAccentTone | undefined,
  brandColor: string,
  dangerColor: string,
  textSecondary: string,
  isDark: boolean
): { fg: string; softBg: string; softBorder: string } {
  switch (tone) {
    case "emerald":
      return {
        fg: isDark ? "#34D399" : "#059669",
        softBg: isDark ? "rgba(16, 185, 129, 0.16)" : "rgba(16, 185, 129, 0.12)",
        softBorder: isDark ? "rgba(52, 211, 153, 0.34)" : "rgba(5, 150, 105, 0.28)"
      };
    case "amber":
      return {
        fg: isDark ? "#FBBF24" : "#D97706",
        softBg: isDark ? "rgba(245, 158, 11, 0.16)" : "rgba(245, 158, 11, 0.12)",
        softBorder: isDark ? "rgba(251, 191, 36, 0.34)" : "rgba(217, 119, 6, 0.28)"
      };
    case "rose":
      return {
        fg: dangerColor,
        softBg: isDark ? "rgba(244, 63, 94, 0.16)" : "rgba(225, 29, 72, 0.11)",
        softBorder: isDark ? "rgba(251, 113, 133, 0.34)" : "rgba(225, 29, 72, 0.26)"
      };
    case "cyan":
      return {
        fg: isDark ? "#38BDF8" : "#0284C7",
        softBg: isDark ? "rgba(56, 189, 248, 0.16)" : "rgba(2, 132, 199, 0.11)",
        softBorder: isDark ? "rgba(56, 189, 248, 0.34)" : "rgba(2, 132, 199, 0.26)"
      };
    case "neutral":
      return {
        fg: textSecondary,
        softBg: isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(100, 116, 139, 0.10)",
        softBorder: isDark ? "rgba(148, 163, 184, 0.25)" : "rgba(100, 116, 139, 0.22)"
      };
    case "brand":
    default:
      return {
        fg: brandColor,
        softBg: `color-mix(in srgb, ${brandColor} 14%, transparent)`,
        softBorder: `color-mix(in srgb, ${brandColor} 32%, transparent)`
      };
  }
}

function renderMiniSparkline(points: number[], color: string, gradId: string): React.ReactNode {
  if (points.length < 2) return null;
  const w = 180;
  const h = 28;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const coords = points.map((p, idx) => {
    const x = (idx / (points.length - 1)) * w;
    const y = h - 4 - ((p - min) / span) * (h - 8);
    return { x, y };
  });
  const linePath = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${w} ${h} L 0 ${h} Z`;
  const last = coords[coords.length - 1];

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-[28px] overflow-visible pointer-events-none mt-1"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.34" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="3" fill={color} />
    </svg>
  );
}

function renderMiniBars(
  bars: VisualBarPoint[],
  accentColor: string,
  mutedBarColor: string,
  labelColor: string
): React.ReactNode {
  if (bars.length === 0) return null;
  const maxVal = Math.max(...bars.map((b) => b.value), 1);

  return (
    <div className="w-full pt-1.5 pointer-events-none select-none">
      <div className="h-[72px] flex items-end gap-2 w-full">
        {bars.map((bar, idx) => {
          const pct = Math.max(12, Math.round((bar.value / maxVal) * 100));
          return (
            <div key={`${bar.label}-${idx}`} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 min-w-0">
              <div className="w-full flex-1 flex items-end justify-center">
                <div
                  className="w-full max-w-[24px] rounded-t-sm transition-all"
                  style={{
                    height: `${pct}%`,
                    backgroundColor: bar.highlight ? accentColor : mutedBarColor
                  }}
                />
              </div>
              <span
                className="text-[10px] font-medium truncate max-w-full"
                style={{ color: bar.highlight ? accentColor : labelColor }}
              >
                {bar.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function mapJustify(align: AlignMain): React.CSSProperties["justifyContent"] {
  switch (align) {
    case "CENTER":
      return "center";
    case "END":
      return "flex-end";
    case "SPACE_BETWEEN":
      return "space-between";
    case "START":
    default:
      return "flex-start";
  }
}

function mapItems(align: AlignCross): React.CSSProperties["alignItems"] {
  switch (align) {
    case "CENTER":
      return "center";
    case "END":
      return "flex-end";
    case "STRETCH":
      return "stretch";
    case "START":
    default:
      return "flex-start";
  }
}

function resolveNum(
  mode: ThemeMode | undefined,
  key: string | undefined,
  fallback = 0
): number {
  const v = resolveTokenValue(mode, key);
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const parsed = parseFloat(v);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

function resolveStr(
  mode: ThemeMode | undefined,
  key: string | undefined
): string | undefined {
  const v = resolveTokenValue(mode, key);
  return typeof v === "string" ? v : undefined;
}

export function SceneNodeRenderer({
  doc,
  nodeId,
  themeMode,
  isRoot = false,
  parentDirection = "VERTICAL",
  siblingIndex = 0,
  parentMotion
}: {
  doc: FigmaDocument;
  nodeId: string;
  themeMode: ThemeMode | undefined;
  isRoot?: boolean;
  parentDirection?: "HORIZONTAL" | "VERTICAL";
  siblingIndex?: number;
  parentMotion?: NodeMotionConfig;
}) {
  const selectedNodeId = useFigmaStore((s) => s.selectedNodeId);
  const flowNavigateMode = useFigmaStore((s) => s.flowNavigateMode);
  const flowWalkthroughOpen = useFigmaStore((s) => s.flowWalkthroughOpen);
  const flowInteractionMode = useFigmaStore((s) => s.flowInteractionMode);
  const protoActiveModalId = useFigmaStore((s) => s.protoActiveModalId);
  const protoFilterKeyword = useFigmaStore((s) => s.protoFilterKeyword);
  const protoInputValues = useFigmaStore((s) => s.protoInputValues);
  const autoHarmonize = useFigmaStore((s) => s.autoHarmonize);
  const viewportPreset = useFigmaStore((s) => s.viewportPreset);
  const zoom = useFigmaStore((s) => s.zoom);
  const draggingBlockId = useFigmaStore((s) => s.draggingBlockId);
  const dropTargetNodeId = useFigmaStore((s) => s.dropTargetNodeId);
  const draggingNodeId = useFigmaStore((s) => s.draggingNodeId);
  const nodeDropTargetId = useFigmaStore((s) => s.nodeDropTargetId);
  const nodeDropPlacement = useFigmaStore((s) => s.nodeDropPlacement);
  const setSelectedNodeId = useFigmaStore((s) => s.setSelectedNodeId);
  const setContextMenu = useFigmaStore((s) => s.setContextMenu);
  const setMotionModalOpen = useFigmaStore((s) => s.setMotionModalOpen);
  const focusWireframeNode = useFigmaStore((s) => s.focusWireframeNode);
  const executeNodeInteraction = useFigmaStore((s) => s.executeNodeInteraction);
  const setProtoInputValue = useFigmaStore((s) => s.setProtoInputValue);
  const tagNodeInChat = useFigmaStore((s) => s.tagNodeInChat);
  const setDropTargetNodeId = useFigmaStore((s) => s.setDropTargetNodeId);
  const insertDesignBlock = useFigmaStore((s) => s.insertDesignBlock);
  const setDraggingNodeId = useFigmaStore((s) => s.setDraggingNodeId);
  const setNodeDropTargetId = useFigmaStore((s) => s.setNodeDropTargetId);
  const moveRootNode = useFigmaStore((s) => s.moveRootNode);
  const reorderOrReparentNode = useFigmaStore((s) => s.reorderOrReparentNode);
  const resizeNode = useFigmaStore((s) => s.resizeNode);
  const updateNodeProperties = useFigmaStore((s) => s.updateNodeProperties);
  const harmonizeAroundNode = useFigmaStore((s) => s.harmonizeAroundNode);
  const showToast = useFigmaStore((s) => s.showToast);

  const [inlineEditing, setInlineEditing] = useState(false);
  const [inlineDraft, setInlineDraft] = useState("");
  const [resizePreview, setResizePreview] = useState<{ width: number; height: number } | null>(null);
  const hostRef = useRef<HTMLElement | null>(null);

  const node: FigmaNode | undefined = doc.nodes[nodeId];
  if (!node || !node.visible) return null;

  const isSelected = selectedNodeId === node.id;
  const pendingReqCount = (doc.aiRequests ?? []).filter(
    (r) => r.status === "pending" && r.targetNodeId === node.id
  ).length;
  const previewState = doc.previewState;
  const isWireframe = doc.workspaceStage === "wireframe";
  const rootPageId = isRoot ? findNodeRootPageId(doc, node.id) : null;
  const isActivePageRoot = isRoot && rootPageId === doc.activePageId;

  const rawFill = resolveStr(themeMode, node.styleTokens.fillToken);
  const rawStroke = resolveStr(themeMode, node.styleTokens.strokeToken);
  const rawTextColor = resolveStr(themeMode, node.styleTokens.textColorToken);

  const glassFill = !isWireframe ? resolveStr(themeMode, "surface.glassFill") : undefined;
  const backdropBlur = !isWireframe ? resolveNum(themeMode, "surface.backdropBlur", 0) : 0;
  const canvasGradient = !isWireframe ? resolveStr(themeMode, "surface.canvasGradient") : undefined;
  const surfaceShadow = !isWireframe ? resolveStr(themeMode, "surface.shadow") : undefined;
  const buttonShadow = !isWireframe ? resolveStr(themeMode, "surface.buttonShadow") : undefined;
  const strokeWidth = !isWireframe ? resolveNum(themeMode, "surface.strokeWidth", 1) : 1;

  const isSurfaceContainer =
    node.styleTokens.fillToken === "color.bg.surface" &&
    (node.type === "FRAME" || node.type === "MODAL" || node.type === "INPUT");

  const isLayoutWrapper =
    !isRoot &&
    node.type === "FRAME" &&
    !rawStroke &&
    (node.styleTokens.radiusToken === "radius.none" || !node.styleTokens.radiusToken);

  const isTransparentLayoutWrapper =
    isLayoutWrapper ||
    (!isRoot &&
      !isWireframe &&
      node.type === "FRAME" &&
      !rawStroke &&
      node.styleTokens.fillToken === "color.bg.canvas" &&
      Boolean(canvasGradient));

  const isDarkTheme = themeMode?.isDark ?? true;
  const brandColor = resolveStr(themeMode, "color.brand.primary") ?? "#5E6AD2";
  const dangerColor = resolveStr(themeMode, "color.danger") ?? "#E5484D";
  const textSecondary = resolveStr(themeMode, "color.text.secondary") ?? "#9BA3B4";
  const borderColor = resolveStr(themeMode, "color.border") ?? "#262C3A";
  const surfaceColor = resolveStr(themeMode, "color.bg.surface") ?? "#141820";

  const tonePalette = resolveToneColors(
    node.visual?.accentTone,
    brandColor,
    dangerColor,
    textSecondary,
    isDarkTheme
  );

  const isActiveNavButton = node.type === "BUTTON" && node.visual?.variant === "nav_active";
  const isHeroCard = !isWireframe && node.type === "FRAME" && node.visual?.variant === "hero";

  const activeNavBg = isDarkTheme ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.06)";

  const fill = isWireframe
    ? isTransparentLayoutWrapper
      ? "transparent"
      : node.type === "BUTTON"
        ? node.styleTokens.fillToken === "color.brand.primary"
          ? "#1D4ED8"
          : isActiveNavButton
            ? "rgba(255, 255, 255, 0.08)"
            : "#1E293B"
        : isRoot
          ? "#0F172A"
          : node.type === "INPUT"
            ? "#0F172A"
            : node.type === "BADGE"
              ? tonePalette.softBg
              : "#162032"
    : isTransparentLayoutWrapper
      ? "transparent"
      : node.type === "BADGE" && node.visual?.accentTone
        ? tonePalette.softBg
        : isActiveNavButton
          ? activeNavBg
          : glassFill && isSurfaceContainer
            ? glassFill
            : rawFill;
  const stroke = isWireframe
    ? isTransparentLayoutWrapper
      ? undefined
      : node.type === "BUTTON"
        ? isActiveNavButton
          ? "#475569"
          : "#334155"
        : node.type === "BADGE" && node.visual?.accentTone
          ? tonePalette.softBorder
          : rawStroke || node.type === "FRAME" || node.type === "MODAL" || node.type === "INPUT"
            ? "#334155"
            : undefined
    : isTransparentLayoutWrapper
      ? undefined
      : node.type === "BADGE" && node.visual?.accentTone
        ? tonePalette.softBorder
        : isActiveNavButton
          ? undefined
          : rawStroke;
  const textColor = isWireframe
    ? node.type === "BUTTON"
      ? "#F8FAFC"
      : node.type === "BADGE" && node.visual?.accentTone
        ? tonePalette.fg
        : node.styleTokens.textColorToken === "color.text.secondary"
          ? "#94A3B8"
          : "#E2E8F0"
    : node.type === "BADGE" && node.visual?.accentTone
      ? tonePalette.fg
      : isActiveNavButton
        ? (resolveStr(themeMode, "color.text.primary") ?? rawTextColor)
        : rawTextColor;

  const radius = isWireframe
    ? node.type === "BUTTON" || node.type === "INPUT"
      ? 8
      : node.type === "BADGE"
        ? 9999
        : 10
    : node.styleTokens.radiusToken
      ? resolveNum(themeMode, node.styleTokens.radiusToken, 0)
      : undefined;
  const fontSize = node.styleTokens.fontSizeToken
    ? resolveNum(themeMode, node.styleTokens.fontSizeToken, 14)
    : undefined;
  const fontFamily = resolveStr(themeMode, "font.family.sans");

  const motionProps = resolveNodeMotionProps(
    node,
    themeMode,
    siblingIndex,
    parentMotion
  );

  const effectiveBorderWidth =
    stroke &&
    (strokeWidth > 0 || node.type === "INPUT" || node.type === "BUTTON" || node.type === "BADGE")
      ? Math.max(1, strokeWidth)
      : 0;

  const computedShadow =
    isTransparentLayoutWrapper
      ? undefined
      : !isWireframe && node.type === "BUTTON" && buttonShadow && buttonShadow !== "none"
        ? buttonShadow
        : !isWireframe && (isSurfaceContainer || node.type === "MODAL") && surfaceShadow && surfaceShadow !== "none"
          ? surfaceShadow
          : node.type === "MODAL"
            ? "0 20px 50px rgba(0,0,0,0.45)"
            : undefined;

  const isDropTarget = dropTargetNodeId === node.id;
  const isNodeDropTarget = nodeDropTargetId === node.id && draggingNodeId !== node.id;
  const canDragChildNode = !isRoot && !node.locked && !inlineEditing;

  const isDescendantCheck = (ancestorId: string, curId: string | null): boolean => {
    let probe = curId;
    const seen = new Set<string>();
    while (probe) {
      if (probe === ancestorId) return true;
      if (seen.has(probe)) break;
      seen.add(probe);
      probe = doc.nodes[probe]?.parentId ?? null;
    }
    return false;
  };

  const handleNodeDragStart = (e: React.DragEvent) => {
    if (!canDragChildNode) {
      e.preventDefault();
      return;
    }
    e.stopPropagation();
    e.dataTransfer.setData("application/x-framegate-node", node.id);
    e.dataTransfer.effectAllowed = "move";
    setDraggingNodeId(node.id);
  };

  const handleNodeDragEnd = (e: React.DragEvent) => {
    e.stopPropagation();
    setDraggingNodeId(null);
  };

  const computeNodeDropPlacement = (
    e: React.DragEvent
  ): "inside" | "before" | "after" => {
    const isContainer = node.type === "FRAME" || node.type === "MODAL";
    if (!node.parentId) return "inside";
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const isRow = parentDirection === "HORIZONTAL";
    const ratio = isRow
      ? (e.clientX - rect.left) / Math.max(1, rect.width)
      : (e.clientY - rect.top) / Math.max(1, rect.height);
    if (!isContainer) {
      return ratio < 0.5 ? "before" : "after";
    }
    if (ratio < 0.16) return "before";
    if (ratio > 0.84) return "after";
    return "inside";
  };

  const handleDragOverAny = (e: React.DragEvent) => {
    const hasBlock =
      Boolean(draggingBlockId) ||
      e.dataTransfer.types.includes("application/x-framegate-block");
    if (hasBlock) {
      if (node.type !== "FRAME" && node.type !== "MODAL") return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "copy";
      if (dropTargetNodeId !== node.id) {
        setDropTargetNodeId(node.id);
      }
      return;
    }

    const hasNode =
      Boolean(draggingNodeId) ||
      e.dataTransfer.types.includes("application/x-framegate-node");
    if (hasNode && draggingNodeId !== node.id) {
      if (draggingNodeId && isDescendantCheck(draggingNodeId, node.id)) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "move";
      const placement = computeNodeDropPlacement(e);
      if (nodeDropTargetId !== node.id || nodeDropPlacement !== placement) {
        setNodeDropTargetId(node.id, placement);
      }
    }
  };

  const handleDropAny = (e: React.DragEvent) => {
    const bId = (e.dataTransfer.getData("application/x-framegate-block") ||
      draggingBlockId) as BlockPresetId | "";
    if (bId && (node.type === "FRAME" || node.type === "MODAL")) {
      e.preventDefault();
      e.stopPropagation();
      const targetPage = rootPageId ?? findNodeRootPageId(doc, node.id) ?? doc.activePageId;
      insertDesignBlock(bId, node.id, targetPage);
      return;
    }

    const draggedId =
      e.dataTransfer.getData("application/x-framegate-node") || draggingNodeId || "";
    if (draggedId && draggedId !== node.id && !isDescendantCheck(draggedId, node.id)) {
      e.preventDefault();
      e.stopPropagation();
      const placement = computeNodeDropPlacement(e);
      if (placement !== "inside" && node.parentId) {
        const idx = placement === "before" ? siblingIndex : siblingIndex + 1;
        reorderOrReparentNode(draggedId, node.parentId, idx);
      } else {
        reorderOrReparentNode(draggedId, node.id);
      }
    }
  };

  const handleNodeContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedNodeId(node.id);
    setContextMenu({ nodeId: node.id, x: e.clientX, y: e.clientY });
  };

  const startRootDragMove = (e: React.MouseEvent) => {
    if (!isRoot || node.locked || e.button !== 0) return;
    if ((e.target as HTMLElement)?.closest('[role="button"]')) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedNodeId(node.id);
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = node.position.x;
    const origY = node.position.y;
    const curZoom = zoom || 1;

    const onMove = (mv: MouseEvent) => {
      const nextX = Math.round((origX + (mv.clientX - startX) / curZoom) / 4) * 4;
      const nextY = Math.round((origY + (mv.clientY - startY) / curZoom) / 4) * 4;
      moveRootNode(node.id, { x: nextX, y: nextY }, false);
    };
    const onUp = (up: MouseEvent) => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      const finalX = Math.round((origX + (up.clientX - startX) / curZoom) / 4) * 4;
      const finalY = Math.round((origY + (up.clientY - startY) / curZoom) / 4) * 4;
      if (finalX !== origX || finalY !== origY) {
        moveRootNode(node.id, { x: finalX, y: finalY }, true);
      }
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const startResizeDrag = (e: React.MouseEvent) => {
    if (node.locked || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const curZoom = zoom || 1;
    const rect = hostRef.current?.getBoundingClientRect();
    const initW = rect ? Math.round(rect.width / curZoom) : node.size.width || 160;
    const initH = rect ? Math.round(rect.height / curZoom) : node.size.height || 44;
    const startX = e.clientX;
    const startY = e.clientY;

    const onMove = (mv: MouseEvent) => {
      const nextW = Math.max(48, Math.round((initW + (mv.clientX - startX) / curZoom) / 2) * 2);
      const nextH = Math.max(24, Math.round((initH + (mv.clientY - startY) / curZoom) / 2) * 2);
      setResizePreview({ width: nextW, height: nextH });
    };
    const onUp = (up: MouseEvent) => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      const finalW = Math.max(48, Math.round((initW + (up.clientX - startX) / curZoom) / 2) * 2);
      const finalH = Math.max(24, Math.round((initH + (up.clientY - startY) / curZoom) / 2) * 2);
      setResizePreview(null);
      resizeNode(node.id, {
        width: finalW,
        height: finalH,
        widthMode: "FIXED",
        heightMode: node.type === "FRAME" && !isRoot ? "FIXED" : node.size.heightMode
      });
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const beginInlineEdit = (e: React.MouseEvent) => {
    if (node.locked) return;
    e.stopPropagation();
    const initial =
      node.type === "INPUT"
        ? node.placeholder ?? ""
        : node.textContent ?? "";
    setInlineDraft(initial);
    setInlineEditing(true);
  };

  const commitInlineEdit = () => {
    setInlineEditing(false);
    const trimmed = inlineDraft.trim();
    if (!trimmed) return;
    if (node.type === "INPUT") {
      if (trimmed !== node.placeholder) {
        updateNodeProperties(node.id, { placeholder: trimmed }, false);
      }
    } else if (trimmed !== node.textContent) {
      updateNodeProperties(node.id, { textContent: trimmed }, false);
    }
  };

  const dropBarShadow =
    isNodeDropTarget && nodeDropPlacement !== "inside"
      ? parentDirection === "HORIZONTAL"
        ? nodeDropPlacement === "before"
          ? "-4px 0 0 0 #0D99FF"
          : "4px 0 0 0 #0D99FF"
        : nodeDropPlacement === "before"
          ? "0 -4px 0 0 #0D99FF"
          : "0 4px 0 0 #0D99FF"
      : undefined;

  const isWalkthroughPlay = flowWalkthroughOpen && flowInteractionMode === "play";
  const isProtoModalSpotlight = isRoot && node.type === "MODAL" && protoActiveModalId === node.id;
  const isRowFilteredOut =
    Boolean(protoFilterKeyword) &&
    node.type === "FRAME" &&
    /Row_/i.test(node.id) &&
    !`${node.name} ${node.textContent ?? ""} ${node.childrenIds.map((cid) => doc.nodes[cid]?.textContent ?? "").join(" ")}`
      .toLowerCase()
      .includes(protoFilterKeyword);

  const outlineStyle = isDropTarget
    ? "2px dashed #10B981"
    : isNodeDropTarget && nodeDropPlacement === "inside"
      ? "2px dashed #0D99FF"
      : isProtoModalSpotlight
        ? "3px solid #A259FF"
        : isSelected
          ? "2px solid #0D99FF"
          : isActivePageRoot && node.type !== "MODAL"
            ? "1px solid rgba(13, 153, 255, 0.45)"
            : undefined;

  const baseStyle: React.CSSProperties = {
    position: isRoot ? "absolute" : "relative",
    left: isRoot ? node.position.x : undefined,
    top: isRoot ? node.position.y : undefined,
    backgroundColor: fill,
    ...(node.visual?.variant === "canvas_stage"
      ? {
          backgroundImage: `radial-gradient(${
            isDarkTheme ? "rgba(148, 163, 184, 0.24)" : "rgba(100, 116, 139, 0.28)"
          } 1px, transparent 1px)`,
          backgroundSize: "16px 16px"
        }
      : {}),
    ...(isRoot && node.type !== "MODAL" && canvasGradient
      ? { background: canvasGradient }
      : {}),
    border:
      stroke && effectiveBorderWidth > 0
        ? `${effectiveBorderWidth}px ${isWireframe ? "dashed" : "solid"} ${stroke}`
        : undefined,
    borderRadius: radius,
    ...(backdropBlur > 0 && isSurfaceContainer && !isTransparentLayoutWrapper
      ? {
          backdropFilter: `blur(${backdropBlur}px) saturate(165%)`,
          WebkitBackdropFilter: `blur(${backdropBlur}px) saturate(165%)`
        }
      : {}),
    ...(dropBarShadow
      ? { boxShadow: dropBarShadow }
      : computedShadow
        ? { boxShadow: computedShadow }
        : {}),
    ...(isHeroCard || (!dropBarShadow && !isTransparentLayoutWrapper && isSurfaceContainer && !isWireframe && themeMode?.styleLanguage === "glassmorphism")
      ? {
          boxShadow: `${computedShadow ? `${computedShadow}, ` : ""}inset 0 1px 0 rgba(255,255,255,${isDarkTheme ? "0.14" : "0.65"})`
        }
      : {}),
    color: textColor,
    fontSize,
    fontWeight: node.styleTokens.fontWeight,
    fontFamily,
    letterSpacing: fontSize && fontSize >= 20 ? "-0.025em" : undefined,
    lineHeight: fontSize && fontSize >= 20 ? 1.25 : 1.45,
    fontVariantNumeric: "tabular-nums",
    outline: outlineStyle,
    outlineOffset: isSelected || isDropTarget || isProtoModalSpotlight ? "2px" : undefined,
    opacity: isRowFilteredOut
      ? 0.22
      : isRoot && !isActivePageRoot && node.type !== "MODAL"
        ? 0.88
        : 1,
    transition:
      "background-color 160ms ease, border-color 160ms ease, border-radius 160ms ease, box-shadow 160ms ease, opacity 150ms ease",
    cursor: "pointer",
    ...(motionProps.stylePatch as React.CSSProperties)
  };

  if (node.type !== "TEXT") {
    if (isRoot && node.type !== "MODAL" && viewportPreset !== "desktop") {
      const targetMax = viewportPreset === "mobile" ? 390 : 768;
      const targetH = viewportPreset === "mobile" ? 844 : 1024;
      baseStyle.width = Math.min(targetMax, node.size.width || targetMax);
      baseStyle.maxWidth = targetMax;
      baseStyle.height = targetH;
      baseStyle.overflowY = "auto";
      baseStyle.overflowX = "hidden";
      baseStyle.flexShrink = 0;
    } else if (node.size.widthMode === "FIXED" && node.size.width > 0) {
      baseStyle.width = node.size.width;
      baseStyle.flexShrink = 0;
    } else if (node.size.widthMode === "FILL" && !isRoot) {
      if (parentDirection === "HORIZONTAL") {
        baseStyle.flex = 1;
        baseStyle.minWidth = 0;
      } else {
        baseStyle.width = "100%";
      }
    }

    if (isRoot && node.type === "FRAME" && viewportPreset === "desktop") {
      baseStyle.height = node.size.height > 0 ? node.size.height : 800;
      baseStyle.flexShrink = 0;
    } else if (node.size.heightMode === "FIXED" && node.size.height > 0) {
      baseStyle.height = node.size.height;
    } else if (node.size.heightMode === "FILL" && !isRoot) {
      if (parentDirection === "VERTICAL") {
        baseStyle.flex = 1;
        baseStyle.minHeight = 0;
      } else {
        baseStyle.alignSelf = "stretch";
        baseStyle.minHeight = 0;
      }
      if (node.type === "FRAME") {
        baseStyle.overflowY = "auto";
        baseStyle.overflowX = "hidden";
      }
    } else if (!isRoot && node.type === "FRAME") {
      baseStyle.minHeight = 0;
    }

    if (node.autoLayout.enabled) {
      baseStyle.display = "flex";
      baseStyle.flexDirection =
        viewportPreset === "mobile" &&
        node.autoLayout.direction === "HORIZONTAL" &&
        node.childrenIds.length >= 2 &&
        (node.size.width === 0 || node.size.width > 420)
          ? "column"
          : node.autoLayout.direction === "HORIZONTAL"
            ? "row"
            : "column";
      if (viewportPreset !== "desktop" && node.autoLayout.direction === "HORIZONTAL") {
        baseStyle.flexWrap = "wrap";
      }
      baseStyle.gap = resolveNum(themeMode, node.autoLayout.gapToken, 0);
      const px = resolveNum(themeMode, node.autoLayout.paddingXToken, 0);
      const py = resolveNum(themeMode, node.autoLayout.paddingYToken, 0);
      if (px > 0 || py > 0) {
        baseStyle.padding = `${py}px ${px}px`;
      }
      baseStyle.justifyContent = mapJustify(node.autoLayout.alignMain);
      baseStyle.alignItems = mapItems(node.autoLayout.alignCross);
    }
  }

  if (resizePreview) {
    baseStyle.width = resizePreview.width;
    baseStyle.height = resizePreview.height;
    if (isRoot && node.type === "FRAME") {
      baseStyle.minHeight = resizePreview.height;
    }
    baseStyle.flex = undefined;
  }

  if (node.type === "MODAL" && !baseStyle.boxShadow) {
    baseStyle.boxShadow = "0 20px 50px rgba(0,0,0,0.45)";
  }

  const isFlowJumpButton =
    node.type === "BUTTON" &&
    (node.actionBinding?.behavior === "NAVIGATE_PAGE" ||
      node.actionBinding?.behavior === "OPEN_MODAL" ||
      node.actionBinding?.behavior === "CLOSE_MODAL");

  const handleSelectOrNavigate = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (isWalkthroughPlay && !e.altKey && node.type === "BUTTON" && node.actionBinding) {
      setSelectedNodeId(node.id);
      void executeNodeInteraction(node.id);
      return;
    }

    if (isRoot && rootPageId && rootPageId !== doc.activePageId && node.type !== "MODAL") {
      focusWireframeNode(node.id, rootPageId);
      return;
    }

    setSelectedNodeId(node.id);
    if (node.type === "BUTTON" && node.actionBinding && flowNavigateMode && !isFlowJumpButton) {
      showToast(node.actionBinding.feedbackText);
    }
  };

  const handleJumpAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isFlowJumpButton || !node.actionBinding) return;
    focusWireframeNode(
      node.actionBinding.targetNodeId,
      node.actionBinding.targetPageId,
      node.actionBinding.transitionPreset
    );
    showToast(node.actionBinding.feedbackText);
  };

  const rootHeaderBadge = (isRoot || isSelected || node.locked || pendingReqCount > 0) && (
    <div
      onMouseDown={startRootDragMove}
      title={isRoot && !node.locked ? "드래그하여 아트보드/모달 위치 이동" : undefined}
      className="absolute -top-6 left-0 flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono whitespace-nowrap z-30 shadow-sm"
      style={{
        backgroundColor: isSelected
          ? "#0D99FF"
          : node.type === "MODAL"
            ? "#A259FF"
            : isActivePageRoot
              ? "#1D4ED8"
              : "#2C2C2C",
        color: "#FFFFFF",
        border: isSelected ? "none" : "1px solid #3E3E3E",
        cursor: isRoot && !node.locked ? "grab" : undefined
      }}
    >
      {isRoot && !node.locked && <Move className="w-2.5 h-2.5 opacity-80 shrink-0" />}
      {node.locked && <Lock className="w-2.5 h-2.5 text-[#FBBF24]" />}
      <span className="pointer-events-none">{node.name}</span>
      {node.type === "MODAL" && <span className="opacity-80 pointer-events-none">· MODAL</span>}
      {pendingReqCount > 0 && (
        <span className="px-1 rounded bg-[#A259FF] text-white text-[9px] pointer-events-none">
          💬{pendingReqCount}
        </span>
      )}
      {isSelected && (
        <>
          <span
            role="button"
            tabIndex={0}
            title="옆 AI 채팅창에 @태그로 추가해 수정 요청"
            onClick={(e) => {
              e.stopPropagation();
              tagNodeInChat(node.id);
            }}
            className="ml-1 px-1.5 py-0.2 rounded bg-[#A259FF] hover:bg-[#9147F5] text-white font-semibold cursor-pointer inline-flex items-center gap-0.5 shadow-sm"
          >
            <MessageSquarePlus className="w-2.5 h-2.5" />
            <span>요청</span>
          </span>
          {!node.locked && !isRoot && (
            <span
              role="button"
              tabIndex={0}
              title="이 요소 기준으로 주변 배치·크기·정렬 AI 다듬기"
              onClick={(e) => {
                e.stopPropagation();
                harmonizeAroundNode(node.id);
              }}
              className="px-1.5 py-0.2 rounded bg-[#10B981] hover:bg-[#059669] text-white font-semibold cursor-pointer inline-flex items-center gap-0.5"
            >
              <Wand2 className="w-2.5 h-2.5" />
              <span>정돈</span>
            </span>
          )}
          <span
            role="button"
            tabIndex={0}
            title="이 컴포넌트 모션 설정"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedNodeId(node.id);
              setMotionModalOpen(true);
            }}
            className="px-1 py-0.2 rounded bg-black/30 hover:bg-[#A259FF] cursor-pointer inline-flex items-center gap-0.5"
          >
            <Sparkles className="w-2.5 h-2.5" />
            <span>모션</span>
          </span>
          {isFlowJumpButton && node.actionBinding && (
            <span
              role="button"
              tabIndex={0}
              title={`'${node.actionBinding.targetNodeId}' 화면으로 이동`}
              onClick={handleJumpAction}
              className="px-1 py-0.2 rounded bg-black/30 hover:bg-[#1D4ED8] cursor-pointer inline-flex items-center gap-0.5"
            >
              <ArrowUpRight className="w-2.5 h-2.5" />
              <span>이동</span>
            </span>
          )}
        </>
      )}
    </div>
  );

  const resizeHandle = isSelected && !node.locked && node.type !== "TEXT" && (
    <span
      data-resize-handle="true"
      title="드래그하여 크기 조절 (주변 자동 다듬기)"
      onMouseDown={startResizeDrag}
      onClick={(e) => e.stopPropagation()}
      className="absolute -bottom-1.5 -right-1.5 w-3 h-3 rounded-sm bg-white border-2 border-[#0D99FF] shadow cursor-nwse-resize z-40"
    />
  );

  const nodeDropPill = isNodeDropTarget && (
    <div className="absolute -top-6 right-0 px-2 py-0.5 rounded bg-[#0D99FF] text-white text-[10px] font-semibold whitespace-nowrap z-40 shadow-md pointer-events-none">
      {autoHarmonize ? "✨ 여기에 이동 + 주변 정돈" : "여기에 이동"} ({node.name})
    </div>
  );

  if (node.type === "TEXT") {
    const v = node.visual;
    const hasRichTextLayout = Boolean(v?.eyebrow || v?.subtext || v?.iconName || v?.avatarText || v?.metricRight);
    if (inlineEditing) {
      return (
        <input
          type="text"
          autoFocus
          value={inlineDraft}
          onChange={(e) => setInlineDraft(e.target.value)}
          onBlur={commitInlineEdit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitInlineEdit();
            if (e.key === "Escape") setInlineEditing(false);
          }}
          onClick={(e) => e.stopPropagation()}
          style={{
            ...baseStyle,
            outline: "2px solid #0D99FF",
            background: "rgba(13,153,255,0.12)",
            padding: "2px 6px",
            borderRadius: 4
          }}
        />
      );
    }
    if (!hasRichTextLayout) {
      return (
        <span
          ref={(el) => { hostRef.current = el; }}
          data-canvas-node-id={node.id}
          draggable={canDragChildNode}
          onDragStart={handleNodeDragStart}
          onDragEnd={handleNodeDragEnd}
          onDragOver={handleDragOverAny}
          onDrop={handleDropAny}
          onContextMenu={handleNodeContextMenu}
          onDoubleClick={beginInlineEdit}
          className={motionProps.className}
          onClick={handleSelectOrNavigate}
          style={baseStyle}
        >
          {nodeDropPill}
          {(isSelected || pendingReqCount > 0) && rootHeaderBadge}
          {node.textContent}
        </span>
      );
    }

    return (
      <div
        ref={(el) => { hostRef.current = el; }}
        data-canvas-node-id={node.id}
        draggable={canDragChildNode}
        onDragStart={handleNodeDragStart}
        onDragEnd={handleNodeDragEnd}
        onDragOver={handleDragOverAny}
        onDrop={handleDropAny}
        onContextMenu={handleNodeContextMenu}
        onDoubleClick={beginInlineEdit}
        className={motionProps.className}
        onClick={handleSelectOrNavigate}
        style={{
          ...baseStyle,
          display: "flex",
          flexDirection: "row",
          alignItems: v?.subtext ? "flex-start" : "center",
          justifyContent: "space-between",
          gap: 10
        }}
      >
        {nodeDropPill}
        {(isSelected || pendingReqCount > 0) && rootHeaderBadge}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {v?.avatarText && (
            <div
              className="w-7 h-7 rounded-md flex items-center justify-center font-bold text-[11px] shrink-0"
              style={{
                backgroundColor: isDarkTheme ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.06)",
                border: `1px solid ${borderColor}`,
                color: textColor ?? tonePalette.fg
              }}
            >
              {v.avatarText}
            </div>
          )}
          {!v?.avatarText && v?.iconName && (
            <span className="inline-flex items-center justify-center shrink-0 mt-0.5">
              {renderVisualIcon(
                v.iconName,
                v.accentTone && v.accentTone !== "neutral" ? tonePalette.fg : textSecondary,
                15
              )}
            </span>
          )}
          <div className="flex flex-col min-w-0 flex-1 gap-0.5">
            {v?.eyebrow && (
              <span
                className="text-[10px] font-semibold tracking-wide uppercase"
                style={{ color: tonePalette.fg, letterSpacing: "0.04em" }}
              >
                {v.eyebrow}
              </span>
            )}
            <span className="truncate">{node.textContent}</span>
            {v?.subtext && (
              <span
                className="text-[12px] font-normal truncate"
                style={{ color: textSecondary, lineHeight: 1.35 }}
              >
                {v.subtext}
              </span>
            )}
          </div>
        </div>
        {v?.metricRight && (
          <span
            className="text-[13px] font-semibold shrink-0"
            style={{ color: tonePalette.fg, fontVariantNumeric: "tabular-nums" }}
          >
            {v.metricRight}
          </span>
        )}
      </div>
    );
  }

  if (node.type === "BADGE") {
    return (
      <span
        ref={(el) => { hostRef.current = el; }}
        data-canvas-node-id={node.id}
        draggable={canDragChildNode}
        onDragStart={handleNodeDragStart}
        onDragEnd={handleNodeDragEnd}
        onDragOver={handleDragOverAny}
        onDrop={handleDropAny}
        onContextMenu={handleNodeContextMenu}
        onDoubleClick={beginInlineEdit}
        className={motionProps.className}
        onClick={handleSelectOrNavigate}
        style={{
          ...baseStyle,
          display: "inline-flex",
          alignItems: "center",
          gap: 5,
          paddingLeft: 9,
          paddingRight: 9,
          paddingTop: 4,
          paddingBottom: 4,
          whiteSpace: "nowrap",
          flexShrink: 0
        }}
      >
        {nodeDropPill}
        {(isSelected || pendingReqCount > 0) && rootHeaderBadge}
        {resizeHandle}
        {node.visual?.iconName === "dot" ? (
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: tonePalette.fg }}
          />
        ) : (
          renderVisualIcon(node.visual?.iconName, textColor ?? tonePalette.fg, 11)
        )}
        {inlineEditing ? (
          <input
            type="text"
            autoFocus
            value={inlineDraft}
            onChange={(e) => setInlineDraft(e.target.value)}
            onBlur={commitInlineEdit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitInlineEdit();
              if (e.key === "Escape") setInlineEditing(false);
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-transparent focus:outline-none w-24 text-inherit"
          />
        ) : (
          <span>{node.textContent}</span>
        )}
      </span>
    );
  }

  if (node.type === "INPUT") {
    return (
      <div
        ref={(el) => { hostRef.current = el; }}
        data-canvas-node-id={node.id}
        draggable={canDragChildNode}
        onDragStart={handleNodeDragStart}
        onDragEnd={handleNodeDragEnd}
        onDragOver={handleDragOverAny}
        onDrop={handleDropAny}
        onContextMenu={handleNodeContextMenu}
        onDoubleClick={beginInlineEdit}
        className={motionProps.className}
        onClick={handleSelectOrNavigate}
        style={{
          ...baseStyle,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          opacity: 0.96
        }}
      >
        {nodeDropPill}
        {(isSelected || pendingReqCount > 0) && rootHeaderBadge}
        {resizeHandle}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {renderVisualIcon(node.visual?.iconName ?? "search", textSecondary, 14)}
          {inlineEditing ? (
            <input
              type="text"
              autoFocus
              value={inlineDraft}
              onChange={(e) => setInlineDraft(e.target.value)}
              onBlur={commitInlineEdit}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitInlineEdit();
                if (e.key === "Escape") setInlineEditing(false);
              }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-transparent text-inherit focus:outline-none"
            />
          ) : isWalkthroughPlay ? (
            <input
              type="text"
              value={protoInputValues[node.id] ?? ""}
              onChange={(e) => setProtoInputValue(node.id, e.target.value)}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedNodeId(node.id);
              }}
              placeholder={node.placeholder ?? "테스트 값 입력..."}
              className="w-full bg-transparent text-inherit placeholder:opacity-65 focus:outline-none"
              style={{ fontSize: fontSize ?? 13 }}
            />
          ) : (
            <span
              className="truncate"
              style={{
                color: textSecondary,
                fontSize: fontSize ?? 13
              }}
            >
              {node.placeholder ?? "입력..."}
            </span>
          )}
        </div>
        {node.visual?.shortcutHint && (
          <span
            className="px-1.5 py-0.5 rounded text-[10px] font-mono shrink-0"
            style={{
              backgroundColor: isDarkTheme ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)",
              border: `1px solid ${borderColor}`,
              color: textSecondary
            }}
          >
            {node.visual.shortcutHint}
          </span>
        )}
      </div>
    );
  }

  if (node.type === "BUTTON") {
    let cleanBtnLabel =
      node.visual?.iconName === "plus" && node.textContent?.startsWith("+ ")
        ? node.textContent.slice(2)
        : node.textContent ?? "";
    if (isFlowJumpButton) {
      cleanBtnLabel = cleanBtnLabel.replace(/\s*[→↗]+$/u, "");
    }
    const isSidebarOrFullBtn =
      node.size.widthMode === "FILL" && parentDirection === "VERTICAL";
    const btnStyle: React.CSSProperties = {
      ...baseStyle,
      ...(isSidebarOrFullBtn
        ? {
            justifyContent: "space-between",
            paddingLeft: Math.min(resolveNum(themeMode, node.autoLayout.paddingXToken, 12), 12),
            paddingRight: Math.min(resolveNum(themeMode, node.autoLayout.paddingXToken, 12), 12)
          }
        : {})
    };
    return (
      <button
        ref={(el) => { hostRef.current = el; }}
        type="button"
        data-canvas-node-id={node.id}
        draggable={canDragChildNode}
        onDragStart={handleNodeDragStart}
        onDragEnd={handleNodeDragEnd}
        onDragOver={handleDragOverAny}
        onDrop={handleDropAny}
        onContextMenu={handleNodeContextMenu}
        className={motionProps.className}
        onClick={handleSelectOrNavigate}
        onDoubleClick={(e) => {
          if (e.altKey || !flowNavigateMode || !isFlowJumpButton) {
            beginInlineEdit(e);
          } else {
            handleJumpAction(e);
          }
        }}
        style={btnStyle}
        title={
          isFlowJumpButton
            ? `드래그하여 다른 위치로 이동 · 더블클릭 이동 / Alt+더블클릭 문구 수정`
            : "드래그하여 위치 이동(주변 자동 정돈) · 더블클릭 문구 수정"
        }
      >
        {nodeDropPill}
        {(isSelected || pendingReqCount > 0) && rootHeaderBadge}
        {resizeHandle}
        <span className="inline-flex items-center gap-1.5 min-w-0">
          {renderVisualIcon(node.visual?.iconName, textColor ?? brandColor, 14)}
          {inlineEditing ? (
            <input
              type="text"
              autoFocus
              value={inlineDraft}
              onChange={(e) => setInlineDraft(e.target.value)}
              onBlur={commitInlineEdit}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitInlineEdit();
                if (e.key === "Escape") setInlineEditing(false);
              }}
              onClick={(e) => e.stopPropagation()}
              className="bg-transparent focus:outline-none w-28 text-inherit"
            />
          ) : (
            <span className={isSidebarOrFullBtn ? "leading-snug text-left whitespace-normal break-keep" : "whitespace-nowrap"}>
              {cleanBtnLabel}
            </span>
          )}
        </span>
        {isFlowJumpButton && (
          <ArrowUpRight className="w-3.5 h-3.5 opacity-75 shrink-0" />
        )}
        {(node.actionBinding?.behavior === "API_REQUEST" ||
          node.actionBinding?.backend?.enabled) && (
          <span
            className="px-1 py-0.2 rounded text-[9px] font-mono bg-black/25 border border-current/25 opacity-90 shrink-0"
            title={`${node.actionBinding.backend?.method ?? "POST"} ${node.actionBinding.backend?.endpoint ?? "/api"}`}
          >
            API
          </span>
        )}
      </button>
    );
  }

  const activeVariant =
    previewState !== "normal" ? node.stateVariants?.[previewState] : undefined;

  const sparkColor = tonePalette.fg;
  const mutedBarBg = isDarkTheme ? "rgba(148, 163, 184, 0.18)" : "rgba(15, 23, 42, 0.10)";
  const trackBg = isDarkTheme ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.08)";

  return (
    <div
      ref={(el) => { hostRef.current = el; }}
      data-canvas-node-id={node.id}
      data-visual-variant={node.visual?.variant}
      draggable={canDragChildNode}
      onDragStart={handleNodeDragStart}
      onDragEnd={handleNodeDragEnd}
      className={motionProps.className}
      onClick={handleSelectOrNavigate}
      onDragOver={handleDragOverAny}
      onDrop={handleDropAny}
      onContextMenu={handleNodeContextMenu}
      style={baseStyle}
    >
      {isDropTarget && (
        <div className="absolute -top-6 right-0 px-2 py-0.5 rounded bg-[#10B981] text-white text-[10px] font-semibold whitespace-nowrap z-40 shadow-md pointer-events-none">
          🧩 여기에 블록 스냅 ({node.name})
        </div>
      )}
      {nodeDropPill}
      {rootHeaderBadge}
      {resizeHandle}
      {activeVariant ? (
        <div
          className="w-full rounded-lg p-6 text-sm flex items-center justify-center text-center"
          style={{
            backgroundColor: surfaceColor,
            border:
              previewState === "error"
                ? `1px solid ${dangerColor}`
                : `1px dashed ${borderColor}`,
            color: previewState === "error" ? dangerColor : textSecondary,
            minHeight: 120
          }}
        >
          {previewState === "loading" && (
            <span
              className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin mr-2.5 inline-block"
              style={{
                borderColor: `${brandColor} transparent ${brandColor} ${brandColor}`
              }}
            />
          )}
          <span>
            {activeVariant.textOverride ??
              `[${previewState.toUpperCase()}] 상태 프리뷰`}
          </span>
        </div>
      ) : (
        <>
          {node.childrenIds.map((childId, idx) => (
            <SceneNodeRenderer
              key={childId}
              doc={doc}
              nodeId={childId}
              themeMode={themeMode}
              parentDirection={node.autoLayout.direction}
              siblingIndex={idx}
              parentMotion={node.motion}
            />
          ))}
          {typeof node.visual?.progressPct === "number" && (
            <div className="w-full pt-1 pointer-events-none flex flex-col gap-1">
              <div
                className="w-full h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: trackBg }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(100, Math.max(4, node.visual.progressPct))}%`,
                    backgroundColor: sparkColor
                  }}
                />
              </div>
            </div>
          )}
          {node.visual?.sparkline && node.visual.sparkline.length >= 2 &&
            renderMiniSparkline(node.visual.sparkline, sparkColor, `spk-${node.id}`)}
          {node.visual?.bars && node.visual.bars.length > 0 &&
            renderMiniBars(node.visual.bars, sparkColor, mutedBarBg, textSecondary)}
        </>
      )}
    </div>
  );
}

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Loader2,
  Lock,
  MessageSquarePlus,
  MousePointer2,
  Palette,
  Puzzle,
  Send,
  Server,
  Sparkles,
  Trash2,
  Unlock,
  Wand2,
  X,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import {
  extractFlowEdges,
  findNodeRootPageId,
  getActiveThemeMode,
  type FigmaDocument,
  type FlowEdge
} from "../../../shared/figma-schema";
import { computeGraphCanvasBounds } from "../../../shared/graph-layout";
import { useFigmaStore } from "../store/useFigmaStore";
import { FlowWalkthroughBar } from "./FlowWalkthroughBar";
import { SceneNodeRenderer } from "./SceneNodeRenderer";

interface Point {
  x: number;
  y: number;
}

interface Box {
  id: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

interface MeasuredEdge extends FlowEdge {
  x1: number;
  y1: number;
  pathD: string;
  midX: number;
  midY: number;
}

function segmentIntersectsBox(a: Point, b: Point, box: Box, pad = 12): boolean {
  const bl = box.left - pad;
  const br = box.right + pad;
  const bt = box.top - pad;
  const bb = box.bottom + pad;
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  return maxX > bl && minX < br && maxY > bt && minY < bb;
}

function polylineHitsBoxes(pts: Point[], boxes: Box[], pad = 12): boolean {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    for (const box of boxes) {
      if (segmentIntersectsBox(a, b, box, pad)) return true;
    }
  }
  return false;
}

function polylineLength(pts: Point[]): number {
  let len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    len += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
  }
  return len;
}

function findRootId(doc: FigmaDocument, nodeId: string): string {
  let cur = doc.nodes[nodeId];
  const seen = new Set<string>();
  while (cur && cur.parentId && doc.nodes[cur.parentId]) {
    if (seen.has(cur.id)) break;
    seen.add(cur.id);
    cur = doc.nodes[cur.parentId];
  }
  return cur?.id ?? nodeId;
}

/**
 * 직교 꺾임 점 배열을 둥근 모서리 SVG Path로 변환
 */
function buildRoundedPolylinePath(points: Point[], radius = 14): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  const cleaned: Point[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const prev = cleaned[cleaned.length - 1];
    if (Math.hypot(points[i].x - prev.x, points[i].y - prev.y) > 2) {
      cleaned.push(points[i]);
    }
  }
  if (cleaned.length < 2) return `M ${cleaned[0].x} ${cleaned[0].y}`;

  let d = `M ${cleaned[0].x} ${cleaned[0].y}`;
  for (let i = 1; i < cleaned.length - 1; i++) {
    const p0 = cleaned[i - 1];
    const p1 = cleaned[i];
    const p2 = cleaned[i + 1];

    const v1x = p1.x - p0.x;
    const v1y = p1.y - p0.y;
    const v2x = p2.x - p1.x;
    const v2y = p2.y - p1.y;

    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    if (len1 < 1 || len2 < 1) {
      d += ` L ${p1.x} ${p1.y}`;
      continue;
    }

    const r = Math.min(radius, len1 / 2, len2 / 2);
    const inX = p1.x - (v1x / len1) * r;
    const inY = p1.y - (v1y / len1) * r;
    const outX = p1.x + (v2x / len2) * r;
    const outY = p1.y + (v2y / len2) * r;

    d += ` L ${inX} ${inY} Q ${p1.x} ${p1.y} ${outX} ${outY}`;
  }
  const last = cleaned[cleaned.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

export function FigmaCanvas({ mobileMode = false }: { mobileMode?: boolean } = {}) {
  const doc = useFigmaStore((s) => s.doc);
  const zoom = useFigmaStore((s) => s.zoom);
  const pan = useFigmaStore((s) => s.pan);
  const selectedNodeId = useFigmaStore((s) => s.selectedNodeId);
  const toastMessage = useFigmaStore((s) => s.toastMessage);
  const extractStatus = useFigmaStore((s) => s.extractStatus);
  const motionReplayKey = useFigmaStore((s) => s.motionReplayKey);
  const lastTransitionPreset = useFigmaStore((s) => s.lastTransitionPreset);

  const viewportPreset = useFigmaStore((s) => s.viewportPreset);
  const moodboardOpen = useFigmaStore((s) => s.moodboardOpen);
  const blocksOpen = useFigmaStore((s) => s.blocksOpen);
  const draggingBlockId = useFigmaStore((s) => s.draggingBlockId);
  const pendingBlockPromptNodeId = useFigmaStore((s) => s.pendingBlockPromptNodeId);
  const contextMenu = useFigmaStore((s) => s.contextMenu);
  const toggleMoodboardOpen = useFigmaStore((s) => s.toggleMoodboardOpen);
  const toggleBlocksOpen = useFigmaStore((s) => s.toggleBlocksOpen);
  const setDropTargetNodeId = useFigmaStore((s) => s.setDropTargetNodeId);
  const setPendingBlockPromptNodeId = useFigmaStore((s) => s.setPendingBlockPromptNodeId);
  const hydrateBlockWithDescription = useFigmaStore((s) => s.hydrateBlockWithDescription);
  const insertDesignBlock = useFigmaStore((s) => s.insertDesignBlock);
  const setZoom = useFigmaStore((s) => s.setZoom);
  const setPan = useFigmaStore((s) => s.setPan);
  const applyDesignSkin = useFigmaStore((s) => s.applyDesignSkin);
  const chatProgress = useFigmaStore((s) => s.chatProgress);
  const setSelectedNodeId = useFigmaStore((s) => s.setSelectedNodeId);
  const setContextMenu = useFigmaStore((s) => s.setContextMenu);
  const tagNodeInChat = useFigmaStore((s) => s.tagNodeInChat);
  const openActionConfigForNode = useFigmaStore((s) => s.openActionConfigForNode);
  const harmonizeAroundNode = useFigmaStore((s) => s.harmonizeAroundNode);
  const duplicateNode = useFigmaStore((s) => s.duplicateNode);
  const deleteNode = useFigmaStore((s) => s.deleteNode);
  const toggleNodeLock = useFigmaStore((s) => s.toggleNodeLock);
  const nudgeNode = useFigmaStore((s) => s.nudgeNode);
  const focusWireframeNode = useFigmaStore((s) => s.focusWireframeNode);
  const fitGraphOverview = useFigmaStore((s) => s.fitGraphOverview);

  const [isDragging, setIsDragging] = useState(false);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [measuredEdges, setMeasuredEdges] = useState<MeasuredEdge[]>([]);
  const [blockRolePrompt, setBlockRolePrompt] = useState("");

  const layerRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const activeMode = doc ? getActiveThemeMode(doc) : undefined;
  const allRootIds = doc
    ? Array.from(new Set(doc.pages.flatMap((p) => p.rootNodeIds)))
    : [];
  const canvasBounds = useMemo(
    () => (doc ? computeGraphCanvasBounds(doc) : { width: 3200, height: 2200 }),
    [doc]
  );

  const measureEdges = useCallback(() => {
    const layerEl = layerRef.current;
    if (!layerEl || !doc) {
      setMeasuredEdges([]);
      return;
    }

    const layerRect = layerEl.getBoundingClientRect();
    const actualScale =
      layerEl.offsetWidth > 0 && layerRect.width > 0
        ? layerRect.width / layerEl.offsetWidth
        : zoom;
    const edges = extractFlowEdges(doc);
    const next: MeasuredEdge[] = [];
    const targetArrivalCount = new Map<string, number>();
    const laneCount = new Map<string, number>();

    const toLocal = (r: DOMRect, id = ""): Box => ({
      id,
      left: (r.left - layerRect.left) / actualScale,
      right: (r.right - layerRect.left) / actualScale,
      top: (r.top - layerRect.top) / actualScale,
      bottom: (r.bottom - layerRect.top) / actualScale,
      width: r.width / actualScale,
      height: r.height / actualScale,
      cx: (r.left + r.width / 2 - layerRect.left) / actualScale,
      cy: (r.top + r.height / 2 - layerRect.top) / actualScale
    });

    const rootIds = Array.from(new Set(doc.pages.flatMap((p) => p.rootNodeIds)));
    const allRootBoxes: Box[] = [];
    for (const rid of rootIds) {
      const el = layerEl.querySelector<HTMLElement>(
        `[data-canvas-node-id="${CSS.escape(rid)}"]`
      );
      if (el) {
        allRootBoxes.push(toLocal(el.getBoundingClientRect(), rid));
      }
    }

    for (const edge of edges) {
      if (edge.behavior === "CLOSE_MODAL") continue;

      const srcEl = layerEl.querySelector<HTMLElement>(
        `[data-canvas-node-id="${CSS.escape(edge.sourceNodeId)}"]`
      );
      const dstEl = layerEl.querySelector<HTMLElement>(
        `[data-canvas-node-id="${CSS.escape(edge.targetNodeId)}"]`
      );
      if (!srcEl || !dstEl) continue;

      const srcRootId = findRootId(doc, edge.sourceNodeId);
      const dstRootId = findRootId(doc, edge.targetNodeId);
      const srcRootEl =
        layerEl.querySelector<HTMLElement>(
          `[data-canvas-node-id="${CSS.escape(srcRootId)}"]`
        ) ?? srcEl;

      const s = toLocal(srcEl.getBoundingClientRect(), edge.sourceNodeId);
      const sr = toLocal(srcRootEl.getBoundingClientRect(), srcRootId);
      const d = toLocal(dstEl.getBoundingClientRect(), dstRootId);
      const obstacles = allRootBoxes.filter(
        (b) => b.id !== srcRootId && b.id !== dstRootId
      );

      // 같은 아트보드 내 형제 인터랙티브 요소(버튼/인풋 등)를 가로지르지 않도록 수집
      const siblingBlockers: Box[] = [];
      srcRootEl
        .querySelectorAll<HTMLElement>("[data-canvas-node-id]")
        .forEach((sibEl) => {
          const sid = sibEl.dataset.canvasNodeId;
          if (!sid || sid === edge.sourceNodeId || sid === srcRootId) return;
          const sibNode = doc.nodes[sid];
          if (
            !sibNode ||
            (sibNode.type !== "BUTTON" &&
              sibNode.type !== "INPUT" &&
              sibNode.type !== "BADGE")
          ) {
            return;
          }
          siblingBlockers.push(toLocal(sibEl.getBoundingClientRect(), sid));
        });

      const arrivalIdx = targetArrivalCount.get(edge.targetNodeId) ?? 0;
      targetArrivalCount.set(edge.targetNodeId, arrivalIdx + 1);

      const laneKey = `${srcRootId}->${edge.targetNodeId}`;
      const laneIdx = laneCount.get(laneKey) ?? 0;
      laneCount.set(laneKey, laneIdx + 1);

      const totalLane = next.length;
      const entryY = Math.min(d.bottom - 24, d.top + 42 + arrivalIdx * 22);
      const laneJitter = ((totalLane % 5) - 2) * 16;

      const isExitClear = (p0: Point, p1: Point) =>
        !polylineHitsBoxes([p0, p1], siblingBlockers, 2);

      const exitRightX = sr.right + 28 + (laneIdx % 3) * 14;
      const exitLeftX = sr.left - 28 - (laneIdx % 3) * 14;
      const nearRightEdge = s.right >= sr.right - 90;
      const nearLeftEdge = s.left <= sr.left + 90;
      const canExitRight =
        nearRightEdge && isExitClear({ x: s.right + 2, y: s.cy }, { x: exitRightX, y: s.cy });
      const canExitLeft =
        nearLeftEdge && isExitClear({ x: s.left - 2, y: s.cy }, { x: exitLeftX, y: s.cy });
      const preferTopExit = s.cy <= sr.top + sr.height * 0.45;
      const aboveObstBottom = obstacles
        .filter((b) => b.right > sr.left - 20 && b.left < sr.right + 20 && b.bottom <= sr.top)
        .reduce((m, b) => Math.max(m, b.bottom), -Infinity);
      const maxTopRoom = Number.isFinite(aboveObstBottom)
        ? Math.max(14, (sr.top - aboveObstBottom) * 0.48)
        : 44;
      const exitTopY = sr.top - Math.min(maxTopRoom, 20 + (laneIdx % 3) * 10);
      const exitBottomY = sr.bottom + 24 + (laneIdx % 3) * 12;
      const canExitTop = isExitClear({ x: s.cx, y: s.top - 2 }, { x: s.cx, y: exitTopY });
      const canExitBottom = isExitClear({ x: s.cx, y: s.bottom + 2 }, { x: s.cx, y: exitBottomY });

      const candidates: Array<{
        pts: Point[];
        x1: number;
        y1: number;
        midX: number;
        midY: number;
      }> = [];

      const pushVerticalExitRoutes = (laneX: number, dstSideX: number) => {
        const exits: Array<{
          start: Point;
          clear: boolean;
          bypassY: number;
          preferred: boolean;
        }> = [
          {
            start: { x: s.cx, y: s.top },
            clear: canExitTop,
            bypassY: exitTopY,
            preferred: preferTopExit
          },
          {
            start: { x: s.cx, y: s.bottom },
            clear: canExitBottom,
            bypassY: exitBottomY,
            preferred: !preferTopExit
          }
        ];
        exits.sort(
          (a, b) =>
            Number(b.clear) - Number(a.clear) ||
            Number(b.preferred) - Number(a.preferred)
        );
        for (const ex of exits) {
          if (!ex.clear && (canExitRight || canExitLeft)) continue;
          candidates.push({
            x1: ex.start.x,
            y1: ex.start.y,
            pts: [
              ex.start,
              { x: ex.start.x, y: ex.bypassY },
              { x: laneX, y: ex.bypassY },
              { x: laneX, y: entryY },
              { x: dstSideX, y: entryY }
            ],
            midX: laneX,
            midY: (ex.bypassY + entryY) / 2
          });
        }
      };

      // Case 1: 타깃이 오른쪽에 배치된 경우
      if (d.left > sr.right + 40) {
        const laneX = (sr.right + d.left) / 2 + laneJitter;
        if (canExitRight) {
          candidates.push({
            x1: s.right,
            y1: s.cy,
            pts: [
              { x: s.right, y: s.cy },
              { x: laneX, y: s.cy },
              { x: laneX, y: entryY },
              { x: d.left, y: entryY }
            ],
            midX: laneX,
            midY: (s.cy + entryY) / 2
          });
        } else {
          // 왼쪽 사이드바/컬럼 등 우측에 형제 버튼이 있으면 상·하단 외곽 또는 좌측으로 우회
          pushVerticalExitRoutes(laneX, d.left);
          if (canExitLeft) {
            const bypassY = preferTopExit ? exitTopY : exitBottomY;
            candidates.push({
              x1: s.left,
              y1: s.cy,
              pts: [
                { x: s.left, y: s.cy },
                { x: exitLeftX, y: s.cy },
                { x: exitLeftX, y: bypassY },
                { x: laneX, y: bypassY },
                { x: laneX, y: entryY },
                { x: d.left, y: entryY }
              ],
              midX: laneX,
              midY: (bypassY + entryY) / 2
            });
          }
        }
      }
      // Case 2: 타깃이 왼쪽에 배치된 경우
      else if (d.right < sr.left - 40) {
        const laneX = (d.right + sr.left) / 2 + laneJitter;
        if (canExitLeft) {
          candidates.push({
            x1: s.left,
            y1: s.cy,
            pts: [
              { x: s.left, y: s.cy },
              { x: laneX, y: s.cy },
              { x: laneX, y: entryY },
              { x: d.right, y: entryY }
            ],
            midX: laneX,
            midY: (s.cy + entryY) / 2
          });
        } else {
          pushVerticalExitRoutes(laneX, d.right);
          if (canExitRight) {
            const bypassY = preferTopExit ? exitTopY : exitBottomY;
            candidates.push({
              x1: s.right,
              y1: s.cy,
              pts: [
                { x: s.right, y: s.cy },
                { x: exitRightX, y: s.cy },
                { x: exitRightX, y: bypassY },
                { x: laneX, y: bypassY },
                { x: laneX, y: entryY },
                { x: d.right, y: entryY }
              ],
              midX: laneX,
              midY: (bypassY + entryY) / 2
            });
          }
        }
      }
      // Case 3: 같은 컬럼 상하 배치
      else {
        if (canExitLeft && s.cx <= sr.cx) {
          const outerLeftX = Math.min(sr.left, d.left) - 44 - (totalLane % 4) * 20;
          candidates.push({
            x1: s.left,
            y1: s.cy,
            pts: [
              { x: s.left, y: s.cy },
              { x: outerLeftX, y: s.cy },
              { x: outerLeftX, y: entryY },
              { x: d.left, y: entryY }
            ],
            midX: outerLeftX,
            midY: (s.cy + entryY) / 2
          });
        } else if (canExitRight) {
          const outerRightX = Math.max(sr.right, d.right) + 46 + (totalLane % 4) * 22;
          candidates.push({
            x1: s.right,
            y1: s.cy,
            pts: [
              { x: s.right, y: s.cy },
              { x: outerRightX, y: s.cy },
              { x: outerRightX, y: entryY },
              { x: d.right, y: entryY }
            ],
            midX: outerRightX,
            midY: (s.cy + entryY) / 2
          });
        } else {
          const outerRightX = Math.max(sr.right, d.right) + 46 + (totalLane % 4) * 22;
          pushVerticalExitRoutes(outerRightX, d.right);
        }
      }

      // 충돌 없는 전역 상/하단 외곽 우회 후보 (중간 아트보드 & 형제 버튼 모두 회피)
      const spanMinX = Math.min(sr.left, d.left) - 50;
      const spanMaxX = Math.max(sr.right, d.right) + 50;
      const spanBoxes = allRootBoxes.filter(
        (b) => b.right >= spanMinX && b.left <= spanMaxX
      );
      const minSpanTop = spanBoxes.reduce((m, b) => Math.min(m, b.top), Math.min(sr.top, d.top));
      const maxSpanBottom = spanBoxes.reduce((m, b) => Math.max(m, b.bottom), Math.max(sr.bottom, d.bottom));
      const topBypassY = minSpanTop - 44 - (totalLane % 5) * 18;
      const bottomBypassY = maxSpanBottom + 44 + (totalLane % 5) * 18;

      const enterLeft = sr.cx <= d.cx;
      const dstEntryX = enterLeft ? d.left : d.right;
      const dstLaneX = enterLeft
        ? d.left - 34 - (totalLane % 4) * 14
        : d.right + 34 + (totalLane % 4) * 14;

      if (canExitLeft || canExitRight) {
        const useLeftExit = canExitLeft && (!canExitRight || s.cx <= sr.cx);
        const bypassX1 = useLeftExit ? s.left : s.right;
        const srcLaneX = useLeftExit
          ? sr.left - 32 - (totalLane % 4) * 14
          : sr.right + 32 + (totalLane % 4) * 14;
        for (const corrY of [topBypassY, bottomBypassY]) {
          candidates.push({
            x1: bypassX1,
            y1: s.cy,
            pts: [
              { x: bypassX1, y: s.cy },
              { x: srcLaneX, y: s.cy },
              { x: srcLaneX, y: corrY },
              { x: dstLaneX, y: corrY },
              { x: dstLaneX, y: entryY },
              { x: dstEntryX, y: entryY }
            ],
            midX: (srcLaneX + dstLaneX) / 2,
            midY: corrY
          });
        }
      } else {
        const startPt = preferTopExit
          ? { x: s.cx, y: s.top }
          : { x: s.cx, y: s.bottom };
        const corrY = preferTopExit ? topBypassY : bottomBypassY;
        candidates.push({
          x1: startPt.x,
          y1: startPt.y,
          pts: [
            startPt,
            { x: startPt.x, y: corrY },
            { x: dstLaneX, y: corrY },
            { x: dstLaneX, y: entryY },
            { x: dstEntryX, y: entryY }
          ],
          midX: (startPt.x + dstLaneX) / 2,
          midY: corrY
        });
      }

      // 다른 아트보드 및 형제 버튼 충돌 없는 최단 경로 선택
      const validCandidates = candidates.filter(
        (c) =>
          !polylineHitsBoxes(c.pts, obstacles, 10) &&
          !polylineHitsBoxes(c.pts.slice(0, 2), siblingBlockers, 2)
      );
      const chosenPool = validCandidates.length > 0 ? validCandidates : candidates;
      chosenPool.sort((a, b) => polylineLength(a.pts) - polylineLength(b.pts));
      const best = chosenPool[0];
      if (!best) continue;

      next.push({
        ...edge,
        x1: best.x1,
        y1: best.y1,
        pathD: buildRoundedPolylinePath(best.pts, 14),
        midX: best.midX,
        midY: best.midY
      });
    }

    setMeasuredEdges(next);
  }, [doc, zoom, viewportPreset]);

  useLayoutEffect(() => {
    const id = requestAnimationFrame(measureEdges);
    const layerEl = layerRef.current;
    if (!layerEl) return () => cancelAnimationFrame(id);

    const observer = new ResizeObserver(() => measureEdges());
    observer.observe(layerEl);
    return () => {
      cancelAnimationFrame(id);
      observer.disconnect();
    };
  }, [measureEdges, doc, viewportPreset]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      // React synthetic onWheel은 passive 리스너라 Ctrl+Wheel 크롬 기본 창 확대를 막지 못하므로
      // 반드시 non-passive 네이티브 리스너에서 preventDefault()를 호출합니다.
      e.preventDefault();
      const state = useFigmaStore.getState();
      const curZoom = state.zoom;
      const curPan = state.pan;
      const unitScale = e.deltaMode === 1 ? 18 : 1;
      const dy = e.deltaY * unitScale;
      const dx = e.deltaX * unitScale;

      if (e.ctrlKey || e.metaKey) {
        e.stopPropagation();
        const rect = el.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const rawNext = curZoom * Math.exp(-dy * 0.0022);
        const clampedZoom = Math.min(3, Math.max(0.15, Number(rawNext.toFixed(3))));
        const ratio = clampedZoom / curZoom;
        state.setZoom(clampedZoom);
        state.setPan({
          x: mouseX - (mouseX - curPan.x) * ratio,
          y: mouseY - (mouseY - curPan.y) * ratio
        });
        return;
      }

      const panDx = e.shiftKey && Math.abs(dx) < 1 ? dy : dx;
      const panDy = e.shiftKey && Math.abs(dx) < 1 ? 0 : dy;
      state.setPan({
        x: curPan.x - panDx * 0.9,
        y: curPan.y - panDy * 0.9
      });
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (!target?.closest('[data-context-menu="true"]')) {
      setContextMenu(null);
    }
    const clickedNode = target?.closest(
      "[data-canvas-node-id], button, input, select, textarea"
    );
    if (e.button !== 1 && clickedNode) return;
    if (e.button === 1) {
      e.preventDefault();
    }
    setSelectedNodeId(null);
    setIsDragging(true);
    draggingRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingRef.current) return;
    setPan({
      x: draggingRef.current.origX + (e.clientX - draggingRef.current.startX),
      y: draggingRef.current.origY + (e.clientY - draggingRef.current.startY)
    });
  };

  const handleMouseUp = () => {
    draggingRef.current = null;
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    setIsDragging(true);
    draggingRef.current = {
      startX: t.clientX,
      startY: t.clientY,
      origX: pan.x,
      origY: pan.y
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!draggingRef.current || e.touches.length !== 1) return;
    const t = e.touches[0];
    setPan({
      x: draggingRef.current.origX + (t.clientX - draggingRef.current.startX),
      y: draggingRef.current.origY + (t.clientY - draggingRef.current.startY)
    });
  };

  const handleTouchEnd = () => {
    draggingRef.current = null;
    setIsDragging(false);
  };

  return (
    <main className="flex-1 relative overflow-hidden figma-dot-grid select-none">
      {/* 패널이 접혀 있을 때만 상단 좌측 빠른 복원 알약 표시 (모바일 전용 UI에서는 하단 탭 사용) */}
      {!mobileMode && (!moodboardOpen || !blocksOpen) && (
        <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
          {!moodboardOpen && (
            <button
              type="button"
              onClick={toggleMoodboardOpen}
              className="h-8 px-2.5 rounded-lg bg-[#2C2C2C]/95 hover:bg-[#383838] border border-[#3E3E3E] text-xs font-medium text-white shadow-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 text-[#0D99FF]" />
              <span>AI 시안 제안 ({doc?.references.length ?? 0})</span>
            </button>
          )}
          {!blocksOpen && (
            <button
              type="button"
              onClick={toggleBlocksOpen}
              className="h-8 px-2.5 rounded-lg bg-[#2C2C2C]/95 hover:bg-[#10B981]/20 border border-[#10B981]/45 text-xs font-medium text-[#6EE7B7] shadow-lg flex items-center gap-1.5 cursor-pointer"
            >
              <span>🧩 디자인 블록 조립</span>
            </button>
          )}
        </div>
      )}

      {/* 1단계 와이어프레임 배너: 먼저 구조를 검토하고 클릭 한 번으로 디자인 스타일 입히기 */}
      {doc?.workspaceStage === "wireframe" && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3.5 py-2 rounded-xl bg-[#0F172A]/95 border border-[#38BDF8]/60 shadow-2xl flex items-center gap-3">
          <span className="text-xs font-medium text-[#E2E8F0] whitespace-nowrap">
            📐 <strong className="text-[#38BDF8]">1단계 · 와이어프레임 구조</strong> 먼저 생성됨
          </span>
          <button
            type="button"
            disabled={chatProgress.status === "generating"}
            onClick={() => applyDesignSkin()}
            className="h-7 px-3 rounded-lg bg-gradient-to-r from-[#A259FF] to-[#0D99FF] hover:opacity-95 disabled:opacity-50 text-[11px] font-semibold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {chatProgress.status === "generating" ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Sparkles className="w-3 h-3" />
            )}
            <span>2단계: AI 디자인·레퍼런스 입히기</span>
          </button>
        </div>
      )}

      {/* UI 흐름 따라가기 & 파트 손보기 오버레이 바 */}
      <FlowWalkthroughBar />

      {/* 방금 UI에 붙인 블록에 역할·기능·백엔드 설명 불어넣기 팝오버 */}
      {pendingBlockPromptNodeId && doc?.nodes[pendingBlockPromptNodeId] && (
        <div
          data-testid="block-hydrate-popover"
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-14 left-1/2 -translate-x-1/2 z-30 w-[min(560px,92%)] rounded-2xl bg-[#252529]/98 backdrop-blur-md border border-[#10B981]/65 shadow-2xl p-3 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <Puzzle className="w-3.5 h-3.5 text-[#10B981]" />
              <span>
                '{doc.nodes[pendingBlockPromptNodeId].name}' 블록이 붙었어요 · 설명으로 기능 불어넣기
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setPendingBlockPromptNodeId(null);
                setBlockRolePrompt("");
              }}
              className="p-0.5 rounded text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!blockRolePrompt.trim()) return;
              hydrateBlockWithDescription(pendingBlockPromptNodeId, blockRolePrompt);
              setBlockRolePrompt("");
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              autoFocus
              data-testid="block-hydrate-input"
              value={blockRolePrompt}
              onChange={(e) => setBlockRolePrompt(e.target.value)}
              placeholder="예: 결제 내역 CSV 내보내기 버튼 POST /api/export/csv 호출"
              className="flex-1 h-8 px-2.5 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] focus:border-[#10B981] text-xs text-white placeholder-[#71717A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!blockRolePrompt.trim()}
              data-testid="block-hydrate-submit"
              className="h-8 px-3 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-40 text-xs font-semibold text-white flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>기능 불어넣기</span>
              <Send className="w-3 h-3" />
            </button>
          </form>
        </div>
      )}

      {/* 플로우 이동 · 주변 정돈 피드백 토스트 (아트보드 상단 가리지 않도록 하단 중앙 배치) */}
      {toastMessage && (
        <div
          className={`absolute ${
            pendingBlockPromptNodeId ? "bottom-36" : "bottom-14"
          } left-1/2 -translate-x-1/2 z-30 max-w-[460px] px-3.5 py-2 rounded-full bg-[#232327]/95 backdrop-blur-md border border-[#0D99FF]/70 text-xs font-medium text-white shadow-xl pointer-events-none truncate`}
        >
          {toastMessage}
        </div>
      )}

      {/* 우클릭 피그마 컨텍스트 메뉴 */}
      {contextMenu && doc?.nodes[contextMenu.nodeId] && (() => {
        const ctxNode = doc.nodes[contextMenu.nodeId];
        const leftPos = typeof window !== "undefined" ? Math.min(contextMenu.x, window.innerWidth - 220) : contextMenu.x;
        const topPos = typeof window !== "undefined" ? Math.min(contextMenu.y, window.innerHeight - 280) : contextMenu.y;
        return (
          <div
            data-context-menu="true"
            style={{ position: "fixed", left: leftPos, top: topPos }}
            onClick={(e) => e.stopPropagation()}
            className="z-50 w-52 rounded-xl bg-[#252528]/98 backdrop-blur-md border border-[#3E3E3E] shadow-2xl py-1.5 text-xs text-[#E4E4E7]"
          >
            <div className="px-3 py-1 border-b border-[#3E3E3E] mb-1 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] text-[#9CA3AF] truncate">{ctxNode.name}</span>
              <span className="text-[9px] px-1 rounded bg-[#383838] text-[#A1A1AA]">{ctxNode.type}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                tagNodeInChat(ctxNode.id);
                setContextMenu(null);
              }}
              className="w-full px-3 py-1.5 hover:bg-[#A259FF]/20 text-left flex items-center gap-2 cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-[#C084FC]" />
              <span>AI 채팅에 @태그해 요청</span>
            </button>
            {(ctxNode.type === "BUTTON" || ctxNode.type === "INPUT") && (
              <button
                type="button"
                onClick={() => {
                  openActionConfigForNode(ctxNode.id);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 hover:bg-[#0D99FF]/20 text-left flex items-center gap-2 cursor-pointer text-[#93C5FD]"
              >
                <Server className="w-3.5 h-3.5" />
                <span>버튼 기능 · 백엔드 연결</span>
              </button>
            )}
            {!ctxNode.locked && ctxNode.parentId !== null && (
              <button
                type="button"
                onClick={() => {
                  harmonizeAroundNode(ctxNode.id);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 hover:bg-[#10B981]/20 text-left flex items-center gap-2 cursor-pointer text-[#6EE7B7]"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>주변 레이아웃 AI 다듬기</span>
              </button>
            )}
            {!ctxNode.locked && ctxNode.parentId !== null && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    nudgeNode(ctxNode.id, -1, -1);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 hover:bg-[#383838] text-left flex items-center gap-2 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5 text-[#9CA3AF]" />
                  <span>한 칸 앞으로 이동</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    nudgeNode(ctxNode.id, 1, 1);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 hover:bg-[#383838] text-left flex items-center gap-2 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5 text-[#9CA3AF]" />
                  <span>한 칸 뒤로 이동</span>
                </button>
              </>
            )}
            {!ctxNode.locked && (
              <button
                type="button"
                onClick={() => {
                  duplicateNode(ctxNode.id);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 hover:bg-[#383838] text-left flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Copy className="w-3.5 h-3.5 text-[#0D99FF]" />
                  <span>복제</span>
                </span>
                <span className="text-[10px] font-mono text-[#71717A]">Ctrl+D</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                toggleNodeLock(ctxNode.id);
                setContextMenu(null);
              }}
              className="w-full px-3 py-1.5 hover:bg-[#383838] text-left flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2">
                {ctxNode.locked ? <Unlock className="w-3.5 h-3.5 text-[#FBBF24]" /> : <Lock className="w-3.5 h-3.5 text-[#9CA3AF]" />}
                <span>{ctxNode.locked ? "잠금 해제" : "AI 수정 잠금"}</span>
              </span>
              <span className="text-[10px] font-mono text-[#71717A]">Ctrl+L</span>
            </button>
            {!ctxNode.locked && (
              <button
                type="button"
                onClick={() => {
                  deleteNode(ctxNode.id);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 hover:bg-[#F43F5E]/20 text-left flex items-center justify-between cursor-pointer text-[#FDA4AF] border-t border-[#3E3E3E] mt-1 pt-1.5"
              >
                <span className="flex items-center gap-2">
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>삭제</span>
                </span>
                <span className="text-[10px] font-mono opacity-75">Del</span>
              </button>
            )}
          </div>
        );
      })()}

      {/* 하단 중앙: 화면 바로 확대 탭 + 줌 HUD */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 bg-[#2C2C2C]/95 backdrop-blur-md border border-[#3E3E3E] rounded-full px-2 py-1 shadow-xl max-w-[95%]">
        <button
          type="button"
          onClick={fitGraphOverview}
          title="모든 화면 전체 보기"
          className={`px-2 py-0.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
            zoom <= 0.36
              ? "bg-[#383838] text-white"
              : "text-[#9CA3AF] hover:text-white"
          }`}
        >
          전체
        </button>
        {(doc?.pages ?? []).map((pg) => {
          const isCur = pg.id === doc?.activePageId && zoom > 0.36;
          const rootId = pg.rootNodeIds[0];
          return (
            <button
              key={pg.id}
              type="button"
              onClick={() => rootId && focusWireframeNode(rootId, pg.id)}
              title={`'${pg.name}' 화면 확대 포커스`}
              className={`px-2 py-0.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap max-w-[118px] truncate ${
                isCur
                  ? "bg-[#0D99FF] text-white font-semibold"
                  : "text-[#D4D4D8] hover:bg-[#383838] hover:text-white"
              }`}
            >
              {pg.name}
            </button>
          );
        })}
        <div className="w-px h-3.5 bg-[#3E3E3E] mx-0.5 shrink-0" />
        <button
          type="button"
          onClick={() => setZoom(zoom - 0.1)}
          title="축소"
          className="p-1 text-[#A1A1AA] hover:text-white cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={fitGraphOverview}
          title="전체 플로우 그래프 맞춤"
          className="px-1.5 text-[11px] font-mono text-white hover:text-[#0D99FF] cursor-pointer"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => setZoom(zoom + 0.1)}
          title="확대"
          className="p-1 text-[#A1A1AA] hover:text-white cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 무한 팬·줌 멀티 페이지 와이어프레임 그래프 */}
      <div
        ref={viewportRef}
        style={{ touchAction: "none" }}
        data-testid="canvas-viewport"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onDragOver={(e) => {
          const hasBlock =
            Boolean(draggingBlockId) ||
            e.dataTransfer.types.includes("application/x-framegate-block");
          if (hasBlock) {
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
            setDropTargetNodeId(null);
          }
        }}
        onDrop={(e) => {
          const bId = e.dataTransfer.getData("application/x-framegate-block") || draggingBlockId;
          if (!bId) return;
          e.preventDefault();
          const rect = e.currentTarget.getBoundingClientRect();
          const dropX = Math.round((e.clientX - rect.left - pan.x) / zoom);
          const dropY = Math.round((e.clientY - rect.top - pan.y) / zoom);
          insertDesignBlock(bId as never, null, doc?.activePageId, { x: dropX, y: dropY });
        }}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      >
        <div
          ref={layerRef}
          onTransitionEnd={(e) => {
            if (e.target === e.currentTarget) {
              measureEdges();
            }
          }}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "0 0",
            transition:
              isDragging || lastTransitionPreset === "INSTANT"
                ? "none"
                : lastTransitionPreset === "DISSOLVE"
                  ? "transform 0.24s ease"
                  : "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
            position: "relative",
            width: canvasBounds.width,
            height: canvasBounds.height
          }}
        >
          {/* 모든 페이지의 와이어프레임 아트보드 & 모달 렌더 */}
          {doc &&
            allRootIds.map((rootId) => (
              <SceneNodeRenderer
                key={`${rootId}-${motionReplayKey}`}
                doc={doc}
                nodeId={rootId}
                themeMode={activeMode}
                isRoot
              />
            ))}

          {/* SVG 버튼-페이지 그래프 연결선 레이어 */}
          <svg
            className="pointer-events-none absolute inset-0 w-full h-full z-30 overflow-visible"
            viewBox={`0 0 ${canvasBounds.width} ${canvasBounds.height}`}
          >
            <defs>
              <marker
                id="fg-arrow-blue"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M0,0 L8,4 L0,8 Z" fill="#0D99FF" />
              </marker>
              <marker
                id="fg-arrow-purple"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M0,0 L8,4 L0,8 Z" fill="#A259FF" />
              </marker>
              <marker
                id="fg-arrow-muted"
                markerWidth="7"
                markerHeight="7"
                refX="6"
                refY="3.5"
                orient="auto"
              >
                <path d="M0,0 L7,3.5 L0,7 Z" fill="#71717A" />
              </marker>
            </defs>

            {measuredEdges.map((edge) => {
              const isHighlighted =
                hoveredEdgeId === edge.edgeId ||
                selectedNodeId === edge.sourceNodeId ||
                selectedNodeId === edge.targetNodeId;
              const isActiveSource = edge.sourcePageId === doc?.activePageId;
              const isModal = edge.behavior === "OPEN_MODAL";
              const stroke = isModal ? "#A259FF" : "#0D99FF";
              const marker = isModal
                ? "url(#fg-arrow-purple)"
                : "url(#fg-arrow-blue)";

              return (
                <g key={edge.edgeId}>
                  <path
                    d={edge.pathD}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                    className="pointer-events-auto cursor-pointer"
                    onMouseEnter={() => setHoveredEdgeId(edge.edgeId)}
                    onMouseLeave={() => setHoveredEdgeId(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      focusWireframeNode(
                        edge.targetNodeId,
                        edge.targetPageId,
                        edge.transitionPreset
                      );
                    }}
                  />
                  <path
                    d={edge.pathD}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={isHighlighted ? 2.6 : isActiveSource ? 1.8 : 1.3}
                    strokeOpacity={isHighlighted ? 0.95 : isActiveSource ? 0.45 : 0.18}
                    markerEnd={marker}
                  />
                  <circle
                    cx={edge.x1}
                    cy={edge.y1}
                    r={isHighlighted ? 4.5 : 3}
                    fill={stroke}
                    fillOpacity={isHighlighted ? 1 : isActiveSource ? 0.55 : 0.25}
                  />
                </g>
              );
            })}
          </svg>

          {/* 호버 또는 선택 시에만 점프 라벨 표시 (캔버스 가독성 유지) */}
          {measuredEdges.map((edge) => {
            const isHighlighted =
              hoveredEdgeId === edge.edgeId ||
              selectedNodeId === edge.sourceNodeId ||
              selectedNodeId === edge.targetNodeId;
            if (!isHighlighted) return null;

            const isModal = edge.behavior === "OPEN_MODAL";

            return (
              <button
                key={`pill-${edge.edgeId}`}
                type="button"
                title={`${edge.sourceNodeName} → ${edge.targetNodeName}`}
                onMouseEnter={() => setHoveredEdgeId(edge.edgeId)}
                onMouseLeave={() => setHoveredEdgeId(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  focusWireframeNode(
                    edge.targetNodeId,
                    edge.targetPageId,
                    edge.transitionPreset
                  );
                }}
                style={{
                  position: "absolute",
                  left: edge.midX,
                  top: edge.midY,
                  transform: "translate(-50%, -50%)",
                  zIndex: isHighlighted ? 45 : 35
                }}
                className={`rounded-full text-[11px] font-medium whitespace-nowrap border shadow-lg cursor-pointer transition-all ${
                  isHighlighted
                    ? isModal
                      ? "px-2.5 py-1 bg-[#A259FF] border-[#E9D5FF] text-white"
                      : "px-2.5 py-1 bg-[#0D99FF] border-[#93C5FD] text-white"
                    : isModal
                      ? "px-2 py-0.5 bg-[#232325]/95 border-[#A259FF]/70 text-[#E9D5FF] hover:bg-[#A259FF] hover:text-white"
                      : "px-2 py-0.5 bg-[#232325]/95 border-[#0D99FF]/70 text-[#93C5FD] hover:bg-[#0D99FF] hover:text-white"
                }`}
              >
                {isHighlighted
                  ? `${edge.sourceNodeName} → ${edge.targetNodeName}${edge.transitionPreset ? ` · ${edge.transitionPreset}` : ""}`
                  : `${edge.sourceNodeName} →`}
              </button>
            );
          })}

          {/* AI 멀티플레이어 커서 오버레이 */}
          {doc?.aiCursor.active && (
            <div
              className="pointer-events-none absolute z-50"
              style={{
                left: doc.aiCursor.x,
                top: doc.aiCursor.y,
                transition: "all 0.5s cubic-bezier(0.22, 1, 0.36, 1)"
              }}
            >
              <div className="relative">
                <MousePointer2
                  className="w-5 h-5 text-[#A259FF] drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]"
                  fill="#A259FF"
                />
                <div className="ml-4 -mt-1 px-2.5 py-1 rounded-full bg-[#A259FF] text-white text-[11px] font-medium whitespace-nowrap shadow-lg flex items-center gap-1.5">
                  <span className="font-bold">{doc.aiCursor.agentName}</span>
                  <span className="opacity-75">·</span>
                  <span>{doc.aiCursor.statusMessage}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

import {
  extractFlowEdges,
  findNodeRootPageId,
  type FigmaDocument
} from "./figma-schema.js";

/**
 * 와이어프레임 아트보드와 모달을 연결 깊이(BFS) 기준으로
 * 겹침 없는 격자 컬럼과 넉넉한 거터(Gutter) 채널로 자동 정렬합니다.
 */
export function computeGraphLayoutPositions(
  doc: FigmaDocument
): Record<string, { x: number; y: number }> {
  const edges = extractFlowEdges(doc);
  const rootDepth = new Map<string, number>();

  const firstPage = doc.pages[0];
  const initialScreenRoots = (firstPage?.rootNodeIds ?? []).filter(
    (id) => doc.nodes[id] && doc.nodes[id].type !== "MODAL"
  );

  const queue: string[] = [];
  for (const rid of initialScreenRoots) {
    rootDepth.set(rid, 0);
    queue.push(rid);
  }

  // 페이지 간 NAVIGATE_PAGE 연결로 컬럼 깊이 계산
  while (queue.length > 0) {
    const curRootId = queue.shift()!;
    const curDepth = rootDepth.get(curRootId) ?? 0;
    const curPageId = findNodeRootPageId(doc, curRootId);

    for (const edge of edges) {
      if (edge.behavior !== "NAVIGATE_PAGE") continue;
      if (edge.sourcePageId !== curPageId) continue;

      const targetRootId =
        doc.pages.find((p) => p.id === edge.targetPageId)?.rootNodeIds[0] ??
        edge.targetNodeId;
      if (!doc.nodes[targetRootId] || doc.nodes[targetRootId].type === "MODAL") {
        continue;
      }
      if (!rootDepth.has(targetRootId)) {
        rootDepth.set(targetRootId, curDepth + 1);
        queue.push(targetRootId);
      }
    }
  }

  const allRoots = Array.from(
    new Set(doc.pages.flatMap((p) => p.rootNodeIds))
  ).filter((id) => Boolean(doc.nodes[id]));

  const screenRoots = allRoots.filter((id) => doc.nodes[id].type !== "MODAL");
  const modalRoots = allRoots.filter((id) => doc.nodes[id].type === "MODAL");

  for (const sid of screenRoots) {
    if (!rootDepth.has(sid)) {
      rootDepth.set(sid, 1);
    }
  }

  // 컬럼별로 그룹화 (보조 컬럼은 최대 2행마다 다음 컬럼으로 줄바꿈해 5~7페이지도 한눈에 정렬)
  const columns = new Map<number, string[]>();
  const rawCols = new Map<number, string[]>();
  for (const sid of screenRoots) {
    const col = Math.max(0, rootDepth.get(sid) ?? 0);
    const list = rawCols.get(col) ?? [];
    list.push(sid);
    rawCols.set(col, list);
  }
  let nextColCursor = 0;
  for (const rawColIdx of Array.from(rawCols.keys()).sort((a, b) => a - b)) {
    const ids = rawCols.get(rawColIdx) ?? [];
    if (rawColIdx === 0 || ids.length <= 2) {
      columns.set(nextColCursor, ids);
      nextColCursor += 1;
    } else {
      for (let i = 0; i < ids.length; i += 2) {
        columns.set(nextColCursor, ids.slice(i, i + 2));
        nextColCursor += 1;
      }
    }
  }

  const positions: Record<string, { x: number; y: number }> = {};
  const colXGapWithModal = 580;
  const colXGapPlain = 280;
  const rowYGap = 140;
  let curX = 40;
  let maxColBottom = 40;

  const modalOwnerSet = new Set<string>();
  for (const page of doc.pages) {
    const hasModal = page.rootNodeIds.some((id) => doc.nodes[id]?.type === "MODAL");
    const firstScreen = page.rootNodeIds.find((id) => doc.nodes[id]?.type !== "MODAL");
    if (hasModal && firstScreen) modalOwnerSet.add(firstScreen);
  }

  const sortedCols = Array.from(columns.keys()).sort((a, b) => a - b);
  for (const colIdx of sortedCols) {
    const ids = columns.get(colIdx) ?? [];
    let curY = 40;
    let maxColWidth = 0;
    let colHasRightModal = false;

    for (const id of ids) {
      const node = doc.nodes[id];
      const w = Math.max(420, node.size.width || 760);
      const h = Math.max(380, node.size.height || 520);
      positions[id] = { x: curX, y: curY };
      curY += h + rowYGap;
      if (w > maxColWidth) maxColWidth = w;
      if (colIdx > 0 && modalOwnerSet.has(id)) colHasRightModal = true;
    }
    if (colIdx === 0) {
      maxColBottom = curY;
    }
    curX += maxColWidth + (colHasRightModal ? colXGapWithModal : colXGapPlain);
  }

  const modalOwners = new Map<string, string>();
  for (const page of doc.pages) {
    const firstScreen = page.rootNodeIds.find(
      (id) => doc.nodes[id] && doc.nodes[id].type !== "MODAL"
    );
    if (!firstScreen) continue;
    for (const rid of page.rootNodeIds) {
      if (doc.nodes[rid]?.type === "MODAL" && !modalOwners.has(rid)) {
        modalOwners.set(rid, firstScreen);
      }
    }
  }
  for (const edge of edges) {
    if (edge.behavior === "OPEN_MODAL" && doc.nodes[edge.targetNodeId]?.type === "MODAL") {
      const ownerScreen = doc.pages
        .find((p) => p.id === edge.sourcePageId)
        ?.rootNodeIds.find((id) => doc.nodes[id]?.type !== "MODAL");
      if (ownerScreen && !modalOwners.has(edge.targetNodeId)) {
        modalOwners.set(edge.targetNodeId, ownerScreen);
      }
    }
  }

  // 모달을 소유 화면 바로 아래(col 0) 또는 소유 화면 우측(col >= 1)에 배치해 겹침 제거
  let fallbackModalX = 40;
  for (const mid of modalRoots) {
    const node = doc.nodes[mid];
    const w = Math.max(360, node.size.width || 440);
    const ownerScreenId = modalOwners.get(mid);
    const ownerPos = ownerScreenId ? positions[ownerScreenId] : undefined;
    const ownerNode = ownerScreenId ? doc.nodes[ownerScreenId] : undefined;

    if (ownerPos && ownerNode) {
      const ownerW = Math.max(420, ownerNode.size.width || 760);
      const ownerH = Math.max(380, ownerNode.size.height || 520);
      const isFirstCol = ownerPos.x < 100;
      if (isFirstCol) {
        positions[mid] = {
          x: Math.max(40, ownerPos.x + ownerW - w),
          y: ownerPos.y + ownerH + 110
        };
      } else {
        positions[mid] = {
          x: ownerPos.x + ownerW + 100,
          y: ownerPos.y
        };
      }
    } else {
      positions[mid] = { x: fallbackModalX, y: maxColBottom };
      fallbackModalX += w + 80;
    }
  }

  return positions;
}

/**
 * 씬 그래프 내 모든 루트 아트보드와 모달을 감싸는 최소 캔버스 바운드를 계산합니다.
 */
export function computeGraphCanvasBounds(doc: FigmaDocument): {
  width: number;
  height: number;
} {
  let maxRight = 2800;
  let maxBottom = 1800;

  const allRootIds = new Set(doc.pages.flatMap((p) => p.rootNodeIds));
  for (const id of allRootIds) {
    const n = doc.nodes[id];
    if (!n) continue;
    const right = (n.position?.x ?? 0) + Math.max(480, n.size.width || 800);
    const bottom = (n.position?.y ?? 0) + Math.max(420, n.size.height || 540);
    if (right > maxRight) maxRight = right;
    if (bottom > maxBottom) maxBottom = bottom;
  }

  return {
    width: Math.max(3200, Math.ceil(maxRight + 440)),
    height: Math.max(2200, Math.ceil(maxBottom + 440))
  };
}

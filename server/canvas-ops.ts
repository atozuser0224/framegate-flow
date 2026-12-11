import {
  findNodeRootPageId,
  getActiveThemeMode,
  type ActionBinding,
  type AutoLayoutConfig,
  type FigmaDocument,
  type FigmaNode,
  type NodeSize,
  type NodeVisualMeta,
  type StyleTokens
} from "../shared/figma-schema.js";

function findLockedInChain(doc: FigmaDocument, nodeId: string): string | null {
  let curId: string | null = nodeId;
  const seen = new Set<string>();
  while (curId) {
    if (seen.has(curId)) break;
    seen.add(curId);
    const node: FigmaNode | undefined = doc.nodes[curId];
    if (!node) break;
    if (node.locked) return node.name || node.id;
    curId = node.parentId;
  }
  return null;
}

export function assertNodeUnlocked(doc: FigmaDocument, nodeId: string): void {
  const lockedBy = findLockedInChain(doc, nodeId);
  if (lockedBy) {
    throw new Error(`레이어 [${lockedBy}]가 잠금(🔒) 상태라 수정할 수 없습니다.`);
  }
}

function isDescendantOrSelf(
  doc: FigmaDocument,
  ancestorId: string,
  candidateId: string
): boolean {
  let curId: string | null = candidateId;
  const seen = new Set<string>();
  while (curId) {
    if (curId === ancestorId) return true;
    if (seen.has(curId)) break;
    seen.add(curId);
    const node: FigmaNode | undefined = doc.nodes[curId];
    curId = node?.parentId ?? null;
  }
  return false;
}

function updateCursor(
  doc: FigmaDocument,
  nodeId: string | null,
  statusMessage: string
): void {
  const node = nodeId ? doc.nodes[nodeId] : undefined;
  let rootX = node?.position.x ?? 180;
  let rootY = node?.position.y ?? 140;
  if (node && node.parentId) {
    let cur: FigmaNode | undefined = node;
    const seen = new Set<string>();
    while (cur && cur.parentId && doc.nodes[cur.parentId]) {
      if (seen.has(cur.id)) break;
      seen.add(cur.id);
      cur = doc.nodes[cur.parentId];
    }
    if (cur) {
      rootX = cur.position.x + 180;
      rootY = cur.position.y + 120;
    }
  }
  doc.aiCursor = {
    active: true,
    agentName: "FrameGate AI",
    targetNodeId: nodeId,
    x: rootX,
    y: rootY,
    statusMessage,
    updatedAt: new Date().toISOString()
  };
}

function enforceSinglePrimaryCtaOnArtboard(
  doc: FigmaDocument,
  preferredButtonId?: string
): void {
  for (const page of doc.pages) {
    for (const rootId of page.rootNodeIds) {
      const root = doc.nodes[rootId];
      if (!root || root.type === "MODAL") continue;

      const primaryButtons: FigmaNode[] = [];
      const queue = [rootId];
      const seen = new Set<string>();
      while (queue.length > 0) {
        const curId = queue.shift()!;
        if (seen.has(curId)) continue;
        seen.add(curId);
        const cur = doc.nodes[curId];
        if (!cur || cur.type === "MODAL") continue;
        if (cur.type === "BUTTON" && cur.styleTokens.fillToken === "color.brand.primary") {
          primaryButtons.push(cur);
        }
        queue.push(...cur.childrenIds);
      }

      if (primaryButtons.length > 1) {
        const keep =
          (preferredButtonId
            ? primaryButtons.find((b) => b.id === preferredButtonId)
            : undefined) ?? primaryButtons[0];
        for (const btn of primaryButtons) {
          if (btn.id === keep.id) continue;
          btn.styleTokens.fillToken = "color.bg.surface";
          btn.styleTokens.strokeToken = "color.border";
          btn.styleTokens.textColorToken = "color.text.primary";
        }
      }
    }
  }
}

/**
 * 이동/리사이즈된 노드 주변(새 부모 · 이전 부모 · 형제 정렬 · 크기 · 여백 · R4 위계)을
 * 피그마 Auto-Layout 규칙에 맞춰 자동으로 다듬습니다.
 */
export function harmonizeAroundNode(
  doc: FigmaDocument,
  nodeId: string,
  oldParentId?: string | null
): string[] {
  const actions: string[] = [];
  const node = doc.nodes[nodeId];
  if (!node) return actions;

  // 1. 이전 부모 정리: 빈 래퍼 정리 + 남은 자식 1개일 때 SPACE_BETWEEN 보정
  if (oldParentId && oldParentId !== node.parentId && doc.nodes[oldParentId]) {
    const oldParent = doc.nodes[oldParentId];
    if (!oldParent.locked) {
      if (oldParent.childrenIds.length === 0 && oldParent.parentId !== null) {
        const grandParent = doc.nodes[oldParent.parentId];
        if (grandParent && !grandParent.locked) {
          grandParent.childrenIds = grandParent.childrenIds.filter(
            (id) => id !== oldParent.id
          );
          delete doc.nodes[oldParent.id];
          actions.push(`빈 래퍼 '${oldParent.name}' 정리`);
        }
      } else if (
        oldParent.childrenIds.length === 1 &&
        oldParent.autoLayout.alignMain === "SPACE_BETWEEN"
      ) {
        oldParent.autoLayout.alignMain = "START";
        actions.push(`이전 영역 '${oldParent.name}' 정렬 보정`);
      }
    }
  }

  // 2. 새 부모 컨테이너 및 이동된 노드 자체의 레이아웃·토큰 조화
  if (node.parentId && doc.nodes[node.parentId]) {
    const parent = doc.nodes[node.parentId];
    const isNarrowVertical =
      parent.autoLayout.direction === "VERTICAL" &&
      (parent.size.width > 0 && parent.size.width <= 320 ||
        /Sidebar|Side|Insight|Modal/i.test(parent.id));

    if (!parent.autoLayout.enabled) {
      parent.autoLayout.enabled = true;
      actions.push(`'${parent.name}' Auto-Layout 활성화`);
    }

    if (parent.autoLayout.direction === "HORIZONTAL") {
      if (parent.autoLayout.alignCross !== "CENTER" && node.type !== "FRAME") {
        parent.autoLayout.alignCross = "CENTER";
      }
      if (
        parent.childrenIds.length === 2 &&
        parent.autoLayout.alignMain === "START" &&
        (node.type === "BUTTON" || node.type === "BADGE")
      ) {
        parent.autoLayout.alignMain = "SPACE_BETWEEN";
        actions.push(`'${parent.name}' 좌우 양끝 균형 배치`);
      }
      if (!parent.autoLayout.gapToken || parent.autoLayout.gapToken === "space.none") {
        parent.autoLayout.gapToken = "space.gap.sm";
      }

      if (node.type === "BUTTON") {
        if (node.size.widthMode === "FILL" && parent.childrenIds.length >= 2) {
          node.size.widthMode = "HUG";
          node.size.height = node.size.height || 38;
          node.size.heightMode = "FIXED";
          actions.push("가로 배치에 맞춰 버튼 너비를 HUG로 맞춤");
        }
      } else if (node.type === "FRAME" && node.size.widthMode === "FIXED" && node.size.width > 500) {
        node.size.widthMode = "FILL";
        actions.push("가로 행 분할에 맞춰 카드 폭을 FILL로 유연화");
      }
    } else {
      // VERTICAL 컨테이너
      if (!parent.autoLayout.gapToken || parent.autoLayout.gapToken === "space.none") {
        parent.autoLayout.gapToken = "space.gap.sm";
      }

      if (node.type === "BUTTON" && isNarrowVertical) {
        if (node.size.widthMode !== "FILL") {
          node.size.widthMode = "FILL";
          actions.push("세로 사이드 영역에 맞춰 버튼 폭을 100%(FILL)로 확장");
        }
      }

      if (parent.type === "MODAL" && node.type === "BUTTON" && !node.actionBinding) {
        node.actionBinding = {
          actionId: `act-${node.id}`,
          trigger: "onClick",
          behavior: "CLOSE_MODAL",
          targetNodeId: parent.id,
          feedbackText: "모달을 닫았어요."
        };
      }
    }

    // 3. 형제 노드와 높이/토큰 균형 맞추기 (수평 툴바/헤더 버튼 높이 통일)
    if (node.type === "BUTTON" && parent.autoLayout.direction === "HORIZONTAL") {
      const siblingButtons = parent.childrenIds
        .map((id) => doc.nodes[id])
        .filter((n): n is FigmaNode => Boolean(n && n.id !== node.id && n.type === "BUTTON"));
      if (siblingButtons.length > 0 && siblingButtons[0].size.height > 0) {
        node.size.height = siblingButtons[0].size.height;
        node.size.heightMode = "FIXED";
      }
    }

    // 4. 사이드바로 이동한 버튼이면 사이드바 네비 톤에 맞게 깔끔히 조정
    if (
      node.type === "BUTTON" &&
      /Sidebar|SideTop/i.test(parent.id) &&
      node.styleTokens.fillToken !== "color.brand.primary"
    ) {
      node.styleTokens.fillToken = "color.bg.surface";
      node.styleTokens.textColorToken = "color.text.primary";
      node.visual = {
        ...node.visual,
        variant: "nav_item"
      };
      actions.push("사이드바 메뉴 스타일과 여백으로 통일");
    }
  }

  // 5. R4 단일 Primary CTA 위계 자동 보존
  enforceSinglePrimaryCtaOnArtboard(
    doc,
    node.type === "BUTTON" && node.styleTokens.fillToken === "color.brand.primary"
      ? node.id
      : undefined
  );

  if (actions.length === 0) {
    actions.push("주변 Auto-Layout 간격과 정렬을 다듬었어요");
  }
  updateCursor(doc, nodeId, `주변 자동 정돈: ${actions[0]}`);
  return actions;
}

export function moveRootNodePosition(
  doc: FigmaDocument,
  nodeId: string,
  position: { x: number; y: number }
): FigmaNode {
  const node = doc.nodes[nodeId];
  if (!node) throw new Error(`노드(${nodeId})를 찾을 수 없습니다.`);
  assertNodeUnlocked(doc, nodeId);

  node.position = {
    x: Math.round(position.x / 4) * 4,
    y: Math.round(position.y / 4) * 4
  };
  updateCursor(
    doc,
    nodeId,
    `'${node.name}' 위치 이동 (${node.position.x}, ${node.position.y})`
  );
  return node;
}

export function reorderOrReparentNode(
  doc: FigmaDocument,
  params: {
    nodeId: string;
    targetParentId: string;
    insertIndex?: number;
    autoHarmonize?: boolean;
  }
): { node: FigmaNode; harmonized: string[] } {
  const node = doc.nodes[params.nodeId];
  if (!node) throw new Error(`이동할 노드(${params.nodeId})를 찾을 수 없습니다.`);
  if (node.parentId === null) {
    throw new Error("최상위 아트보드/모달은 다른 프레임 자식으로 넣을 수 없습니다.");
  }

  let targetParent = doc.nodes[params.targetParentId];
  if (!targetParent) {
    throw new Error(`대상 부모(${params.targetParentId})를 찾을 수 없습니다.`);
  }

  // 만약 TEXT/BUTTON 등 비컨테이너 위에 드롭한 경우 그 부모 프레임에 형제로 삽입 + 인덱스 자동 계산
  let resolvedInsertIdx = params.insertIndex;
  if (targetParent.type !== "FRAME" && targetParent.type !== "MODAL") {
    const siblingTarget = targetParent;
    if (!siblingTarget.parentId || !doc.nodes[siblingTarget.parentId]) {
      throw new Error(`대상 노드(${targetParent.id})의 부모 컨테이너를 찾을 수 없습니다.`);
    }
    targetParent = doc.nodes[siblingTarget.parentId];
    if (resolvedInsertIdx === undefined) {
      const sIdx = targetParent.childrenIds.indexOf(siblingTarget.id);
      resolvedInsertIdx = sIdx >= 0 ? sIdx + 1 : targetParent.childrenIds.length;
    }
  }

  if (isDescendantOrSelf(doc, node.id, targetParent.id)) {
    throw new Error("자기 자신이나 하위 자식 안으로 노드를 이동할 수 없습니다.");
  }

  assertNodeUnlocked(doc, node.id);
  assertNodeUnlocked(doc, targetParent.id);

  const oldParentId = node.parentId;
  if (oldParentId && doc.nodes[oldParentId]) {
    assertNodeUnlocked(doc, oldParentId);
    const oldParent = doc.nodes[oldParentId];
    const oldIdx = oldParent.childrenIds.indexOf(node.id);
    if (
      oldParentId === targetParent.id &&
      oldIdx >= 0 &&
      resolvedInsertIdx !== undefined &&
      oldIdx < resolvedInsertIdx
    ) {
      resolvedInsertIdx = Math.max(0, resolvedInsertIdx - 1);
    }
    oldParent.childrenIds = oldParent.childrenIds.filter((id) => id !== node.id);
  }

  node.parentId = targetParent.id;
  const clampedIdx =
    resolvedInsertIdx !== undefined
      ? Math.max(0, Math.min(targetParent.childrenIds.length, resolvedInsertIdx))
      : targetParent.childrenIds.length;
  targetParent.childrenIds.splice(clampedIdx, 0, node.id);

  const harmonized =
    params.autoHarmonize === false
      ? []
      : harmonizeAroundNode(doc, node.id, oldParentId);

  if (harmonized.length === 0) {
    updateCursor(
      doc,
      node.id,
      `'${node.textContent || node.name}' → '${targetParent.name}' 이동 완료`
    );
  }

  return { node, harmonized };
}

export function resizeNodeInDoc(
  doc: FigmaDocument,
  nodeId: string,
  sizePatch: Partial<NodeSize>,
  autoHarmonize = true
): { node: FigmaNode; harmonized: string[] } {
  const node = doc.nodes[nodeId];
  if (!node) throw new Error(`노드(${nodeId})를 찾을 수 없습니다.`);
  assertNodeUnlocked(doc, nodeId);

  node.size = {
    ...node.size,
    ...sizePatch,
    width:
      typeof sizePatch.width === "number"
        ? Math.max(48, Math.round(sizePatch.width / 2) * 2)
        : node.size.width,
    height:
      typeof sizePatch.height === "number"
        ? Math.max(24, Math.round(sizePatch.height / 2) * 2)
        : node.size.height
  };

  const harmonized = autoHarmonize ? harmonizeAroundNode(doc, node.id) : [];
  updateCursor(
    doc,
    node.id,
    `'${node.name}' 크기 조절 (${node.size.width}×${node.size.height})`
  );
  return { node, harmonized };
}

export function updateNodePropertiesInDoc(
  doc: FigmaDocument,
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
  autoHarmonize = false
): { node: FigmaNode; harmonized: string[] } {
  const node = doc.nodes[nodeId];
  if (!node) throw new Error(`노드(${nodeId})를 찾을 수 없습니다.`);
  assertNodeUnlocked(doc, nodeId);

  const activeMode = getActiveThemeMode(doc);
  const validTokens = new Set(Object.keys(activeMode?.tokens ?? {}));
  if (patch.styleTokens) {
    for (const k of ["fillToken", "strokeToken", "radiusToken", "textColorToken", "fontSizeToken"] as const) {
      const val = patch.styleTokens[k];
      if (typeof val === "string" && val.length > 0 && !validTokens.has(val)) {
        throw new Error(`유효하지 않은 토큰 키입니다 (${k}: ${val})`);
      }
    }
    node.styleTokens = { ...node.styleTokens, ...patch.styleTokens };
  }

  if (patch.name !== undefined && patch.name.trim()) node.name = patch.name.trim();
  if (patch.visible !== undefined) node.visible = patch.visible;
  if (patch.textContent !== undefined) node.textContent = patch.textContent;
  if (patch.placeholder !== undefined) node.placeholder = patch.placeholder;
  if (patch.autoLayout) {
    for (const k of ["gapToken", "paddingXToken", "paddingYToken"] as const) {
      const val = patch.autoLayout[k];
      if (typeof val === "string" && val.length > 0 && !validTokens.has(val)) {
        throw new Error(`유효하지 않은 Auto-Layout 토큰입니다 (${k}: ${val})`);
      }
    }
    node.autoLayout = { ...node.autoLayout, ...patch.autoLayout };
  }
  if (patch.size) {
    node.size = { ...node.size, ...patch.size };
  }
  if (patch.visual) {
    node.visual = { ...(node.visual ?? {}), ...patch.visual };
  }
  if (patch.actionBinding) {
    if (!doc.nodes[patch.actionBinding.targetNodeId]) {
      throw new Error(`대상 노드(${patch.actionBinding.targetNodeId})가 존재하지 않습니다.`);
    }
    node.actionBinding = patch.actionBinding;
  }

  const harmonized = autoHarmonize ? harmonizeAroundNode(doc, node.id) : [];
  enforceSinglePrimaryCtaOnArtboard(
    doc,
    patch.styleTokens?.fillToken === "color.brand.primary" ? node.id : undefined
  );
  updateCursor(doc, node.id, `'${node.name}' 속성 수정 완료`);
  return { node, harmonized };
}

export function duplicateNodeInDoc(
  doc: FigmaDocument,
  nodeId: string
): { clonedRootId: string } {
  const source = doc.nodes[nodeId];
  if (!source) throw new Error(`복제할 노드(${nodeId})를 찾을 수 없습니다.`);
  if (source.parentId) assertNodeUnlocked(doc, source.parentId);

  const suffix = Date.now().toString(36).slice(-4);
  const idMap = new Map<string, string>();

  const collectAndMap = (curId: string, seen = new Set<string>()) => {
    if (seen.has(curId)) return;
    seen.add(curId);
    const cur = doc.nodes[curId];
    if (!cur) return;
    idMap.set(curId, `${cur.id}_copy_${suffix}`);
    for (const cid of cur.childrenIds) collectAndMap(cid, seen);
  };
  collectAndMap(nodeId);

  for (const [oldId, newId] of idMap.entries()) {
    const orig = doc.nodes[oldId];
    if (!orig) continue;
    const isTop = oldId === nodeId;
    const clone: FigmaNode = {
      ...JSON.parse(JSON.stringify(orig)),
      id: newId,
      name: isTop ? `${orig.name}_copy` : `${orig.name}_${suffix}`,
      parentId: isTop ? orig.parentId : orig.parentId ? idMap.get(orig.parentId) ?? null : null,
      childrenIds: orig.childrenIds.map((cid) => idMap.get(cid) ?? cid),
      locked: false
    };
    if (isTop && clone.parentId === null) {
      clone.position = { x: orig.position.x + 56, y: orig.position.y + 56 };
    }
    // R4 준수: 복제된 버튼이 Primary CTA면 Secondary 톤으로 자동 조정
    if (clone.type === "BUTTON" && clone.styleTokens.fillToken === "color.brand.primary") {
      clone.styleTokens.fillToken = "color.bg.surface";
      clone.styleTokens.strokeToken = "color.border";
      clone.styleTokens.textColorToken = "color.text.primary";
    }
    if (clone.actionBinding) {
      clone.actionBinding.actionId = `act-${newId}`;
    }
    doc.nodes[newId] = clone;
  }

  const clonedRootId = idMap.get(nodeId)!;
  if (source.parentId && doc.nodes[source.parentId]) {
    const parent = doc.nodes[source.parentId];
    const idx = parent.childrenIds.indexOf(nodeId);
    parent.childrenIds.splice(idx >= 0 ? idx + 1 : parent.childrenIds.length, 0, clonedRootId);
  } else {
    const pageId = findNodeRootPageId(doc, nodeId) ?? doc.activePageId;
    const page = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];
    if (page) page.rootNodeIds.push(clonedRootId);
  }

  updateCursor(doc, clonedRootId, `'${source.name}' 복제 완료`);
  return { clonedRootId };
}

export function deleteNodeRecursiveInDoc(
  doc: FigmaDocument,
  nodeId: string
): { deletedCount: number; nextSelectId: string | null } {
  const target = doc.nodes[nodeId];
  if (!target) throw new Error(`노드(${nodeId})를 찾을 수 없습니다.`);
  assertNodeUnlocked(doc, nodeId);

  // 페이지의 유일한 루트 화면이거나 모달의 유일한 CLOSE_MODAL 버튼은 안전 차단
  if (target.parentId === null) {
    const pageId = findNodeRootPageId(doc, nodeId);
    const page = doc.pages.find((p) => p.id === pageId);
    if (page && page.rootNodeIds.filter((id) => doc.nodes[id]?.type !== "MODAL").length <= 1 && target.type !== "MODAL") {
      throw new Error("페이지의 마지막 루트 화면은 삭제할 수 없습니다.");
    }
  }

  const stack = [nodeId];
  const toDelete: string[] = [];
  while (stack.length > 0) {
    const curId = stack.pop()!;
    const cur = doc.nodes[curId];
    if (!cur) continue;
    if (cur.locked) {
      throw new Error(`하위 잠금 노드 [${cur.name}]가 있어 삭제할 수 없습니다.`);
    }
    toDelete.push(curId);
    for (const cid of cur.childrenIds) stack.push(cid);
  }

  const oldParentId = target.parentId;
  let nextSelectId: string | null = oldParentId ?? null;

  if (oldParentId && doc.nodes[oldParentId]) {
    doc.nodes[oldParentId].childrenIds = doc.nodes[oldParentId].childrenIds.filter(
      (id) => id !== nodeId
    );
  } else {
    for (const page of doc.pages) {
      page.rootNodeIds = page.rootNodeIds.filter((id) => id !== nodeId);
    }
    nextSelectId = doc.pages[0]?.rootNodeIds[0] ?? null;
  }

  for (const id of toDelete) {
    delete doc.nodes[id];
  }

  if (oldParentId && doc.nodes[oldParentId]) {
    harmonizeAroundNode(doc, oldParentId);
  }

  updateCursor(doc, nextSelectId, `'${target.name}' 외 ${toDelete.length - 1}개 노드 삭제`);
  return { deletedCount: toDelete.length, nextSelectId };
}

export function nudgeNodeInDoc(
  doc: FigmaDocument,
  nodeId: string,
  dx: number,
  dy: number
): FigmaNode {
  const node = doc.nodes[nodeId];
  if (!node) throw new Error(`노드(${nodeId})를 찾을 수 없습니다.`);
  assertNodeUnlocked(doc, nodeId);

  if (node.parentId === null) {
    node.position = {
      x: node.position.x + dx,
      y: node.position.y + dy
    };
  } else if (doc.nodes[node.parentId]) {
    const parent = doc.nodes[node.parentId];
    const delta =
      parent.autoLayout.direction === "HORIZONTAL"
        ? dx !== 0
          ? Math.sign(dx)
          : Math.sign(dy)
        : dy !== 0
          ? Math.sign(dy)
          : Math.sign(dx);
    if (delta !== 0) {
      const idx = parent.childrenIds.indexOf(nodeId);
      const nextIdx = Math.max(0, Math.min(parent.childrenIds.length - 1, idx + delta));
      if (idx >= 0 && nextIdx !== idx) {
        parent.childrenIds.splice(idx, 1);
        parent.childrenIds.splice(nextIdx, 0, nodeId);
      }
    }
  }

  updateCursor(doc, nodeId, `'${node.name}' 미세 위치 조정`);
  return node;
}

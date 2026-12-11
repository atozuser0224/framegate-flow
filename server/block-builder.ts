import {
  DESIGN_BLOCK_CATALOG,
  type BlockPresetId
} from "../shared/design-blocks.js";
import {
  findNodeRootPageId,
  type FigmaDocument,
  type FigmaNode
} from "../shared/figma-schema.js";
import { computeGraphLayoutPositions } from "../shared/graph-layout.js";
import { harmonizeAroundNode } from "./canvas-ops.js";

function isNodeOrAncestorLocked(doc: FigmaDocument, nodeId: string): string | null {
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

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function findDataTargetOnPage(doc: FigmaDocument, pageId: string, fallbackId: string): string {
  const page = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];
  if (!page) return fallbackId;
  const visited = new Set<string>();
  const q = [...page.rootNodeIds];
  while (q.length > 0) {
    const id = q.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const n = doc.nodes[id];
    if (!n) continue;
    if (n.stateVariants?.empty || /DataList|List/i.test(n.id)) return n.id;
    q.push(...n.childrenIds);
  }
  return page.rootNodeIds[0] ?? fallbackId;
}

function resolveInsertionContainer(
  doc: FigmaDocument,
  targetNodeId?: string | null,
  targetPageId?: string
): { containerId: string; insertIndex?: number; pageId: string } {
  const activePage =
    doc.pages.find((p) => p.id === targetPageId) ??
    doc.pages.find((p) => p.id === doc.activePageId) ??
    doc.pages[0];

  if (!activePage || activePage.rootNodeIds.length === 0) {
    throw new Error("블록을 추가할 화면 페이지가 없습니다. 먼저 화면을 생성해 주세요.");
  }

  if (targetNodeId && doc.nodes[targetNodeId]) {
    const node = doc.nodes[targetNodeId];
    const pageId = findNodeRootPageId(doc, node.id) ?? activePage.id;
    if (node.type === "FRAME" || node.type === "MODAL") {
      return { containerId: node.id, pageId };
    }
    if (node.parentId && doc.nodes[node.parentId]) {
      const parent = doc.nodes[node.parentId];
      const idx = parent.childrenIds.indexOf(node.id);
      return {
        containerId: parent.id,
        insertIndex: idx >= 0 ? idx + 1 : undefined,
        pageId
      };
    }
  }

  const rootId = activePage.rootNodeIds[0];
  const mainColId = `${rootId}_Main`;
  if (doc.nodes[mainColId]) {
    return { containerId: mainColId, pageId: activePage.id };
  }
  return { containerId: rootId, pageId: activePage.id };
}

function attachToContainer(
  doc: FigmaDocument,
  containerId: string,
  nodeId: string,
  insertIndex?: number
): void {
  const container = doc.nodes[containerId];
  if (!container) return;
  if (insertIndex !== undefined && insertIndex >= 0 && insertIndex <= container.childrenIds.length) {
    container.childrenIds.splice(insertIndex, 0, nodeId);
  } else {
    container.childrenIds.push(nodeId);
  }
}

export function insertDesignBlockInDoc(
  doc: FigmaDocument,
  params: {
    blockId: BlockPresetId;
    targetNodeId?: string | null;
    targetPageId?: string;
    dropPosition?: { x: number; y: number };
  }
): { createdNodeId: string; label: string } {
  const spec = DESIGN_BLOCK_CATALOG.find((b) => b.id === params.blockId);
  const blockLabel = spec?.label ?? params.blockId;

  if (params.blockId === "new_screen") {
    const screenNum = doc.pages.length + 1;
    const screenId = `Artboard_Screen_${screenNum}_${Date.now().toString(36).slice(-3)}`;
    const pageId = `page-${screenNum}-${Date.now().toString(36).slice(-4)}`;
    const sidebarId = `${screenId}_Sidebar`;
    const navHomeBtnId = `${screenId}_Nav_Home`;
    const mainId = `${screenId}_Main`;
    const headerId = `${screenId}_Header`;
    const titleId = `${screenId}_Title`;
    const listId = `${screenId}_DataList`;
    const rowId = `${screenId}_Row_1`;
    const rowTitleId = `${rowId}_Title`;
    const rowBadgeId = `${rowId}_Badge`;
    const rowBtnId = `${rowId}_Btn`;

    const homePage = doc.pages[0];
    const homeRootId = homePage?.rootNodeIds[0];

    const screenNodes: FigmaNode[] = [
      {
        id: screenId,
        name: screenId,
        type: "FRAME",
        parentId: null,
        childrenIds: [sidebarId, mainId],
        locked: false,
        visible: true,
        position: params.dropPosition ?? { x: 1560, y: 40 + (screenNum - 1) * 900 },
        size: { width: 1280, height: 800, widthMode: "FIXED", heightMode: "FIXED" },
        autoLayout: {
          enabled: true,
          direction: "HORIZONTAL",
          gapToken: "space.gap.md",
          paddingXToken: "space.padding.card",
          paddingYToken: "space.padding.card",
          alignMain: "START",
          alignCross: "STRETCH"
        },
        styleTokens: {
          fillToken: "color.bg.canvas",
          strokeToken: "color.border",
          radiusToken: "radius.card"
        }
      },
      {
        id: sidebarId,
        name: sidebarId,
        type: "FRAME",
        parentId: screenId,
        childrenIds: [navHomeBtnId],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 228, height: 0, widthMode: "FIXED", heightMode: "FILL" },
        autoLayout: {
          enabled: true,
          direction: "VERTICAL",
          gapToken: "space.gap.sm",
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
      },
      {
        id: navHomeBtnId,
        name: navHomeBtnId,
        type: "BUTTON",
        parentId: sidebarId,
        childrenIds: [],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 38, widthMode: "FILL", heightMode: "FIXED" },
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
        textContent: "홈 화면으로 이동",
        actionBinding: {
          actionId: `act-${navHomeBtnId}`,
          trigger: "onClick",
          behavior: "NAVIGATE_PAGE",
          targetNodeId: homeRootId ?? screenId,
          targetPageId: homePage?.id ?? pageId,
          transitionPreset: "SMART_ANIMATE",
          feedbackText: "홈 화면으로 이동했어요."
        }
      },
      {
        id: mainId,
        name: mainId,
        type: "FRAME",
        parentId: screenId,
        childrenIds: [headerId, listId],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 0, widthMode: "FILL", heightMode: "FILL" },
        autoLayout: {
          enabled: true,
          direction: "VERTICAL",
          gapToken: "space.gap.md",
          paddingXToken: "space.none",
          paddingYToken: "space.none",
          alignMain: "START",
          alignCross: "STRETCH"
        },
        styleTokens: { fillToken: "color.bg.canvas", radiusToken: "radius.none" }
      },
      {
        id: headerId,
        name: headerId,
        type: "FRAME",
        parentId: mainId,
        childrenIds: [titleId],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
        autoLayout: {
          enabled: true,
          direction: "HORIZONTAL",
          gapToken: "space.gap.md",
          paddingXToken: "space.padding.card",
          paddingYToken: "space.padding.card",
          alignMain: "SPACE_BETWEEN",
          alignCross: "CENTER"
        },
        styleTokens: {
          fillToken: "color.bg.surface",
          strokeToken: "color.border",
          radiusToken: "radius.card"
        }
      },
      {
        id: titleId,
        name: titleId,
        type: "TEXT",
        parentId: headerId,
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
          textColorToken: "color.text.primary",
          fontSizeToken: "font.size.title",
          fontWeight: 700
        },
        textContent: `새 화면 #${screenNum} (블록 캔버스)`
      },
      {
        id: listId,
        name: listId,
        type: "FRAME",
        parentId: mainId,
        childrenIds: [rowId],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 0, widthMode: "FILL", heightMode: "FILL" },
        autoLayout: {
          enabled: true,
          direction: "VERTICAL",
          gapToken: "space.gap.sm",
          paddingXToken: "space.padding.card",
          paddingYToken: "space.padding.card",
          alignMain: "START",
          alignCross: "STRETCH"
        },
        styleTokens: {
          fillToken: "color.bg.surface",
          strokeToken: "color.border",
          radiusToken: "radius.card"
        },
        stateVariants: {
          normal: { visible: true },
          empty: { visible: true, textOverride: "좌측 블록 팔레트에서 블록을 끌어와 이 화면을 채워보세요." },
          loading: { visible: true, textOverride: "새 화면 데이터를 불러오는 중..." },
          error: { visible: true, textOverride: "데이터를 불러오지 못했습니다." }
        }
      },
      {
        id: rowId,
        name: rowId,
        type: "FRAME",
        parentId: listId,
        childrenIds: [rowTitleId, rowBadgeId, rowBtnId],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
        autoLayout: {
          enabled: true,
          direction: "HORIZONTAL",
          gapToken: "space.gap.md",
          paddingXToken: "space.padding.buttonX",
          paddingYToken: "space.padding.buttonY",
          alignMain: "SPACE_BETWEEN",
          alignCross: "CENTER"
        },
        styleTokens: {
          fillToken: "color.bg.canvas",
          strokeToken: "color.border",
          radiusToken: "radius.button"
        }
      },
      {
        id: rowTitleId,
        name: rowTitleId,
        type: "TEXT",
        parentId: rowId,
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
          fontSizeToken: "font.size.body",
          fontWeight: 500
        },
        textContent: "블록을 드래그해 추가된 새 화면의 기본 콘텐츠 행입니다"
      },
      {
        id: rowBadgeId,
        name: rowBadgeId,
        type: "BADGE",
        parentId: rowId,
        childrenIds: [],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 0, widthMode: "HUG", heightMode: "HUG" },
        autoLayout: {
          enabled: true,
          direction: "HORIZONTAL",
          gapToken: "space.none",
          paddingXToken: "space.gap.sm",
          paddingYToken: "space.none",
          alignMain: "CENTER",
          alignCross: "CENTER"
        },
        styleTokens: {
          fillToken: "color.bg.surface",
          strokeToken: "color.border",
          radiusToken: "radius.badge",
          textColorToken: "color.brand.primary",
          fontSizeToken: "font.size.caption",
          fontWeight: 600
        },
        textContent: "신규 화면"
      },
      {
        id: rowBtnId,
        name: rowBtnId,
        type: "BUTTON",
        parentId: rowId,
        childrenIds: [],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 100, height: 34, widthMode: "HUG", heightMode: "FIXED" },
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
        textContent: "항목 실행",
        actionBinding: {
          actionId: `act-${rowBtnId}`,
          trigger: "onClick",
          behavior: "MUTATE_ITEM",
          targetNodeId: listId,
          feedbackText: "새 화면 항목을 실행했어요."
        }
      }
    ];

    for (const n of screenNodes) doc.nodes[n.id] = n;
    doc.pages.push({
      id: pageId,
      name: `${screenNum}. 블록 추가 화면`,
      rootNodeIds: [screenId]
    });

    // R7 고립 화면 방지: 1번 화면 사이드바에도 이 페이지로의 진입 버튼 연결
    if (homeRootId) {
      const sideTop =
        doc.nodes[`${homeRootId}_SideTop`] ??
        doc.nodes[`${homeRootId}_Sidebar`] ??
        doc.nodes[homeRootId];
      if (sideTop && !isNodeOrAncestorLocked(doc, sideTop.id)) {
        const jumpId = uid("Nav_To_BlockScreen");
        doc.nodes[jumpId] = {
          id: jumpId,
          name: jumpId,
          type: "BUTTON",
          parentId: sideTop.id,
          childrenIds: [],
          locked: false,
          visible: true,
          position: { x: 0, y: 0 },
          size: { width: 0, height: 36, widthMode: "FILL", heightMode: "FIXED" },
          autoLayout: {
            enabled: true,
            direction: "HORIZONTAL",
            gapToken: "space.gap.sm",
            paddingXToken: "space.padding.buttonX",
            paddingYToken: "space.padding.buttonY",
            alignMain: "SPACE_BETWEEN",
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
          textContent: `새 화면 #${screenNum}`,
          actionBinding: {
            actionId: `act-${jumpId}`,
            trigger: "onClick",
            behavior: "NAVIGATE_PAGE",
            targetNodeId: screenId,
            targetPageId: pageId,
            transitionPreset: "SMART_ANIMATE",
            feedbackText: `새 화면 #${screenNum}으로 이동했어요.`
          }
        };
        sideTop.childrenIds.push(jumpId);
      }
    }

    if (!params.dropPosition) {
      const positions = computeGraphLayoutPositions(doc);
      for (const [id, pos] of Object.entries(positions)) {
        if (doc.nodes[id]) doc.nodes[id].position = pos;
      }
    }
    doc.activePageId = pageId;
    return { createdNodeId: screenId, label: blockLabel };
  }

  if (params.blockId === "new_dialog") {
    const activePage =
      doc.pages.find((p) => p.id === (params.targetPageId ?? doc.activePageId)) ??
      doc.pages[0];
    if (!activePage) throw new Error("다이얼로그를 추가할 페이지가 없습니다.");

    const mId = uid("Modal_Block");
    const tId = `${mId}_Title`;
    const dId = `${mId}_Desc`;
    const iId = `${mId}_Input`;
    const aId = `${mId}_Actions`;
    const cId = `${mId}_CancelBtn`;
    const okId = `${mId}_ConfirmBtn`;
    const dataTarget = findDataTargetOnPage(doc, activePage.id, mId);

    const modalNodes: FigmaNode[] = [
      {
        id: mId,
        name: mId,
        type: "MODAL",
        parentId: null,
        childrenIds: [tId, dId, iId, aId],
        locked: false,
        visible: true,
        position: params.dropPosition ?? { x: 40, y: 980 },
        size: { width: 460, height: 270, widthMode: "FIXED", heightMode: "HUG" },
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
      },
      {
        id: tId,
        name: tId,
        type: "TEXT",
        parentId: mId,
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
        textContent: "블록으로 추가된 다이얼로그"
      },
      {
        id: dId,
        name: dId,
        type: "TEXT",
        parentId: mId,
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
          textColorToken: "color.text.secondary",
          fontSizeToken: "font.size.body",
          fontWeight: 400
        },
        textContent: "필요한 값을 입력하고 확인 버튼을 누르면 화면 데이터에 바로 반영됩니다."
      },
      {
        id: iId,
        name: iId,
        type: "INPUT",
        parentId: mId,
        childrenIds: [],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 38, widthMode: "FILL", heightMode: "FIXED" },
        autoLayout: {
          enabled: true,
          direction: "HORIZONTAL",
          gapToken: "space.none",
          paddingXToken: "space.padding.buttonX",
          paddingYToken: "space.padding.buttonY",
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
        placeholder: "항목 이름 또는 메모 입력..."
      },
      {
        id: aId,
        name: aId,
        type: "FRAME",
        parentId: mId,
        childrenIds: [cId, okId],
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
        styleTokens: { fillToken: "color.bg.surface", radiusToken: "radius.none" }
      },
      {
        id: cId,
        name: cId,
        type: "BUTTON",
        parentId: aId,
        childrenIds: [],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 84, height: 36, widthMode: "HUG", heightMode: "FIXED" },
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
        textContent: "닫기",
        actionBinding: {
          actionId: `act-${cId}`,
          trigger: "onClick",
          behavior: "CLOSE_MODAL",
          targetNodeId: mId,
          feedbackText: "다이얼로그를 닫았어요."
        }
      },
      {
        id: okId,
        name: okId,
        type: "BUTTON",
        parentId: aId,
        childrenIds: [],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 108, height: 36, widthMode: "HUG", heightMode: "FIXED" },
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
        textContent: "저장하기",
        actionBinding: {
          actionId: `act-${okId}`,
          trigger: "onClick",
          behavior: "MUTATE_ITEM",
          targetNodeId: dataTarget,
          feedbackText: "새 다이얼로그 내용을 저장했어요."
        }
      }
    ];

    for (const n of modalNodes) doc.nodes[n.id] = n;
    activePage.rootNodeIds.push(mId);
    if (!params.dropPosition) {
      const positions = computeGraphLayoutPositions(doc);
      if (positions[mId]) doc.nodes[mId].position = positions[mId];
    }
    return { createdNodeId: mId, label: blockLabel };
  }

  // 일반 컨테이너/컴포넌트 블록 삽입
  const { containerId, insertIndex, pageId } = resolveInsertionContainer(
    doc,
    params.targetNodeId,
    params.targetPageId
  );
  const lockedBy = isNodeOrAncestorLocked(doc, containerId);
  if (lockedBy) {
    throw new Error(`잠긴 레이어 [${lockedBy}] 안에는 블록을 놓을 수 없습니다.`);
  }

  const dataTarget = findDataTargetOnPage(doc, pageId, containerId);
  let rootCreatedId = "";

  if (params.blockId === "hero_banner") {
    const id = uid("Hero_Block");
    const tId = `${id}_Title`;
    const dId = `${id}_Desc`;
    const btnId = `${id}_Btn`;
    doc.nodes[id] = {
      id,
      name: id,
      type: "FRAME",
      parentId: containerId,
      childrenIds: [tId, dId, btnId],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "START"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      },
      visual: {
        variant: "hero",
        accentTone: "brand"
      }
    };
    doc.nodes[tId] = {
      id: tId,
      name: tId,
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
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 700
      },
      visual: {
        eyebrow: "Q2 RELEASE",
        accentTone: "brand"
      },
      textContent: "이번 분기 핵심 우선순위"
    };
    doc.nodes[dId] = {
      id: dId,
      name: dId,
      type: "TEXT",
      parentId: id,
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
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.body",
        fontWeight: 400
      },
      textContent: "팀이 우선 처리해야 할 마일스톤과 주요 변경 사항을 한곳에서 확인하세요."
    };
    doc.nodes[btnId] = {
      id: btnId,
      name: btnId,
      type: "BUTTON",
      parentId: id,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 132, height: 36, widthMode: "HUG", heightMode: "FIXED" },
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
        fontWeight: 600
      },
      textContent: "자세히 살펴보기",
      actionBinding: {
        actionId: `act-${btnId}`,
        trigger: "onClick",
        behavior: "MUTATE_ITEM",
        targetNodeId: dataTarget,
        feedbackText: "하이라이트 배너 액션을 실행했어요."
      }
    };
    rootCreatedId = id;
  } else if (params.blockId === "kpi_row" || params.blockId === "feature_grid") {
    const isFeature = params.blockId === "feature_grid";
    const id = uid(isFeature ? "FeatureGrid_Block" : "KPI_Block");
    const cardIds: string[] = [];
    const presets = isFeature
      ? [
          { t: "빠른 워크플로우", v: "자동화 연결", d: "원클릭 실행" },
          { t: "실시간 협업", v: "팀 동기화", d: "상태 공유" },
          { t: "안전한 검증", v: "무결점 8/8", d: "자동 점검" }
        ]
      : [
          { t: "누적 지표", v: "1,284", d: "+12.4% 상승" },
          { t: "처리 완료율", v: "96.2%", d: "목표 초과" },
          { t: "평균 응답", v: "140ms", d: "안정 유지" }
        ];
    presets.forEach((p, idx) => {
      const cId = `${id}_Card_${idx + 1}`;
      const lId = `${cId}_Label`;
      const vId = `${cId}_Val`;
      const bId = `${cId}_Badge`;
      cardIds.push(cId);
      doc.nodes[cId] = {
        id: cId,
        name: cId,
        type: "FRAME",
        parentId: id,
        childrenIds: [lId, vId, bId],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
        autoLayout: {
          enabled: true,
          direction: "VERTICAL",
          gapToken: "space.gap.sm",
          paddingXToken: "space.padding.card",
          paddingYToken: "space.padding.card",
          alignMain: "START",
          alignCross: "START"
        },
        styleTokens: {
          fillToken: "color.bg.surface",
          strokeToken: "color.border",
          radiusToken: "radius.card"
        },
        visual: isFeature
          ? {
              progressPct: 72 + idx * 10,
              accentTone: (["brand", "cyan", "emerald"] as const)[idx % 3]
            }
          : {
              sparkline: [
                [14, 18, 17, 25, 29, 34, 41],
                [22, 24, 23, 28, 33, 39, 45],
                [35, 31, 29, 26, 25, 22, 20]
              ][idx % 3],
              accentTone: (["brand", "emerald", "cyan"] as const)[idx % 3]
            }
      };
      doc.nodes[lId] = {
        id: lId,
        name: lId,
        type: "TEXT",
        parentId: cId,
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
        visual: {
          iconName: isFeature
            ? (["zap", "users", "shield"] as const)[idx % 3]
            : (["trending", "check", "activity"] as const)[idx % 3],
          accentTone: (["brand", "emerald", "cyan"] as const)[idx % 3]
        },
        textContent: p.t
      };
      doc.nodes[vId] = {
        id: vId,
        name: vId,
        type: "TEXT",
        parentId: cId,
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
          textColorToken: "color.text.primary",
          fontSizeToken: "font.size.heading",
          fontWeight: 700
        },
        textContent: p.v
      };
      doc.nodes[bId] = {
        id: bId,
        name: bId,
        type: "BADGE",
        parentId: cId,
        childrenIds: [],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 0, widthMode: "HUG", heightMode: "HUG" },
        autoLayout: {
          enabled: true,
          direction: "HORIZONTAL",
          gapToken: "space.none",
          paddingXToken: "space.gap.sm",
          paddingYToken: "space.none",
          alignMain: "CENTER",
          alignCross: "CENTER"
        },
        styleTokens: {
          fillToken: "color.bg.canvas",
          strokeToken: "color.border",
          radiusToken: "radius.badge",
          textColorToken: "color.brand.primary",
          fontSizeToken: "font.size.caption",
          fontWeight: 600
        },
        textContent: p.d
      };
    });
    doc.nodes[id] = {
      id,
      name: id,
      type: "FRAME",
      parentId: containerId,
      childrenIds: cardIds,
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: { fillToken: "color.bg.canvas", radiusToken: "radius.none" },
      motion: {
        preset: "STAGGER_CHILDREN",
        trigger: "ON_PAGE_ENTER",
        durationMs: 280,
        staggerMs: 85,
        distancePx: 14
      }
    };
    rootCreatedId = id;
  } else if (params.blockId === "toolbar_search") {
    const id = uid("Toolbar_Block");
    const inpId = `${id}_Search`;
    const btnId = `${id}_Filter`;
    doc.nodes[id] = {
      id,
      name: id,
      type: "FRAME",
      parentId: containerId,
      childrenIds: [inpId, btnId],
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
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: { fillToken: "color.bg.canvas", radiusToken: "radius.none" }
    };
    doc.nodes[inpId] = {
      id: inpId,
      name: inpId,
      type: "INPUT",
      parentId: id,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 260, height: 38, widthMode: "FILL", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body"
      },
      placeholder: "키워드로 실시간 필터 검색...",
      actionBinding: {
        actionId: `act-${inpId}`,
        trigger: "onChange",
        behavior: "FILTER_DATA",
        targetNodeId: dataTarget,
        feedbackText: "목록을 실시간으로 검색했어요."
      }
    };
    doc.nodes[btnId] = {
      id: btnId,
      name: btnId,
      type: "BUTTON",
      parentId: id,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 108, height: 38, widthMode: "HUG", heightMode: "FIXED" },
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
        fontSizeToken: "font.size.body",
        fontWeight: 500
      },
      textContent: "활성 필터",
      actionBinding: {
        actionId: `act-${btnId}`,
        trigger: "onClick",
        behavior: "FILTER_DATA",
        targetNodeId: dataTarget,
        feedbackText: "필터 조건을 적용했어요."
      }
    };
    rootCreatedId = id;
  } else if (params.blockId === "data_list") {
    const id = uid("DataList_Block");
    const r1 = `${id}_Row1`;
    const r1t = `${r1}_Title`;
    const r1b = `${r1}_Badge`;
    const r1btn = `${r1}_Btn`;
    doc.nodes[id] = {
      id,
      name: id,
      type: "FRAME",
      parentId: containerId,
      childrenIds: [r1],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      },
      stateVariants: {
        normal: { visible: true },
        empty: { visible: true, textOverride: "표시할 데이터가 없습니다." },
        loading: { visible: true, textOverride: "데이터를 불러오는 중..." },
        error: { visible: true, textOverride: "불러오기 오류가 발생했습니다." }
      }
    };
    doc.nodes[r1] = {
      id: r1,
      name: r1,
      type: "FRAME",
      parentId: id,
      childrenIds: [r1t, r1b, r1btn],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button"
      }
    };
    doc.nodes[r1t] = {
      id: r1t,
      name: r1t,
      type: "TEXT",
      parentId: r1,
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
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      visual: {
        iconName: "layers",
        subtext: "4대 상태(정상/빈 화면/로딩/에러) 자동 연결됨",
        accentTone: "emerald"
      },
      textContent: "블록 데이터 항목 #1"
    };
    doc.nodes[r1b] = {
      id: r1b,
      name: r1b,
      type: "BADGE",
      parentId: r1,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.gap.sm",
        paddingYToken: "space.none",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.badge",
        textColorToken: "color.brand.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      visual: {
        iconName: "dot",
        accentTone: "emerald"
      },
      textContent: "활성"
    };
    doc.nodes[r1btn] = {
      id: r1btn,
      name: r1btn,
      type: "BUTTON",
      parentId: r1,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 98, height: 32, widthMode: "HUG", heightMode: "FIXED" },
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
      textContent: "상세 보기",
      actionBinding: {
        actionId: `act-${r1btn}`,
        trigger: "onClick",
        behavior: "MUTATE_ITEM",
        targetNodeId: id,
        feedbackText: "추가된 리스트 항목을 업데이트했어요."
      }
    };
    rootCreatedId = id;
  } else if (params.blockId === "insight_card") {
    const id = uid("Insight_Block");
    const tId = `${id}_Title`;
    const bId = `${id}_Badge`;
    doc.nodes[id] = {
      id,
      name: id,
      type: "FRAME",
      parentId: containerId,
      childrenIds: [tId, bId],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      },
      visual: {
        variant: "chart",
        bars: [
          { label: "월", value: 62 },
          { label: "화", value: 88, highlight: true },
          { label: "수", value: 74 },
          { label: "목", value: 94, highlight: true },
          { label: "금", value: 58 }
        ],
        accentTone: "brand"
      }
    };
    doc.nodes[tId] = {
      id: tId,
      name: tId,
      type: "TEXT",
      parentId: id,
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
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      textContent: "요약 인사이트 · 핵심 지표 달성률 94%"
    };
    doc.nodes[bId] = {
      id: bId,
      name: bId,
      type: "BADGE",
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
        paddingXToken: "space.gap.sm",
        paddingYToken: "space.none",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.badge",
        textColorToken: "color.brand.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      textContent: "+14% 개선"
    };
    rootCreatedId = id;
  } else if (params.blockId === "nav_jump_button") {
    const curIdx = doc.pages.findIndex((p) => p.id === pageId);
    const nextPage =
      doc.pages[(curIdx + 1) % doc.pages.length] ?? doc.pages[0];
    const targetRootId = nextPage?.rootNodeIds[0] ?? containerId;
    const id = uid("NavBtn_Block");
    doc.nodes[id] = {
      id,
      name: id,
      type: "BUTTON",
      parentId: containerId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 160, height: 38, widthMode: "HUG", heightMode: "FIXED" },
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
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      textContent: `${nextPage?.name.replace(/^\d+\.\s*/, "") ?? "다음 화면"} 이동`,
      actionBinding: {
        actionId: `act-${id}`,
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: targetRootId,
        targetPageId: nextPage?.id ?? pageId,
        transitionPreset: "SMART_ANIMATE",
        feedbackText: `${nextPage?.name ?? "다음 화면"}으로 이동했어요.`
      }
    };
    rootCreatedId = id;
  } else if (params.blockId === "form_input") {
    const id = uid("Input_Block");
    doc.nodes[id] = {
      id,
      name: id,
      type: "INPUT",
      parentId: containerId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 240, height: 38, widthMode: "FILL", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body"
      },
      placeholder: "추가 입력 필드에 내용을 적어보세요...",
      actionBinding: {
        actionId: `act-${id}`,
        trigger: "onChange",
        behavior: "FILTER_DATA",
        targetNodeId: dataTarget,
        feedbackText: "입력 내용이 목록에 반영되었어요."
      }
    };
    rootCreatedId = id;
  } else if (params.blockId === "status_badge") {
    const id = uid("Badge_Block");
    doc.nodes[id] = {
      id,
      name: id,
      type: "BADGE",
      parentId: containerId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.gap.sm",
        paddingYToken: "space.none",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.badge",
        textColorToken: "color.brand.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      textContent: "NEW · 추천 블록"
    };
    rootCreatedId = id;
  } else {
    // action_button (default fallback & action_button preset)
    const id = uid("ActionBtn_Block");
    doc.nodes[id] = {
      id,
      name: id,
      type: "BUTTON",
      parentId: containerId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 140, height: 38, widthMode: "HUG", heightMode: "FIXED" },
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
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      textContent: "새 액션 실행",
      actionBinding: {
        actionId: `act-${id}`,
        trigger: "onClick",
        behavior: "MUTATE_ITEM",
        targetNodeId: dataTarget,
        feedbackText: "블록 액션 버튼을 실행했어요!"
      }
    };
    rootCreatedId = id;
  }

  attachToContainer(doc, containerId, rootCreatedId, insertIndex);
  harmonizeAroundNode(doc, rootCreatedId);
  doc.aiCursor = {
    active: true,
    agentName: "Block Builder",
    targetNodeId: rootCreatedId,
    x: doc.aiCursor.x,
    y: doc.aiCursor.y,
    statusMessage: `'${blockLabel}' 블록을 '${containerId}'에 스냅 조립 완료`,
    updatedAt: new Date().toISOString()
  };

  return { createdNodeId: rootCreatedId, label: blockLabel };
}

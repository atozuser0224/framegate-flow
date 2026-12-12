import {
  extractFlowEdges,
  getActiveThemeMode,
  type FigmaDocument,
  type FigmaNode,
  type LintReport,
  type LintRuleId,
  type LintViolation
} from "../shared/figma-schema.js";

const TOTAL_RULES = 8;

function collectSubtreeIds(
  nodes: Record<string, FigmaNode>,
  rootId: string,
  visited = new Set<string>()
): string[] {
  if (visited.has(rootId)) return [];
  visited.add(rootId);
  const node = nodes[rootId];
  if (!node) return [];
  const result = [rootId];
  for (const childId of node.childrenIds) {
    result.push(...collectSubtreeIds(nodes, childId, visited));
  }
  return result;
}

function isRawCssValue(val: string): boolean {
  const trimmed = val.trim();
  return (
    trimmed.startsWith("#") ||
    trimmed.startsWith("rgb(") ||
    trimmed.startsWith("rgba(") ||
    /^-?\d+(\.\d+)?px$/i.test(trimmed)
  );
}

export function lintFigmaDocument(doc: FigmaDocument): LintReport {
  const violations: LintViolation[] = [];
  const activeMode = getActiveThemeMode(doc);
  const validTokenKeys = new Set(Object.keys(activeMode?.tokens ?? {}));
  const allNodes = Object.values(doc.nodes);

  if (doc.pages.length === 0 || allNodes.length === 0) {
    return {
      passed: false,
      totalRules: TOTAL_RULES,
      passedRules: 0,
      violations: [
        {
          ruleId: "R6_NO_EMPTY_FRAME",
          severity: "error",
          message: "아직 생성된 와이어프레임 화면이 없습니다.",
          fixHint: "AI 채팅창에 서비스 기획을 입력해 와이어프레임부터 먼저 생성하세요."
        }
      ],
      checkedAt: new Date().toISOString()
    };
  }

  // R1_NO_DEAD_BUTTON: 모든 BUTTON 노드는 behavior와 targetNodeId 필수 (API_REQUEST는 endpoint 검증 포함)
  for (const node of allNodes) {
    if (node.type === "BUTTON") {
      if (!node.actionBinding?.behavior || !node.actionBinding?.targetNodeId) {
        violations.push({
          ruleId: "R1_NO_DEAD_BUTTON",
          severity: "error",
          nodeId: node.id,
          nodeName: node.name,
          message: `버튼 '${node.name}'(${node.id})에 실행 가능한 actionBinding이 없습니다.`,
          fixHint: `bind_node_action(nodeId="${node.id}", actionBinding={...})로 behavior와 targetNodeId를 연결하세요.`
        });
      } else if (
        (node.actionBinding.behavior === "API_REQUEST" || node.actionBinding.backend?.enabled) &&
        !node.actionBinding.backend?.endpoint?.trim()
      ) {
        violations.push({
          ruleId: "R1_NO_DEAD_BUTTON",
          severity: "error",
          nodeId: node.id,
          nodeName: node.name,
          message: `버튼 '${node.name}'(${node.id})의 백엔드 API endpoint가 비어 있습니다.`,
          fixHint: `actionBinding.backend.endpoint에 예: "/api/items" 또는 "https://..." URL을 입력하세요.`
        });
      }
    }
  }

  // R2_STRICT_TOKEN_BINDING: styleTokens 및 autoLayout 토큰 키가 활성 ThemeMode에 존재해야 하며 생 CSS 값 금지
  for (const node of allNodes) {
    const tokenFields: Array<[string, string | undefined]> = [
      ["styleTokens.fillToken", node.styleTokens.fillToken],
      ["styleTokens.strokeToken", node.styleTokens.strokeToken],
      ["styleTokens.radiusToken", node.styleTokens.radiusToken],
      ["styleTokens.textColorToken", node.styleTokens.textColorToken],
      ["styleTokens.fontSizeToken", node.styleTokens.fontSizeToken]
    ];

    if (node.autoLayout.enabled) {
      tokenFields.push(
        ["autoLayout.gapToken", node.autoLayout.gapToken],
        ["autoLayout.paddingXToken", node.autoLayout.paddingXToken],
        ["autoLayout.paddingYToken", node.autoLayout.paddingYToken]
      );
    }

    if (node.motion) {
      tokenFields.push(
        ["motion.durationToken", node.motion.durationToken],
        ["motion.easingToken", node.motion.easingToken]
      );
    }

    for (const [field, tokenKey] of tokenFields) {
      if (!tokenKey) continue;
      if (isRawCssValue(tokenKey) || !validTokenKeys.has(tokenKey)) {
        violations.push({
          ruleId: "R2_STRICT_TOKEN_BINDING",
          severity: "error",
          nodeId: node.id,
          nodeName: node.name,
          message: `노드 '${node.name}'의 ${field} 값('${tokenKey}')이 유효한 Variables 토큰 키가 아닙니다.`,
          fixHint: `하드코딩(#hex, px) 대신 활성 테마 모드(${activeMode?.modeId ?? "none"})에 존재하는 토큰 키로 바인딩하세요.`
        });
      }
    }
  }

  // R3_MODAL_ESCAPE_HATCH: 모든 MODAL 하위 자손 중 CLOSE_MODAL 버튼 1개 이상 존재
  for (const node of allNodes) {
    if (node.type === "MODAL") {
      const subtreeIds = collectSubtreeIds(doc.nodes, node.id);
      const hasCloseBtn = subtreeIds.some((id) => {
        const child = doc.nodes[id];
        return (
          child?.type === "BUTTON" &&
          child.actionBinding?.behavior === "CLOSE_MODAL"
        );
      });
      if (!hasCloseBtn) {
        violations.push({
          ruleId: "R3_MODAL_ESCAPE_HATCH",
          severity: "error",
          nodeId: node.id,
          nodeName: node.name,
          message: `모달 '${node.name}'(${node.id}) 내부에 CLOSE_MODAL 탈출 버튼이 없습니다.`,
          fixHint: `모달 하위에 behavior="CLOSE_MODAL", targetNodeId="${node.id}"인 닫기 BUTTON을 추가하세요.`
        });
      }
    }
  }

  // R4_SINGLE_PRIMARY_CTA: 각 페이지의 루트 화면 아트보드(모달 제외) 내 primary CTA 버튼 최대 1개
  for (const page of doc.pages) {
    for (const rootId of page.rootNodeIds) {
      const rootNode = doc.nodes[rootId];
      if (!rootNode || rootNode.type === "MODAL") continue;

      const primaryButtons: FigmaNode[] = [];
      const queue = [rootId];
      const seen = new Set<string>();
      while (queue.length > 0) {
        const curId = queue.shift()!;
        if (seen.has(curId)) continue;
        seen.add(curId);
        const cur = doc.nodes[curId];
        if (!cur || cur.type === "MODAL") continue;
        if (
          cur.type === "BUTTON" &&
          cur.styleTokens.fillToken === "color.brand.primary"
        ) {
          primaryButtons.push(cur);
        }
        for (const cId of cur.childrenIds) {
          queue.push(cId);
        }
      }

      if (primaryButtons.length > 1) {
        violations.push({
          ruleId: "R4_SINGLE_PRIMARY_CTA",
          severity: "error",
          nodeId: rootNode.id,
          nodeName: rootNode.name,
          message: `아트보드 '${rootNode.name}'에 Primary CTA(color.brand.primary) 버튼이 ${primaryButtons.length}개(${primaryButtons.map((b) => b.id).join(", ")}) 있습니다.`,
          fixHint: `핵심 CTA 1개만 fillToken="color.brand.primary"로 유지하고 나머지는 "color.bg.surface"로 낮추세요.`
        });
      }
    }
  }

  // R5_FOUR_STATES_REQUIRED: 모든 비모달 화면 페이지마다 최소 1개 이상의 데이터 프레임에 empty/loading/error 정의 필수
  const pagesWithScreenRoots = doc.pages.filter((page) =>
    page.rootNodeIds.some((rid) => {
      const root = doc.nodes[rid];
      return Boolean(root && root.type !== "MODAL");
    })
  );
  if (pagesWithScreenRoots.length === 0) {
    violations.push({
      ruleId: "R5_FOUR_STATES_REQUIRED",
      severity: "error",
      message: "문서 내 4대 상태(normal/empty/loading/error)가 모두 등록된 데이터 프레임이 없습니다.",
      fixHint: "set_node_state_variants로 목록/테이블 프레임에 empty, loading, error 상태를 등록하세요."
    });
  } else {
    for (const page of pagesWithScreenRoots) {
      const pageNodeIds = new Set<string>();
      for (const rid of page.rootNodeIds) {
        if (doc.nodes[rid]?.type === "MODAL") continue;
        for (const id of collectSubtreeIds(doc.nodes, rid)) {
          pageNodeIds.add(id);
        }
      }
      const pageHasFourStates = Array.from(pageNodeIds).some((id) => {
        const sv = doc.nodes[id]?.stateVariants;
        return Boolean(sv?.empty && sv?.loading && sv?.error);
      });
      if (!pageHasFourStates) {
        const fallbackRootId = page.rootNodeIds[0];
        violations.push({
          ruleId: "R5_FOUR_STATES_REQUIRED",
          severity: "error",
          nodeId: fallbackRootId,
          nodeName: page.name,
          message: `페이지 '${page.name}'(${page.id})에 4대 상태(normal/empty/loading/error)가 등록된 데이터 프레임이 없습니다.`,
          fixHint: `set_node_state_variants로 '${page.name}' 내부 데이터 프레임에 empty, loading, error 상태를 등록하세요.`
        });
      }
    }
  }

  // R6_NO_EMPTY_FRAME: FRAME 또는 MODAL 노드의 childrenIds가 비어있으면 위반 + 비모달 루트 화면 고정 크기 규격 검증
  for (const node of allNodes) {
    if (
      (node.type === "FRAME" || node.type === "MODAL") &&
      node.childrenIds.length === 0
    ) {
      violations.push({
        ruleId: "R6_NO_EMPTY_FRAME",
        severity: "error",
        nodeId: node.id,
        nodeName: node.name,
        message: `컨테이너 '${node.name}'(${node.id})가 비어 있습니다(childrenIds: 0).`,
        fixHint: `add_child_node로 하위 노드를 추가하거나 불필요한 빈 프레임을 삭제하세요.`
      });
    }
    if (node.parentId === null && node.type === "FRAME") {
      if (
        node.size.widthMode !== "FIXED" ||
        node.size.heightMode !== "FIXED" ||
        node.size.width < 360 ||
        node.size.width > 1600 ||
        node.size.height < 480 ||
        node.size.height > 1200
      ) {
        violations.push({
          ruleId: "R6_NO_EMPTY_FRAME",
          severity: "error",
          nodeId: node.id,
          nodeName: node.name,
          message: `화면 루트 '${node.name}'(${node.id})가 고정 스크린 규격(FIXED×FIXED, 360~1600×480~1200)을 벗어났습니다 (${node.size.width}×${node.size.height}, ${node.size.widthMode}/${node.size.heightMode}).`,
          fixHint: `resize_node로 루트 화면 아트보드를 1280×800 FIXED×FIXED 규격으로 유지하세요.`
        });
      }
    }
  }

  // R7_VALID_ACTION_TARGET: actionBinding.targetNodeId(및 targetPageId)가 실존해야 하며 멀티페이지 고립 화면 금지
  for (const node of allNodes) {
    const targetId = node.actionBinding?.targetNodeId;
    const targetPageId = node.actionBinding?.targetPageId;
    if (node.actionBinding && (!targetId || !doc.nodes[targetId])) {
      violations.push({
        ruleId: "R7_VALID_ACTION_TARGET",
        severity: "error",
        nodeId: node.id,
        nodeName: node.name,
        message: `노드 '${node.name}'의 actionBinding.targetNodeId('${targetId ?? ""}')가 씬 그래프에 존재하지 않습니다.`,
        fixHint: `실제 존재하는 노드 ID로 targetNodeId를 재바인딩하세요.`
      });
    } else if (
      targetPageId &&
      !doc.pages.some((p) => p.id === targetPageId)
    ) {
      violations.push({
        ruleId: "R7_VALID_ACTION_TARGET",
        severity: "error",
        nodeId: node.id,
        nodeName: node.name,
        message: `노드 '${node.name}'의 actionBinding.targetPageId('${targetPageId}')가 문서 pages에 존재하지 않습니다.`,
        fixHint: `존재하는 페이지 ID로 targetPageId를 수정하세요.`
      });
    }
  }

  if (doc.pages.length > 1) {
    const flowEdges = extractFlowEdges(doc);
    const reachablePages = new Set<string>([doc.pages[0].id]);
    const queue = [doc.pages[0].id];
    while (queue.length > 0) {
      const curPageId = queue.shift()!;
      for (const edge of flowEdges) {
        if (edge.sourcePageId === curPageId && !reachablePages.has(edge.targetPageId)) {
          reachablePages.add(edge.targetPageId);
          queue.push(edge.targetPageId);
        }
      }
    }
    for (const page of doc.pages) {
      if (!reachablePages.has(page.id)) {
        violations.push({
          ruleId: "R7_VALID_ACTION_TARGET",
          severity: "error",
          nodeId: page.rootNodeIds[0],
          nodeName: page.name,
          message: `페이지 '${page.name}'(${page.id})로 진입할 수 있는 연결 버튼(NAVIGATE_PAGE)이 없는 고립 화면입니다.`,
          fixHint: `다른 화면의 BUTTON에 behavior="NAVIGATE_PAGE", targetPageId="${page.id}"를 연결하세요.`
        });
      }
    }
  }

  // R8_REAL_CONTENT_REQUIRED: TEXT, BUTTON, BADGE 텍스트가 공백이거나 Lorem Ipsum 금지
  for (const node of allNodes) {
    if (node.type === "TEXT" || node.type === "BUTTON" || node.type === "BADGE") {
      const text = (node.textContent ?? "").trim();
      if (!text || /lorem\s+ipsum/i.test(text)) {
        violations.push({
          ruleId: "R8_REAL_CONTENT_REQUIRED",
          severity: "error",
          nodeId: node.id,
          nodeName: node.name,
          message: `노드 '${node.name}'(${node.id})의 텍스트가 비어 있거나 더미(Lorem Ipsum) 문구입니다.`,
          fixHint: `update_node_props로 실제 서비스 도메인에 맞는 명확한 한국어/영문 문구를 입력하세요.`
        });
      }
    }
  }

  const failedRules = new Set<LintRuleId>(violations.map((v) => v.ruleId));

  return {
    passed: violations.length === 0,
    totalRules: TOTAL_RULES,
    passedRules: TOTAL_RULES - failedRules.size,
    violations,
    checkedAt: new Date().toISOString()
  };
}

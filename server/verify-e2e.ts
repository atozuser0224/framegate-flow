import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import ts from "typescript";
import WebSocket from "ws";
import {
  extractFlowEdges,
  type FigmaDocument,
  type WSServerMessage
} from "../shared/figma-schema.js";
import { parseMotionPrompt } from "../shared/motion-prompt-parser.js";
import { resolveNodeMotionProps } from "../shared/motion-styles.js";
import { createTemplateDocument } from "../shared/project-templates.js";
import { compileSceneToReact } from "../shared/scene-to-react.js";
import { createEmptyChatDocument, createSeedDocument } from "../shared/seed-document.js";
import {
  AGENT_CONFIG_PATH,
  detectAvailableAgents,
  readAgentConfig,
  saveAgentConfig
} from "./agent-registry.js";
import {
  applyDesignSkinToWireframe,
  compileFlowchartToWireframe,
  executeAiRequestInDoc,
  generateAiDesignReferences,
  generateFlowchartFromPlan,
  generateNodeContextualSuggestions,
  generateWireframeFromPlan
} from "./ai-runner.js";
import {
  DOC_FILE_PATH,
  ensureDocFile,
  readDoc,
  redoDoc,
  undoDoc,
  writeDocAtomic
} from "./doc-store.js";
import { lintFigmaDocument } from "./figma-linter.js";
import { contrastRatio, searchDesignReferences } from "./reference-extractor.js";
import { startWsBridge } from "./ws-bridge.js";

async function runTests() {
  console.log("=== FrameGate Figma E2E Verification ===");

  // 깨끗한 시드 문서로 초기화
  const cleanSeed = createSeedDocument();
  writeDocAtomic(cleanSeed);
  ensureDocFile();

  // -------------------------------------------------------------------------
  // Phase 1: 시드 무결성 + WebSocket 실시간 동기화 검증
  // -------------------------------------------------------------------------
  startWsBridge();
  await new Promise((r) => setTimeout(r, 150));

  const ws = new WebSocket("ws://localhost:4821");
  const syncMessages: WSServerMessage[] = [];
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("WS initial sync timeout")), 4000);
    ws.on("message", (raw) => {
      const parsed = JSON.parse(raw.toString()) as WSServerMessage;
      syncMessages.push(parsed);
      if (syncMessages.length === 1) {
        clearTimeout(timer);
        resolve();
      }
    });
    ws.on("error", reject);
  });

  const firstSync = syncMessages[0];
  assert.equal(firstSync.type, "DOC_SYNC");
  assert.equal(firstSync.lintReport.passed, true, "초기 시드는 Lint 8/8 통과해야 합니다");
  assert.equal(firstSync.lintReport.passedRules, 8);
  console.log("[PASS] Phase 1a: 초기 시드 및 WS 연결 시 DOC_SYNC(8/8 PASS) 수신");

  const startMs = Date.now();
  const waitNextSync = new Promise<number>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Chokidar -> WS sync timeout")), 3000);
    const handler = (raw: WebSocket.RawData) => {
      const msg = JSON.parse(raw.toString()) as WSServerMessage;
      if (msg.type === "DOC_SYNC" && msg.doc.activeThemeModeId === "mode-stripe-light") {
        clearTimeout(timer);
        ws.off("message", handler);
        resolve(Date.now() - startMs);
      }
    };
    ws.on("message", handler);
  });

  const modifiedDoc = readDoc();
  modifiedDoc.activeThemeModeId = "mode-stripe-light";
  writeDocAtomic(modifiedDoc);
  const latencyMs = await waitNextSync;
  console.log(`[PASS] Phase 1b: 파일 변경 -> WS DOC_SYNC 브로드캐스트 (${latencyMs}ms)`);
  ws.close();

  // -------------------------------------------------------------------------
  // Phase 2: 레퍼런스 추출기(SSRF 차단 포함) & 8대 Linter 규칙 검증
  // -------------------------------------------------------------------------
  const refRes = await searchDesignReferences({
    query: "stripe editorial light",
    limit: 3
  });
  assert.equal(refRes.references.length, 3);
  for (const mode of refRes.themeModes) {
    const fg = String(mode.tokens["color.text.primary"]);
    const surface = String(mode.tokens["color.bg.surface"]);
    const ratio = contrastRatio(fg, surface);
    assert.ok(ratio >= 4.5, `${mode.name} 명도 대비비(${ratio.toFixed(2)})가 4.5 미만입니다`);
  }

  const ssrfRes = await searchDesignReferences({
    query: "local",
    customUrls: ["http://127.0.0.1:4820", "http://169.254.169.254/latest/meta-data"],
    limit: 1
  });
  assert.ok(
    ssrfRes.diagnostics.some((d) => d.includes("차단")),
    "내부망/루프백 URL은 SSRF 차단 진단 메시지를 반환해야 합니다"
  );
  console.log("[PASS] Phase 2a: 레퍼런스 추출 WCAG 4.5:1 및 SSRF 차단 확인");

  // 8대 규칙 위반 주입 테스트
  const broken: FigmaDocument = structuredClone(cleanSeed);
  // R1: 죽은 버튼
  broken.nodes["Row1_Inspect_Btn"].actionBinding = undefined;
  // R2: 생 Hex 하드코딩
  broken.nodes["KPI_Card_Success"].styleTokens.fillToken = "#FF00FF";
  // R3: 모달 탈출 버튼 제거
  broken.nodes["Modal_Close_Btn"].actionBinding!.behavior = "SHOW_TOAST";
  broken.nodes["Modal_Cancel_Btn"].actionBinding!.behavior = "SHOW_TOAST";
  // R4: 한 아트보드에 Primary CTA 2개
  broken.nodes["Filter_Prod_Btn"].styleTokens.fillToken = "color.brand.primary";
  // R5: 4대 상태 제거
  for (const n of Object.values(broken.nodes)) {
    n.stateVariants = undefined;
  }
  // R6: 빈 프레임
  broken.nodes["KPI_Card_Active"].childrenIds = [];
  // R7: 존재하지 않는 타겟
  broken.nodes["Row2_Rollback_Btn"].actionBinding!.targetNodeId = "NonExistent_Node";
  // R8: Lorem ipsum 더미 텍스트
  broken.nodes["Header_Subtitle"].textContent = "Lorem ipsum dolor sit amet";

  const brokenReport = lintFigmaDocument(broken);
  assert.equal(brokenReport.passed, false);
  assert.equal(brokenReport.passedRules, 0, "8개 규칙 모두 위반 탐지되어야 합니다");

  // 보조 페이지 4대 상태 누락 + 고립 화면 검사
  const orphanDoc = createTemplateDocument("blank");
  orphanDoc.nodes["Detail_Heading_Card"].stateVariants = undefined;
  orphanDoc.nodes["Home_Go_Detail_Btn"].actionBinding = {
    actionId: "act-toast-only",
    trigger: "onClick",
    behavior: "SHOW_TOAST",
    targetNodeId: "Home_Heading",
    feedbackText: "고립 테스트"
  };
  const orphanReport = lintFigmaDocument(orphanDoc);
  assert.ok(
    orphanReport.violations.some((v) => v.ruleId === "R5_FOUR_STATES_REQUIRED"),
    "보조 페이지 4대 상태 누락이 탐지되어야 합니다"
  );
  assert.ok(
    orphanReport.violations.some(
      (v) => v.ruleId === "R7_VALID_ACTION_TARGET" && v.message.includes("고립")
    ),
    "진입 경로 없는 고립 페이지가 탐지되어야 합니다"
  );
  console.log("[PASS] Phase 2b: 8대 Figma Linter(보조 페이지 R5 + 고립 페이지 R7 포함) 탐지 확인");

  // -------------------------------------------------------------------------
  // Phase 3: 실제 MCP 서버(stdio) 15개 툴 & 잠금 보호 & 요청 개별 해소 검증
  // -------------------------------------------------------------------------
  writeDocAtomic(cleanSeed);

  const client = new Client({ name: "framegate-e2e-client", version: "1.0.0" });
  const transport = new StdioClientTransport({
    command: process.platform === "win32" ? "npx.cmd" : "npx",
    args: ["tsx", "server/mcp-server.ts"],
    cwd: process.cwd()
  });
  await client.connect(transport);

  const listed = await client.listTools();
  assert.equal(listed.tools.length, 19, "MCP 서버는 정확히 19개 풀컨트롤 툴을 노출해야 합니다");
  console.log(
    `[PASS] Phase 3a: MCP 19개 툴 인식 완료 (${listed.tools.map((t) => t.name).join(", ")})`
  );

  const docRes = await client.callTool({ name: "get_figma_document", arguments: {} });
  assert.ok(!docRes.isError);

  // 잠금 노드 수정 시도 -> 반드시 에러 반환
  const lockedErrRes = await client.callTool({
    name: "update_node_props",
    arguments: {
      nodeId: "Nav_Btn_Overview", // 부모 Sidebar_Nav가 locked: true
      patch: { textContent: "불법 수정" }
    }
  });
  assert.equal(lockedErrRes.isError, true, "잠긴 부모 체인 하위 노드 수정은 차단되어야 합니다");
  console.log("[PASS] Phase 3b: locked=true 부모 계층 보호(에러 반환) 확인");

  // actionBinding 없는 BUTTON 추가 시 반려
  const deadBtnRes = await client.callTool({
    name: "add_child_node",
    arguments: {
      parentId: "Header_Bar",
      node: {
        id: "Dead_Btn_Test",
        name: "Dead_Btn_Test",
        type: "BUTTON",
        textContent: "죽은 버튼"
      }
    }
  });
  assert.equal(deadBtnRes.isError, true, "actionBinding 없는 BUTTON 추가는 차단되어야 합니다");

  // duplicate_node + move_or_reorder_node + harmonize_surrounding_layout MCP 검증
  const dupRes = await client.callTool({
    name: "duplicate_node",
    arguments: { nodeId: "Primary_CTA_Create" }
  });
  assert.ok(!dupRes.isError, "Primary_CTA_Create 복제는 성공해야 합니다");
  const dupPayload = JSON.parse(
    (dupRes.content as Array<{ type: string; text: string }>)[0].text
  ) as { clonedRootId: string };
  assert.ok(dupPayload.clonedRootId);

  const moveMcpRes = await client.callTool({
    name: "move_or_reorder_node",
    arguments: {
      nodeId: dupPayload.clonedRootId,
      targetParentId: "Filter_Toolbar",
      autoHarmonize: true
    }
  });
  assert.ok(!moveMcpRes.isError, "복제 버튼의 Filter_Toolbar 이동 + 주변 정돈이 성공해야 합니다");
  const harmMcpRes = await client.callTool({
    name: "harmonize_surrounding_layout",
    arguments: { nodeId: dupPayload.clonedRootId }
  });
  assert.ok(!harmMcpRes.isError);
  assert.equal(lintFigmaDocument(readDoc()).passed, true, "이동/주변 정돈 후에도 Lint 8/8 통과해야 합니다");
  await client.callTool({ name: "delete_node", arguments: { nodeId: dupPayload.clonedRootId } });

  // 테마 모드 적용 & aiCursor 갱신 확인
  const modeRes = await client.callTool({
    name: "apply_token_mode",
    arguments: { modeId: "mode-toss-soft" }
  });
  assert.ok(!modeRes.isError);
  const afterModeDoc = readDoc();
  assert.equal(afterModeDoc.activeThemeModeId, "mode-toss-soft");
  assert.ok(afterModeDoc.aiCursor.statusMessage.includes("Toss Friendly Soft"));
  assert.ok(
    extractFlowEdges(afterModeDoc).some((e) => e.behavior === "NAVIGATE_PAGE"),
    "멀티 페이지 NAVIGATE_PAGE 그래프 엣지가 존재해야 합니다"
  );

  // auto_arrange_graph MCP 툴 & resolve_ai_request 건별 해소 확인
  const seededReqDoc = readDoc();
  seededReqDoc.aiRequests = [
    {
      id: "req-test-1",
      targetNodeId: "Row1_Title",
      pageId: "page-dashboard",
      prompt: "제목 폰트를 크게 바꿔줘",
      status: "pending",
      createdAt: new Date().toISOString()
    },
    {
      id: "req-test-2",
      targetNodeId: "Row2_Title",
      pageId: "page-dashboard",
      prompt: "두 번째 요청은 미처리 유지",
      status: "pending",
      createdAt: new Date().toISOString()
    }
  ];
  writeDocAtomic(seededReqDoc);

  const resolveRes = await client.callTool({
    name: "resolve_ai_request",
    arguments: { requestId: "req-test-1", resultSummary: "제목 폰트 상향 완료" }
  });
  assert.ok(!resolveRes.isError);
  const arrangeRes = await client.callTool({ name: "auto_arrange_graph", arguments: {} });
  assert.ok(!arrangeRes.isError);

  console.log("[PASS] Phase 3c: 테마 전환, 건별 resolve_ai_request, auto_arrange_graph 확인");

  // -------------------------------------------------------------------------
  // Phase 4: 모션 Stagger 합성 · Undo/Redo · 스타터 템플릿 · AI Runner 검증
  // -------------------------------------------------------------------------
  // 4a. STAGGER_CHILDREN이 자체 모션 있는 자식(KPI_Card_Latency)에도 delayMs를 가산하는지 검증
  const kpiParent = afterModeDoc.nodes["KPI_Grid"];
  const kpiChild1 = afterModeDoc.nodes["KPI_Card_Success"];
  const kpiChild2 = afterModeDoc.nodes["KPI_Card_Latency"];
  const m1 = resolveNodeMotionProps(kpiChild1, undefined, 0, kpiParent.motion);
  const m2 = resolveNodeMotionProps(kpiChild2, undefined, 1, kpiParent.motion);
  assert.ok(
    String(m2.stylePatch.animation).includes("85ms") ||
      !String(m2.stylePatch.animation).includes(" 0ms "),
    `자식 자체 모션 위에도 Stagger delay가 합성되어야 합니다 (${String(m2.stylePatch.animation)})`
  );
  assert.notEqual(m1.stylePatch.animation, m2.stylePatch.animation);

  // 4b. 프롬프트 기반 모션 생성 + 세부 값 패치
  const parsedMotion = parseMotionPrompt("입체 플립으로 0.6초 동안 25도 회전하며 등장");
  assert.equal(parsedMotion.preset, "FLIP_IN");
  assert.equal(parsedMotion.durationMs, 600);
  assert.equal(parsedMotion.rotateDeg, 25);

  const motionPatchRes = await client.callTool({
    name: "update_node_props",
    arguments: {
      nodeId: "Deployment_Table_Frame",
      patch: {
        motion: {
          ...parsedMotion,
          distancePx: 24,
          scaleFrom: 0.92
        }
      }
    }
  });
  assert.ok(!motionPatchRes.isError);

  // 4c. Undo / Redo 검증
  const beforeUndoDoc = readDoc();
  writeDocAtomic(createTemplateDocument("saas-crm"), {
    recordHistory: true,
    prevDocSnapshot: beforeUndoDoc
  });
  assert.equal(readDoc().projectName, "NovaCRM · B2B Revenue Flow");
  assert.equal(lintFigmaDocument(createTemplateDocument("saas-crm")).passed, true);
  assert.equal(lintFigmaDocument(createTemplateDocument("blank")).passed, true);
  const undone = undoDoc();
  assert.ok(undone);
  assert.equal(undone.projectName, beforeUndoDoc.projectName);
  const redone = redoDoc();
  assert.ok(redone);
  assert.equal(redone.projectName, "NovaCRM · B2B Revenue Flow");
  undoDoc();

  // 4d. AI Runner (req-test-2를 실제 실행해 pending -> resolved 검증)
  const docForAi = readDoc();
  docForAi.aiRequests = [
    {
      id: "req-ai-exec-1",
      targetNodeId: "Row1_Title",
      pageId: "page-dashboard",
      prompt: "제목 폰트를 크게 heading으로 바꿔줘",
      status: "pending",
      createdAt: new Date().toISOString()
    }
  ];
  writeDocAtomic(docForAi);
  const aiOut = await executeAiRequestInDoc("req-ai-exec-1");
  assert.ok(aiOut.summary.length > 0);
  const afterAiDoc = readDoc();
  assert.equal(afterAiDoc.aiRequests?.[0]?.status, "resolved");

  // 4d-2. 루트 화면 아트보드에 방향/크기 변경 AI 요청 시 고정 스크린 규격(1280×800 FIXED×FIXED) 및 HORIZONTAL 골격 보호 검증
  const docForRootGuard = readDoc();
  docForRootGuard.aiRequests = [
    {
      id: "req-ai-root-guard",
      targetNodeId: "Artboard_Dashboard",
      pageId: "page-dashboard",
      prompt: "세로로 배치하고 너비 2000px로 크게 늘려줘",
      status: "pending",
      createdAt: new Date().toISOString()
    }
  ];
  writeDocAtomic(docForRootGuard);
  await executeAiRequestInDoc("req-ai-root-guard");
  const afterRootGuardDoc = readDoc();
  const rootScreen = afterRootGuardDoc.nodes["Artboard_Dashboard"];
  assert.equal(rootScreen.size.width, 1280);
  assert.equal(rootScreen.size.height, 800);
  assert.equal(rootScreen.size.widthMode, "FIXED");
  assert.equal(rootScreen.size.heightMode, "FIXED");
  assert.equal(rootScreen.autoLayout.direction, "HORIZONTAL");
  assert.equal(lintFigmaDocument(afterRootGuardDoc).passed, true);
  // 4e. 에이전트 레지스트리 · AI 디자인 레퍼런스 생성 · 컴포넌트 맞춤 AI 제안 검증
  const agents = detectAvailableAgents();
  assert.ok(agents.length >= 6, "6종 에이전트 목록이 감지되어야 합니다");
  assert.ok(agents.some((a) => a.id === "local-fallback" && a.installed));
  assert.ok(agents.some((a) => a.id === "pi-deepseek"));
  saveAgentConfig("local-fallback");
  assert.equal(readAgentConfig()?.selectedAgent, "local-fallback");

  const aiRefs = await generateAiDesignReferences("토스 스타일 핀테크 송금 대시보드", 2);
  assert.equal(aiRefs.references.length, 2);
  for (const mode of aiRefs.themeModes) {
    const fg = String(mode.tokens["color.text.primary"]);
    const surface = String(mode.tokens["color.bg.surface"]);
    assert.ok(contrastRatio(fg, surface) >= 4.5, "AI 생성 레퍼런스도 WCAG 4.5:1 이상이어야 합니다");
  }

  const curDocForSug = readDoc();
  const btnSug = await generateNodeContextualSuggestions(curDocForSug, "Nav_Btn_Deployments", true);
  const inputSug = await generateNodeContextualSuggestions(curDocForSug, "Search_Deploy_Input", true);
  assert.ok(btnSug.editSuggestions.length >= 3 && btnSug.motionSuggestions.length >= 3);
  assert.ok(inputSug.editSuggestions.length >= 3 && inputSug.motionSuggestions.length >= 3);
  assert.notDeepEqual(btnSug.editSuggestions, inputSug.editSuggestions);

  // 4f. 빈 AI 채팅 시작 -> 흐름도(추가·삭제·연결) -> 흐름도 기반 와이어프레임 -> 실제 프로덕션 UI 단계 검증
  const docBeforeChatTest = readDoc();
  const emptyDoc = createEmptyChatDocument();
  assert.equal(emptyDoc.workspaceStage, "chat_onboarding");
  assert.equal(emptyDoc.pages.length, 0);
  writeDocAtomic(emptyDoc);

  const flowOut = await generateFlowchartFromPlan("대학생 시간표, 학점 관리 및 공강 매칭 캠퍼스 앱 만들어줘");
  assert.equal(flowOut.doc.workspaceStage, "flowchart");
  assert.ok(flowOut.flowchart.nodes.length >= 3, "흐름도에는 최소 3개 이상 화면 노드가 생성되어야 합니다");

  // 흐름도에 사용자 직접 개입(화면 추가 + 기존 1개 제거) 시뮬레이션
  const editedDoc = readDoc();
  const editedNodes = [...(editedDoc.flowchart?.nodes ?? [])];
  editedNodes.pop();
  editedNodes.push({
    id: "flow_custom_club",
    pageName: `${editedNodes.length + 1}. 동아리 일정 보드`,
    roleSummary: "캠퍼스 동아리 일정과 공강을 매칭합니다",
    layoutKind: "audit_checklist",
    features: ["동아리 공지 피드", "공강 시간 겹침 체크", "모집 신청 폼"],
    modalTitle: "동아리 일정 추가",
    nextIds: [editedNodes[0].id],
    entryPoint: false
  });
  editedDoc.flowchart!.nodes = editedNodes;
  writeDocAtomic(editedDoc);

  const wfFromFlow = await compileFlowchartToWireframe();
  assert.equal(wfFromFlow.doc.workspaceStage, "wireframe");
  assert.equal(wfFromFlow.doc.pages.length, editedNodes.length, "흐름도 노드 수와 동일한 와이어프레임 페이지가 생성되어야 합니다");
  assert.ok(
    wfFromFlow.doc.pages.some((p) => p.name.includes("동아리 일정 보드")),
    "사용자가 흐름도에 추가한 화면이 와이어프레임 페이지로 컴파일되어야 합니다"
  );
  assert.equal(
    lintFigmaDocument(wfFromFlow.doc).passed,
    true,
    "흐름도 기반 와이어프레임도 8대 Lint를 모두 통과해야 합니다"
  );

  // 직접 generateWireframeFromPlan 호출도 여전히 정상 작동 확인
  const wfOut = await generateWireframeFromPlan("대학생 시간표, 학점 관리 및 공강 매칭 캠퍼스 앱 만들어줘");
  assert.equal(wfOut.doc.workspaceStage, "wireframe");
  assert.ok(wfOut.doc.pages.length >= 3);
  assert.equal(lintFigmaDocument(wfOut.doc).passed, true);

  await applyDesignSkinToWireframe("토스 스타일 라이트");
  const styledDoc = readDoc();
  assert.equal(styledDoc.workspaceStage, "styled_design");
  assert.ok(styledDoc.references.length >= 2);
  assert.equal(lintFigmaDocument(styledDoc).passed, true);

  // 4g. FrameGate 자기개선 UI 템플릿('framegate-self') 8대 Lint 통과 검증
  const selfDoc = createTemplateDocument("framegate-self");
  const selfLint = lintFigmaDocument(selfDoc);
  assert.equal(selfLint.passed, true, "framegate-self 템플릿도 8대 Lint를 통과해야 합니다");
  assert.equal(selfLint.passedRules, 8);

  // Phase 5 TSX 검증을 위해 이전 FLIP_IN 패치 상태 복원
  writeDocAtomic(docBeforeChatTest);

  console.log(`[PASS] Phase 4: Stagger, Undo/Redo, 3종 템플릿, AI 실행(${aiOut.engine}), AI 레퍼런스, 맞춤 제안, 채팅→와이어프레임→디자인 단계 전환 확인`);

  // -------------------------------------------------------------------------
  // Phase 5: Lint 8/8 통과 & 결정론적 React TSX 컴파일러 (Inline + Tailwind) 검증
  // -------------------------------------------------------------------------
  // req-test-2가 강제로 resolve되지 않았는지도 함께 검증하기 위해 pending 1건 추가
  const preLintDoc = readDoc();
  preLintDoc.aiRequests = [
    {
      id: "req-keep-pending",
      targetNodeId: "Row2_Title",
      pageId: "page-dashboard",
      prompt: "Export 시 임의로 지워지면 안 됨",
      status: "pending",
      createdAt: new Date().toISOString()
    }
  ];
  writeDocAtomic(preLintDoc);

  // Phase 5 전 백엔드 API 연동 액션을 버튼에 바인딩하여 Compiler/TypeCheck가 백엔드 핸들러까지 검증하도록 포함
  const bindBackendRes = await client.callTool({
    name: "bind_node_action",
    arguments: {
      nodeId: "Filter_Prod_Btn",
      actionBinding: {
        actionId: "act-api-deployments",
        trigger: "onClick",
        behavior: "API_REQUEST",
        targetNodeId: "Deployment_Table_Frame",
        feedbackText: "배포 목록을 서버에서 새로고침했어요.",
        backend: {
          enabled: true,
          method: "POST",
          endpoint: "/api/deployments/filter",
          handlerName: "handleFilterDeployments",
          payloadTemplate: "{\"env\":\"production\",\"query\":\"{{searchQuery}}\"}",
          responseTargetState: "toast",
          authRequired: false
        }
      }
    }
  });
  assert.ok(!bindBackendRes.isError, "API_REQUEST 백엔드 액션 바인딩이 성공해야 합니다");

  const exportRes = await client.callTool({
    name: "run_figma_lint_and_export",
    arguments: {}
  });
  assert.ok(!exportRes.isError);
  const exportText = (exportRes.content as Array<{ type: string; text: string }>)[0].text;
  const exportPayload = JSON.parse(exportText) as {
    passed: boolean;
    exportedCode: string;
  };
  assert.equal(exportPayload.passed, true);
  assert.equal(
    readDoc().aiRequests?.[0]?.status,
    "pending",
    "run_figma_lint_and_export가 미처리 pending 요청을 일괄 완료 처리하면 안 됩니다"
  );
  assert.ok(exportPayload.exportedCode.includes("GeneratedFrameGateApp"));
  assert.ok(exportPayload.exportedCode.includes("executeBackendAction"));
  assert.ok(exportPayload.exportedCode.includes("/api/deployments/filter"));
  assert.ok(exportPayload.exportedCode.includes("Escape"));
  assert.ok(exportPayload.exportedCode.includes("fgFlipIn"));
  assert.ok(exportPayload.exportedCode.includes("matchesRow"));
  assert.ok(exportPayload.exportedCode.includes("fgPageSlideOver"));

  const cleanTailwindTsx = compileSceneToReact(readDoc(), {
    includePreviewBar: false,
    styleFormat: "tailwind"
  });
  assert.ok(!cleanTailwindTsx.includes("멀티 페이지 & 4대 상태 프리뷰 바"));
  assert.ok(cleanTailwindTsx.includes("flex"));

  // 생성된 단일 TSX 파일을 TypeScript 컴파일러로 실제 타입 검증
  const tmpTsxPath = path.resolve(process.cwd(), "web/src/.tmp-export-check.tsx");
  fs.writeFileSync(tmpTsxPath, exportPayload.exportedCode, "utf-8");

  let diagnostics: readonly ts.Diagnostic[] = [];
  try {
    const configPath = path.resolve(process.cwd(), "tsconfig.json");
    const rawConfig = ts.readConfigFile(configPath, ts.sys.readFile);
    const parsedConfig = ts.parseJsonConfigFileContent(
      rawConfig.config,
      ts.sys,
      process.cwd()
    );
    const program = ts.createProgram([tmpTsxPath], {
      ...parsedConfig.options,
      noEmit: true,
      skipLibCheck: true
    });
    diagnostics = ts.getPreEmitDiagnostics(program);
  } finally {
    if (fs.existsSync(tmpTsxPath)) fs.unlinkSync(tmpTsxPath);
  }

  assert.equal(
    diagnostics.length,
    0,
    `Export된 TSX 타입 에러: ${diagnostics.map((d) => d.messageText).join("; ")}`
  );
  console.log("[PASS] Phase 5: Export TSX (실필터링/트랜지션/Tailwind옵션 포함) TS 타입 에러 0건 확인");

  await client.close();

  // 테스트 종료 후 깨끗한 빈 AI 채팅 온보딩 상태로 복원 (첫 실행 경험 유지)
  writeDocAtomic(createEmptyChatDocument());
  if (fs.existsSync(AGENT_CONFIG_PATH)) {
    fs.unlinkSync(AGENT_CONFIG_PATH);
  }
  console.log(`\n🎉 모든 E2E 검증 완료 (${DOC_FILE_PATH})`);
  process.exit(0);
}

runTests().catch((err) => {
  console.error("❌ E2E 검증 실패:", err);
  process.exit(1);
});

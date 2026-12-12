import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  ChevronDown,
  Code2,
  GitBranch,
  Maximize2,
  MessageSquare,
  Monitor,
  Palette,
  PanelLeft,
  PanelRight,
  Play,
  PlusCircle,
  Puzzle,
  Redo2,
  Route,
  Smartphone,
  Sparkles,
  Tablet,
  Undo2
} from "lucide-react";
import type {
  PreviewState,
  ProjectTemplateId,
  ViewportPreset
} from "../../../shared/figma-schema";
import { useFigmaStore } from "../store/useFigmaStore";

const PREVIEW_STATES: Array<{ id: PreviewState; label: string }> = [
  { id: "normal", label: "정상" },
  { id: "empty", label: "빈 화면" },
  { id: "loading", label: "로딩" },
  { id: "error", label: "에러" }
];

const VIEWPORTS: Array<{ id: ViewportPreset; label: string; Icon: typeof Monitor }> = [
  { id: "desktop", label: "Desktop", Icon: Monitor },
  { id: "tablet", label: "Tablet", Icon: Tablet },
  { id: "mobile", label: "Mobile", Icon: Smartphone }
];

export function TopToolbar() {
  const doc = useFigmaStore((s) => s.doc);
  const lintReport = useFigmaStore((s) => s.lintReport);
  const agentConfig = useFigmaStore((s) => s.agentConfig);
  const availableAgents = useFigmaStore((s) => s.availableAgents);
  const canUndo = useFigmaStore((s) => s.canUndo);
  const canRedo = useFigmaStore((s) => s.canRedo);
  const flowNavigateMode = useFigmaStore((s) => s.flowNavigateMode);
  const flowWalkthroughOpen = useFigmaStore((s) => s.flowWalkthroughOpen);
  const autoHarmonize = useFigmaStore((s) => s.autoHarmonize);
  const pageHistory = useFigmaStore((s) => s.pageHistory);
  const viewportPreset = useFigmaStore((s) => s.viewportPreset);
  const layersOpen = useFigmaStore((s) => s.layersOpen);
  const inspectorOpen = useFigmaStore((s) => s.inspectorOpen);
  const moodboardOpen = useFigmaStore((s) => s.moodboardOpen);
  const blocksOpen = useFigmaStore((s) => s.blocksOpen);
  const chatDrawerOpen = useFigmaStore((s) => s.chatDrawerOpen);

  const setAgentPickerOpen = useFigmaStore((s) => s.setAgentPickerOpen);
  const toggleChatDrawerOpen = useFigmaStore((s) => s.toggleChatDrawerOpen);
  const toggleMoodboardOpen = useFigmaStore((s) => s.toggleMoodboardOpen);
  const toggleBlocksOpen = useFigmaStore((s) => s.toggleBlocksOpen);
  const startNewChatProject = useFigmaStore((s) => s.startNewChatProject);
  const setFlowNavigateMode = useFigmaStore((s) => s.setFlowNavigateMode);
  const toggleFlowWalkthrough = useFigmaStore((s) => s.toggleFlowWalkthrough);
  const setAutoHarmonize = useFigmaStore((s) => s.setAutoHarmonize);
  const setViewportPreset = useFigmaStore((s) => s.setViewportPreset);
  const toggleLayersOpen = useFigmaStore((s) => s.toggleLayersOpen);
  const toggleInspectorOpen = useFigmaStore((s) => s.toggleInspectorOpen);
  const fitGraphOverview = useFigmaStore((s) => s.fitGraphOverview);
  const autoArrangeGraph = useFigmaStore((s) => s.autoArrangeGraph);
  const goBackPage = useFigmaStore((s) => s.goBackPage);
  const undo = useFigmaStore((s) => s.undo);
  const redo = useFigmaStore((s) => s.redo);
  const resetTemplate = useFigmaStore((s) => s.resetTemplate);
  const replayMotion = useFigmaStore((s) => s.replayMotion);
  const applyThemeMode = useFigmaStore((s) => s.applyThemeMode);
  const setPreviewState = useFigmaStore((s) => s.setPreviewState);
  const setExportModalOpen = useFigmaStore((s) => s.setExportModalOpen);
  const setMobileConnectModalOpen = useFigmaStore((s) => s.setMobileConnectModalOpen);
  const setWorkspaceStage = useFigmaStore((s) => s.setWorkspaceStage);
  const buildWireframeFromFlowchart = useFigmaStore(
    (s) => s.buildWireframeFromFlowchart
  );
  const applyDesignSkin = useFigmaStore((s) => s.applyDesignSkin);
  const currentStage = doc?.workspaceStage ?? "styled_design";

  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <header className="h-12 shrink-0 bg-[#2C2C2C] border-b border-[#3E3E3E] px-2.5 flex items-center justify-between gap-1.5 select-none relative z-40 overflow-x-auto">
      {/* 좌측: 브랜드 · 새 기획 · AI 에이전트 · Undo */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5 pr-2 border-r border-[#3E3E3E]">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[#A259FF] to-[#0D99FF] flex items-center justify-center text-xs font-bold text-white shadow-sm">
            FG
          </div>
          <span className="text-xs font-semibold text-white tracking-tight hidden xl:inline">
            FrameGate
          </span>
        </div>

        <button
          type="button"
          onClick={startNewChatProject}
          title="AI 기획 채팅창에서 새 프로젝트 시작"
          className="h-7 px-2.5 rounded-md bg-[#383838] hover:bg-[#444444] border border-[#3E3E3E] text-[11px] font-medium text-[#E4E4E7] flex items-center gap-1 cursor-pointer transition-colors"
        >
          <PlusCircle className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>새 기획</span>
        </button>

        <button
          type="button"
          onClick={() => setAgentPickerOpen(true)}
          title="사용 중인 AI 에이전트 변경"
          className="h-7 px-2 rounded-md bg-[#A259FF]/15 hover:bg-[#A259FF]/25 border border-[#A259FF]/45 text-[11px] font-medium text-[#E9D5FF] flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Bot className="w-3.5 h-3.5 text-[#C084FC] shrink-0" />
          <span>
            {availableAgents
              .find((a) => a.id === agentConfig?.selectedAgent)
              ?.cliCommand?.toUpperCase() ?? "AI"}
          </span>
        </button>

        <div className="flex items-center gap-0.5 bg-[#1E1E1E] p-0.5 rounded-md border border-[#3E3E3E]">
          <button
            type="button"
            disabled={!canUndo}
            onClick={undo}
            title="실행 취소 (Ctrl+Z)"
            className="h-6 px-1.5 rounded text-[#D4D4D8] hover:text-white hover:bg-[#383838] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={redo}
            title="다시 실행 (Ctrl+Shift+Z)"
            className="h-6 px-1.5 rounded text-[#D4D4D8] hover:text-white hover:bg-[#383838] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 중앙: 3단계 파이프라인 + 플로우 컨트롤 + 테마 + 4대 상태 */}
      <div className="flex items-center gap-2 shrink-0">
        {doc && currentStage !== "chat_onboarding" && (
          <div
            data-testid="workspace-stage-stepper"
            className="flex items-center bg-[#1E1E1E] p-0.5 rounded-md border border-[#3E3E3E] gap-0.5"
          >
            <button
              type="button"
              disabled={!doc.flowchart}
              onClick={() => setWorkspaceStage("flowchart")}
              title="1단계: 화면 흐름도 추가·삭제·연결 편집"
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-35 ${
                currentStage === "flowchart"
                  ? "bg-[#A259FF] text-white"
                  : "text-[#9CA3AF] hover:text-white"
              }`}
            >
              ① 흐름도
            </button>
            <button
              type="button"
              onClick={() => {
                if (doc.pages.length === 0 && doc.flowchart) {
                  buildWireframeFromFlowchart();
                } else {
                  setWorkspaceStage("wireframe");
                }
              }}
              title="2단계: 흐름도 기반 와이어프레임 구조 수정"
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                currentStage === "wireframe"
                  ? "bg-[#0D99FF] text-white"
                  : "text-[#9CA3AF] hover:text-white"
              }`}
            >
              ② 와이어프레임
            </button>
            <button
              type="button"
              disabled={doc.pages.length === 0}
              onClick={() => {
                if (currentStage === "wireframe") {
                  applyDesignSkin();
                } else {
                  setWorkspaceStage("styled_design");
                }
              }}
              title="3단계: 토큰·시안 입혀 실제 프로덕션 UI 완성"
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-35 ${
                currentStage === "styled_design"
                  ? "bg-[#10B981] text-white"
                  : "text-[#9CA3AF] hover:text-white"
              }`}
            >
              ③ 프로덕션
            </button>
          </div>
        )}

        {currentStage !== "flowchart" && (
          <>
            <div className="flex items-center gap-1">
              {pageHistory.length > 0 && (
                <button
                  type="button"
                  onClick={goBackPage}
                  title="이전 화면으로 돌아가기"
                  className="h-7 px-2 rounded-md bg-[#383838] hover:bg-[#444444] border border-[#3E3E3E] text-[11px] font-medium text-white flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>뒤로</span>
                </button>
              )}

              <button
                type="button"
                onClick={fitGraphOverview}
                title="전체 화면 그래프 맞춤 보기"
                className="h-7 px-2 rounded-md bg-[#383838] hover:bg-[#444444] border border-[#3E3E3E] text-[11px] font-medium text-white flex items-center gap-1 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#0D99FF]" />
                <span>전체</span>
              </button>

              <button
                type="button"
                onClick={autoArrangeGraph}
                title="그래프 겹침 없이 자동 정렬"
                className="h-7 px-2 rounded-md bg-[#383838] hover:bg-[#444444] border border-[#3E3E3E] text-[11px] font-medium text-white flex items-center gap-1 cursor-pointer"
              >
                <GitBranch className="w-3.5 h-3.5 text-[#10B981]" />
                <span>정렬</span>
              </button>

              <button
                type="button"
                data-testid="flow-walkthrough-btn"
                onClick={() => toggleFlowWalkthrough()}
                title="UI 흐름을 단계별로 따라가며 버튼을 눌러보고 맘에 안 드는 파트를 바로 수정합니다"
                className={`h-7 px-2 rounded-md border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                  flowWalkthroughOpen
                    ? "bg-[#0D99FF] border-[#0D99FF] text-white shadow-sm"
                    : "bg-[#383838] hover:bg-[#444444] border-[#3E3E3E] text-[#E4E4E7]"
                }`}
              >
                <Route className="w-3 h-3" />
                <span>흐름 따라가기</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoHarmonize(!autoHarmonize)}
                title="버튼·카드를 옮기거나 크기 조절 시 AI가 주변 배치와 여백을 자동으로 다듬습니다"
                className={`h-7 px-2 rounded-md border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                  autoHarmonize
                    ? "bg-[#10B981]/15 border-[#10B981]/50 text-[#6EE7B7]"
                    : "bg-[#1E1E1E] border-[#3E3E3E] text-[#9CA3AF] hover:text-white"
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>{autoHarmonize ? "정돈 ON" : "수동"}</span>
              </button>
            </div>

            <div
              title="테마 룩 전환"
              className="flex items-center gap-1 bg-[#383838] border border-[#3E3E3E] rounded-md px-2 py-1"
            >
              <Palette className="w-3.5 h-3.5 text-[#A259FF] shrink-0" />
              <select
                value={doc?.activeThemeModeId ?? ""}
                onChange={(e) => applyThemeMode(e.target.value)}
                className="bg-transparent text-[11px] font-medium text-white focus:outline-none cursor-pointer max-w-[92px]"
              >
                {(doc?.themeModes ?? []).map((mode) => (
                  <option
                    key={mode.modeId}
                    value={mode.modeId}
                    className="bg-[#2C2C2C] text-white"
                  >
                    {mode.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center bg-[#1E1E1E] p-0.5 rounded-md border border-[#3E3E3E] gap-0.5">
              {PREVIEW_STATES.map((st) => {
                const active = (doc?.previewState ?? "normal") === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setPreviewState(st.id)}
                    className={`px-1.5 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[#383838] text-white border border-[#0D99FF]/60"
                        : "text-[#9CA3AF] hover:text-white"
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* 우측: 보조 도구 Popover · 채팅 · 패널 토글 · Lint · Export */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="relative">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className="h-7 px-2 rounded-md bg-[#383838] hover:bg-[#444444] border border-[#3E3E3E] text-[11px] text-[#E4E4E7] flex items-center gap-1 cursor-pointer"
          >
            <span>도구</span>
            <ChevronDown className="w-3 h-3" />
          </button>

          {moreOpen && (
            <div className="absolute right-0 top-9 w-56 rounded-xl bg-[#2C2C2C] border border-[#3E3E3E] shadow-2xl p-2.5 space-y-2.5 z-50">
              <div className="space-y-1">
                <div className="text-[10px] text-[#9CA3AF] font-semibold">반응형 뷰포트</div>
                <div className="flex gap-1">
                  {VIEWPORTS.map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setViewportPreset(id);
                        setMoreOpen(false);
                      }}
                      className={`flex-1 py-1.5 rounded text-[11px] flex items-center justify-center gap-1 cursor-pointer border ${
                        viewportPreset === id
                          ? "bg-[#0D99FF]/20 border-[#0D99FF] text-white"
                          : "bg-[#1E1E1E] border-[#3E3E3E] text-[#A1A1AA]"
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFlowNavigateMode(!flowNavigateMode);
                  setMoreOpen(false);
                }}
                className="w-full h-7 px-2.5 rounded-lg bg-[#1E1E1E] hover:bg-[#383838] border border-[#3E3E3E] text-[11px] text-[#E4E4E7] flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Play className="w-3 h-3 text-[#0D99FF]" />
                  <span>클릭 흐름 이동</span>
                </span>
                <span className="font-mono text-[10px] text-[#60A5FA]">
                  {flowNavigateMode ? "ON" : "OFF"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  replayMotion();
                  setMoreOpen(false);
                }}
                className="w-full h-7 px-2.5 rounded-lg bg-[#1E1E1E] hover:bg-[#383838] border border-[#A259FF]/40 text-[11px] text-[#E9D5FF] flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-[#A259FF]" />
                <span>전체 모션 다시 재생</span>
              </button>

              <div className="space-y-1 pt-1 border-t border-[#3E3E3E]">
                <div className="text-[10px] text-[#9CA3AF] font-semibold">샘플 템플릿 열기</div>
                {(
                  [
                    { id: "framegate-self", label: "내 UI 자기개선 (FrameGate)" },
                    { id: "devops", label: "DevOps Control Plane" },
                    { id: "saas-crm", label: "SaaS CRM Pipeline" },
                    { id: "blank", label: "빈 2화면 스타터" }
                  ] as Array<{ id: ProjectTemplateId; label: string }>
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      resetTemplate(t.id);
                      setMoreOpen(false);
                    }}
                    className="w-full text-left px-2 py-1 rounded text-[11px] text-[#D4D4D8] hover:bg-[#383838] cursor-pointer"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={toggleMoodboardOpen}
          title="피그마 창 옆 AI 시안 제안 패널 토글"
          className={`h-7 px-2 rounded-md border text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
            moodboardOpen
              ? "bg-[#0D99FF] border-[#0D99FF] text-white"
              : "bg-[#383838] hover:bg-[#444444] border-[#3E3E3E] text-[#E4E4E7]"
          }`}
        >
          <Palette className="w-3 h-3" />
          <span>시안</span>
        </button>

        <button
          type="button"
          onClick={toggleBlocksOpen}
          title="스크래치 스타일 디자인 조립 블록 열기"
          className={`h-7 px-2 rounded-md border text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
            blocksOpen
              ? "bg-[#10B981] border-[#10B981] text-white"
              : "bg-[#383838] hover:bg-[#444444] border-[#3E3E3E] text-[#E4E4E7]"
          }`}
        >
          <Puzzle className="w-3 h-3" />
          <span>블록</span>
        </button>

        <button
          type="button"
          onClick={toggleChatDrawerOpen}
          title="AI 기획·디자인 채팅 열기"
          className={`h-7 px-2 rounded-md border text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
            chatDrawerOpen
              ? "bg-[#A259FF] border-[#A259FF] text-white"
              : "bg-[#383838] hover:bg-[#444444] border-[#3E3E3E] text-[#E4E4E7]"
          }`}
        >
          <MessageSquare className="w-3 h-3" />
          <span>채팅</span>
        </button>

        <div className="flex items-center bg-[#1E1E1E] p-0.5 rounded-md border border-[#3E3E3E] gap-0.5">
          <button
            type="button"
            onClick={toggleLayersOpen}
            title="화면 목록 패널 토글"
            className={`p-1 rounded cursor-pointer ${
              layersOpen ? "bg-[#383838] text-white" : "text-[#71717A] hover:text-white"
            }`}
          >
            <PanelLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleInspectorOpen}
            title="우측 AI 패널 토글"
            className={`p-1 rounded cursor-pointer ${
              inspectorOpen ? "bg-[#383838] text-white" : "text-[#71717A] hover:text-white"
            }`}
          >
            <PanelRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {lintReport && currentStage !== "flowchart" && (doc?.pages.length ?? 0) > 0 && (
          <div
            className={`h-7 px-2 rounded-md border text-[11px] font-medium flex items-center gap-1 ${
              lintReport.passed
                ? "bg-[#10B981]/10 border-[#10B981]/40 text-[#10B981]"
                : "bg-[#F43F5E]/10 border-[#F43F5E]/40 text-[#F43F5E]"
            }`}
          >
            {lintReport.passed ? (
              <CheckCircle2 className="w-3 h-3" />
            ) : (
              <AlertTriangle className="w-3 h-3" />
            )}
            <span>
              {lintReport.passedRules}/{lintReport.totalRules}
            </span>
          </div>
        )}

        <button
          type="button"
          data-testid="mobile-connect-btn"
          onClick={() => setMobileConnectModalOpen(true)}
          title="모바일 앱(APK) · QR 코드 실시간 PC 연동"
          className="h-7 px-2 rounded-md bg-[#383838] hover:bg-[#444444] border border-[#3E3E3E] text-[11px] font-medium text-[#E4E4E7] flex items-center gap-1 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#10B981]" />
          <span className="hidden 2xl:inline">모바일</span>
        </button>

        <button
          type="button"
          data-testid="export-react-btn"
          onClick={() => setExportModalOpen(true)}
          className="h-7 px-2.5 rounded-md bg-[#0D99FF] hover:bg-[#0B87E3] text-[11px] font-semibold text-white flex items-center gap-1 cursor-pointer shadow-sm"
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}

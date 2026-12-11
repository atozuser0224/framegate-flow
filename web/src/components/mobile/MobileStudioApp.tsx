import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Cloud,
  Code2,
  Copy,
  ExternalLink,
  Layers,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Monitor,
  Palette,
  Play,
  Plus,
  Puzzle,
  Redo2,
  RefreshCw,
  Route,
  Send,
  Server,
  Sliders,
  Sparkles,
  Trash2,
  Undo2,
  Unlock,
  Wand2,
  Wifi,
  WifiOff
} from "lucide-react";
import {
  DESIGN_BLOCK_CATALOG,
  type BlockPresetId
} from "../../../../shared/design-blocks";
import {
  type ActionBehavior,
  type ActionBinding,
  type BackendActionConfig,
  type HttpMethod
} from "../../../../shared/figma-schema";
import { compileSceneToReact } from "../../../../shared/scene-to-react";
import {
  DEFAULT_ORACLE_RELAY_URL,
  useFigmaStore
} from "../../store/useFigmaStore";
import { FigmaCanvas } from "../FigmaCanvas";

type MobileTab = "canvas" | "edit" | "chat" | "proposals" | "export";

export function MobileStudioApp() {
  const doc = useFigmaStore((s) => s.doc);
  const lintReport = useFigmaStore((s) => s.lintReport);
  const connected = useFigmaStore((s) => s.connected);
  const pcWsUrl = useFigmaStore((s) => s.pcWsUrl);
  const recentPcUrls = useFigmaStore((s) => s.recentPcUrls);
  const mobileCloudAuth = useFigmaStore((s) => s.mobileCloudAuth);
  const mobileCloudPending = useFigmaStore((s) => s.mobileCloudPending);
  const mobileCloudPcs = useFigmaStore((s) => s.mobileCloudPcs);
  const mobileTargetPcId = useFigmaStore((s) => s.mobileTargetPcId);
  const canUndo = useFigmaStore((s) => s.canUndo);
  const canRedo = useFigmaStore((s) => s.canRedo);
  const selectedNodeId = useFigmaStore((s) => s.selectedNodeId);
  const flowWalkthroughOpen = useFigmaStore((s) => s.flowWalkthroughOpen);
  const chatProgress = useFigmaStore((s) => s.chatProgress);
  const lastApiExecution = useFigmaStore((s) => s.lastApiExecution);
  const toastMessage = useFigmaStore((s) => s.toastMessage);

  const connectToPcHost = useFigmaStore((s) => s.connectToPcHost);
  const startMobileGoogleAuth = useFigmaStore((s) => s.startMobileGoogleAuth);
  const logoutMobileGoogleAuth = useFigmaStore((s) => s.logoutMobileGoogleAuth);
  const selectMobileCloudPc = useFigmaStore((s) => s.selectMobileCloudPc);
  const setUiModeOverride = useFigmaStore((s) => s.setUiModeOverride);
  const undo = useFigmaStore((s) => s.undo);
  const redo = useFigmaStore((s) => s.redo);
  const setSelectedNodeId = useFigmaStore((s) => s.setSelectedNodeId);
  const toggleFlowWalkthrough = useFigmaStore((s) => s.toggleFlowWalkthrough);
  const fitGraphOverview = useFigmaStore((s) => s.fitGraphOverview);
  const updateNodeProperties = useFigmaStore((s) => s.updateNodeProperties);
  const harmonizeAroundNode = useFigmaStore((s) => s.harmonizeAroundNode);
  const duplicateNode = useFigmaStore((s) => s.duplicateNode);
  const deleteNode = useFigmaStore((s) => s.deleteNode);
  const toggleNodeLock = useFigmaStore((s) => s.toggleNodeLock);
  const setMotionModalOpen = useFigmaStore((s) => s.setMotionModalOpen);
  const testNodeBackendAction = useFigmaStore((s) => s.testNodeBackendAction);
  const sendStudioChat = useFigmaStore((s) => s.sendStudioChat);
  const applyThemeMode = useFigmaStore((s) => s.applyThemeMode);
  const generateAiReferences = useFigmaStore((s) => s.generateAiReferences);
  const insertDesignBlock = useFigmaStore((s) => s.insertDesignBlock);
  const applyDesignSkin = useFigmaStore((s) => s.applyDesignSkin);
  const showToast = useFigmaStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState<MobileTab>("canvas");
  const [hostModalOpen, setHostModalOpen] = useState(false);
  const [pairingTab, setPairingTab] = useState<"cloud" | "lan">("cloud");
  const [relayUrlInput, setRelayUrlInput] = useState(
    mobileCloudAuth?.relayUrl || DEFAULT_ORACLE_RELAY_URL
  );
  const [pcHostInput, setPcHostInput] = useState(pcWsUrl || "ws://192.168.0.10:4821");
  const [chatInput, setChatInput] = useState("");
  const [tagSelectedInChat, setTagSelectedInChat] = useState(true);
  const [refPrompt, setRefPrompt] = useState("");
  const [blockRoleText, setBlockRoleText] = useState("");
  const [selectedBlockId, setSelectedBlockId] = useState<BlockPresetId>("action_button");
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (pcWsUrl) setPcHostInput(pcWsUrl);
  }, [pcWsUrl]);

  const selectedNode =
    doc && selectedNodeId ? doc.nodes[selectedNodeId] : undefined;
  const allNodes = Object.values(doc?.nodes ?? {});

  const compiledCode = useMemo(() => {
    if (!doc || !lintReport?.passed) return "";
    return compileSceneToReact(doc, { styleFormat: "inline", includePreviewBar: true });
  }, [doc, lintReport?.passed]);

  const handlePcConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pcHostInput.trim()) return;
    connectToPcHost(pcHostInput);
    setHostModalOpen(false);
  };

  // 미연결 / Google 오라클 연동 / PC 오프라인 대기 화면
  if (!connected || !doc) {
    return (
      <div
        data-testid="mobile-pairing-screen"
        className="w-screen h-screen bg-[#1E1E1E] text-white flex flex-col items-center justify-center p-5"
      >
        <div className="w-full max-w-sm rounded-2xl bg-[#252529] border border-[#3E3E3E] p-5 space-y-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#A259FF] to-[#0D99FF] flex items-center justify-center text-sm font-bold">
                FG
              </div>
              <div>
                <h1 className="text-sm font-bold">FrameGate Flow Mobile</h1>
                <p className="text-[11px] text-[#9CA3AF]">
                  오라클 경유 Google 연동 또는 로컬 Wi-Fi 연결
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setUiModeOverride("desktop")}
              className="px-2 py-1 rounded-md bg-[#383838] text-[10px] text-[#D4D4D8] cursor-pointer"
            >
              PC UI
            </button>
          </div>

          <div className="flex items-center bg-[#1E1E1E] p-0.5 rounded-xl border border-[#3E3E3E]">
            <button
              type="button"
              data-testid="mobile-pairing-tab-cloud"
              onClick={() => setPairingTab("cloud")}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                pairingTab === "cloud" ? "bg-[#0D99FF] text-white" : "text-[#9CA3AF]"
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Google · 오라클</span>
            </button>
            <button
              type="button"
              data-testid="mobile-pairing-tab-lan"
              onClick={() => setPairingTab("lan")}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                pairingTab === "lan" ? "bg-[#10B981] text-white" : "text-[#9CA3AF]"
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>로컬 Wi-Fi IP</span>
            </button>
          </div>

          {pairingTab === "cloud" ? (
            <div className="space-y-3">
              {mobileCloudAuth ? (
                <div className="p-3 rounded-xl bg-[#1E1E1E] border border-[#10B981]/40 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#6EE7B7] truncate">
                        Google 연동됨 · {mobileCloudAuth.account.email}
                      </div>
                      <div className="text-[10px] text-[#9CA3AF]">
                        같은 Google 계정의 PC가 켜지면 자동으로 열립니다
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => logoutMobileGoogleAuth()}
                      className="p-1.5 rounded-lg bg-[#2C2C2C] text-[#FDA4AF] cursor-pointer shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {mobileCloudPcs.length > 0 ? (
                    <div className="space-y-1.5">
                      <div className="text-[10px] text-[#9CA3AF]">등록된 PC 선택</div>
                      {mobileCloudPcs.map((pc) => (
                        <button
                          key={pc.id}
                          type="button"
                          onClick={() => selectMobileCloudPc(pc.id)}
                          className="w-full p-2 rounded-lg bg-[#252529] border border-[#3E3E3E] flex items-center justify-between text-xs cursor-pointer"
                        >
                          <span className="truncate">{pc.name}</span>
                          <span
                            className={`text-[10px] font-mono ${
                              pc.online ? "text-[#10B981]" : "text-[#9CA3AF]"
                            }`}
                          >
                            {pc.online ? "ONLINE" : "오프라인"}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-[#9CA3AF] flex items-center gap-1.5">
                      <WifiOff className="w-3.5 h-3.5 text-[#F59E0B]" />
                      <span>PC에서 📱 → 'Google 계정으로 PC 연동하기'를 완료하세요.</span>
                    </div>
                  )}
                </div>
              ) : mobileCloudPending ? (
                <div className="p-3 rounded-xl bg-[#0D99FF]/10 border border-[#0D99FF]/45 space-y-2.5">
                  <div className="text-xs text-white flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#60A5FA]" />
                    <span>Google 로그인 후 '이 기기 승인' 대기 중...</span>
                  </div>
                  <a
                    href={mobileCloudPending.verificationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full h-10 rounded-xl bg-[#0D99FF] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Google 로그인 페이지 열기</span>
                  </a>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <label className="block space-y-1">
                    <span className="text-[10px] text-[#9CA3AF]">오라클 릴레이 URL</span>
                    <input
                      type="text"
                      value={relayUrlInput}
                      onChange={(e) => setRelayUrlInput(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl bg-[#1E1E1E] border border-[#3E3E3E] text-xs font-mono text-[#93C5FD]"
                    />
                  </label>
                  <button
                    type="button"
                    data-testid="mobile-google-login-btn"
                    onClick={async () => {
                      const url = await startMobileGoogleAuth(relayUrlInput);
                      if (url && typeof window !== "undefined") {
                        window.open(url, "_blank", "noopener,noreferrer");
                      }
                    }}
                    className="w-full h-10 rounded-xl bg-[#0D99FF] hover:bg-[#0B87E3] text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Cloud className="w-4 h-4" />
                    <span>Google 계정으로 로그인 및 PC 연동</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <form onSubmit={handlePcConnect} className="space-y-2.5">
                <label className="block space-y-1">
                  <span className="text-[11px] text-[#9CA3AF]">PC 서버 주소 (IP 또는 ws://)</span>
                  <input
                    type="text"
                    data-testid="mobile-pc-host-input"
                    value={pcHostInput}
                    onChange={(e) => setPcHostInput(e.target.value)}
                    placeholder="192.168.0.15:4821"
                    className="w-full h-10 px-3 rounded-xl bg-[#1E1E1E] border border-[#3E3E3E] focus:border-[#0D99FF] text-sm font-mono text-white focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  data-testid="mobile-pc-connect-btn"
                  className="w-full h-10 rounded-xl bg-[#10B981] hover:bg-[#059669] text-xs font-semibold text-white cursor-pointer"
                >
                  로컬 PC에 연결하기
                </button>
              </form>

              <div className="space-y-1.5">
                <div className="text-[10px] text-[#71717A]">빠른 주소 선택</div>
                <div className="flex flex-wrap gap-1.5">
                  {["ws://localhost:4821", "ws://10.0.2.2:4821", ...recentPcUrls]
                    .filter((v, i, a) => Boolean(v) && a.indexOf(v) === i)
                    .map((url) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => {
                          setPcHostInput(url);
                          connectToPcHost(url);
                        }}
                        className="px-2.5 py-1 rounded-full bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] font-mono text-[#D4D4D8] cursor-pointer"
                      >
                        {url.replace(/^wss?:\/\//, "")}
                      </button>
                    ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="mobile-studio-app"
      className="w-screen h-screen flex flex-col bg-[#1E1E1E] text-[#F4F4F5] overflow-hidden select-none"
    >
      {/* 상단 PC 연동 상태 바 */}
      <header className="h-12 shrink-0 px-3 bg-[#252529] border-b border-[#3E3E3E] flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="mobile-host-pill"
          onClick={() => setHostModalOpen(true)}
          className="px-2.5 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/45 text-[11px] font-medium text-[#6EE7B7] flex items-center gap-1.5 min-w-0 cursor-pointer"
        >
          {mobileCloudAuth ? (
            <Cloud className="w-3 h-3 shrink-0 text-[#60A5FA]" />
          ) : (
            <Wifi className="w-3 h-3 shrink-0" />
          )}
          <span className="truncate">
            {mobileCloudAuth
              ? `Google · ${mobileCloudPcs.find((p) => p.id === mobileTargetPcId)?.name || mobileCloudAuth.account.email}`
              : `PC 연동 · ${pcWsUrl.replace(/^wss?:\/\//, "").split("?")[0]}`}
          </span>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!canUndo}
            onClick={undo}
            title="실행 취소"
            className="p-1.5 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] text-[#D4D4D8] disabled:opacity-30 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={redo}
            title="다시 실행"
            className="p-1.5 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] text-[#D4D4D8] disabled:opacity-30 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setUiModeOverride("desktop")}
            title="데스크톱 레이아웃"
            className="p-1.5 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] text-[#9CA3AF] cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* 토스트 배너 */}
      {toastMessage && activeTab !== "canvas" && (
        <div className="mx-3 mt-2 px-3 py-1.5 rounded-xl bg-[#0D99FF]/20 border border-[#0D99FF]/60 text-[11px] text-white truncate">
          {toastMessage}
        </div>
      )}

      {/* 메인 콘텐츠 영역 */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* 온보딩 상태면 모바일 채팅 시작 카드 */}
        {(doc.workspaceStage === "chat_onboarding" || doc.pages.length === 0) ? (
          <div className="flex-1 overflow-y-auto p-4 flex flex-col justify-center gap-4">
            <div className="p-4 rounded-2xl bg-[#252529] border border-[#3E3E3E] space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Bot className="w-4 h-4 text-[#A259FF]" />
                <span>모바일에서 바로 새 UI 기획하기</span>
              </div>
              <p className="text-xs text-[#9CA3AF]">
                여기에 입력한 기획은 연결된 PC 캔버스에도 동시에 생성됩니다.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!chatInput.trim()) return;
                  sendStudioChat(chatInput);
                  setChatInput("");
                }}
                className="space-y-2 pt-1"
              >
                <textarea
                  rows={3}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="예: 대학생 시간표, 학점 관리 및 공강 매칭 앱 만들어줘"
                  className="w-full p-2.5 rounded-xl bg-[#1E1E1E] border border-[#3E3E3E] text-xs text-white focus:outline-none focus:border-[#A259FF]"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || chatProgress.status === "generating"}
                  className="w-full h-10 rounded-xl bg-[#A259FF] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                >
                  AI 와이어프레임 생성 (PC 실시간 반영)
                </button>
              </form>
            </div>
          </div>
        ) : activeTab === "canvas" ? (
          <div className="flex-1 min-h-0 flex flex-col relative">
            {/* 상단 모바일 캔버스 컨트롤 */}
            <div className="px-2.5 py-1.5 bg-[#252529]/95 border-b border-[#3E3E3E] flex items-center justify-between gap-1.5 z-20">
              <button
                type="button"
                onClick={() => toggleFlowWalkthrough()}
                className={`h-7 px-2.5 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer border ${
                  flowWalkthroughOpen
                    ? "bg-[#0D99FF] border-[#0D99FF] text-white"
                    : "bg-[#1E1E1E] border-[#3E3E3E] text-[#D4D4D8]"
                }`}
              >
                <Route className="w-3 h-3" />
                <span>{flowWalkthroughOpen ? "흐름 체험 중" : "흐름 따라가기"}</span>
              </button>

              {doc.workspaceStage === "wireframe" && (
                <button
                  type="button"
                  onClick={() => applyDesignSkin()}
                  className="h-7 px-2.5 rounded-full bg-[#A259FF] text-[10px] font-semibold text-white cursor-pointer"
                >
                  시안 입히기
                </button>
              )}

              <button
                type="button"
                onClick={fitGraphOverview}
                className="h-7 px-2.5 rounded-full bg-[#1E1E1E] border border-[#3E3E3E] text-[11px] text-[#D4D4D8] cursor-pointer"
              >
                전체 맞춤
              </button>
            </div>

            <div className="flex-1 min-h-0 flex">
              <FigmaCanvas mobileMode />
            </div>

            {/* 선택된 요소 하단 퀵 액션 스트립 */}
            {selectedNode && (
              <div
                data-testid="mobile-selected-strip"
                className="px-2.5 py-2 bg-[#252529] border-t border-[#3E3E3E] flex items-center justify-between gap-2 z-20"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-white truncate">
                    [{selectedNode.type}] {selectedNode.textContent || selectedNode.name}
                  </div>
                  <div className="text-[9px] font-mono text-[#9CA3AF] truncate">
                    {selectedNode.id}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    data-testid="mobile-goto-edit-btn"
                    onClick={() => setActiveTab("edit")}
                    className="h-7 px-2.5 rounded-lg bg-[#0D99FF] text-[10px] font-semibold text-white cursor-pointer"
                  >
                    수정·API
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTagSelectedInChat(true);
                      setActiveTab("chat");
                    }}
                    className="h-7 px-2 rounded-lg bg-[#A259FF] text-[10px] font-semibold text-white cursor-pointer"
                  >
                    @AI
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : activeTab === "edit" ? (
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {/* 노드 선택기 */}
            <div className="p-3 rounded-xl bg-[#252529] border border-[#3E3E3E] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#9CA3AF]">
                  편집할 컴포넌트 (PC 즉시 동기화)
                </span>
                {selectedNode && (
                  <button
                    type="button"
                    onClick={() => toggleNodeLock(selectedNode.id)}
                    className="px-2 py-0.5 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] flex items-center gap-1 cursor-pointer"
                  >
                    {selectedNode.locked ? (
                      <>
                        <Lock className="w-3 h-3 text-[#FBBF24]" />
                        <span className="text-[#FBBF24]">잠김</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3 h-3 text-[#9CA3AF]" />
                        <span>잠금 가능</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <select
                value={selectedNode?.id ?? ""}
                onChange={(e) => setSelectedNodeId(e.target.value || null)}
                className="w-full h-9 px-2.5 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] text-xs text-white"
              >
                {allNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    [{n.type}] {n.textContent || n.placeholder || n.name}
                  </option>
                ))}
              </select>

              {selectedNode && (
                <>
                  {(selectedNode.type === "TEXT" ||
                    selectedNode.type === "BUTTON" ||
                    selectedNode.type === "BADGE" ||
                    selectedNode.type === "INPUT") && (
                    <label className="block space-y-1">
                      <span className="text-[10px] text-[#9CA3AF]">
                        {selectedNode.type === "INPUT" ? "플레이스홀더" : "텍스트 문구"}
                      </span>
                      <input
                        type="text"
                        data-testid="mobile-edit-text-input"
                        disabled={selectedNode.locked}
                        value={
                          selectedNode.type === "INPUT"
                            ? selectedNode.placeholder ?? ""
                            : selectedNode.textContent ?? ""
                        }
                        onChange={(e) =>
                          updateNodeProperties(
                            selectedNode.id,
                            selectedNode.type === "INPUT"
                              ? { placeholder: e.target.value }
                              : { textContent: e.target.value },
                            false
                          )
                        }
                        className="w-full h-9 px-2.5 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] focus:border-[#0D99FF] text-xs text-white focus:outline-none"
                      />
                    </label>
                  )}

                  {selectedNode.type !== "TEXT" && (
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        disabled={selectedNode.locked}
                        value={selectedNode.size.widthMode}
                        onChange={(e) =>
                          updateNodeProperties(selectedNode.id, {
                            size: { widthMode: e.target.value as "FIXED" | "FILL" | "HUG" }
                          })
                        }
                        className="h-9 px-2 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] text-xs text-white"
                      >
                        <option value="HUG">가로 HUG</option>
                        <option value="FILL">가로 FILL</option>
                        <option value="FIXED">가로 FIXED</option>
                      </select>

                      <select
                        disabled={selectedNode.locked}
                        value={selectedNode.styleTokens.fillToken ?? ""}
                        onChange={(e) =>
                          updateNodeProperties(selectedNode.id, {
                            styleTokens: { fillToken: e.target.value || undefined }
                          })
                        }
                        className="h-9 px-2 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] text-xs text-white"
                      >
                        <option value="">배경 기본</option>
                        <option value="color.bg.canvas">Canvas</option>
                        <option value="color.bg.surface">Surface 카드</option>
                        <option value="color.brand.primary">Brand 강조</option>
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={selectedNode.locked}
                      onClick={() => harmonizeAroundNode(selectedNode.id)}
                      className="h-8 rounded-lg bg-[#10B981]/15 border border-[#10B981]/40 text-[10px] font-semibold text-[#6EE7B7] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>정돈</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMotionModalOpen(true)}
                      className="h-8 rounded-lg bg-[#A259FF]/15 border border-[#A259FF]/40 text-[10px] font-semibold text-[#E9D5FF] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>모션</span>
                    </button>
                    <button
                      type="button"
                      disabled={selectedNode.locked}
                      onClick={() => duplicateNode(selectedNode.id)}
                      className="h-8 rounded-lg bg-[#383838] border border-[#3E3E3E] text-[10px] text-white flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                      <Copy className="w-3 h-3" />
                      <span>복제</span>
                    </button>
                    <button
                      type="button"
                      disabled={selectedNode.locked}
                      onClick={() => deleteNode(selectedNode.id)}
                      className="h-8 rounded-lg bg-[#F43F5E]/15 border border-[#F43F5E]/40 text-[10px] text-[#FDA4AF] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>삭제</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* 버튼 백엔드 API 연동 섹션 */}
            {selectedNode && (selectedNode.type === "BUTTON" || selectedNode.type === "INPUT") && (() => {
              const curBinding: ActionBinding = selectedNode.actionBinding ?? {
                actionId: `act-${selectedNode.id}`,
                trigger: selectedNode.type === "INPUT" ? "onChange" : "onClick",
                behavior: "API_REQUEST",
                targetNodeId: doc.pages[0]?.rootNodeIds[0] ?? selectedNode.id,
                feedbackText: "작업을 실행했어요."
              };
              const backendCfg: BackendActionConfig = curBinding.backend ?? {
                enabled: curBinding.behavior === "API_REQUEST",
                method: "POST",
                endpoint: "/api/items",
                handlerName: "handleMobileAction",
                payloadTemplate: '{\n  "query": "{{searchQuery}}"\n}',
                responseTargetState: "toast"
              };

              const patchAction = (
                patch: Partial<ActionBinding>,
                backendPatch?: Partial<BackendActionConfig>
              ) => {
                const nextBackend = backendPatch
                  ? { ...backendCfg, ...backendPatch }
                  : curBinding.backend;
                updateNodeProperties(
                  selectedNode.id,
                  {
                    actionBinding: {
                      ...curBinding,
                      ...patch,
                      ...(nextBackend ? { backend: nextBackend } : {})
                    }
                  },
                  false
                );
              };

              return (
                <div className="p-3 rounded-xl bg-[#252529] border border-[#0D99FF]/45 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#93C5FD] flex items-center gap-1.5">
                      <Server className="w-3.5 h-3.5" />
                      <span>버튼 기능 · 백엔드 연결</span>
                    </span>
                  </div>

                  <select
                    disabled={selectedNode.locked}
                    value={curBinding.behavior}
                    onChange={(e) => {
                      const nextBeh = e.target.value as ActionBehavior;
                      patchAction(
                        { behavior: nextBeh },
                        nextBeh === "API_REQUEST" ? { enabled: true } : undefined
                      );
                    }}
                    className="w-full h-9 px-2 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] text-xs text-white"
                  >
                    <option value="API_REQUEST">백엔드 API 호출 (API_REQUEST)</option>
                    <option value="NAVIGATE_PAGE">화면 이동 (NAVIGATE_PAGE)</option>
                    <option value="OPEN_MODAL">모달 열기 (OPEN_MODAL)</option>
                    <option value="CLOSE_MODAL">모달 닫기 (CLOSE_MODAL)</option>
                    <option value="MUTATE_ITEM">항목 생성·저장 (MUTATE_ITEM)</option>
                    <option value="FILTER_DATA">목록 필터링 (FILTER_DATA)</option>
                    <option value="SWITCH_TAB">탭 전환 (SWITCH_TAB)</option>
                    <option value="SHOW_TOAST">피드백 알림 (SHOW_TOAST)</option>
                  </select>

                  <label className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E]">
                    <span className="text-xs text-[#E4E4E7]">백엔드 API 호출 활성화</span>
                    <input
                      type="checkbox"
                      disabled={selectedNode.locked}
                      checked={backendCfg.enabled || curBinding.behavior === "API_REQUEST"}
                      onChange={(e) => patchAction({}, { enabled: e.target.checked })}
                      className="accent-[#0D99FF]"
                    />
                  </label>

                  {(backendCfg.enabled || curBinding.behavior === "API_REQUEST") && (
                    <div className="space-y-2">
                      <div className="flex gap-1.5">
                        <select
                          disabled={selectedNode.locked}
                          value={backendCfg.method}
                          onChange={(e) =>
                            patchAction({}, { enabled: true, method: e.target.value as HttpMethod })
                          }
                          className="w-24 h-9 px-2 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] text-xs font-mono text-[#60A5FA]"
                        >
                          <option value="GET">GET</option>
                          <option value="POST">POST</option>
                          <option value="PUT">PUT</option>
                          <option value="PATCH">PATCH</option>
                          <option value="DELETE">DELETE</option>
                        </select>
                        <input
                          type="text"
                          disabled={selectedNode.locked}
                          value={backendCfg.endpoint}
                          onChange={(e) =>
                            patchAction({}, { enabled: true, endpoint: e.target.value })
                          }
                          placeholder="/api/schedules"
                          className="flex-1 h-9 px-2.5 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] text-xs font-mono text-white"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => testNodeBackendAction(selectedNode.id)}
                        className="w-full h-9 rounded-lg bg-[#0D99FF] text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>이 버튼 API 호출 테스트</span>
                      </button>

                      {lastApiExecution && lastApiExecution.nodeId === selectedNode.id && (
                        <div className="p-2 rounded-lg bg-[#141416] border border-[#3E3E3E] text-[10px] font-mono text-[#6EE7B7]">
                          {lastApiExecution.summary}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        ) : activeTab === "chat" ? (
          <div className="flex-1 min-h-0 flex flex-col p-3 gap-2">
            <div className="flex-1 overflow-y-auto space-y-2">
              {(doc.chatHistory ?? []).length === 0 ? (
                <div className="p-3 rounded-xl bg-[#252529] border border-[#3E3E3E] text-xs text-[#9CA3AF]">
                  컴포넌트를 고르고 수정 요청을 적으면 연결된 PC 씬 그래프에 즉시 적용됩니다.
                </div>
              ) : (
                (doc.chatHistory ?? []).map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-2.5 rounded-xl text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-[#A259FF]/20 border border-[#A259FF]/45 ml-6"
                        : "bg-[#252529] border border-[#3E3E3E] mr-6"
                    }`}
                  >
                    <div className="text-[10px] font-semibold text-[#9CA3AF] mb-0.5">
                      {msg.role === "user" ? "나 (Mobile)" : "FrameGate AI"}
                    </div>
                    <div className="text-[#F4F4F5]">{msg.text}</div>
                  </div>
                ))
              )}
            </div>

            {selectedNode && (
              <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#252529] border border-[#3E3E3E] text-[11px]">
                <input
                  type="checkbox"
                  checked={tagSelectedInChat}
                  onChange={(e) => setTagSelectedInChat(e.target.checked)}
                  className="accent-[#A259FF]"
                />
                <span className="truncate text-[#E9D5FF]">
                  @{selectedNode.textContent || selectedNode.name} 타겟 수정
                </span>
              </label>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                sendStudioChat(
                  chatInput,
                  tagSelectedInChat && selectedNode ? [selectedNode.id] : undefined
                );
                setChatInput("");
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="AI에게 UI 수정 또는 새 기획 입력..."
                className="flex-1 h-10 px-3 rounded-xl bg-[#252529] border border-[#3E3E3E] text-xs text-white focus:outline-none focus:border-[#A259FF]"
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="h-10 px-3.5 rounded-xl bg-[#A259FF] text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        ) : activeTab === "proposals" ? (
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {/* AI 시안 제안 */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-[#0D99FF]" />
                <span>AI 시안 제안 (탭하면 PC도 즉시 변경)</span>
              </div>
              <div className="space-y-2">
                {doc.references.map((ref) => {
                  const active = ref.themeModeId === doc.activeThemeModeId;
                  return (
                    <button
                      key={ref.id}
                      type="button"
                      onClick={() => applyThemeMode(ref.themeModeId)}
                      className={`w-full p-3 rounded-xl text-left border cursor-pointer ${
                        active
                          ? "bg-[#0D99FF]/15 border-[#0D99FF]"
                          : "bg-[#252529] border-[#3E3E3E]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{ref.title}</span>
                        {active && (
                          <span className="px-2 py-0.5 rounded-full bg-[#0D99FF] text-[10px] font-semibold">
                            적용 중
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#9CA3AF] mt-0.5">{ref.summary}</p>
                      <div className="flex gap-1 mt-2">
                        {ref.swatches.map((hex, i) => (
                          <span
                            key={`${hex}-${i}`}
                            className="h-2.5 flex-1 rounded"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!refPrompt.trim()) return;
                  generateAiReferences(refPrompt, 2);
                  setRefPrompt("");
                }}
                className="flex gap-1.5 pt-1"
              >
                <input
                  type="text"
                  value={refPrompt}
                  onChange={(e) => setRefPrompt(e.target.value)}
                  placeholder="예: 토스 스타일 라이트 시안 추가"
                  className="flex-1 h-9 px-2.5 rounded-xl bg-[#252529] border border-[#3E3E3E] text-xs text-white"
                />
                <button
                  type="submit"
                  className="h-9 px-3 rounded-xl bg-[#0D99FF] text-xs font-semibold text-white cursor-pointer"
                >
                  추가
                </button>
              </form>
            </div>

            {/* 설명 기반 디자인 블록 붙이기 */}
            <div className="p-3 rounded-xl bg-[#252529] border border-[#10B981]/40 space-y-2.5">
              <div className="text-xs font-bold text-[#6EE7B7] flex items-center gap-1.5">
                <Puzzle className="w-4 h-4" />
                <span>블록 붙이고 설명으로 기능 불어넣기</span>
              </div>

              <select
                value={selectedBlockId}
                onChange={(e) => setSelectedBlockId(e.target.value as BlockPresetId)}
                className="w-full h-9 px-2 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] text-xs text-white"
              >
                {DESIGN_BLOCK_CATALOG.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label} — {b.description}
                  </option>
                ))}
              </select>

              <textarea
                rows={2}
                value={blockRoleText}
                onChange={(e) => setBlockRoleText(e.target.value)}
                placeholder="예: 주문 취소 API 호출 버튼 POST /api/orders/cancel"
                className="w-full p-2 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] text-xs text-white resize-none"
              />

              <button
                type="button"
                onClick={() => {
                  insertDesignBlock(
                    selectedBlockId,
                    selectedNodeId,
                    doc.activePageId,
                    undefined,
                    blockRoleText
                  );
                  setBlockRoleText("");
                  setActiveTab("canvas");
                }}
                className="w-full h-9 rounded-lg bg-[#10B981] text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>현재 화면에 붙이고 기능 불어넣기</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            <div className="p-3 rounded-xl bg-[#252529] border border-[#3E3E3E] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">Gatekeeper Lint</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                    lintReport?.passed
                      ? "bg-[#10B981]/20 text-[#10B981]"
                      : "bg-[#F43F5E]/20 text-[#F43F5E]"
                  }`}
                >
                  {lintReport?.passedRules ?? 0}/{lintReport?.totalRules ?? 8} PASS
                </span>
              </div>
              {lintReport?.passed ? (
                <div className="text-xs text-[#6EE7B7] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>모든 무결점 규칙 통과 · React Export 가능</span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {(lintReport?.violations ?? []).map((v, idx) => (
                    <button
                      key={`${v.ruleId}-${idx}`}
                      type="button"
                      onClick={() => {
                        if (v.nodeId) setSelectedNodeId(v.nodeId);
                        setActiveTab("edit");
                      }}
                      className="w-full p-2 rounded-lg bg-[#F43F5E]/15 border border-[#F43F5E]/35 text-left text-[11px] text-[#FECDD3] cursor-pointer"
                    >
                      <div className="font-mono font-bold text-[#FB7185] flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>{v.ruleId}</span>
                      </div>
                      <div>{v.message}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {lintReport?.passed && (
              <div className="p-3 rounded-xl bg-[#252529] border border-[#3E3E3E] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">React TSX 코드</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(compiledCode);
                      setCopiedCode(true);
                      showToast("Export TSX 코드를 복사했어요.");
                      setTimeout(() => setCopiedCode(false), 1500);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#0D99FF] text-[11px] font-semibold text-white flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCode ? "복사됨" : "코드 복사"}</span>
                  </button>
                </div>
                <pre className="max-h-56 overflow-auto p-2.5 rounded-lg bg-[#1E1E1E] text-[10px] font-mono text-[#D4D4D8] whitespace-pre-wrap">
                  {compiledCode.slice(0, 1600)}
                </pre>
              </div>
            )}

            <button
              type="button"
              onClick={() => setHostModalOpen(true)}
              className="w-full h-10 rounded-xl bg-[#252529] border border-[#3E3E3E] text-xs font-medium text-[#D4D4D8] flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>연결된 PC 주소 변경 ({pcWsUrl})</span>
            </button>
          </div>
        )}
      </div>

      {/* 하단 5탭 모바일 내비게이션 */}
      <nav className="h-14 shrink-0 bg-[#252529] border-t border-[#3E3E3E] grid grid-cols-5">
        {(
          [
            { id: "canvas", label: "캔버스", Icon: Layers },
            { id: "edit", label: "속성·API", Icon: Sliders },
            { id: "chat", label: "AI 채팅", Icon: MessageSquare },
            { id: "proposals", label: "시안·블록", Icon: Puzzle },
            { id: "export", label: "Export·PC", Icon: Code2 }
          ] as Array<{ id: MobileTab; label: string; Icon: typeof Layers }>
        ).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              data-testid={`mobile-tab-${id}`}
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                active ? "text-[#0D99FF]" : "text-[#9CA3AF]"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* PC 연결 변경 모달 */}
      {hostModalOpen && (
        <div
          onClick={() => setHostModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#252529] border border-[#3E3E3E] p-4 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">PC · Google 연동 설정</h3>
            {mobileCloudAuth && (
              <div className="p-2.5 rounded-xl bg-[#1E1E1E] border border-[#10B981]/40 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#6EE7B7] truncate">
                    {mobileCloudAuth.account.email}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await logoutMobileGoogleAuth();
                      setHostModalOpen(false);
                    }}
                    className="px-2 py-0.5 rounded bg-[#2C2C2C] text-[10px] text-[#FDA4AF] cursor-pointer"
                  >
                    로그아웃
                  </button>
                </div>
                {mobileCloudPcs.length > 0 && (
                  <div className="space-y-1">
                    {mobileCloudPcs.map((pc) => (
                      <button
                        key={pc.id}
                        type="button"
                        onClick={() => {
                          selectMobileCloudPc(pc.id);
                          setHostModalOpen(false);
                        }}
                        className={`w-full px-2 py-1.5 rounded-lg border text-left text-[11px] flex items-center justify-between cursor-pointer ${
                          pc.id === mobileTargetPcId
                            ? "bg-[#0D99FF]/20 border-[#0D99FF] text-white"
                            : "bg-[#252529] border-[#3E3E3E] text-[#D4D4D8]"
                        }`}
                      >
                        <span className="truncate">{pc.name}</span>
                        <span className={pc.online ? "text-[#10B981]" : "text-[#71717A]"}>
                          {pc.online ? "ONLINE" : "OFFLINE"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <form onSubmit={handlePcConnect} className="space-y-2.5">
              <input
                type="text"
                value={pcHostInput}
                onChange={(e) => setPcHostInput(e.target.value)}
                placeholder="192.168.0.15:4821"
                className="w-full h-10 px-3 rounded-xl bg-[#1E1E1E] border border-[#3E3E3E] text-xs font-mono text-white"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setHostModalOpen(false)}
                  className="flex-1 h-9 rounded-xl bg-[#383838] text-xs text-white cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 h-9 rounded-xl bg-[#0D99FF] text-xs font-semibold text-white cursor-pointer"
                >
                  연결하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

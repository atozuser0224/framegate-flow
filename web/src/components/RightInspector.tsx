import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  GitBranch,
  Loader2,
  Lock,
  Palette,
  Play,
  RefreshCw,
  Send,
  Server,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Unlock,
  Wand2,
  X
} from "lucide-react";
import {
  extractFlowEdges,
  findNodeRootPageId,
  type ActionBehavior,
  type ActionBinding,
  type BackendActionConfig,
  type HttpMethod,
  type TransitionPreset
} from "../../../shared/figma-schema";
import { useFigmaStore } from "../store/useFigmaStore";

export function RightInspector() {
  const doc = useFigmaStore((s) => s.doc);
  const lintReport = useFigmaStore((s) => s.lintReport);
  const selectedNodeId = useFigmaStore((s) => s.selectedNodeId);
  const inspectorOpen = useFigmaStore((s) => s.inspectorOpen);
  const moodboardOpen = useFigmaStore((s) => s.moodboardOpen);
  const toggleInspectorOpen = useFigmaStore((s) => s.toggleInspectorOpen);
  const toggleMoodboardOpen = useFigmaStore((s) => s.toggleMoodboardOpen);
  const aiJobStatus = useFigmaStore((s) => s.aiJobStatus);
  const nodeSuggestions = useFigmaStore((s) => s.nodeSuggestions);
  const loadingSuggestionsFor = useFigmaStore((s) => s.loadingSuggestionsFor);

  const setSelectedNodeId = useFigmaStore((s) => s.setSelectedNodeId);
  const toggleNodeLock = useFigmaStore((s) => s.toggleNodeLock);
  const setMotionModalOpen = useFigmaStore((s) => s.setMotionModalOpen);
  const updateNodeMotion = useFigmaStore((s) => s.updateNodeMotion);
  const focusWireframeNode = useFigmaStore((s) => s.focusWireframeNode);
  const submitAiRequest = useFigmaStore((s) => s.submitAiRequest);
  const runAiRequestNow = useFigmaStore((s) => s.runAiRequestNow);
  const resolveAiRequest = useFigmaStore((s) => s.resolveAiRequest);
  const requestNodeSuggestions = useFigmaStore((s) => s.requestNodeSuggestions);
  const updateNodeProperties = useFigmaStore((s) => s.updateNodeProperties);
  const duplicateNode = useFigmaStore((s) => s.duplicateNode);
  const deleteNode = useFigmaStore((s) => s.deleteNode);
  const harmonizeAroundNode = useFigmaStore((s) => s.harmonizeAroundNode);
  const testNodeBackendAction = useFigmaStore((s) => s.testNodeBackendAction);
  const lastApiExecution = useFigmaStore((s) => s.lastApiExecution);
  const inspectorOpenSection = useFigmaStore((s) => s.inspectorOpenSection);
  const setInspectorOpenSection = useFigmaStore((s) => s.setInspectorOpenSection);
  const showToast = useFigmaStore((s) => s.showToast);
  const promptInput = useFigmaStore((s) => s.inspectorDraft);
  const setPromptInput = useFigmaStore((s) => s.setInspectorDraft);
  const linksExpanded = useFigmaStore((s) => s.rightLinksExpanded);
  const setLinksExpanded = useFigmaStore((s) => s.setRightLinksExpanded);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [figmaPropsOpen, setFigmaPropsOpen] = useState(false);
  const [actionPanelOpen, setActionPanelOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (inspectorOpenSection === "action") {
      setActionPanelOpen(true);
      setInspectorOpenSection(null);
    } else if (inspectorOpenSection === "layout") {
      setFigmaPropsOpen(true);
      setInspectorOpenSection(null);
    }
  }, [inspectorOpenSection, setInspectorOpenSection]);

  useEffect(() => {
    const handler = () => {
      textareaRef.current?.focus();
    };
    window.addEventListener("fg-focus-ai-prompt", handler);
    return () => window.removeEventListener("fg-focus-ai-prompt", handler);
  }, []);

  const allNodes = Object.values(doc?.nodes ?? {});
  const selectedNode =
    doc && selectedNodeId ? doc.nodes[selectedNodeId] : undefined;
  const activePageId =
    (doc && selectedNode ? findNodeRootPageId(doc, selectedNode.id) : null) ??
    doc?.activePageId ??
    "page-dashboard";

  const flowEdges = doc ? extractFlowEdges(doc) : [];
  const relatedEdges = selectedNode
    ? flowEdges.filter(
        (e) =>
          e.sourceNodeId === selectedNode.id ||
          e.targetNodeId === selectedNode.id ||
          e.sourcePageId === activePageId
      )
    : flowEdges;

  const allPendingRequests = (doc?.aiRequests ?? []).filter(
    (r) => r.status === "pending" || r.status === "running"
  );
  const nodePendingRequests = selectedNode
    ? allPendingRequests.filter((r) => r.targetNodeId === selectedNode.id)
    : [];
  const otherPendingRequests = selectedNode
    ? allPendingRequests.filter((r) => r.targetNodeId !== selectedNode.id)
    : allPendingRequests;
  const recentResolvedRequests = (doc?.aiRequests ?? [])
    .filter((r) => r.status === "resolved" || r.status === "failed")
    .slice(0, 2);

  if (!inspectorOpen) return null;

  const submitPromptWithMode = async (autoRun: boolean) => {
    const trimmed = promptInput.trim();
    if (!trimmed || !doc) return;

    submitAiRequest(selectedNode?.id ?? null, activePageId, trimmed, autoRun);
    const cliCommand = `[FrameGate AI 수정 요청] 페이지: ${activePageId}, 대상 컴포넌트: ${selectedNode?.id ?? "전체"} (${selectedNode?.textContent || selectedNode?.name || "화면"}) — 요청: "${trimmed}"`;
    try {
      await navigator.clipboard.writeText(cliCommand);
    } catch {
      // clipboard permission fallback ignored
    }
    setPromptInput("");
  };

  const handleSubmitPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitPromptWithMode(false);
  };

  const handleCopyPrompt = async (reqId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(reqId);
      showToast("AI에게 전달할 수정 지시문을 복사했어요.");
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <aside className="w-[300px] shrink-0 bg-[#2C2C2C] border-l border-[#3E3E3E] flex flex-col overflow-hidden select-none">
      {/* 통합 우측 레일 탭 스위처 */}
      <div className="px-2.5 pt-2 pb-1.5 border-b border-[#3E3E3E] bg-[#252528] flex items-center gap-1 shrink-0">
        <button
          type="button"
          data-testid="right-rail-tab-inspector"
          className="flex-1 h-7 rounded-md bg-[#0D99FF] text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-default shadow-xs"
        >
          <Sliders className="w-3 h-3" />
          <span>속성 · AI수정</span>
        </button>
        <button
          type="button"
          data-testid="right-rail-tab-proposals"
          onClick={() => {
            if (!moodboardOpen) toggleMoodboardOpen();
          }}
          className={`flex-1 h-7 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors ${
            moodboardOpen
              ? "bg-[#383838] text-white"
              : "text-[#9CA3AF] hover:text-white hover:bg-[#323236]"
          }`}
        >
          <Palette className="w-3 h-3 text-[#0D99FF]" />
          <span>시안 {doc?.references.length ?? 0}종</span>
        </button>
        <button
          type="button"
          onClick={toggleInspectorOpen}
          title="패널 접기"
          className="p-1.5 rounded-md text-[#9CA3AF] hover:text-white hover:bg-[#383838] cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[#3E3E3E]">
        {/* 1. 개별 컴포넌트 선택기 & AI 수정 잠금 + 모션 */}
        <div className="p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
              대상 컴포넌트 선택
            </span>
            {selectedNode && (
              <button
                type="button"
                onClick={() => toggleNodeLock(selectedNode.id)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium flex items-center gap-1 cursor-pointer transition-colors ${
                  selectedNode.locked
                    ? "bg-[#F59E0B]/20 text-[#FBBF24] border border-[#F59E0B]/40"
                    : "bg-[#383838] text-[#A1A1AA] hover:text-white border border-[#3E3E3E]"
                }`}
              >
                {selectedNode.locked ? (
                  <>
                    <Lock className="w-2.5 h-2.5" />
                    <span>AI 잠김</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-2.5 h-2.5" />
                    <span>잠금 가능</span>
                  </>
                )}
              </button>
            )}
          </div>

          <select
            value={selectedNode?.id ?? ""}
            onChange={(e) => setSelectedNodeId(e.target.value || null)}
            className="w-full h-8 px-2 rounded-md bg-[#1E1E1E] border border-[#3E3E3E] text-xs text-white focus:outline-none focus:border-[#0D99FF]"
          >
            {allNodes.map((n) => (
              <option key={n.id} value={n.id} className="bg-[#2C2C2C]">
                [{n.type}] {n.textContent || n.placeholder || n.name}
              </option>
            ))}
          </select>

          {selectedNode && (
            <>
              <div className="text-[10px] font-mono text-[#71717A] truncate">
                ID: {selectedNode.id}
              </div>

              {selectedNode.motion && selectedNode.motion.preset !== "NONE" && (
                <div className="px-2 py-1 rounded-md bg-[#A259FF]/15 border border-[#A259FF]/40 text-[10px] font-mono text-[#E9D5FF] flex items-center justify-between gap-1.5">
                  <span className="flex items-center gap-1.5 truncate">
                    <Sparkles className="w-3 h-3 text-[#A259FF] shrink-0" />
                    <span className="truncate">
                      {selectedNode.motion.preset} · {selectedNode.motion.trigger}
                    </span>
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {selectedNode.motion.durationMs && (
                      <span className="text-[#C084FC]">
                        {selectedNode.motion.durationMs}ms
                      </span>
                    )}
                    <button
                      type="button"
                      title="모션 해제"
                      onClick={() => updateNodeMotion(selectedNode.id, undefined)}
                      className="p-0.5 rounded hover:bg-[#F43F5E]/30 text-[#C084FC] hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setMotionModalOpen(true)}
                className="w-full h-8 rounded-lg bg-[#383838] hover:bg-[#A259FF]/25 border border-[#A259FF]/40 text-[11px] font-semibold text-[#E9D5FF] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#A259FF]" />
                <span>이 컴포넌트 모션 프롬프트 & 세부 조절</span>
              </button>

              <div className="flex items-center gap-1.5 pt-1">
                <button
                  type="button"
                  disabled={selectedNode.locked}
                  onClick={() => harmonizeAroundNode(selectedNode.id)}
                  title="선택 요소를 기준으로 주변 레이아웃·크기·정렬 자동 다듬기"
                  className="flex-1 h-7 px-2 rounded-md bg-[#10B981]/15 hover:bg-[#10B981]/25 border border-[#10B981]/40 text-[10px] font-semibold text-[#6EE7B7] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <Wand2 className="w-3 h-3" />
                  <span>주변 다듬기</span>
                </button>
                <button
                  type="button"
                  disabled={selectedNode.locked}
                  onClick={() => duplicateNode(selectedNode.id)}
                  title="복제 (Ctrl+D)"
                  className="h-7 px-2 rounded-md bg-[#383838] hover:bg-[#444444] border border-[#3E3E3E] text-[10px] font-medium text-[#E4E4E7] flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <Copy className="w-3 h-3" />
                  <span>복제</span>
                </button>
                <button
                  type="button"
                  disabled={selectedNode.locked}
                  onClick={() => deleteNode(selectedNode.id)}
                  title="삭제 (Del)"
                  className="h-7 px-2 rounded-md bg-[#F43F5E]/10 hover:bg-[#F43F5E]/25 border border-[#F43F5E]/35 text-[10px] font-medium text-[#FDA4AF] flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* 1.5 피그마 직접 속성 편집 (텍스트 · Auto-Layout · 크기 · 토큰) */}
        {selectedNode && (
          <div className="px-3 py-2.5 space-y-2">
            <button
              type="button"
              onClick={() => setFigmaPropsOpen((v) => !v)}
              className="w-full flex items-center justify-between cursor-pointer text-left"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#E4E4E7]">
                {figmaPropsOpen ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
                <Sliders className="w-3.5 h-3.5 text-[#0D99FF]" />
                <span>피그마 레이아웃 · 속성</span>
              </div>
              <span className="text-[10px] font-mono text-[#9CA3AF]">
                {selectedNode.autoLayout.direction === "HORIZONTAL" ? "ROW" : "COL"}
              </span>
            </button>

            {figmaPropsOpen && (
              <div className="space-y-2.5 pt-1">
                {(selectedNode.type === "TEXT" ||
                  selectedNode.type === "BUTTON" ||
                  selectedNode.type === "BADGE" ||
                  selectedNode.type === "INPUT") && (
                  <div className="space-y-1">
                    <div className="text-[10px] text-[#9CA3AF]">
                      {selectedNode.type === "INPUT" ? "플레이스홀더" : "텍스트 문구"}
                    </div>
                    <input
                      type="text"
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
                      className="w-full h-7 px-2 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-xs text-white focus:outline-none focus:border-[#0D99FF]"
                    />
                  </div>
                )}

                {selectedNode.type !== "TEXT" && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="space-y-1">
                      <div className="text-[10px] text-[#9CA3AF]">가로 (Width)</div>
                      <div className="flex gap-1">
                        <select
                          disabled={selectedNode.locked}
                          value={selectedNode.size.widthMode}
                          onChange={(e) =>
                            updateNodeProperties(selectedNode.id, {
                              size: {
                                widthMode: e.target.value as "FIXED" | "FILL" | "HUG",
                                width: selectedNode.size.width || 160
                              }
                            })
                          }
                          className="flex-1 h-7 px-1.5 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] text-white"
                        >
                          <option value="HUG">HUG</option>
                          <option value="FILL">FILL</option>
                          <option value="FIXED">FIXED</option>
                        </select>
                        {selectedNode.size.widthMode === "FIXED" && (
                          <input
                            type="number"
                            disabled={selectedNode.locked}
                            value={selectedNode.size.width}
                            onChange={(e) =>
                              updateNodeProperties(selectedNode.id, {
                                size: { width: Math.max(48, Number(e.target.value) || 48) }
                              })
                            }
                            className="w-12 h-7 px-1 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] text-white font-mono"
                          />
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] text-[#9CA3AF]">세로 (Height)</div>
                      <div className="flex gap-1">
                        <select
                          disabled={selectedNode.locked}
                          value={selectedNode.size.heightMode}
                          onChange={(e) =>
                            updateNodeProperties(selectedNode.id, {
                              size: {
                                heightMode: e.target.value as "FIXED" | "FILL" | "HUG",
                                height: selectedNode.size.height || 40
                              }
                            })
                          }
                          className="flex-1 h-7 px-1.5 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] text-white"
                        >
                          <option value="HUG">HUG</option>
                          <option value="FILL">FILL</option>
                          <option value="FIXED">FIXED</option>
                        </select>
                        {selectedNode.size.heightMode === "FIXED" && (
                          <input
                            type="number"
                            disabled={selectedNode.locked}
                            value={selectedNode.size.height}
                            onChange={(e) =>
                              updateNodeProperties(selectedNode.id, {
                                size: { height: Math.max(24, Number(e.target.value) || 24) }
                              })
                            }
                            className="w-12 h-7 px-1 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] text-white font-mono"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {(selectedNode.type === "FRAME" || selectedNode.type === "MODAL") && (
                  <div className="space-y-1.5">
                    <div className="text-[10px] text-[#9CA3AF]">Auto-Layout 정렬</div>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        disabled={selectedNode.locked}
                        onClick={() =>
                          updateNodeProperties(
                            selectedNode.id,
                            { autoLayout: { direction: "HORIZONTAL" } },
                            true
                          )
                        }
                        className={`h-7 rounded text-[10px] font-medium border cursor-pointer ${
                          selectedNode.autoLayout.direction === "HORIZONTAL"
                            ? "bg-[#0D99FF]/20 border-[#0D99FF] text-white"
                            : "bg-[#1E1E1E] border-[#3E3E3E] text-[#9CA3AF]"
                        }`}
                      >
                        → 가로 (Row)
                      </button>
                      <button
                        type="button"
                        disabled={selectedNode.locked}
                        onClick={() =>
                          updateNodeProperties(
                            selectedNode.id,
                            { autoLayout: { direction: "VERTICAL" } },
                            true
                          )
                        }
                        className={`h-7 rounded text-[10px] font-medium border cursor-pointer ${
                          selectedNode.autoLayout.direction === "VERTICAL"
                            ? "bg-[#0D99FF]/20 border-[#0D99FF] text-white"
                            : "bg-[#1E1E1E] border-[#3E3E3E] text-[#9CA3AF]"
                        }`}
                      >
                        ↓ 세로 (Column)
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <select
                        disabled={selectedNode.locked}
                        value={selectedNode.autoLayout.alignMain}
                        onChange={(e) =>
                          updateNodeProperties(selectedNode.id, {
                            autoLayout: {
                              alignMain: e.target.value as
                                | "START"
                                | "CENTER"
                                | "END"
                                | "SPACE_BETWEEN"
                            }
                          })
                        }
                        className="h-7 px-1.5 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] text-white"
                      >
                        <option value="START">주축: 시작</option>
                        <option value="CENTER">주축: 중앙</option>
                        <option value="END">주축: 끝</option>
                        <option value="SPACE_BETWEEN">주축: 양끝 분배</option>
                      </select>
                      <select
                        disabled={selectedNode.locked}
                        value={selectedNode.autoLayout.gapToken}
                        onChange={(e) =>
                          updateNodeProperties(selectedNode.id, {
                            autoLayout: { gapToken: e.target.value }
                          })
                        }
                        className="h-7 px-1.5 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] text-white"
                      >
                        <option value="space.none">간격: 0</option>
                        <option value="space.gap.sm">간격: 좁게</option>
                        <option value="space.gap.md">간격: 보통</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1">
                  <select
                    disabled={selectedNode.locked}
                    value={selectedNode.styleTokens.fillToken ?? ""}
                    onChange={(e) =>
                      updateNodeProperties(selectedNode.id, {
                        styleTokens: { fillToken: e.target.value || undefined }
                      })
                    }
                    className="h-7 px-1.5 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] text-white"
                  >
                    <option value="">배경 토큰...</option>
                    <option value="color.bg.canvas">Canvas 배경</option>
                    <option value="color.bg.surface">Surface 카드</option>
                    <option value="color.brand.primary">Brand 강조</option>
                  </select>
                  <select
                    disabled={selectedNode.locked}
                    value={selectedNode.styleTokens.radiusToken ?? ""}
                    onChange={(e) =>
                      updateNodeProperties(selectedNode.id, {
                        styleTokens: { radiusToken: e.target.value || undefined }
                      })
                    }
                    className="h-7 px-1.5 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] text-white"
                  >
                    <option value="">곡률 토큰...</option>
                    <option value="radius.none">0px (각짐)</option>
                    <option value="radius.button">Button 곡률</option>
                    <option value="radius.card">Card 곡률</option>
                    <option value="radius.badge">Badge 곡률</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 1.8 버튼 액션 · 백엔드 API 연결 (버튼/인풋 선택 시) */}
        {selectedNode && (selectedNode.type === "BUTTON" || selectedNode.type === "INPUT") && (() => {
          const curBinding: ActionBinding = selectedNode.actionBinding ?? {
            actionId: `act-${selectedNode.id}`,
            trigger: selectedNode.type === "INPUT" ? "onChange" : "onClick",
            behavior: "API_REQUEST",
            targetNodeId:
              doc?.pages.find((p) => p.id === activePageId)?.rootNodeIds[0] ?? selectedNode.id,
            feedbackText: "작업을 실행했어요."
          };
          const backendCfg: BackendActionConfig = curBinding.backend ?? {
            enabled: curBinding.behavior === "API_REQUEST",
            method: "POST",
            endpoint: "/api/items",
            handlerName: "handleAction",
            payloadTemplate: '{\n  "query": "{{searchQuery}}"\n}',
            responseTargetState: "toast"
          };

          const patchAction = (patch: Partial<ActionBinding>, backendPatch?: Partial<BackendActionConfig>) => {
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

          const targetCandidates = allNodes.filter(
            (n) => n.type === "FRAME" || n.type === "MODAL"
          );

          return (
            <div className="px-3 py-2.5 space-y-2" data-testid="inspector-action-backend">
              <button
                type="button"
                data-testid="inspector-action-backend-toggle"
                onClick={() => setActionPanelOpen((v) => !v)}
                className="w-full flex items-center justify-between cursor-pointer text-left"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#93C5FD]">
                  {actionPanelOpen ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                  <Server className="w-3.5 h-3.5 text-[#0D99FF]" />
                  <span>버튼 기능 · 백엔드 연결</span>
                </div>
                <span className="text-[10px] font-mono text-[#9CA3AF]">
                  {backendCfg.enabled || curBinding.behavior === "API_REQUEST"
                    ? `${backendCfg.method} API`
                    : curBinding.behavior}
                </span>
              </button>

              {actionPanelOpen && (
                <div className="space-y-2 pt-1">
                  <div className="space-y-1">
                    <div className="text-[10px] text-[#9CA3AF]">UI 동작 유형</div>
                    <select
                      disabled={selectedNode.locked}
                      data-testid="inspector-action-behavior"
                      value={curBinding.behavior}
                      onChange={(e) => {
                        const nextBeh = e.target.value as ActionBehavior;
                        patchAction(
                          { behavior: nextBeh },
                          nextBeh === "API_REQUEST" ? { enabled: true } : undefined
                        );
                      }}
                      className="w-full h-7 px-1.5 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] text-white"
                    >
                      <option value="API_REQUEST">백엔드 API 호출 (API_REQUEST)</option>
                      <option value="NAVIGATE_PAGE">화면 이동 (NAVIGATE_PAGE)</option>
                      <option value="OPEN_MODAL">모달 열기 (OPEN_MODAL)</option>
                      <option value="CLOSE_MODAL">모달 닫기 (CLOSE_MODAL)</option>
                      <option value="MUTATE_ITEM">항목 추가·저장 (MUTATE_ITEM)</option>
                      <option value="FILTER_DATA">목록 필터링 (FILTER_DATA)</option>
                      <option value="SWITCH_TAB">탭 전환 (SWITCH_TAB)</option>
                      <option value="SHOW_TOAST">피드백 알림 (SHOW_TOAST)</option>
                    </select>
                  </div>

                  {(curBinding.behavior === "NAVIGATE_PAGE" ||
                    curBinding.behavior === "OPEN_MODAL" ||
                    curBinding.behavior === "CLOSE_MODAL") && (
                    <div className="grid grid-cols-2 gap-1">
                      <select
                        disabled={selectedNode.locked}
                        value={curBinding.targetNodeId}
                        onChange={(e) => {
                          const tid = e.target.value;
                          const tp = doc ? findNodeRootPageId(doc, tid) : null;
                          patchAction({
                            targetNodeId: tid,
                            ...(tp ? { targetPageId: tp } : {})
                          });
                        }}
                        className="h-7 px-1.5 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] text-white"
                      >
                        {targetCandidates.map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.name}
                          </option>
                        ))}
                      </select>
                      <select
                        disabled={selectedNode.locked}
                        value={curBinding.transitionPreset ?? "SMART_ANIMATE"}
                        onChange={(e) =>
                          patchAction({
                            transitionPreset: e.target.value as TransitionPreset
                          })
                        }
                        className="h-7 px-1.5 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] text-white"
                      >
                        <option value="SMART_ANIMATE">SMART_ANIMATE</option>
                        <option value="MODAL_POP">MODAL_POP</option>
                        <option value="SLIDE_OVER">SLIDE_OVER</option>
                        <option value="DISSOLVE">DISSOLVE</option>
                        <option value="INSTANT">INSTANT</option>
                      </select>
                    </div>
                  )}

                  <label className="flex items-center justify-between px-2 py-1.5 rounded bg-[#1E1E1E] border border-[#3E3E3E] cursor-pointer">
                    <span className="text-[10px] font-medium text-[#E4E4E7]">
                      백엔드 API 호출 함께 실행
                    </span>
                    <input
                      type="checkbox"
                      data-testid="inspector-backend-enabled"
                      disabled={selectedNode.locked}
                      checked={backendCfg.enabled || curBinding.behavior === "API_REQUEST"}
                      onChange={(e) =>
                        patchAction({}, { enabled: e.target.checked })
                      }
                      className="accent-[#0D99FF]"
                    />
                  </label>

                  {(backendCfg.enabled || curBinding.behavior === "API_REQUEST") && (
                    <div className="space-y-1.5 p-2 rounded-lg bg-[#1E1E1E] border border-[#0D99FF]/35">
                      <div className="flex gap-1">
                        <select
                          data-testid="inspector-backend-method"
                          disabled={selectedNode.locked}
                          value={backendCfg.method}
                          onChange={(e) =>
                            patchAction({}, { enabled: true, method: e.target.value as HttpMethod })
                          }
                          className="w-20 h-7 px-1 rounded bg-[#2C2C2C] border border-[#3E3E3E] text-[10px] font-mono text-[#60A5FA]"
                        >
                          <option value="GET">GET</option>
                          <option value="POST">POST</option>
                          <option value="PUT">PUT</option>
                          <option value="PATCH">PATCH</option>
                          <option value="DELETE">DELETE</option>
                        </select>
                        <input
                          type="text"
                          data-testid="inspector-backend-endpoint"
                          disabled={selectedNode.locked}
                          value={backendCfg.endpoint}
                          onChange={(e) =>
                            patchAction({}, { enabled: true, endpoint: e.target.value })
                          }
                          placeholder="/api/schedules 또는 http://localhost:4000/api/..."
                          className="flex-1 h-7 px-2 rounded bg-[#2C2C2C] border border-[#3E3E3E] text-[10px] font-mono text-white focus:outline-none focus:border-[#0D99FF]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-1">
                        <input
                          type="text"
                          disabled={selectedNode.locked}
                          value={backendCfg.handlerName ?? ""}
                          onChange={(e) =>
                            patchAction({}, { enabled: true, handlerName: e.target.value })
                          }
                          placeholder="핸들러명 (handleSave)"
                          className="h-7 px-2 rounded bg-[#2C2C2C] border border-[#3E3E3E] text-[10px] font-mono text-white focus:outline-none"
                        />
                        <select
                          disabled={selectedNode.locked}
                          value={backendCfg.responseTargetState ?? "toast"}
                          onChange={(e) =>
                            patchAction(
                              {},
                              {
                                enabled: true,
                                responseTargetState: e.target.value as BackendActionConfig["responseTargetState"]
                              }
                            )
                          }
                          className="h-7 px-1 rounded bg-[#2C2C2C] border border-[#3E3E3E] text-[10px] text-white"
                        >
                          <option value="toast">완료 토스트 표시</option>
                          <option value="createdItems">목록 항목에 추가</option>
                          <option value="navigateOnSuccess">성공 시 화면 유지/이동</option>
                          <option value="none">조용히 실행</option>
                        </select>
                      </div>

                      {backendCfg.method !== "GET" && backendCfg.method !== "DELETE" && (
                        <textarea
                          rows={2}
                          disabled={selectedNode.locked}
                          value={backendCfg.payloadTemplate ?? ""}
                          onChange={(e) =>
                            patchAction({}, { enabled: true, payloadTemplate: e.target.value })
                          }
                          placeholder='{"query": "{{searchQuery}}"}'
                          className="w-full p-1.5 rounded bg-[#2C2C2C] border border-[#3E3E3E] text-[10px] font-mono text-[#D4D4D8] resize-none focus:outline-none focus:border-[#0D99FF]"
                        />
                      )}

                      <button
                        type="button"
                        data-testid="inspector-test-api-btn"
                        onClick={() => testNodeBackendAction(selectedNode.id)}
                        className="w-full h-7 rounded bg-[#0D99FF]/20 hover:bg-[#0D99FF] border border-[#0D99FF]/50 text-[10px] font-semibold text-white flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>이 버튼 API 지금 호출 테스트</span>
                      </button>

                      {lastApiExecution && lastApiExecution.nodeId === selectedNode.id && (
                        <div
                          data-testid="inspector-api-result"
                          className="p-1.5 rounded bg-[#141416] border border-[#3E3E3E] text-[9px] font-mono text-[#D4D4D8] space-y-0.5"
                        >
                          <div className="text-[#6EE7B7] truncate">{lastApiExecution.summary}</div>
                          {lastApiExecution.responsePreview && (
                            <div className="text-[#9CA3AF] break-all line-clamp-2">
                              {lastApiExecution.responsePreview}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="text-[10px] text-[#9CA3AF]">완료 피드백 문구</div>
                    <input
                      type="text"
                      disabled={selectedNode.locked}
                      value={curBinding.feedbackText}
                      onChange={(e) => patchAction({ feedbackText: e.target.value })}
                      className="w-full h-7 px-2 rounded bg-[#1E1E1E] border border-[#3E3E3E] text-[10px] text-white focus:outline-none focus:border-[#0D99FF]"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* 2. 버튼 ↔ 페이지 플로우 그래프 연결 목록 (접힘 기본) */}
        <div className="px-3 py-2.5 space-y-2">
          <button
            type="button"
            onClick={() => setLinksExpanded(!linksExpanded)}
            className="w-full flex items-center justify-between cursor-pointer text-left"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#60A5FA]">
              {linksExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              <GitBranch className="w-3.5 h-3.5" />
              <span>연결된 화면 흐름</span>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1E1E1E] text-[#9CA3AF]">
              {relatedEdges.length}
            </span>
          </button>

          {linksExpanded && (
            <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-0.5">
              {relatedEdges.length === 0 ? (
                <div className="text-[11px] text-[#71717A] py-1">
                  연결된 페이지 이동 버튼이 없습니다.
                </div>
              ) : (
                relatedEdges.map((edge) => (
                  <button
                    key={edge.edgeId}
                    type="button"
                    onClick={() =>
                      focusWireframeNode(
                        edge.targetNodeId,
                        edge.targetPageId,
                        edge.transitionPreset
                      )
                    }
                    className="w-full p-2 rounded-lg bg-[#1E1E1E] hover:bg-[#383838] border border-[#3E3E3E] hover:border-[#0D99FF]/60 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-white truncate">
                        {edge.sourceNodeName}
                      </div>
                      <div className="text-[10px] font-mono text-[#9CA3AF] truncate">
                        → {edge.targetNodeName}
                        {edge.transitionPreset ? ` · ${edge.transitionPreset}` : ""}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#0D99FF] shrink-0" />
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* 3. 컴포넌트별 개별 AI 수정 요청 */}
        <div className="p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#C084FC]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>개별 컴포넌트 AI 수정 요청</span>
            </div>
            {selectedNode && (
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#A259FF]/20 text-[#E9D5FF] max-w-[125px] truncate">
                {selectedNode.textContent || selectedNode.name}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[#9CA3AF] flex items-center gap-1">
                <span>AI 맞춤 제안</span>
                {selectedNode && nodeSuggestions[selectedNode.id]?.engine && (
                  <span className="px-1 py-0.2 rounded bg-[#383838] text-[#C084FC] font-mono">
                    {nodeSuggestions[selectedNode.id].engine}
                  </span>
                )}
              </span>
              {selectedNode && (
                <button
                  type="button"
                  disabled={loadingSuggestionsFor === selectedNode.id}
                  onClick={() => requestNodeSuggestions(selectedNode.id, true)}
                  title="선택된 컴포넌트를 기준으로 AI 제안 문구 새로 생성"
                  className="text-[#C084FC] hover:text-white flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${
                      loadingSuggestionsFor === selectedNode.id ? "animate-spin" : ""
                    }`}
                  />
                  <span>AI 생성</span>
                </button>
              )}
            </div>

            {selectedNode && loadingSuggestionsFor === selectedNode.id && !nodeSuggestions[selectedNode.id] ? (
              <div className="text-[10px] text-[#A1A1AA] flex items-center gap-1.5 py-1">
                <Loader2 className="w-3 h-3 animate-spin text-[#A259FF]" />
                <span>AI가 이 컴포넌트 맞춤 제안을 작성하는 중...</span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1">
                {(selectedNode && nodeSuggestions[selectedNode.id]?.editSuggestions
                  ? nodeSuggestions[selectedNode.id].editSuggestions
                  : []
                ).map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setPromptInput(suggestion)}
                    className="px-2 py-1 rounded-full bg-[#383838] hover:bg-[#4B4B52] text-[10px] text-[#D4D4D8] cursor-pointer transition-colors text-left"
                  >
                    + {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmitPrompt} className="space-y-2">
            <textarea
              ref={textareaRef}
              rows={2}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder={
                selectedNode
                  ? `'${selectedNode.textContent || selectedNode.name}'(${selectedNode.type})에 대한 수정 요청 입력...`
                  : "수정하고 싶은 버튼/컴포넌트를 고르고 요청을 적어주세요."
              }
              className="w-full p-2 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] focus:border-[#A259FF] text-xs text-white placeholder-[#71717A] resize-none focus:outline-none"
            />
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={!promptInput.trim() || aiJobStatus.status === "running"}
                onClick={() => submitPromptWithMode(true)}
                className="flex-1 h-8 rounded-md bg-[#A259FF] hover:bg-[#9147F5] disabled:opacity-40 text-xs font-semibold text-white flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                {aiJobStatus.status === "running" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>AI 즉시 실행</span>
              </button>

              <button
                type="submit"
                disabled={!promptInput.trim()}
                title="대기열 등록 및 CLI AI 지시문 복사"
                className="h-8 px-2.5 rounded-md bg-[#383838] hover:bg-[#4B4B52] disabled:opacity-40 border border-[#3E3E3E] text-[11px] font-medium text-[#E4E4E7] flex items-center gap-1 cursor-pointer transition-colors shrink-0"
              >
                <Send className="w-3 h-3" />
                <span>큐 등록</span>
              </button>
            </div>
          </form>

          {nodePendingRequests.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="text-[10px] font-semibold text-[#E9D5FF]">
                선택 컴포넌트 대기 요청 ({nodePendingRequests.length})
              </div>
              {nodePendingRequests.map((req) => {
                const copyText = `FrameGate MCP로 수정해줘 — [${req.pageId} / ${req.targetNodeId ?? "전체"}] ${req.prompt}`;
                const isRunning = req.status === "running";
                return (
                  <div
                    key={req.id}
                    className="p-2 rounded-lg bg-[#A259FF]/15 border border-[#A259FF]/45 text-[11px] space-y-1"
                  >
                    <div className="text-[#F3E8FF] leading-snug">{req.prompt}</div>
                    <div className="flex items-center justify-between text-[10px] text-[#C084FC]">
                      <span className="font-mono truncate">
                        {req.targetNodeId ?? req.pageId}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isRunning}
                          onClick={() => runAiRequestNow(req.id)}
                          className="px-1.5 py-0.5 rounded bg-[#A259FF]/30 hover:bg-[#A259FF] text-white cursor-pointer inline-flex items-center gap-0.5"
                          title="이 요청 지금 AI로 실행"
                        >
                          {isRunning ? (
                            <Loader2 className="w-2.5 h-2.5 animate-spin" />
                          ) : (
                            <Play className="w-2.5 h-2.5 fill-current" />
                          )}
                          <span>{isRunning ? "실행 중" : "실행"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyPrompt(req.id, copyText)}
                          className="p-1 hover:text-white cursor-pointer"
                          title="지시문 복사"
                        >
                          {copiedId === req.id ? (
                            <Check className="w-3 h-3 text-[#10B981]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => resolveAiRequest(req.id)}
                          className="p-1 hover:text-[#F43F5E] cursor-pointer"
                          title="완료 처리"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {recentResolvedRequests.length > 0 && (
            <div className="space-y-1 pt-1">
              <div className="text-[10px] font-semibold text-[#71717A]">
                최근 처리 결과
              </div>
              {recentResolvedRequests.map((req) => (
                <div
                  key={req.id}
                  className={`p-1.5 rounded-md border text-[10px] ${
                    req.status === "failed"
                      ? "bg-[#F43F5E]/10 border-[#F43F5E]/30 text-[#FDA4AF]"
                      : "bg-[#10B981]/10 border-[#10B981]/30 text-[#6EE7B7]"
                  }`}
                >
                  <div className="truncate font-medium">{req.prompt}</div>
                  {req.resultSummary && (
                    <div className="truncate opacity-85">{req.resultSummary}</div>
                  )}
                </div>
              ))}
            </div>
          )}

          {otherPendingRequests.length > 0 && (
            <div className="space-y-1 pt-1">
              <div className="text-[10px] font-semibold text-[#9CA3AF]">
                다른 컴포넌트 요청 ({otherPendingRequests.length})
              </div>
              {otherPendingRequests.map((req) => (
                <div
                  key={req.id}
                  onClick={() => req.targetNodeId && setSelectedNodeId(req.targetNodeId)}
                  className="p-1.5 rounded-md bg-[#1E1E1E] hover:bg-[#383838] border border-[#3E3E3E] text-[10px] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[#C084FC] mr-1">
                      [{req.targetNodeId ?? req.pageId}]
                    </span>
                    <span className="text-[#D4D4D8] truncate">{req.prompt}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      resolveAiRequest(req.id);
                    }}
                    className="p-0.5 text-[#71717A] hover:text-[#F43F5E] shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 하단: 실시간 Figma Lint 8대 무결점 검수 카드 */}
      <div className="border-t border-[#3E3E3E] bg-[#242426] p-2.5 max-h-[160px] flex flex-col">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5">
            <ShieldCheck
              className={`w-3.5 h-3.5 ${
                lintReport?.passed ? "text-[#10B981]" : "text-[#F43F5E]"
              }`}
            />
            <span className="text-[11px] font-semibold text-white">
              Gatekeeper Lint
            </span>
          </div>
          {lintReport && (
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold ${
                lintReport.passed
                  ? "bg-[#10B981]/20 text-[#10B981]"
                  : "bg-[#F43F5E]/20 text-[#F43F5E]"
              }`}
            >
              {lintReport.passedRules}/{lintReport.totalRules} PASS
            </span>
          )}
        </div>

        <div className="overflow-y-auto space-y-1.5 pr-0.5">
          {lintReport?.passed ? (
            <div className="px-2 py-1.5 rounded-md bg-[#10B981]/10 border border-[#10B981]/30 text-[10px] text-[#6EE7B7] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#10B981]" />
              <span>8대 규칙 통과 · React Export 준비 완료</span>
            </div>
          ) : (
            (lintReport?.violations ?? []).map((v, idx) => (
              <div
                key={`${v.ruleId}-${idx}`}
                onClick={() => v.nodeId && setSelectedNodeId(v.nodeId)}
                className="p-2 rounded-lg bg-[#F43F5E]/10 border border-[#F43F5E]/30 text-[11px] space-y-1 cursor-pointer hover:bg-[#F43F5E]/15"
              >
                <div className="flex items-center gap-1 font-mono text-[10px] font-bold text-[#FB7185]">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{v.ruleId}</span>
                </div>
                <div className="text-[#FECDD3] leading-snug">{v.message}</div>
                <div className="text-[10px] text-[#FDA4AF]/80">
                  Tip: {v.fixHint}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}

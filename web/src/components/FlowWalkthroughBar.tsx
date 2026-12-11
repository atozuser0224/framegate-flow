import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Hand,
  Play,
  Route,
  Send,
  Server,
  Sparkles,
  Wand2,
  X
} from "lucide-react";
import { findNodeRootPageId, type FigmaNode } from "../../../shared/figma-schema";
import { useFigmaStore } from "../store/useFigmaStore";

function collectScreenReviewParts(
  nodes: Record<string, FigmaNode>,
  rootId: string
): FigmaNode[] {
  const result: FigmaNode[] = [];
  const root = nodes[rootId];
  if (!root) return result;

  const q = [...root.childrenIds];
  const seen = new Set<string>([rootId]);
  while (q.length > 0) {
    const id = q.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const n = nodes[id];
    if (!n || !n.visible) continue;
    const isKeyCard =
      n.type === "FRAME" &&
      n.parentId === rootId ||
      Boolean(n.stateVariants?.empty);
    if (n.type === "BUTTON" || n.type === "INPUT" || isKeyCard) {
      result.push(n);
    }
    q.push(...n.childrenIds);
  }
  return result.slice(0, 12);
}

export function FlowWalkthroughBar() {
  const doc = useFigmaStore((s) => s.doc);
  const flowWalkthroughOpen = useFigmaStore((s) => s.flowWalkthroughOpen);
  const flowInteractionMode = useFigmaStore((s) => s.flowInteractionMode);
  const flowStepTrail = useFigmaStore((s) => s.flowStepTrail);
  const protoActiveModalId = useFigmaStore((s) => s.protoActiveModalId);
  const protoFilterKeyword = useFigmaStore((s) => s.protoFilterKeyword);
  const lastApiExecution = useFigmaStore((s) => s.lastApiExecution);
  const selectedNodeId = useFigmaStore((s) => s.selectedNodeId);

  const toggleFlowWalkthrough = useFigmaStore((s) => s.toggleFlowWalkthrough);
  const setFlowInteractionMode = useFigmaStore((s) => s.setFlowInteractionMode);
  const jumpToFlowStep = useFigmaStore((s) => s.jumpToFlowStep);
  const clearProtoFilter = useFigmaStore((s) => s.clearProtoFilter);
  const setSelectedNodeId = useFigmaStore((s) => s.setSelectedNodeId);
  const openActionConfigForNode = useFigmaStore((s) => s.openActionConfigForNode);
  const harmonizeAroundNode = useFigmaStore((s) => s.harmonizeAroundNode);
  const submitAiRequest = useFigmaStore((s) => s.submitAiRequest);
  const executeNodeInteraction = useFigmaStore((s) => s.executeNodeInteraction);

  const [quickFixPrompt, setQuickFixPrompt] = useState("");

  const activeFocusRootId = useMemo(() => {
    if (!doc) return null;
    if (protoActiveModalId && doc.nodes[protoActiveModalId]) return protoActiveModalId;
    const page = doc.pages.find((p) => p.id === doc.activePageId) ?? doc.pages[0];
    return page?.rootNodeIds[0] ?? null;
  }, [doc, protoActiveModalId]);

  const parts = useMemo(() => {
    if (!doc || !activeFocusRootId) return [];
    return collectScreenReviewParts(doc.nodes, activeFocusRootId);
  }, [doc, activeFocusRootId]);

  if (!flowWalkthroughOpen || !doc) return null;

  const selectedNode = selectedNodeId ? doc.nodes[selectedNodeId] : undefined;
  const activePageId =
    (selectedNode ? findNodeRootPageId(doc, selectedNode.id) : null) ??
    doc.activePageId;

  const currentPartIdx = selectedNode
    ? parts.findIndex((p) => p.id === selectedNode.id)
    : -1;

  const stepPart = (delta: number) => {
    if (parts.length === 0) return;
    const nextIdx =
      currentPartIdx < 0
        ? delta > 0
          ? 0
          : parts.length - 1
        : (currentPartIdx + delta + parts.length) % parts.length;
    const target = parts[nextIdx];
    if (target) {
      setSelectedNodeId(target.id);
    }
  };

  const handleQuickFixSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickFixPrompt.trim();
    if (!trimmed) return;
    const targetId = selectedNode?.id ?? activeFocusRootId;
    submitAiRequest(targetId, activePageId, trimmed, true);
    setQuickFixPrompt("");
  };

  const apiBadge =
    selectedNode?.type === "BUTTON" &&
    (selectedNode.actionBinding?.behavior === "API_REQUEST" ||
      selectedNode.actionBinding?.backend?.enabled)
      ? `${selectedNode.actionBinding.backend?.method ?? "POST"} ${selectedNode.actionBinding.backend?.endpoint ?? ""}`
      : null;

  return (
    <div
      data-testid="flow-walkthrough-bar"
      className="absolute top-3 left-1/2 -translate-x-1/2 z-30 w-[min(780px,92%)] rounded-2xl bg-[#252529]/95 backdrop-blur-md border border-[#0D99FF]/50 shadow-2xl p-2.5 space-y-2 select-none"
    >
      {/* 1행: 흐름 경로 브레드크럼 + 모드 스위치 + 파트 순회 + 종료 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto">
          <span className="px-2 py-0.5 rounded-full bg-[#0D99FF]/20 border border-[#0D99FF]/50 text-[#60A5FA] text-[10px] font-semibold flex items-center gap-1 shrink-0">
            <Route className="w-3 h-3" />
            <span>흐름 따라가기</span>
          </span>

          {flowStepTrail.map((step, idx) => (
            <div key={step.id} className="flex items-center gap-1 shrink-0">
              {idx > 0 && <ChevronRight className="w-3 h-3 text-[#71717A]" />}
              <button
                type="button"
                onClick={() => jumpToFlowStep(idx)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-medium cursor-pointer border transition-colors ${
                  idx === flowStepTrail.length - 1
                    ? step.isModal
                      ? "bg-[#A259FF]/25 border-[#A259FF] text-[#F3E8FF]"
                      : "bg-[#383838] border-[#0D99FF] text-white"
                    : "bg-[#1E1E1E] border-[#3E3E3E] text-[#A1A1AA] hover:text-white"
                }`}
              >
                {step.label}
              </button>
            </div>
          ))}

          {protoFilterKeyword && (
            <button
              type="button"
              onClick={clearProtoFilter}
              className="px-2 py-0.5 rounded-full bg-[#10B981]/20 border border-[#10B981]/50 text-[#6EE7B7] text-[10px] cursor-pointer shrink-0"
            >
              필터: {protoFilterKeyword} ✕
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div className="flex items-center bg-[#1E1E1E] p-0.5 rounded-full border border-[#3E3E3E]">
            <button
              type="button"
              data-testid="walkthrough-mode-play"
              onClick={() => setFlowInteractionMode("play")}
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${
                flowInteractionMode === "play"
                  ? "bg-[#0D99FF] text-white"
                  : "text-[#9CA3AF] hover:text-white"
              }`}
            >
              <Play className="w-2.5 h-2.5 fill-current" />
              <span>버튼 실행</span>
            </button>
            <button
              type="button"
              data-testid="walkthrough-mode-inspect"
              onClick={() => setFlowInteractionMode("inspect")}
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${
                flowInteractionMode === "inspect"
                  ? "bg-[#A259FF] text-white"
                  : "text-[#9CA3AF] hover:text-white"
              }`}
            >
              <Hand className="w-2.5 h-2.5" />
              <span>파트 손보기</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => toggleFlowWalkthrough(false)}
            title="흐름 따라가기 종료"
            className="p-1 rounded-full text-[#9CA3AF] hover:text-white hover:bg-[#383838] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2행: 현재 화면 파트 하나하나 점검/수정 & 백엔드 테스트 */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#3E3E3E]/80">
        <div className="flex items-center gap-1 bg-[#1E1E1E] border border-[#3E3E3E] rounded-lg px-1.5 py-0.5 shrink-0">
          <button
            type="button"
            data-testid="walkthrough-prev-part"
            onClick={() => stepPart(-1)}
            title="이전 파트"
            className="p-0.5 text-[#A1A1AA] hover:text-white cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-mono text-[#E4E4E7] max-w-[145px] truncate">
            {selectedNode
              ? `${currentPartIdx >= 0 ? `${currentPartIdx + 1}/${parts.length} · ` : ""}${selectedNode.textContent || selectedNode.name}`
              : `파트 ${parts.length}개`}
          </span>
          <button
            type="button"
            data-testid="walkthrough-next-part"
            onClick={() => stepPart(1)}
            title="다음 파트"
            className="p-0.5 text-[#A1A1AA] hover:text-white cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {selectedNode && (
          <>
            {(selectedNode.type === "BUTTON" || selectedNode.type === "INPUT") && (
              <button
                type="button"
                data-testid="walkthrough-open-backend"
                onClick={() => openActionConfigForNode(selectedNode.id)}
                className="h-7 px-2 rounded-lg bg-[#0D99FF]/15 hover:bg-[#0D99FF]/30 border border-[#0D99FF]/45 text-[10px] font-semibold text-[#93C5FD] flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Server className="w-3 h-3" />
                <span>{apiBadge ? `API (${apiBadge})` : "버튼 기능 · 백엔드"}</span>
              </button>
            )}

            {selectedNode.type === "BUTTON" && selectedNode.actionBinding && (
              <button
                type="button"
                data-testid="walkthrough-run-btn"
                onClick={() => executeNodeInteraction(selectedNode.id)}
                className="h-7 px-2 rounded-lg bg-[#10B981]/15 hover:bg-[#10B981]/30 border border-[#10B981]/45 text-[10px] font-semibold text-[#6EE7B7] flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Play className="w-2.5 h-2.5 fill-current" />
                <span>실행</span>
              </button>
            )}

            {!selectedNode.locked && selectedNode.parentId !== null && (
              <button
                type="button"
                onClick={() => harmonizeAroundNode(selectedNode.id)}
                className="h-7 px-2 rounded-lg bg-[#383838] hover:bg-[#444444] border border-[#3E3E3E] text-[10px] text-[#E4E4E7] flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Wand2 className="w-3 h-3 text-[#10B981]" />
                <span>정돈</span>
              </button>
            )}
          </>
        )}

        <form onSubmit={handleQuickFixSubmit} className="flex-1 min-w-[200px] flex items-center gap-1">
          <input
            type="text"
            value={quickFixPrompt}
            onChange={(e) => setQuickFixPrompt(e.target.value)}
            placeholder={
              selectedNode
                ? `'${selectedNode.textContent || selectedNode.name}' 마음에 안 드는 점 바로 입력 (예: POST /api/save 연결)...`
                : "이 화면에서 손볼 내용 입력..."
            }
            className="flex-1 h-7 px-2.5 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] focus:border-[#A259FF] text-[11px] text-white placeholder-[#71717A] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!quickFixPrompt.trim()}
            className="h-7 px-2.5 rounded-lg bg-[#A259FF] hover:bg-[#9147F5] disabled:opacity-40 text-[10px] font-semibold text-white flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Sparkles className="w-3 h-3" />
            <span>손보기</span>
            <Send className="w-2.5 h-2.5" />
          </button>
        </form>
      </div>

      {lastApiExecution && (
        <div
          data-testid="walkthrough-api-status"
          className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono flex items-center justify-between gap-2 ${
            lastApiExecution.status === "ok"
              ? "bg-[#10B981]/10 border-[#10B981]/40 text-[#6EE7B7]"
              : lastApiExecution.status === "error"
                ? "bg-[#F43F5E]/10 border-[#F43F5E]/40 text-[#FDA4AF]"
                : "bg-[#0D99FF]/10 border-[#0D99FF]/35 text-[#93C5FD]"
          }`}
        >
          <span className="truncate">{lastApiExecution.summary}</span>
          {lastApiExecution.responsePreview && (
            <span className="text-[10px] opacity-85 truncate max-w-[260px]">
              {lastApiExecution.responsePreview}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

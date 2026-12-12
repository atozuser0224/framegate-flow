import { useRef, useState } from "react";
import {
  ArrowRight,
  GitBranch,
  Layers,
  Loader2,
  MessageSquare,
  Plus,
  Trash2,
  X
} from "lucide-react";
import type {
  FlowchartLayoutKind,
  FlowchartNodeSpec,
  FlowchartSpec
} from "../../../shared/figma-schema";
import { useFigmaStore } from "../store/useFigmaStore";

const LAYOUT_KIND_LABELS: Array<{ id: FlowchartLayoutKind; label: string }> = [
  { id: "chat_onboarding", label: "기획 채팅·온보딩" },
  { id: "workspace_editor", label: "에디터 워크스페이스" },
  { id: "gallery_compare", label: "시안 비교 갤러리" },
  { id: "audit_checklist", label: "검수·진단 체크리스트" },
  { id: "mobile_relay", label: "모바일 릴레이 연동" },
  { id: "ledger_split", label: "분할 내역·장부" }
];

const CARD_W = 328;
const CARD_H = 395;

function gridPosForIndex(idx: number): { x: number; y: number } {
  return {
    x: 56 + (idx % 3) * 390,
    y: 48 + Math.floor(idx / 3) * 450
  };
}

function getNodePos(node: FlowchartNodeSpec, idx: number): { x: number; y: number } {
  if (
    node.position &&
    Number.isFinite(node.position.x) &&
    Number.isFinite(node.position.y)
  ) {
    return node.position;
  }
  return gridPosForIndex(idx);
}

export function FlowchartCanvasView() {
  const doc = useFigmaStore((s) => s.doc);
  const chatProgress = useFigmaStore((s) => s.chatProgress);
  const chatDrawerOpen = useFigmaStore((s) => s.chatDrawerOpen);
  const toggleChatDrawerOpen = useFigmaStore((s) => s.toggleChatDrawerOpen);
  const updateFlowchart = useFigmaStore((s) => s.updateFlowchart);
  const buildWireframeFromFlowchart = useFigmaStore(
    (s) => s.buildWireframeFromFlowchart
  );

  const flowchart = doc?.flowchart;
  const [featureDrafts, setFeatureDrafts] = useState<Record<string, string>>({});
  const dragRef = useRef<{
    nodeId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [dragPreview, setDragPreview] = useState<{
    nodeId: string;
    x: number;
    y: number;
  } | null>(null);

  if (!flowchart) {
    return null;
  }

  const nodes = flowchart.nodes;
  const isBuilding = chatProgress.status === "generating";

  const commitFlowchart = (nextNodes: FlowchartNodeSpec[], nextSummary?: string) => {
    const next: FlowchartSpec = {
      ...flowchart,
      summary: nextSummary ?? flowchart.summary,
      nodes: nextNodes,
      updatedAt: new Date().toISOString()
    };
    updateFlowchart(next);
  };

  const handleAddNode = () => {
    const idx = nodes.length;
    const newId = `flow_node_${Date.now().toString(36)}`;
    const prevLast = nodes[nodes.length - 1];
    const nextNodes = nodes.map((n, nIdx) =>
      nIdx === nodes.length - 1 && !n.nextIds.includes(newId)
        ? { ...n, nextIds: [...n.nextIds, newId] }
        : n
    );
    nextNodes.push({
      id: newId,
      pageName: `${idx + 1}. 새 화면`,
      roleSummary: "핵심 기능과 사용자 액션을 정의하세요",
      layoutKind: "workspace_editor",
      features: ["핵심 데이터 목록", "상세 필터·검색"],
      modalTitle: "항목 추가 모달",
      nextIds: prevLast ? [nodes[0].id] : [],
      entryPoint: nodes.length === 0,
      position: gridPosForIndex(idx)
    });
    commitFlowchart(nextNodes, `새 화면 노드를 추가했습니다 (총 ${nextNodes.length}개 화면).`);
  };

  const handleAutoArrange = () => {
    const arranged = nodes.map((n, idx) => ({
      ...n,
      position: gridPosForIndex(idx)
    }));
    commitFlowchart(arranged, "흐름도 카드 배치를 격자로 정돈했습니다.");
  };

  const handleDeleteNode = (nodeId: string) => {
    if (nodes.length <= 1) return;
    const remaining = nodes
      .filter((n) => n.id !== nodeId)
      .map((n, idx) => ({
        ...n,
        pageName: `${idx + 1}. ${n.pageName.replace(/^\d+\.\s*/, "")}`,
        entryPoint: idx === 0,
        nextIds: n.nextIds.filter((tid) => tid !== nodeId),
        position: gridPosForIndex(idx)
      }));
    commitFlowchart(remaining, `화면 노드를 흐름도에서 제거했습니다 (남은 화면 ${remaining.length}개).`);
  };

  const patchNode = (nodeId: string, patch: Partial<FlowchartNodeSpec>) => {
    const nextNodes = nodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n));
    commitFlowchart(nextNodes);
  };

  const addFeatureToNode = (nodeId: string) => {
    const text = (featureDrafts[nodeId] ?? "").trim();
    if (!text) return;
    const target = nodes.find((n) => n.id === nodeId);
    if (!target) return;
    patchNode(nodeId, { features: [...target.features, text].slice(0, 6) });
    setFeatureDrafts((prev) => ({ ...prev, [nodeId]: "" }));
  };

  const removeFeatureFromNode = (nodeId: string, featIdx: number) => {
    const target = nodes.find((n) => n.id === nodeId);
    if (!target) return;
    patchNode(nodeId, {
      features: target.features.filter((_, i) => i !== featIdx)
    });
  };

  const addEdge = (sourceId: string, targetId: string) => {
    if (!targetId || sourceId === targetId) return;
    const source = nodes.find((n) => n.id === sourceId);
    if (!source || source.nextIds.includes(targetId)) return;
    patchNode(sourceId, { nextIds: [...source.nextIds, targetId] });
  };

  const removeEdge = (sourceId: string, targetId: string) => {
    const source = nodes.find((n) => n.id === sourceId);
    if (!source) return;
    patchNode(sourceId, {
      nextIds: source.nextIds.filter((id) => id !== targetId)
    });
  };

  const totalEdges = nodes.reduce((acc, n) => acc + n.nextIds.length, 0);

  const resolvedPositions = new Map<string, { x: number; y: number }>();
  let maxRight = 1200;
  let maxBottom = 720;
  nodes.forEach((n, idx) => {
    const pos =
      dragPreview && dragPreview.nodeId === n.id
        ? { x: dragPreview.x, y: dragPreview.y }
        : getNodePos(n, idx);
    resolvedPositions.set(n.id, pos);
    maxRight = Math.max(maxRight, pos.x + CARD_W + 120);
    maxBottom = Math.max(maxBottom, pos.y + CARD_H + 140);
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    setDragPreview({
      nodeId: d.nodeId,
      x: Math.max(24, Math.round(d.origX + (e.clientX - d.startX))),
      y: Math.max(24, Math.round(d.origY + (e.clientY - d.startY)))
    });
  };

  const handleMouseUp = () => {
    const d = dragRef.current;
    if (!d) return;
    const finalPos = dragPreview && dragPreview.nodeId === d.nodeId ? dragPreview : null;
    dragRef.current = null;
    setDragPreview(null);
    if (finalPos) {
      patchNode(d.nodeId, { position: { x: finalPos.x, y: finalPos.y } });
    }
  };

  return (
    <div
      data-testid="flowchart-canvas-view"
      className="flex-1 flex flex-col min-h-0 bg-[#18181B] relative overflow-hidden select-none"
    >
      {/* 상단 흐름도 편집 컨트롤 바 */}
      <div className="shrink-0 px-4 py-2.5 bg-[#232327] border-b border-[#3E3E3E] flex flex-wrap items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2.5 py-1 rounded-md bg-[#A259FF]/20 border border-[#A259FF]/50 text-[11px] font-semibold text-[#E9D5FF] shrink-0">
            ① 흐름도 편집 단계
          </span>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">
              {flowchart.projectName} · 화면 {nodes.length}개 · 연결 {totalEdges}개
            </div>
            <div className="text-[11px] text-[#9CA3AF] truncate">
              화면을 직접 추가·삭제·연결하거나 하단 AI 채팅으로 수정한 뒤 와이어프레임을 짜세요.
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="flowchart-add-node-btn"
            onClick={handleAddNode}
            className="h-8 px-3 rounded-lg bg-[#2C2C32] hover:bg-[#383842] border border-[#3E3E3E] text-xs font-medium text-[#E4E4E7] flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>화면 노드 추가</span>
          </button>

          <button
            type="button"
            onClick={handleAutoArrange}
            className="h-8 px-2.5 rounded-lg bg-[#2C2C32] hover:bg-[#383842] border border-[#3E3E3E] text-xs font-medium text-[#D4D4D8] flex items-center gap-1 cursor-pointer"
          >
            <GitBranch className="w-3.5 h-3.5 text-[#10B981]" />
            <span>정렬</span>
          </button>

          <button
            type="button"
            onClick={toggleChatDrawerOpen}
            className={`h-8 px-2.5 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer ${
              chatDrawerOpen
                ? "bg-[#A259FF]/25 border-[#A259FF] text-white"
                : "bg-[#2C2C32] hover:bg-[#383842] border-[#3E3E3E] text-[#E4E4E7]"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#C084FC]" />
            <span>AI 흐름 수정</span>
          </button>

          <button
            type="button"
            data-testid="build-wireframe-from-flowchart-btn"
            disabled={isBuilding || nodes.length === 0}
            onClick={buildWireframeFromFlowchart}
            className="h-8 px-3.5 rounded-lg bg-[#0D99FF] hover:bg-[#0B85DF] disabled:opacity-50 text-xs font-semibold text-white flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            {isBuilding ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Layers className="w-3.5 h-3.5" />
            )}
            <span>이 흐름도로 와이어프레임 짜기</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 무한 스크롤 가능한 인터랙티브 흐름도 보드 */}
      <div
        className="flex-1 overflow-auto figma-dot-grid relative"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div
          className="relative"
          style={{ width: maxRight, height: maxBottom, minWidth: "100%", minHeight: "100%" }}
        >
          {/* SVG 연결 화살표 레이어 */}
          <svg
            className="absolute inset-0 pointer-events-none"
            width={maxRight}
            height={maxBottom}
          >
            <defs>
              <marker
                id="flowchart-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
              </marker>
            </defs>
            {nodes.flatMap((src) => {
              const sPos = resolvedPositions.get(src.id);
              if (!sPos) return [];
              return src.nextIds.map((tid) => {
                const tPos = resolvedPositions.get(tid);
                if (!tPos) return null;
                const x1 = sPos.x + CARD_W;
                const y1 = sPos.y + 84;
                const x2 = tPos.x;
                const y2 = tPos.y + 84;
                const dx = Math.max(70, Math.abs(x2 - x1) * 0.45);
                const d =
                  x2 >= x1 - 40
                    ? `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
                    : `M ${sPos.x + CARD_W / 2} ${sPos.y + CARD_H} C ${sPos.x + CARD_W / 2} ${
                        sPos.y + CARD_H + 90
                      }, ${tPos.x + CARD_W / 2} ${tPos.y - 70}, ${tPos.x + CARD_W / 2} ${tPos.y}`;
                return (
                  <path
                    key={`${src.id}->${tid}`}
                    d={d}
                    fill="none"
                    stroke="#38BDF8"
                    strokeOpacity={0.7}
                    strokeWidth={2}
                    strokeDasharray={x2 < x1 - 40 ? "5 4" : undefined}
                    markerEnd="url(#flowchart-arrow)"
                  />
                );
              });
            })}
          </svg>

          {/* 화면 노드 카드들 */}
          {nodes.map((node, idx) => {
            const pos = resolvedPositions.get(node.id) ?? { x: 64, y: 56 };
            const availableTargets = nodes.filter(
              (cand) => cand.id !== node.id && !node.nextIds.includes(cand.id)
            );
            return (
              <div
                key={node.id}
                data-testid={`flowchart-node-${node.id}`}
                style={{ left: pos.x, top: pos.y, width: CARD_W }}
                className="absolute rounded-xl bg-[#25252B] border border-[#3E3E48] hover:border-[#0D99FF]/70 shadow-2xl flex flex-col overflow-hidden"
              >
                {/* 카드 드래그 핸들 + 제목 + 삭제 */}
                <div
                  onMouseDown={(e) => {
                    const tag = (e.target as HTMLElement).tagName.toLowerCase();
                    if (tag === "input" || tag === "button") return;
                    dragRef.current = {
                      nodeId: node.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: pos.x,
                      origY: pos.y
                    };
                  }}
                  className="px-3 py-2 bg-[#2C2C34] border-b border-[#3E3E48] flex items-center gap-2 cursor-grab active:cursor-grabbing"
                >
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                      node.entryPoint || idx === 0
                        ? "bg-[#10B981]/20 text-[#6EE7B7] border border-[#10B981]/40"
                        : "bg-[#383842] text-[#D4D4D8]"
                    }`}
                  >
                    {node.entryPoint || idx === 0 ? "시작" : `#${idx + 1}`}
                  </span>

                  <input
                    type="text"
                    aria-label="화면 이름"
                    value={node.pageName}
                    onChange={(e) => patchNode(node.id, { pageName: e.target.value })}
                    className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-white focus:outline-none focus:bg-[#1E1E24] px-1.5 py-0.5 rounded"
                  />

                  <button
                    type="button"
                    data-testid={`flowchart-remove-${node.id}`}
                    disabled={nodes.length <= 1}
                    onClick={() => handleDeleteNode(node.id)}
                    title="흐름도에서 이 화면 제거"
                    className="p-1 rounded text-[#9CA3AF] hover:text-[#FB7185] hover:bg-[#F43F5E]/15 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 카드 본문 */}
                <div className="p-3 space-y-2.5 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-[#9CA3AF] shrink-0">화면 유형</span>
                    <select
                      value={node.layoutKind}
                      onChange={(e) =>
                        patchNode(node.id, {
                          layoutKind: e.target.value as FlowchartLayoutKind
                        })
                      }
                      className="flex-1 h-6 px-1.5 rounded bg-[#1B1B20] border border-[#3E3E48] text-[11px] text-[#E4E4E7] focus:outline-none cursor-pointer"
                    >
                      {LAYOUT_KIND_LABELS.map((opt) => (
                        <option key={opt.id} value={opt.id} className="bg-[#25252B]">
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    type="text"
                    aria-label="화면 역할"
                    value={node.roleSummary}
                    onChange={(e) => patchNode(node.id, { roleSummary: e.target.value })}
                    placeholder="이 화면의 핵심 역할 1줄 설명"
                    className="w-full h-7 px-2 rounded bg-[#1B1B20] border border-[#3E3E48] focus:border-[#0D99FF] text-[11px] text-[#E4E4E7] focus:outline-none"
                  />

                  {/* 포함 기능 태그 */}
                  <div className="space-y-1">
                    <div className="text-[10px] text-[#9CA3AF]">포함 기능 · 블록</div>
                    <div className="flex flex-wrap gap-1">
                      {node.features.map((feat, fIdx) => (
                        <span
                          key={`${feat}-${fIdx}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1B1B20] border border-[#3E3E48] text-[10px] text-[#D4D4D8]"
                        >
                          <span className="truncate max-w-[180px]">{feat}</span>
                          <button
                            type="button"
                            onClick={() => removeFeatureFromNode(node.id, fIdx)}
                            className="text-[#71717A] hover:text-[#FB7185] cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-1 pt-0.5">
                      <input
                        type="text"
                        value={featureDrafts[node.id] ?? ""}
                        onChange={(e) =>
                          setFeatureDrafts((prev) => ({
                            ...prev,
                            [node.id]: e.target.value
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addFeatureToNode(node.id);
                          }
                        }}
                        placeholder="+ 기능 추가 후 Enter"
                        className="flex-1 h-6 px-2 rounded bg-[#1B1B20] border border-[#34343E] text-[10px] text-white placeholder-[#71717A] focus:outline-none focus:border-[#0D99FF]"
                      />
                      <button
                        type="button"
                        onClick={() => addFeatureToNode(node.id)}
                        className="h-6 px-2 rounded bg-[#383842] hover:bg-[#4B4B57] text-[10px] text-white cursor-pointer"
                      >
                        추가
                      </button>
                    </div>
                  </div>

                  {/* 연결 모달 */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-[#9CA3AF] shrink-0">모달</span>
                    <input
                      type="text"
                      value={node.modalTitle ?? ""}
                      onChange={(e) =>
                        patchNode(node.id, {
                          modalTitle: e.target.value.trim() ? e.target.value : undefined
                        })
                      }
                      placeholder="전용 모달 이름 (없으면 비움)"
                      className="flex-1 h-6 px-2 rounded bg-[#1B1B20] border border-[#34343E] text-[10px] text-[#D4D4D8] placeholder-[#6B7280] focus:outline-none focus:border-[#0D99FF]"
                    />
                  </div>

                  {/* 다음 이동 흐름 연결선 편집 */}
                  <div className="pt-1.5 border-t border-[#34343E] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-[#38BDF8] font-medium">
                        다음 이동 흐름
                      </span>
                      {availableTargets.length > 0 && (
                        <select
                          value=""
                          onChange={(e) => addEdge(node.id, e.target.value)}
                          className="h-5 px-1.5 rounded bg-[#1B1B20] border border-[#38BDF8]/40 text-[10px] text-[#BAE6FD] cursor-pointer"
                        >
                          <option value="">+ 연결 추가</option>
                          {availableTargets.map((t) => (
                            <option key={t.id} value={t.id} className="bg-[#25252B]">
                              → {t.pageName}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {node.nextIds.length === 0 ? (
                        <span className="text-[10px] text-[#71717A]">연결된 다음 화면 없음</span>
                      ) : (
                        node.nextIds.map((tid) => {
                          const target = nodes.find((cand) => cand.id === tid);
                          if (!target) return null;
                          return (
                            <span
                              key={tid}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0D99FF]/15 border border-[#0D99FF]/40 text-[10px] text-[#BAE6FD]"
                            >
                              <span>→ {target.pageName.replace(/^\d+\.\s*/, "")}</span>
                              <button
                                type="button"
                                onClick={() => removeEdge(node.id, tid)}
                                className="hover:text-[#FB7185] cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

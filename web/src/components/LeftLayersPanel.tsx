import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  LayoutTemplate,
  Lock,
  MessageSquarePlus,
  SquareMousePointer,
  Tag,
  TextCursorInput,
  Type,
  Unlock,
  Zap
} from "lucide-react";
import {
  extractFlowEdges,
  type FigmaNode,
  type NodeType
} from "../../../shared/figma-schema";
import { useFigmaStore } from "../store/useFigmaStore";

function NodeIcon({ type }: { type: NodeType }) {
  switch (type) {
    case "BUTTON":
      return <Zap className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />;
    case "MODAL":
      return <SquareMousePointer className="w-3.5 h-3.5 text-[#A259FF] shrink-0" />;
    case "INPUT":
      return <TextCursorInput className="w-3.5 h-3.5 text-[#34D399] shrink-0" />;
    case "TEXT":
      return <Type className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />;
    case "BADGE":
      return <Tag className="w-3.5 h-3.5 text-[#C084FC] shrink-0" />;
    case "FRAME":
    default:
      return <LayoutTemplate className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />;
  }
}

function collectTreeWithDepth(
  nodes: Record<string, FigmaNode>,
  rootIds: string[]
): Array<{ node: FigmaNode; depth: number }> {
  const result: Array<{ node: FigmaNode; depth: number }> = [];
  const seen = new Set<string>();

  const walk = (id: string, depth: number) => {
    if (seen.has(id)) return;
    seen.add(id);
    const node = nodes[id];
    if (!node) return;
    result.push({ node, depth });
    for (const cid of node.childrenIds) {
      walk(cid, depth + 1);
    }
  };

  for (const rid of rootIds) {
    walk(rid, 0);
  }
  return result;
}

export function LeftLayersPanel() {
  const doc = useFigmaStore((s) => s.doc);
  const layersOpen = useFigmaStore((s) => s.layersOpen);
  const selectedNodeId = useFigmaStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useFigmaStore((s) => s.setSelectedNodeId);
  const focusWireframeNode = useFigmaStore((s) => s.focusWireframeNode);
  const toggleNodeLock = useFigmaStore((s) => s.toggleNodeLock);
  const tagNodeInChat = useFigmaStore((s) => s.tagNodeInChat);
  const treeExpanded = useFigmaStore((s) => s.layersTreeExpanded);
  const setTreeExpanded = useFigmaStore((s) => s.setLayersTreeExpanded);

  if (!layersOpen) return null;

  const flowEdges = doc ? extractFlowEdges(doc) : [];
  const activePage =
    doc?.pages.find((p) => p.id === doc.activePageId) ?? doc?.pages[0];

  const treeNodes =
    doc && activePage
      ? collectTreeWithDepth(doc.nodes, activePage.rootNodeIds)
      : [];

  const pendingByNode = new Map<string, number>();
  for (const req of doc?.aiRequests ?? []) {
    if (req.status === "pending" && req.targetNodeId) {
      pendingByNode.set(
        req.targetNodeId,
        (pendingByNode.get(req.targetNodeId) ?? 0) + 1
      );
    }
  }

  return (
    <aside className="w-[228px] shrink-0 bg-[#2C2C2C] border-r border-[#3E3E3E] flex flex-col select-none">
      {/* 상단: 와이어프레임 페이지 그래프 목록 */}
      <div className="p-3 border-b border-[#3E3E3E]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
            Wireframes
          </span>
          <span className="text-[10px] text-[#71717A]">
            {doc?.pages.length ?? 0} screens
          </span>
        </div>

        <div className="space-y-1.5">
          {(doc?.pages ?? []).map((page) => {
            const active = page.id === activePage?.id;
            const outCount = flowEdges.filter(
              (e) => e.sourcePageId === page.id
            ).length;
            const inCount = flowEdges.filter(
              (e) => e.targetPageId === page.id && e.sourcePageId !== page.id
            ).length;
            const primaryRootId = page.rootNodeIds[0];

            return (
              <button
                key={page.id}
                type="button"
                onClick={() => {
                  if (primaryRootId) {
                    focusWireframeNode(primaryRootId, page.id);
                  }
                }}
                className={`w-full px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 text-left cursor-pointer transition-colors border ${
                  active
                    ? "bg-[#0D99FF]/15 border-[#0D99FF]/60 text-white font-semibold"
                    : "bg-[#232325] border-[#3E3E3E] text-[#D4D4D8] hover:border-[#52525B]"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <LayoutTemplate
                    className={`w-3.5 h-3.5 shrink-0 ${
                      active ? "text-[#0D99FF]" : "text-[#9CA3AF]"
                    }`}
                  />
                  <span className="truncate">{page.name}</span>
                </div>
                <span className="text-[10px] font-mono text-[#9CA3AF] shrink-0">
                  {inCount}↗{outCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 하단: 컴포넌트 트리 (기본 접힘으로 화면 단순화) */}
      <div className="flex-1 flex flex-col min-h-0">
        <button
          type="button"
          onClick={() => setTreeExpanded(!treeExpanded)}
          className="px-3 py-2.5 flex items-center justify-between border-b border-[#3E3E3E]/60 hover:bg-[#383838]/40 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-[#9CA3AF] flex items-center gap-1">
            {treeExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
            <span>컴포넌트 트리</span>
          </span>
          <span className="text-[10px] text-[#71717A]">
            {treeNodes.length}
          </span>
        </button>

        {treeExpanded && (
          <div className="flex-1 overflow-y-auto py-2 px-1.5 space-y-0.5">
          {treeNodes.map(({ node, depth }) => {
            const isSelected = selectedNodeId === node.id;
            const edge = flowEdges.find((e) => e.sourceNodeId === node.id);
            const reqCount = pendingByNode.get(node.id) ?? 0;

            return (
              <div
                key={node.id}
                onClick={() => setSelectedNodeId(node.id)}
                style={{ paddingLeft: `${8 + Math.min(4, depth) * 10}px` }}
                className={`group pr-1.5 py-1 flex items-center justify-between gap-1 text-xs cursor-pointer rounded-md border transition-colors ${
                  isSelected
                    ? "bg-[#0D99FF]/20 border-[#0D99FF]/50 text-white"
                    : "border-transparent text-[#D4D4D8] hover:bg-[#383838]"
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <NodeIcon type={node.type} />
                  <span className="truncate font-medium">
                    {node.textContent || node.placeholder || node.name}
                  </span>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  {reqCount > 0 && (
                    <span
                      title={`대기 중인 AI 수정요청 ${reqCount}건`}
                      className="px-1 py-0.5 rounded bg-[#A259FF]/30 text-[#E9D5FF] text-[9px] font-mono"
                    >
                      💬{reqCount}
                    </span>
                  )}

                  <button
                    type="button"
                    title="옆 채팅창에 @태그로 추가해 수정 요청"
                    onClick={(e) => {
                      e.stopPropagation();
                      tagNodeInChat(node.id);
                    }}
                    className="p-1 rounded text-[#C084FC] opacity-0 group-hover:opacity-100 hover:bg-[#A259FF]/20 cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3 h-3" />
                  </button>

                  {edge && (
                    <button
                      type="button"
                      title={`${edge.targetNodeName} 화면으로 이동`}
                      onClick={(e) => {
                        e.stopPropagation();
                        focusWireframeNode(
                          edge.targetNodeId,
                          edge.targetPageId,
                          edge.transitionPreset
                        );
                      }}
                      className="p-1 rounded text-[#60A5FA] hover:bg-[#0D99FF]/20 cursor-pointer"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}

                  <button
                    type="button"
                    title={node.locked ? "잠금 해제 (AI 수정 허용)" : "잠금 (AI 수정 차단)"}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleNodeLock(node.id);
                    }}
                    className={`p-1 rounded transition-opacity cursor-pointer ${
                      node.locked
                        ? "text-[#F59E0B] opacity-100"
                        : "text-[#71717A] opacity-0 group-hover:opacity-100 hover:text-white"
                    }`}
                  >
                    {node.locked ? (
                      <Lock className="w-3 h-3" />
                    ) : (
                      <Unlock className="w-3 h-3" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
          </div>
        )}
      </div>
    </aside>
  );
}

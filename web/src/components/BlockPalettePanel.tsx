import { useState } from "react";
import {
  GripVertical,
  LayoutGrid,
  Plus,
  Puzzle,
  Search,
  X
} from "lucide-react";
import {
  BLOCK_CATEGORY_META,
  DESIGN_BLOCK_CATALOG,
  type BlockCategory,
  type BlockPresetId
} from "../../../shared/design-blocks";
import { useFigmaStore } from "../store/useFigmaStore";

const CATEGORY_ORDER: BlockCategory[] = [
  "layout",
  "data",
  "interactive",
  "container"
];

export function BlockPalettePanel() {
  const blocksOpen = useFigmaStore((s) => s.blocksOpen);
  const toggleBlocksOpen = useFigmaStore((s) => s.toggleBlocksOpen);
  const selectedNodeId = useFigmaStore((s) => s.selectedNodeId);
  const doc = useFigmaStore((s) => s.doc);
  const setDraggingBlockId = useFigmaStore((s) => s.setDraggingBlockId);
  const setDropTargetNodeId = useFigmaStore((s) => s.setDropTargetNodeId);
  const insertDesignBlock = useFigmaStore((s) => s.insertDesignBlock);
  const blockInstructionDraft = useFigmaStore((s) => s.blockInstructionDraft);
  const setBlockInstructionDraft = useFigmaStore((s) => s.setBlockInstructionDraft);

  const [filterText, setFilterText] = useState("");
  const [activeCat, setActiveCat] = useState<BlockCategory | "all">("all");

  if (!blocksOpen) return null;

  const q = filterText.trim().toLowerCase();
  const filteredBlocks = DESIGN_BLOCK_CATALOG.filter((b) => {
    if (activeCat !== "all" && b.category !== activeCat) return false;
    if (!q) return true;
    return (
      b.label.toLowerCase().includes(q) ||
      b.description.toLowerCase().includes(q) ||
      b.categoryLabel.toLowerCase().includes(q)
    );
  });

  const handleQuickAdd = (blockId: BlockPresetId) => {
    insertDesignBlock(blockId, selectedNodeId, doc?.activePageId);
  };

  return (
    <aside className="w-[244px] shrink-0 bg-[#252528] border-r border-[#3E3E3E] flex flex-col overflow-hidden select-none">
      <div className="px-3 py-2.5 border-b border-[#3E3E3E] flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Puzzle className="w-4 h-4 text-[#10B981]" />
          <span className="text-xs font-bold text-white">디자인 조립 블록</span>
        </div>
        <button
          type="button"
          onClick={toggleBlocksOpen}
          title="블록 팔레트 닫기"
          className="p-1 rounded text-[#9CA3AF] hover:text-white hover:bg-[#383838] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 검색 + 블록 역할 설명(옵션) + 카테고리 필터 탭 */}
      <div className="p-2.5 border-b border-[#3E3E3E] space-y-2 bg-[#2C2C2C]">
        <div className="space-y-1">
          <div className="text-[10px] font-semibold text-[#6EE7B7] flex items-center justify-between">
            <span>붙이면서 불어넣을 기능·설명</span>
            <span className="text-[9px] text-[#71717A] font-normal">선택 입력</span>
          </div>
          <textarea
            rows={2}
            data-testid="block-instruction-draft"
            value={blockInstructionDraft}
            onChange={(e) => setBlockInstructionDraft(e.target.value)}
            placeholder="예: 초대 메일 발송 버튼 POST /api/invite (비워두면 붙인 뒤 입력창이 열려요)"
            className="w-full p-1.5 rounded-md bg-[#1E1E1E] border border-[#3E3E3E] focus:border-[#10B981] text-[10px] text-white placeholder-[#71717A] resize-none focus:outline-none leading-snug"
          />
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="블록 검색 (버튼, 카드, 입력)..."
            className="w-full h-7 pl-7 pr-2 rounded-md bg-[#1E1E1E] border border-[#3E3E3E] focus:border-[#10B981] text-[11px] text-white placeholder-[#71717A] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setActiveCat("all")}
            className={`px-2 py-0.5 rounded-full text-[10px] font-medium cursor-pointer border ${
              activeCat === "all"
                ? "bg-[#383838] border-[#71717A] text-white"
                : "bg-[#1E1E1E] border-[#3E3E3E] text-[#9CA3AF] hover:text-white"
            }`}
          >
            전체
          </button>
          {CATEGORY_ORDER.map((cat) => {
            const meta = BLOCK_CATEGORY_META[cat];
            const active = activeCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className="px-2 py-0.5 rounded-full text-[10px] font-medium cursor-pointer border flex items-center gap-1"
                style={{
                  backgroundColor: active ? `${meta.color}28` : "#1E1E1E",
                  borderColor: active ? meta.color : "#3E3E3E",
                  color: active ? "#FFFFFF" : "#A1A1AA"
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: meta.color }}
                />
                <span>{meta.label.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 스크래치 스타일 드래그 블록 리스트 */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2 bg-[#1E1E1E]">
        <div className="text-[10px] text-[#9CA3AF] flex items-center gap-1 px-0.5 pb-0.5">
          <LayoutGrid className="w-3 h-3 text-[#10B981]" />
          <span>캔버스 프레임으로 끌어서 놓거나 + 추가</span>
        </div>

        {filteredBlocks.map((block) => (
          <div
            key={block.id}
            data-design-block-id={block.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("application/x-framegate-block", block.id);
              e.dataTransfer.effectAllowed = "copy";
              setDraggingBlockId(block.id);
            }}
            onDragEnd={() => {
              setDraggingBlockId(null);
              setDropTargetNodeId(null);
            }}
            className="group relative rounded-xl bg-[#2C2C2C] hover:bg-[#343438] border border-[#3E3E3E] hover:border-[#52525B] p-2.5 pl-3 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing transition-all shadow-sm"
            style={{
              borderLeftWidth: 4,
              borderLeftColor: block.accentHex
            }}
          >
            <div className="flex items-start gap-2 min-w-0">
              <GripVertical className="w-3.5 h-3.5 text-[#71717A] group-hover:text-[#D4D4D8] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-white truncate">
                  {block.label}
                </div>
                <div className="text-[10px] text-[#9CA3AF] line-clamp-1">
                  {block.description}
                </div>
              </div>
            </div>

            <button
              type="button"
              title="선택된 영역에 바로 추가"
              onClick={() => handleQuickAdd(block.id)}
              className="w-6 h-6 rounded-lg bg-[#1E1E1E] hover:bg-[#10B981] border border-[#3E3E3E] hover:border-[#10B981] text-[#D4D4D8] hover:text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </aside>
  );
}

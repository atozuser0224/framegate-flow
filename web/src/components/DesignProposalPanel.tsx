import { useState } from "react";
import { Check, Globe, Loader2, Palette, Plus, Sliders, X } from "lucide-react";
import {
  resolveTokenValue,
  type ReferenceCard,
  type ThemeMode
} from "../../../shared/figma-schema";
import { useFigmaStore } from "../store/useFigmaStore";

const QUICK_PROPOSAL_PROMPTS = [
  { label: "미니멀 다크", prompt: "Linear · Vercel 미니멀 다크 스타일" },
  { label: "토스 스타일", prompt: "토스 스타일 깔끔한 소프트 라이트" },
  { label: "머터리얼 3", prompt: "머터리얼 디자인 3 톤별 입체 스타일" },
  { label: "프로스트 글래스", prompt: "프로스트 글래스 차분한 반투명 스타일" },
  { label: "네오 브루탈", prompt: "네오 브루탈리즘 팝 에디토리얼" }
];

function MiniDraftThumbnail({
  refCard,
  mode
}: {
  refCard: ReferenceCard;
  mode?: ThemeMode;
}) {
  const bgCanvas =
    (resolveTokenValue(mode, "color.bg.canvas") as string | undefined) ??
    refCard.swatches[0] ??
    "#F6F9FC";
  const bgSurface =
    (resolveTokenValue(mode, "color.bg.surface") as string | undefined) ??
    refCard.swatches[1] ??
    "#FFFFFF";
  const brand =
    (resolveTokenValue(mode, "color.brand.primary") as string | undefined) ??
    refCard.swatches[2] ??
    "#2563EB";
  const textPrimary =
    (resolveTokenValue(mode, "color.text.primary") as string | undefined) ??
    refCard.swatches[3] ??
    "#0F172A";
  const border =
    (resolveTokenValue(mode, "color.border") as string | undefined) ??
    "rgba(148,163,184,0.35)";
  const radius = Math.min(8, Math.max(2, Math.round(refCard.metrics.radiusCard / 2)));

  return (
    <div
      className="w-full h-[78px] rounded-lg p-2 flex gap-1.5 overflow-hidden border"
      style={{
        backgroundColor: bgCanvas,
        borderColor: border
      }}
    >
      {/* 미니 사이드바 */}
      <div
        className="w-10 h-full p-1.5 flex flex-col gap-1 shrink-0 border"
        style={{
          backgroundColor: bgSurface,
          borderColor: border,
          borderRadius: Math.max(2, radius - 1)
        }}
      >
        <div
          className="w-full h-1.5 rounded-sm opacity-80"
          style={{ backgroundColor: textPrimary }}
        />
        <div
          className="w-4/5 h-1.5 rounded-sm opacity-35"
          style={{ backgroundColor: textPrimary }}
        />
        <div
          className="w-3/4 h-1.5 rounded-sm opacity-25"
          style={{ backgroundColor: textPrimary }}
        />
      </div>

      {/* 미니 메인 컨텐츠 */}
      <div className="flex-1 flex flex-col gap-1.5 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <div
            className="w-16 h-2 rounded-sm opacity-85"
            style={{ backgroundColor: textPrimary }}
          />
          <div
            className="w-9 h-2.5 rounded-sm"
            style={{
              backgroundColor: brand,
              borderRadius: Math.max(2, radius - 2)
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-1 flex-1">
          <div
            className="p-1.5 border flex flex-col justify-between"
            style={{
              backgroundColor: bgSurface,
              borderColor: border,
              borderRadius: Math.max(2, radius - 1)
            }}
          >
            <div
              className="w-8 h-1.5 rounded-sm opacity-35"
              style={{ backgroundColor: textPrimary }}
            />
            <div
              className="w-10 h-2 rounded-sm opacity-80"
              style={{ backgroundColor: textPrimary }}
            />
          </div>
          <div
            className="p-1.5 border flex flex-col justify-between"
            style={{
              backgroundColor: bgSurface,
              borderColor: border,
              borderRadius: Math.max(2, radius - 1)
            }}
          >
            <div
              className="w-8 h-1.5 rounded-sm opacity-35"
              style={{ backgroundColor: textPrimary }}
            />
            <div
              className="w-7 h-2 rounded-sm"
              style={{ backgroundColor: brand }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function DesignProposalPanel() {
  const doc = useFigmaStore((s) => s.doc);
  const moodboardOpen = useFigmaStore((s) => s.moodboardOpen);
  const extractStatus = useFigmaStore((s) => s.extractStatus);
  const chatProgress = useFigmaStore((s) => s.chatProgress);

  const toggleMoodboardOpen = useFigmaStore((s) => s.toggleMoodboardOpen);
  const toggleInspectorOpen = useFigmaStore((s) => s.toggleInspectorOpen);
  const inspectorOpen = useFigmaStore((s) => s.inspectorOpen);
  const applyThemeMode = useFigmaStore((s) => s.applyThemeMode);
  const extractUrlReference = useFigmaStore((s) => s.extractUrlReference);
  const generateAiReferences = useFigmaStore((s) => s.generateAiReferences);
  const applyDesignSkin = useFigmaStore((s) => s.applyDesignSkin);

  const [promptInput, setPromptInput] = useState("");

  if (!moodboardOpen || !doc) return null;

  const isBusy =
    extractStatus.status === "started" || chatProgress.status === "generating";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = promptInput.trim();
    if (!clean || isBusy) return;
    if (/^https?:\/\//i.test(clean) || /^[a-z0-9-]+\.[a-z]{2,}(\/|$)/i.test(clean)) {
      extractUrlReference(clean);
    } else {
      generateAiReferences(
        `${doc.projectName} 화면에 어울리는 추가 시안 제안: ${clean}`,
        2
      );
    }
    setPromptInput("");
  };

  const handleQuickProposal = (prompt: string) => {
    if (isBusy) return;
    applyDesignSkin(prompt);
  };

  return (
    <aside
      data-proposal-panel="true"
      className="w-[300px] shrink-0 bg-[#252527] border-l border-[#3E3E3E] flex flex-col select-none"
    >
      {/* 통합 우측 레일 탭 스위처 */}
      <div className="px-2.5 pt-2 pb-1.5 border-b border-[#3E3E3E] bg-[#222225] flex items-center gap-1">
        <button
          type="button"
          data-testid="right-rail-tab-inspector"
          onClick={() => {
            if (!inspectorOpen) toggleInspectorOpen();
          }}
          className={`flex-1 h-7 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors ${
            inspectorOpen
              ? "bg-[#383838] text-white"
              : "text-[#9CA3AF] hover:text-white hover:bg-[#2E2E32]"
          }`}
        >
          <Sliders className="w-3 h-3" />
          <span>속성 · AI수정</span>
        </button>
        <button
          type="button"
          data-testid="right-rail-tab-proposals"
          className="flex-1 h-7 rounded-md bg-[#0D99FF] text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-default shadow-xs"
        >
          <Palette className="w-3 h-3" />
          <span>시안 {doc.references.length}종</span>
        </button>
        <button
          type="button"
          onClick={toggleMoodboardOpen}
          title="패널 접기"
          className="p-1.5 rounded-md text-[#9CA3AF] hover:text-white hover:bg-[#383838] cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 헤더 */}
      <div className="px-3.5 py-2 border-b border-[#3E3E3E]/70 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-white truncate">
            AI 시안 제안 · 클릭 비교
          </div>
        </div>
      </div>

      {/* 빠른 방향 추가 제안 칩 */}
      <div className="px-3 py-2 border-b border-[#3E3E3E]/70 space-y-1.5 bg-[#202022]">
        <div className="text-[10px] font-medium text-[#9CA3AF]">
          다른 분위기로 추가 제안받기
        </div>
        <div className="flex flex-wrap gap-1">
          {QUICK_PROPOSAL_PROMPTS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={isBusy}
              onClick={() => handleQuickProposal(chip.prompt)}
              className="px-2 py-1 rounded-md bg-[#2C2C2F] hover:bg-[#38383E] border border-[#3E3E3E] hover:border-[#0D99FF]/60 text-[10px] font-medium text-[#E4E4E7] flex items-center gap-1 cursor-pointer disabled:opacity-45 transition-colors"
            >
              <Plus className="w-2.5 h-2.5 text-[#0D99FF]" />
              <span>{chip.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 시안 카드 목록 */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {doc.references.length === 0 ? (
          <div className="p-3 rounded-xl bg-[#1E1E1E] border border-dashed border-[#3E3E3E] text-xs space-y-2">
            <div className="font-semibold text-white">추천 시안 생성하기</div>
            <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
              현재 화면 기획과 도메인에 어울리는 실무 UI 시안 3종을 바로 제안받아 비교해 보세요.
            </p>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => generateAiReferences(`${doc.projectName} 맞춤 UI 시안 3종`, 3)}
              className="w-full h-8 rounded-lg bg-[#0D99FF] hover:bg-[#0B87E3] disabled:opacity-50 text-[11px] font-semibold text-white cursor-pointer"
            >
              어울리는 시안 3종 제안받기
            </button>
          </div>
        ) : (
          doc.references.map((refCard) => {
            const isActive = doc.activeThemeModeId === refCard.themeModeId;
            const mode = doc.themeModes.find((m) => m.modeId === refCard.themeModeId);
            return (
              <button
                key={refCard.id}
                type="button"
                data-proposal-card={refCard.id}
                onClick={() => applyThemeMode(refCard.themeModeId)}
                className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                  isActive
                    ? "bg-[#323339] border-[#0D99FF] shadow-[0_0_0_1px_rgba(13,153,255,0.45)]"
                    : "bg-[#1E1E20] border-[#38383C] hover:border-[#52525B] hover:bg-[#27272B]"
                }`}
              >
                <MiniDraftThumbnail refCard={refCard} mode={mode} />

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-semibold text-white truncate">
                      {refCard.title}
                    </div>
                    <div className="text-[10px] text-[#9CA3AF] truncate">
                      여백 {refCard.metrics.paddingCard}px · 곡률 {refCard.metrics.radiusCard}px · 본문 {refCard.metrics.fontBody}px
                    </div>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 inline-flex items-center gap-1 ${
                      isActive
                        ? "bg-[#0D99FF] text-white"
                        : "bg-[#2C2C2F] text-[#A1A1AA]"
                    }`}
                  >
                    {isActive && <Check className="w-2.5 h-2.5" />}
                    <span>{isActive ? "적용 중" : "미리보기"}</span>
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {refCard.swatches.slice(0, 4).map((hex, i) => (
                    <span
                      key={`${refCard.id}-sw-${i}`}
                      title={hex}
                      className="flex-1 h-2.5 rounded-sm border border-white/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                <p className="text-[11px] text-[#B4B4BC] leading-snug line-clamp-2">
                  {refCard.summary}
                </p>
              </button>
            );
          })
        )}
      </div>

      {/* 하단 추가 시안 요청 / URL 레퍼런스 추출 */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-[#3E3E3E] bg-[#202022] space-y-2"
      >
        {extractStatus.status !== "idle" && extractStatus.message && (
          <div
            className={`text-[10px] px-2 py-1 rounded border ${
              extractStatus.status === "error"
                ? "bg-[#F43F5E]/10 border-[#F43F5E]/30 text-[#FDA4AF]"
                : "bg-[#0D99FF]/10 border-[#0D99FF]/30 text-[#BAE6FD]"
            }`}
          >
            {extractStatus.message}
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <div className="flex-1 flex items-center gap-1.5 bg-[#18181A] border border-[#3E3E3E] focus-within:border-[#0D99FF] rounded-lg px-2.5 h-8">
            <Globe className="w-3.5 h-3.5 text-[#71717A] shrink-0" />
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="추가 시안 요청 또는 참고 URL..."
              className="w-full bg-transparent text-xs text-white placeholder-[#71717A] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isBusy || !promptInput.trim()}
            className="h-8 px-3 rounded-lg bg-[#0D99FF] hover:bg-[#0B87E3] disabled:opacity-45 text-[11px] font-semibold text-white cursor-pointer shrink-0 flex items-center gap-1"
          >
            {isBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <span>추가 제안</span>
            )}
          </button>
        </div>
      </form>
    </aside>
  );
}

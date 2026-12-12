import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bot,
  GitBranch,
  Layers,
  Loader2,
  Palette,
  Send,
  Sparkles,
  Wand2
} from "lucide-react";
import type { ChatPromptOption, DesignStyleLanguage } from "../../../shared/figma-schema";
import { useFigmaStore } from "../store/useFigmaStore";

const QUICK_IDEAS = [
  "대학생 시간표, 공강 시간 매칭, 학점 시뮬레이터가 있는 캠퍼스 앱 만들어줘",
  "스마트 가계부, 카테고리 예산 분석, 간편 송금이 들어간 핀테크 앱 기획해줘",
  "프리랜서 견적서 작성·계약 진행·정산 추적 SaaS 워크스페이스 만들어줘",
  "실시간 배포 파이프라인과 장애 알림 센터를 관리하는 DevOps 콘솔 만들어줘"
];

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function StyleMiniPreview({ style }: { style: DesignStyleLanguage }) {
  if (style === "glassmorphism") {
    return (
      <div
        className="w-12 h-8 rounded-lg flex items-center justify-center shrink-0 relative overflow-hidden"
        style={{
          background:
            "radial-gradient(circle at 20% 20%, rgba(168,85,247,0.6), transparent 60%), radial-gradient(circle at 80% 80%, rgba(56,189,248,0.5), transparent 60%), #0F172A"
        }}
      >
        <div className="w-8 h-5 rounded bg-white/15 backdrop-blur-md border border-white/30 shadow-sm" />
      </div>
    );
  }
  if (style === "material") {
    return (
      <div className="w-12 h-8 rounded-xl bg-[#F3EDF7] flex items-center justify-center shrink-0 shadow-sm">
        <div className="w-7 h-4 rounded-full bg-[#6750A4] shadow-sm" />
      </div>
    );
  }
  if (style === "neobrutalism") {
    return (
      <div className="w-12 h-8 rounded bg-[#FEF08A] border-2 border-[#111827] flex items-center justify-center shrink-0">
        <div
          className="w-7 h-4 rounded-[2px] bg-[#EF4444] border border-[#111827]"
          style={{ boxShadow: "2px 2px 0px #111827" }}
        />
      </div>
    );
  }
  if (style === "soft_bento") {
    return (
      <div className="w-12 h-8 rounded-xl bg-[#F2F4F6] flex items-center justify-center gap-1 shrink-0 p-1">
        <div className="w-4 h-5 rounded-md bg-white shadow-sm" />
        <div className="w-4 h-5 rounded-md bg-[#3182F6]" />
      </div>
    );
  }
  return (
    <div className="w-12 h-8 rounded bg-[#0B0D11] border border-[#262C3A] flex items-center justify-center shrink-0">
      <div className="w-7 h-4 rounded-[3px] bg-[#141820] border border-[#5E6AD2]/60" />
    </div>
  );
}

export function ChatKickoffView() {
  const doc = useFigmaStore((s) => s.doc);
  const connected = useFigmaStore((s) => s.connected);
  const agentConfig = useFigmaStore((s) => s.agentConfig);
  const availableAgents = useFigmaStore((s) => s.availableAgents);
  const chatProgress = useFigmaStore((s) => s.chatProgress);

  const setAgentPickerOpen = useFigmaStore((s) => s.setAgentPickerOpen);
  const sendStudioChat = useFigmaStore((s) => s.sendStudioChat);
  const resetTemplate = useFigmaStore((s) => s.resetTemplate);

  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const isGenerating = chatProgress.status === "generating";
  const interview = doc?.designInterview;
  const isInterviewActive = Boolean(interview?.active && interview.options?.length);

  const activeAgentName =
    availableAgents.find((a) => a.id === agentConfig?.selectedAgent)?.name ??
    "AI 에이전트 선택 필요";

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth"
    });
  }, [doc?.chatHistory?.length, isInterviewActive, interview?.step, isGenerating]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isGenerating) return;
    sendStudioChat(trimmed);
    setInput("");
  };

  const handleSelectOption = (opt: ChatPromptOption) => {
    if (isGenerating) return;
    sendStudioChat(opt.value);
  };

  return (
    <div className="w-screen h-screen bg-[#1E1E1E] text-[#F4F4F5] flex flex-col overflow-hidden">
      {/* 미니멀 상단 헤더 */}
      <header className="h-12 shrink-0 px-5 border-b border-[#3E3E3E] bg-[#2C2C2C] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#A259FF] to-[#0D99FF] flex items-center justify-center text-xs font-bold text-white shadow-sm">
            FG
          </div>
          <div>
            <div className="text-xs font-bold text-white tracking-tight">
              FrameGate Flow
            </div>
            <div className="text-[10px] text-[#9CA3AF] flex items-center gap-1.5">
              <span
                className={`inline-block w-1.5 h-1.5 rounded-full ${
                  connected ? "bg-[#10B981]" : "bg-[#F43F5E]"
                }`}
              />
              <span>{connected ? "스튜디오 엔진 연결됨" : "연결 중..."}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAgentPickerOpen(true)}
            className="h-8 px-3 rounded-lg bg-[#A259FF]/15 hover:bg-[#A259FF]/25 border border-[#A259FF]/45 text-xs font-medium text-[#E9D5FF] flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Bot className="w-3.5 h-3.5 text-[#C084FC]" />
            <span>{activeAgentName}</span>
          </button>

          <button
            type="button"
            onClick={() => resetTemplate("devops")}
            className="h-8 px-3 rounded-lg bg-[#383838] hover:bg-[#444444] border border-[#3E3E3E] text-xs text-[#D4D4D8] cursor-pointer transition-colors"
          >
            데모 샘플 바로 보기
          </button>
        </div>
      </header>

      {/* 중앙 AI 기획 & 디자인 인터뷰 채팅 영역 */}
      <main className="flex-1 flex flex-col items-center justify-center p-5 figma-dot-grid overflow-y-auto">
        <div className="w-full max-w-3xl flex flex-col gap-4">
          {/* 단계 안내 배지 */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
            <span
              className={`px-3 py-1 rounded-full flex items-center gap-1.5 ${
                !isInterviewActive
                  ? "bg-[#A259FF]/20 border border-[#A259FF]/50 text-[#E9D5FF] font-semibold"
                  : "bg-[#2C2C2C] border border-[#3E3E3E] text-[#9CA3AF]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C084FC]" />
              1단계 · 서비스 기획 입력
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-[#52525B]" />
            <span className="px-3 py-1 rounded-full bg-[#2C2C2C] border border-[#3E3E3E] text-[#9CA3AF] flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-[#38BDF8]" />
              2단계 · Figma 캔버스 생성 & 옆 패널에서 AI 시안 비교·추가 제안
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-[#52525B]" />
            <span className="px-3 py-1 rounded-full bg-[#2C2C2C] border border-[#3E3E3E] text-[#9CA3AF] flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-[#10B981]" />
              3단계 · 세부 수정 & React Export
            </span>
          </div>

          {/* 채팅 카드 */}
          <div className="bg-[#2C2C2C]/95 backdrop-blur-md border border-[#3E3E3E] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            {/* 메시지 히스토리 */}
            <div
              ref={scrollRef}
              className="p-5 space-y-3.5 max-h-[300px] overflow-y-auto border-b border-[#3E3E3E]/70"
            >
              {(doc?.chatHistory ?? []).map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <div className="w-7 h-7 rounded-lg bg-[#A259FF]/20 border border-[#A259FF]/40 flex items-center justify-center shrink-0 mt-0.5">
                      <Wand2 className="w-3.5 h-3.5 text-[#C084FC]" />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                      msg.role === "user"
                        ? "bg-[#0D99FF] text-white"
                        : "bg-[#1E1E1E] border border-[#3E3E3E] text-[#E4E4E7]"
                    }`}
                  >
                    {renderFormattedText(msg.text)}
                  </div>
                </div>
              ))}

              {isGenerating && (
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[#A259FF]/20 border border-[#A259FF]/40 flex items-center justify-center shrink-0">
                    <Loader2 className="w-3.5 h-3.5 text-[#C084FC] animate-spin" />
                  </div>
                  <div className="rounded-2xl px-4 py-2.5 text-xs bg-[#A259FF]/10 border border-[#A259FF]/40 text-[#E9D5FF]">
                    {chatProgress.message ||
                      "AI가 선택하신 스타일과 화면 구조를 조합해 생성하는 중..."}
                  </div>
                </div>
              )}
            </div>

            {/* 인터뷰 진행 중이면 비주얼 선택 카드 표시, 아니면 추천 기획 아이디어 칩 표시 */}
            {isInterviewActive && interview?.options ? (
              <div className="px-5 py-3.5 bg-[#232327] border-b border-[#3E3E3E]/70 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#E9D5FF] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#A259FF]" />
                    <span>{interview.questionTitle}</span>
                  </span>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => sendStudioChat("질문 없이 바로 생성")}
                    className="text-[10px] text-[#9CA3AF] hover:text-white underline cursor-pointer shrink-0"
                  >
                    질문 건너뛰고 와이어프레임 바로 생성 →
                  </button>
                </div>

                {interview.step === 1 && (doc?.references?.length ?? 0) > 0 && (
                  <div className="space-y-1.5 pb-1">
                    <div className="text-[10px] font-medium text-[#9CA3AF]">
                      사전 리서치된 프로덕트 시안 (클릭하면 해당 시안으로 바로 생성)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {(doc?.references ?? []).slice(0, 3).map((ref) => (
                        <button
                          key={ref.id}
                          type="button"
                          data-researched-ref={ref.id}
                          disabled={isGenerating}
                          onClick={() => sendStudioChat(`시안 적용:${ref.themeModeId}`)}
                          className="p-2 rounded-lg bg-[#18181B] hover:bg-[#27272A] border border-[#3E3E3E] hover:border-[#0D99FF] text-left cursor-pointer transition-colors"
                        >
                          <div className="flex items-center justify-between gap-1.5 mb-1">
                            <span className="text-[11px] font-semibold text-white truncate">
                              {ref.title}
                            </span>
                            <div className="flex items-center gap-0.5 shrink-0">
                              {ref.swatches.slice(0, 4).map((hex, i) => (
                                <span
                                  key={i}
                                  className="w-2.5 h-2.5 rounded-sm border border-white/15"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="text-[10px] text-[#9CA3AF] truncate">
                            여백 {ref.metrics.paddingCard}px · 곡률 {ref.metrics.radiusCard}px
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {interview.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-interview-option={opt.id}
                      disabled={isGenerating}
                      onClick={() => handleSelectOption(opt)}
                      className="p-2.5 rounded-xl bg-[#1E1E1E] hover:bg-[#312E42] border border-[#3E3E3E] hover:border-[#A259FF] text-left flex items-center gap-3 cursor-pointer transition-all group"
                    >
                      {opt.stylePreview ? (
                        <StyleMiniPreview style={opt.stylePreview} />
                      ) : opt.swatches ? (
                        <div className="flex items-center gap-1 shrink-0 bg-[#2C2C2C] p-1.5 rounded-lg border border-[#3E3E3E]">
                          {opt.swatches.map((hex, sIdx) => (
                            <span
                              key={sIdx}
                              className="w-3.5 h-3.5 rounded-full border border-white/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-[#A259FF]/15 border border-[#A259FF]/40 flex items-center justify-center shrink-0">
                          <Sparkles className="w-4 h-4 text-[#C084FC]" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-white group-hover:text-[#E9D5FF] truncate">
                          {opt.label}
                        </div>
                        <div className="text-[10px] text-[#9CA3AF] line-clamp-1">
                          {opt.description}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="px-5 pt-3.5 pb-2 flex flex-wrap gap-1.5">
                {QUICK_IDEAS.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setInput(idea)}
                    className="px-2.5 py-1.5 rounded-full bg-[#1E1E1E] hover:bg-[#383838] border border-[#3E3E3E] text-[11px] text-[#D4D4D8] cursor-pointer transition-colors text-left"
                  >
                    + {idea}
                  </button>
                ))}
              </div>
            )}

            {/* 기획 / 답변 입력창 */}
            <form onSubmit={handleSubmit} className="p-4 pt-2 flex flex-col gap-2.5">
              <textarea
                rows={2}
                value={input}
                disabled={isGenerating}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder={
                  isInterviewActive
                    ? "위 카드를 클릭하거나 원하는 스타일·컬러·느낌을 직접 입력하세요... (Enter 전송)"
                    : "만들고 싶은 앱이나 웹서비스의 기획을 적어주세요... (① 흐름도 → ② 와이어프레임 → ③ 프로덕션!)"
                }
                className="w-full p-3 rounded-xl bg-[#1E1E1E] border border-[#3E3E3E] focus:border-[#A259FF] text-sm text-white placeholder-[#71717A] resize-none focus:outline-none leading-relaxed"
              />

              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-[#9CA3AF]">
                  {isInterviewActive ? (
                    <>
                      리서치된 시안을 바로 고르거나 스타일·컬러·밀도를 선택하면 캔버스에 즉시 반영돼요.
                    </>
                  ) : (
                    <>
                      <strong className="text-[#E4E4E7]">① 흐름도(추가·삭제·연결)</strong> → <strong className="text-[#E4E4E7]">② 와이어프레임 수정</strong> → <strong className="text-[#E4E4E7]">③ 실제 프로덕션 UI</strong> 순으로 진행합니다.
                    </>
                  )}
                </span>

                <button
                  type="submit"
                  disabled={!input.trim() || isGenerating}
                  className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#A259FF] to-[#0D99FF] hover:opacity-95 disabled:opacity-40 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-opacity shrink-0 shadow-lg"
                >
                  {isGenerating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isGenerating
                      ? "흐름도 설계 중..."
                      : "① 흐름도 생성하기"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

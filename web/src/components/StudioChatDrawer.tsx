import { useEffect, useRef } from "react";
import { AtSign, Loader2, Palette, Send, Sparkles, X } from "lucide-react";
import { useFigmaStore } from "../store/useFigmaStore";

function renderMessageWithMentions(text: string) {
  const parts = text.split(/(@\[[^\]]+\])/g);
  return parts.map((part, i) => {
    if (part.startsWith("@[") && part.endsWith("]")) {
      const label = part.slice(2, -1);
      return (
        <span
          key={i}
          className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded bg-[#A259FF]/30 border border-[#C084FC]/50 text-[#F3E8FF] font-semibold text-[10px]"
        >
          @{label}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function StudioChatDrawer() {
  const doc = useFigmaStore((s) => s.doc);
  const open = useFigmaStore((s) => s.chatDrawerOpen);
  const inspectorOpen = useFigmaStore((s) => s.inspectorOpen);
  const moodboardOpen = useFigmaStore((s) => s.moodboardOpen);
  const chatMentions = useFigmaStore((s) => s.chatMentions);
  const chatDraft = useFigmaStore((s) => s.chatDraft);
  const setOpen = useFigmaStore((s) => s.setChatDrawerOpen);
  const setChatDraft = useFigmaStore((s) => s.setChatDraft);
  const removeChatMention = useFigmaStore((s) => s.removeChatMention);
  const setSelectedNodeId = useFigmaStore((s) => s.setSelectedNodeId);
  const chatProgress = useFigmaStore((s) => s.chatProgress);
  const sendStudioChat = useFigmaStore((s) => s.sendStudioChat);
  const applyDesignSkin = useFigmaStore((s) => s.applyDesignSkin);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const focusInput = () => {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    };
    window.addEventListener("fg-focus-studio-chat", focusInput);
    return () => window.removeEventListener("fg-focus-studio-chat", focusInput);
  }, []);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
      });
    }
  }, [open, doc?.chatHistory?.length]);

  if (!open || !doc) return null;

  const isGenerating = chatProgress.status === "generating";
  const isFlowchart = doc.workspaceStage === "flowchart";
  const isWireframe = doc.workspaceStage === "wireframe";
  const buildWireframeFromFlowchart = useFigmaStore(
    (s) => s.buildWireframeFromFlowchart
  );

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed || isGenerating) return;
    const mentionPrefix = chatMentions.map((m) => `@[${m.label}]`).join(" ");
    const fullMessage = mentionPrefix ? `${mentionPrefix} ${trimmed}` : trimmed;
    const targetIds = chatMentions.map((m) => m.nodeId);
    sendStudioChat(fullMessage, targetIds);
  };

  const rightPx = isFlowchart
    ? 16
    : Math.min(
        typeof window !== "undefined" ? Math.max(16, window.innerWidth - 410) : 600,
        (inspectorOpen ? 300 : 0) + (moodboardOpen ? 300 : 0) + 16
      );

  return (
    <section
      style={{ right: rightPx }}
      className="fixed bottom-16 z-40 w-[360px] max-h-[440px] bg-[#2C2C2C]/95 backdrop-blur-md border border-[#A259FF]/50 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-[right] duration-150"
    >
      <div className="px-4 py-2.5 border-b border-[#3E3E3E] flex items-center justify-between bg-[#252528]">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#C084FC]" />
          <span className="text-xs font-bold text-white">
            AI 기획 · 디자인 어시스턴트
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="p-1 rounded text-[#9CA3AF] hover:text-white hover:bg-[#383838] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-[#1E1E1E]">
        {(doc.chatHistory ?? []).map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[88%] rounded-xl px-3 py-2 text-[11px] leading-relaxed ${
                msg.role === "user"
                  ? "bg-[#0D99FF] text-white"
                  : "bg-[#2C2C2C] border border-[#3E3E3E] text-[#E4E4E7]"
              }`}
            >
              {renderMessageWithMentions(msg.text)}
            </div>
          </div>
        ))}

        {isGenerating && (
          <div className="flex items-center gap-2 text-[11px] text-[#E9D5FF] px-3 py-2 rounded-xl bg-[#A259FF]/15 border border-[#A259FF]/40">
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>{chatProgress.message || "AI가 작업 중입니다..."}</span>
          </div>
        )}
        <div ref={scrollEndRef} />
      </div>

      {isFlowchart && (
        <div className="px-3 py-2 border-t border-[#3E3E3E] bg-[#252528]">
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => buildWireframeFromFlowchart()}
            className="w-full h-8 rounded-lg bg-[#0D99FF] hover:bg-[#0B85DF] disabled:opacity-40 text-[11px] font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>② 이 흐름도로 와이어프레임 짜기 →</span>
          </button>
        </div>
      )}

      {isWireframe && (
        <div className="px-3 py-2 border-t border-[#3E3E3E] bg-[#252528]">
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => applyDesignSkin()}
            className="w-full h-8 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-40 text-[11px] font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>③ 실제 프로덕션 UI 생성 →</span>
          </button>
        </div>
      )}

      <form
        onSubmit={handleSend}
        className="p-2.5 border-t border-[#3E3E3E] bg-[#2C2C2C] space-y-2"
      >
        {chatMentions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 px-1">
            {chatMentions.map((mention) => (
              <span
                key={mention.nodeId}
                data-chat-mention-id={mention.nodeId}
                onClick={() => setSelectedNodeId(mention.nodeId)}
                className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full bg-[#A259FF]/25 border border-[#A259FF]/60 text-[11px] font-medium text-[#F3E8FF] cursor-pointer"
              >
                <AtSign className="w-3 h-3 text-[#C084FC]" />
                <span>{mention.label}</span>
                <span className="text-[9px] font-mono opacity-70">
                  {mention.nodeType}
                </span>
                <button
                  type="button"
                  title="태그 제거"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeChatMention(mention.nodeId);
                  }}
                  className="p-0.5 rounded-full hover:bg-[#F43F5E]/40 text-[#E9D5FF] hover:text-white cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={chatDraft}
            disabled={isGenerating}
            onChange={(e) => setChatDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && chatDraft === "" && chatMentions.length > 0) {
                removeChatMention(chatMentions[chatMentions.length - 1].nodeId);
              }
            }}
            placeholder={
              chatMentions.length > 0
                ? "태그한 컴포넌트에 요청할 수정 내용을 입력하세요..."
                : isFlowchart
                  ? "예: 정산 내역 화면 추가해줘 / 모바일 화면 빼줘"
                  : "화면 수정, 기능 연결, 또는 스타일 요청 입력..."
            }
            className="flex-1 h-8 px-2.5 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] focus:border-[#A259FF] text-xs text-white placeholder-[#71717A] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!chatDraft.trim() || isGenerating}
            className="h-8 px-2.5 rounded-lg bg-[#A259FF] hover:bg-[#9147F5] disabled:opacity-40 text-white flex items-center justify-center cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </section>
  );
}

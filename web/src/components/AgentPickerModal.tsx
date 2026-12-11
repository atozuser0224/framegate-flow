import { useEffect, useState } from "react";
import { Bot, Check, Cpu, Sparkles, Terminal, X } from "lucide-react";
import type { AgentProviderId } from "../../../shared/figma-schema";
import { useFigmaStore } from "../store/useFigmaStore";

export function AgentPickerModal() {
  const open = useFigmaStore((s) => s.agentPickerOpen);
  const setOpen = useFigmaStore((s) => s.setAgentPickerOpen);
  const agentConfig = useFigmaStore((s) => s.agentConfig);
  const availableAgents = useFigmaStore((s) => s.availableAgents);
  const selectAgent = useFigmaStore((s) => s.selectAgent);

  const recommended =
    availableAgents.find((a) => a.recommended && a.installed)?.id ??
    availableAgents.find((a) => a.id !== "local-fallback" && a.installed)?.id ??
    "local-fallback";

  const [selectedId, setSelectedId] = useState<AgentProviderId>(
    agentConfig?.selectedAgent ?? recommended
  );
  const [customModel, setCustomModel] = useState<string>(
    agentConfig?.customModel ?? "opencode-go/deepseek-v4.1-flash"
  );

  useEffect(() => {
    if (agentConfig?.selectedAgent) {
      setSelectedId(agentConfig.selectedAgent);
      if (agentConfig.customModel) setCustomModel(agentConfig.customModel);
    } else if (availableAgents.length > 0) {
      setSelectedId(recommended);
    }
  }, [agentConfig, availableAgents, recommended]);

  useEffect(() => {
    if (!open || !agentConfig) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, agentConfig, setOpen]);

  if (!open) return null;

  const isFirstRun = !agentConfig;

  const handleConfirm = () => {
    selectAgent(
      selectedId,
      selectedId === "pi-deepseek" ? customModel : undefined
    );
  };

  return (
    <div
      onClick={(e) => {
        if (!isFirstRun && e.target === e.currentTarget) setOpen(false);
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[#2C2C2C] border border-[#3E3E3E] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        <div className="px-5 py-4 border-b border-[#3E3E3E] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#A259FF] to-[#0D99FF] flex items-center justify-center shadow-lg">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {isFirstRun
                  ? "FrameGate Flow 시작 — 사용할 AI 에이전트를 선택하세요"
                  : "AI 에이전트 엔진 변경"}
              </h2>
              <p className="text-[11px] text-[#9CA3AF]">
                선택한 에이전트가 컴포넌트 수정·디자인 레퍼런스 생성·맞춤 제안·모션 해석을 모두 전담합니다.
              </p>
            </div>
          </div>

          {!isFirstRun && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-md text-[#9CA3AF] hover:text-white hover:bg-[#383838] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#1E1E1E]">
          {availableAgents.map((agent) => {
            const active = selectedId === agent.id;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedId(agent.id)}
                className={`w-full p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                  active
                    ? "bg-[#A259FF]/15 border-[#A259FF] shadow-[0_0_0_1px_rgba(162,89,255,0.45)]"
                    : "bg-[#2C2C2C] border-[#3E3E3E] hover:border-[#52525B]"
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {agent.id === "local-fallback" ? (
                      <Cpu className="w-4 h-4 text-[#10B981] shrink-0" />
                    ) : (
                      <Terminal className="w-4 h-4 text-[#A259FF] shrink-0" />
                    )}
                    <span className="text-xs font-bold text-white">
                      {agent.name}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#383838] text-[#D4D4D8]">
                      {agent.badge}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                        agent.installed
                          ? "bg-[#10B981]/15 text-[#6EE7B7] border border-[#10B981]/30"
                          : "bg-[#383838] text-[#71717A]"
                      }`}
                    >
                      {agent.id === "local-fallback"
                        ? "내장 엔진"
                        : agent.installed
                          ? `설치됨 (${agent.cliCommand})`
                          : `미설치 (${agent.cliCommand})`}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                    {agent.description}
                  </p>
                </div>

                <div
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                    active
                      ? "bg-[#A259FF] border-[#A259FF] text-white"
                      : "border-[#52525B] text-transparent"
                  }`}
                >
                  <Check className="w-3 h-3" />
                </div>
              </button>
            );
          })}

          {selectedId === "pi-deepseek" && (
            <div className="p-3 rounded-xl bg-[#2C2C2C] border border-[#3E3E3E] space-y-1.5">
              <label className="text-[11px] font-semibold text-[#D4D4D8] block">
                Pi 모델 지정 (옵션)
              </label>
              <input
                type="text"
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                placeholder="opencode-go/deepseek-v4.1-flash"
                className="w-full h-8 px-2.5 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] focus:border-[#A259FF] text-xs font-mono text-white focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[#3E3E3E] bg-[#2C2C2C] flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#9CA3AF]">
            설치되지 않은 CLI를 고르더라도 오프라인 로컬 엔진으로 안전하게 폴백됩니다.
          </span>
          <button
            type="button"
            onClick={handleConfirm}
            className="h-9 px-4 rounded-lg bg-[#A259FF] hover:bg-[#9147F5] text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 shadow-md"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isFirstRun ? "이 에이전트로 FrameGate 시작하기" : "에이전트 적용하기"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

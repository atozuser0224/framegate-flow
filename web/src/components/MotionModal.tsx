import { useEffect, useState } from "react";
import { Loader2, Play, RefreshCw, RotateCcw, Sparkles, Wand2, X } from "lucide-react";
import {
  getActiveThemeMode,
  type MotionTrigger,
  type NodeMotionConfig
} from "../../../shared/figma-schema";
import {
  EASING_PRESETS,
  MOTION_PRESET_CATALOG,
  parseMotionPrompt
} from "../../../shared/motion-prompt-parser";
import {
  resolveMotionDurationMs,
  resolveMotionEasing,
  resolveNodeMotionProps
} from "../../../shared/motion-styles";
import { useFigmaStore } from "../store/useFigmaStore";

const TRIGGERS: Array<{ id: MotionTrigger; label: string }> = [
  { id: "ON_MOUNT", label: "등장 시" },
  { id: "ON_HOVER", label: "호버 시" },
  { id: "ON_PRESS", label: "클릭 시" },
  { id: "ON_PAGE_ENTER", label: "페이지 진입" },
  { id: "LOOP_AMBIENT", label: "상시 반복" }
];

function SliderField({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (next: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#A1A1AA]">{label}</span>
        <span className="font-mono text-white font-semibold">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#A259FF] cursor-pointer h-1.5 bg-[#1E1E1E] rounded-lg"
      />
    </label>
  );
}

export function MotionModal() {
  const open = useFigmaStore((s) => s.motionModalOpen);
  const setOpen = useFigmaStore((s) => s.setMotionModalOpen);
  const doc = useFigmaStore((s) => s.doc);
  const selectedNodeId = useFigmaStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useFigmaStore((s) => s.setSelectedNodeId);
  const updateNodeMotion = useFigmaStore((s) => s.updateNodeMotion);
  const applyAiMotionPrompt = useFigmaStore((s) => s.applyAiMotionPrompt);
  const aiJobStatus = useFigmaStore((s) => s.aiJobStatus);
  const nodeSuggestions = useFigmaStore((s) => s.nodeSuggestions);
  const loadingSuggestionsFor = useFigmaStore((s) => s.loadingSuggestionsFor);
  const requestNodeSuggestions = useFigmaStore((s) => s.requestNodeSuggestions);
  const replayMotion = useFigmaStore((s) => s.replayMotion);
  const showToast = useFigmaStore((s) => s.showToast);

  const [promptText, setPromptText] = useState("");
  const [previewKey, setPreviewKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  if (!open || !doc) return null;

  const activeMode = getActiveThemeMode(doc);
  const allNodes = Object.values(doc.nodes);
  const node =
    (selectedNodeId ? doc.nodes[selectedNodeId] : undefined) ?? allNodes[0];

  if (!node) return null;

  const currentMotion: NodeMotionConfig = node.motion ?? {
    preset: "NONE",
    trigger: "ON_MOUNT",
    durationMs: 280,
    delayMs: 0,
    staggerMs: 85,
    distancePx: 16,
    scaleFrom: 1,
    rotateDeg: 0,
    easingCustom: "cubic-bezier(0.22, 1, 0.36, 1)",
    repeat: "once"
  };

  const patchMotion = (patch: Partial<NodeMotionConfig>) => {
    const basePreset =
      currentMotion.preset === "NONE" && patch.preset === undefined
        ? ("FADE_UP" as const)
        : currentMotion.preset;
    const next: NodeMotionConfig = {
      ...currentMotion,
      preset: basePreset,
      ...patch
    };
    updateNodeMotion(node.id, next);
    setPreviewKey((k) => k + 1);
  };

  const handleInfusePrompt = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = promptText.trim();
    if (!trimmed) return;
    const parsed = parseMotionPrompt(trimmed);
    updateNodeMotion(node.id, parsed);
    setPreviewKey((k) => k + 1);
    showToast(`'${node.name}'에 ${parsed.preset} 모션을 불어넣었어요.`);
  };

  const previewMotion = resolveNodeMotionProps(node, activeMode, 0);
  const resolvedDuration = resolveMotionDurationMs(currentMotion, activeMode);
  const resolvedEasing = resolveMotionEasing(currentMotion, activeMode);

  const previewFill =
    typeof activeMode?.tokens[node.styleTokens.fillToken ?? "color.bg.surface"] ===
    "string"
      ? String(
          activeMode?.tokens[node.styleTokens.fillToken ?? "color.bg.surface"]
        )
      : "#141820";
  const previewBorder =
    typeof activeMode?.tokens[node.styleTokens.strokeToken ?? "color.border"] ===
    "string"
      ? String(activeMode?.tokens[node.styleTokens.strokeToken ?? "color.border"])
      : "#262C3A";
  const previewText =
    typeof activeMode?.tokens[
      node.styleTokens.textColorToken ?? "color.text.primary"
    ] === "string"
      ? String(
          activeMode?.tokens[
            node.styleTokens.textColorToken ?? "color.text.primary"
          ]
        )
      : "#F4F6FA";

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl h-[86vh] bg-[#2C2C2C] border border-[#3E3E3E] rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* 헤더 */}
        <div className="px-5 py-3.5 border-b border-[#3E3E3E] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#A259FF]/20 border border-[#A259FF]/50 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#C084FC]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white">
                컴포넌트 모션 프롬프트 & 세부 조절기
              </h2>
              <p className="text-[11px] text-[#9CA3AF]">
                프롬프트로 원하는 모션을 불어넣은 뒤, 아래 슬라이더로 속도·거리·스케일·회전을 세밀하게 다듬으세요.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={node.id}
              onChange={(e) => {
                setSelectedNodeId(e.target.value);
                setPreviewKey((k) => k + 1);
              }}
              className="h-8 px-2.5 rounded-md bg-[#1E1E1E] border border-[#3E3E3E] text-xs text-white focus:outline-none max-w-[220px]"
            >
              {allNodes.map((n) => (
                <option key={n.id} value={n.id} className="bg-[#2C2C2C]">
                  [{n.type}] {n.textContent || n.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-md text-[#9CA3AF] hover:text-white hover:bg-[#383838] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 바디 */}
        <div className="flex-1 min-h-0 p-4 grid grid-cols-1 md:grid-cols-12 gap-4 overflow-hidden">
          {/* 좌측: 프롬프트 주입 + 세부 값 조절 */}
          <div className="md:col-span-7 overflow-y-auto pr-1 space-y-3.5">
            {/* 1. 프롬프트로 모션 불어넣기 */}
            <div className="p-3.5 rounded-xl bg-[#1E1E1E] border border-[#A259FF]/40 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E9D5FF]">
                <Wand2 className="w-3.5 h-3.5 text-[#A259FF]" />
                <span>프롬프트로 모션 불어넣기</span>
              </div>

              <form onSubmit={handleInfusePrompt} className="flex gap-2">
                <input
                  type="text"
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  placeholder="예: 마우스 올리면 스프링처럼 쫀득하게 240ms 튀어오르게"
                  className="flex-1 h-9 px-3 rounded-lg bg-[#2C2C2C] border border-[#3E3E3E] focus:border-[#A259FF] text-xs text-white placeholder-[#71717A] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!promptText.trim()}
                  className="h-9 px-3 rounded-lg bg-[#A259FF] hover:bg-[#9147F5] disabled:opacity-40 text-xs font-semibold text-white cursor-pointer transition-colors shrink-0"
                >
                  즉시 적용
                </button>
                <button
                  type="button"
                  disabled={!promptText.trim() || aiJobStatus.status === "running"}
                  onClick={() => {
                    if (!promptText.trim()) return;
                    applyAiMotionPrompt(node.id, promptText.trim());
                    setPreviewKey((k) => k + 1);
                  }}
                  title="DeepSeek AI가 복잡한 자연어 모션 의도를 분석해 반영합니다"
                  className="h-9 px-3 rounded-lg bg-[#383838] hover:bg-[#4B4B52] disabled:opacity-40 border border-[#A259FF]/50 text-xs font-semibold text-[#E9D5FF] flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                >
                  {aiJobStatus.status === "running" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-[#C084FC]" />
                  )}
                  <span>AI 해석</span>
                </button>
              </form>

              <div className="flex items-center justify-between gap-2 text-[10px] text-[#9CA3AF]">
                <span>AI 생성 모션 제안 ({nodeSuggestions[node.id]?.engine ?? "분석 중"})</span>
                <button
                  type="button"
                  disabled={loadingSuggestionsFor === node.id}
                  onClick={() => requestNodeSuggestions(node.id, true)}
                  className="text-[#C084FC] hover:text-white flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${
                      loadingSuggestionsFor === node.id ? "animate-spin" : ""
                    }`}
                  />
                  <span>AI 제안 새로고침</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(nodeSuggestions[node.id]?.motionSuggestions ?? []).map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => {
                      setPromptText(ex);
                      const parsed = parseMotionPrompt(ex);
                      updateNodeMotion(node.id, parsed);
                      setPreviewKey((k) => k + 1);
                    }}
                    className="px-2 py-1 rounded-full bg-[#2C2C2C] hover:bg-[#383838] border border-[#3E3E3E] text-[10px] text-[#D4D4D8] cursor-pointer transition-colors"
                  >
                    + {ex}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. 프리셋 종류 선택 */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                애니메이션 프리셋 ({MOTION_PRESET_CATALOG.length}종)
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                {MOTION_PRESET_CATALOG.map((item) => {
                  const active = currentMotion.preset === item.preset;
                  return (
                    <button
                      key={item.preset}
                      type="button"
                      title={item.description}
                      onClick={() => {
                        if (item.preset === "NONE") {
                          updateNodeMotion(node.id, undefined);
                        } else {
                          patchMotion({
                            preset: item.preset,
                            trigger: item.defaultTrigger,
                            durationMs: item.defaultDurationMs,
                            distancePx: item.defaultDistancePx ?? 16,
                            scaleFrom: item.defaultScaleFrom ?? 1,
                            rotateDeg: item.defaultRotateDeg ?? 0,
                            staggerMs: item.defaultStaggerMs ?? 85,
                            repeat: item.defaultRepeat ?? "once"
                          });
                        }
                      }}
                      className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? "bg-[#A259FF]/20 border-[#A259FF] text-white"
                          : "bg-[#1E1E1E] border-[#3E3E3E] text-[#D4D4D8] hover:border-[#52525B]"
                      }`}
                    >
                      <div className="text-[11px] font-semibold truncate">
                        {item.label}
                      </div>
                      <div className="text-[9px] text-[#9CA3AF] truncate">
                        {item.preset}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. 트리거 & 반복 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#9CA3AF]">
                  실행 시점 (Trigger)
                </span>
                <div className="flex flex-wrap gap-1">
                  {TRIGGERS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => patchMotion({ trigger: t.id })}
                      className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer border ${
                        currentMotion.trigger === t.id
                          ? "bg-[#0D99FF]/20 border-[#0D99FF] text-white"
                          : "bg-[#1E1E1E] border-[#3E3E3E] text-[#A1A1AA] hover:text-white"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#9CA3AF]">
                  반복 (Repeat)
                </span>
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: "once", label: "1회 재생" },
                      { id: "infinite", label: "무한 반복" }
                    ] as const
                  ).map((rep) => (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => patchMotion({ repeat: rep.id })}
                      className={`flex-1 py-1.5 rounded text-[11px] font-medium cursor-pointer border ${
                        (currentMotion.repeat ?? "once") === rep.id
                          ? "bg-[#0D99FF]/20 border-[#0D99FF] text-white"
                          : "bg-[#1E1E1E] border-[#3E3E3E] text-[#A1A1AA] hover:text-white"
                      }`}
                    >
                      {rep.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4. 세세한 수치 슬라이더 */}
            <div className="p-3.5 rounded-xl bg-[#1E1E1E] border border-[#3E3E3E] space-y-3">
              <div className="text-[11px] font-semibold text-[#9CA3AF]">
                세부 모션 파라미터 실시간 조절
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3">
                <SliderField
                  label="재생 시간 (Duration)"
                  value={resolvedDuration}
                  min={80}
                  max={2500}
                  step={10}
                  unit="ms"
                  onChange={(durationMs) => patchMotion({ durationMs })}
                />
                <SliderField
                  label="지연 시간 (Delay)"
                  value={currentMotion.delayMs ?? 0}
                  min={0}
                  max={1200}
                  step={10}
                  unit="ms"
                  onChange={(delayMs) => patchMotion({ delayMs })}
                />
                <SliderField
                  label="이동 거리 (Distance)"
                  value={currentMotion.distancePx ?? 16}
                  min={0}
                  max={80}
                  step={1}
                  unit="px"
                  onChange={(distancePx) => patchMotion({ distancePx })}
                />
                <SliderField
                  label="시작/반응 크기 (Scale)"
                  value={currentMotion.scaleFrom ?? 1}
                  min={0.6}
                  max={1.25}
                  step={0.01}
                  unit="x"
                  onChange={(scaleFrom) => patchMotion({ scaleFrom })}
                />
                <SliderField
                  label="회전 각도 (Rotate)"
                  value={currentMotion.rotateDeg ?? 0}
                  min={-45}
                  max={45}
                  step={1}
                  unit="°"
                  onChange={(rotateDeg) => patchMotion({ rotateDeg })}
                />
                {currentMotion.preset === "STAGGER_CHILDREN" && (
                  <SliderField
                    label="자식 순차 간격 (Stagger)"
                    value={currentMotion.staggerMs ?? 85}
                    min={20}
                    max={300}
                    step={5}
                    unit="ms"
                    onChange={(staggerMs) => patchMotion({ staggerMs })}
                  />
                )}
              </div>

              {/* 이징 선택 */}
              <div className="pt-2 border-t border-[#3E3E3E] space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#A1A1AA]">가속 곡선 (Easing)</span>
                  <span className="font-mono text-[10px] text-[#9CA3AF]">
                    {resolvedEasing}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EASING_PRESETS.map((ez) => (
                    <button
                      key={ez.label}
                      type="button"
                      onClick={() => patchMotion({ easingCustom: ez.value })}
                      className={`px-2 py-1 rounded text-[10px] font-medium cursor-pointer border ${
                        resolvedEasing === ez.value
                          ? "bg-[#A259FF]/25 border-[#A259FF] text-white"
                          : "bg-[#2C2C2C] border-[#3E3E3E] text-[#A1A1AA] hover:text-white"
                      }`}
                    >
                      {ez.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 우측: 실시간 프리뷰 스테이지 */}
          <div className="md:col-span-5 flex flex-col gap-3 min-h-0">
            <div className="flex-1 min-h-[300px] rounded-xl figma-dot-grid border border-[#3E3E3E] p-6 flex flex-col items-center justify-center relative overflow-hidden">
              <div className="absolute top-3 left-3 text-[10px] font-mono px-2 py-0.5 rounded bg-[#2C2C2C] border border-[#3E3E3E] text-[#9CA3AF]">
                Live Stage · {node.id}
              </div>

              {currentMotion.preset === "STAGGER_CHILDREN" ? (
                <div
                  key={`${node.id}-stagger-${previewKey}`}
                  className="w-full max-w-[280px] space-y-2"
                >
                  {(node.childrenIds.length > 0
                    ? node.childrenIds.slice(0, 4).map((cid) => doc.nodes[cid]).filter(Boolean)
                    : [0, 1, 2].map((i) => ({ ...node, id: `mock-${i}`, name: `Child Item #${i + 1}`, textContent: undefined, motion: undefined }))
                  ).map((childNode, idx) => {
                    const childMotion = resolveNodeMotionProps(
                      childNode,
                      activeMode,
                      idx,
                      currentMotion
                    );
                    const totalDelay =
                      (childNode.motion && childNode.motion.preset !== "NONE"
                        ? childNode.motion.delayMs ?? 0
                        : 0) +
                      (currentMotion.delayMs ?? 0) +
                      idx * (currentMotion.staggerMs ?? 85);
                    return (
                      <div
                        key={childNode.id ?? idx}
                        className={`p-3 rounded-lg border text-xs font-medium ${childMotion.className}`}
                        style={{
                          backgroundColor: previewFill,
                          borderColor: previewBorder,
                          color: previewText,
                          ...(childMotion.stylePatch as React.CSSProperties)
                        }}
                      >
                        {childNode.textContent || childNode.name} · delay {totalDelay}ms
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  key={`${node.id}-single-${previewKey}`}
                  className={`px-5 py-3.5 rounded-xl border shadow-lg text-sm font-semibold ${previewMotion.className}`}
                  style={{
                    backgroundColor: previewFill,
                    borderColor: previewBorder,
                    color: previewText,
                    ...(previewMotion.stylePatch as React.CSSProperties)
                  }}
                >
                  {node.textContent || node.placeholder || node.name}
                </div>
              )}

              {currentMotion.trigger === "ON_HOVER" && (
                <div className="absolute bottom-3 text-[11px] text-[#C084FC]">
                  프리뷰 요소에 마우스를 올려 호버 모션을 확인해 보세요!
                </div>
              )}
              {currentMotion.trigger === "ON_PRESS" && (
                <div className="absolute bottom-3 text-[11px] text-[#C084FC]">
                  프리뷰 요소를 마우스로 꾹 눌러 클릭 모션을 확인해 보세요!
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewKey((k) => k + 1)}
                className="flex-1 h-9 rounded-lg bg-[#0D99FF] hover:bg-[#0B87E3] text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>이 컴포넌트만 다시 재생</span>
              </button>

              <button
                type="button"
                onClick={() => replayMotion()}
                className="h-9 px-3 rounded-lg bg-[#383838] hover:bg-[#444444] border border-[#3E3E3E] text-xs font-medium text-white cursor-pointer"
              >
                전체 캔버스 재생
              </button>

              <button
                type="button"
                onClick={() => {
                  updateNodeMotion(node.id, undefined);
                  setPreviewKey((k) => k + 1);
                  showToast("이 컴포넌트의 모션을 초기화했어요.");
                }}
                title="모션 초기화"
                className="h-9 px-2.5 rounded-lg bg-[#383838] hover:bg-[#F43F5E]/20 border border-[#3E3E3E] hover:border-[#F43F5E]/50 text-[#9CA3AF] hover:text-[#FDA4AF] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

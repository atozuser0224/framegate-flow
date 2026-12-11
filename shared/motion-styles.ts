import {
  resolveTokenValue,
  type FigmaNode,
  type MotionPreset,
  type NodeMotionConfig,
  type ThemeMode
} from "./figma-schema.js";

export const MOTION_KEYFRAMES_CSS = `
@keyframes fgFadeUp {
  from { opacity: 0; transform: translateY(var(--fg-dist, 16px)) scale(var(--fg-scale, 1)) rotate(var(--fg-rot, 0deg)); }
  to { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
}
@keyframes fgFadeDown {
  from { opacity: 0; transform: translateY(calc(var(--fg-dist, 16px) * -1)) scale(var(--fg-scale, 1)) rotate(var(--fg-rot, 0deg)); }
  to { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
}
@keyframes fgScalePop {
  from { opacity: 0; transform: scale(var(--fg-scale, 0.88)) rotate(var(--fg-rot, 0deg)); }
  to { opacity: 1; transform: scale(1) rotate(0deg); }
}
@keyframes fgSlideLeft {
  from { opacity: 0; transform: translateX(var(--fg-dist, 28px)) scale(var(--fg-scale, 1)); }
  to { opacity: 1; transform: translateX(0) scale(1); }
}
@keyframes fgSlideRight {
  from { opacity: 0; transform: translateX(calc(var(--fg-dist, 28px) * -1)) scale(var(--fg-scale, 1)); }
  to { opacity: 1; transform: translateX(0) scale(1); }
}
@keyframes fgSpringBounce {
  0% { opacity: 0; transform: scale(var(--fg-scale, 0.86)) translateY(calc(var(--fg-dist, 10px) * 0.6)); }
  60% { opacity: 1; transform: scale(1.04) translateY(-2px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes fgPulseGlow {
  0%, 100% { box-shadow: 0 0 0 0 rgba(94, 106, 210, 0.34); transform: scale(1); }
  50% { box-shadow: 0 0 0 var(--fg-dist, 8px) rgba(94, 106, 210, 0); transform: scale(var(--fg-scale, 1.02)); }
}
@keyframes fgFloatBob {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(calc(var(--fg-dist, 8px) * -1)) rotate(var(--fg-rot, 0deg)); }
}
@keyframes fgShakeWiggle {
  0%, 100% { transform: translateX(0) rotate(0deg); }
  20% { transform: translateX(calc(var(--fg-dist, 6px) * -1)) rotate(calc(var(--fg-rot, 3deg) * -1)); }
  40% { transform: translateX(var(--fg-dist, 6px)) rotate(var(--fg-rot, 3deg)); }
  60% { transform: translateX(calc(var(--fg-dist, 6px) * -0.6)) rotate(calc(var(--fg-rot, 3deg) * -0.6)); }
  80% { transform: translateX(calc(var(--fg-dist, 6px) * 0.6)) rotate(calc(var(--fg-rot, 3deg) * 0.6)); }
}
@keyframes fgFlipIn {
  from { opacity: 0; transform: perspective(700px) rotateX(var(--fg-rot, 24deg)) scale(var(--fg-scale, 0.94)); }
  to { opacity: 1; transform: perspective(700px) rotateX(0deg) scale(1); }
}
.fg-motion-hover {
  transition: transform var(--fg-dur, 200ms) var(--fg-ease, cubic-bezier(0.34, 1.56, 0.64, 1)), filter 180ms ease, box-shadow 180ms ease;
}
.fg-motion-hover:hover {
  transform: translateY(calc(var(--fg-dist, 3px) * -1)) scale(var(--fg-scale, 1.03)) rotate(var(--fg-rot, 0deg));
  filter: brightness(1.07);
}
.fg-motion-hover:active {
  transform: scale(0.97);
}
.fg-motion-press {
  transition: transform var(--fg-dur, 140ms) var(--fg-ease, cubic-bezier(0.22, 1, 0.36, 1));
}
.fg-motion-press:active {
  transform: scale(var(--fg-scale, 0.94)) rotate(var(--fg-rot, 0deg));
}
@keyframes fgPageDissolve {
  from { opacity: 0.15; }
  to { opacity: 1; }
}
@keyframes fgPageSlideOver {
  from { opacity: 0; transform: translateX(32px); }
  to { opacity: 1; transform: translateX(0); }
}
@keyframes fgPageSmartAnimate {
  from { opacity: 0.4; transform: scale(0.985) translateY(8px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes fgModalPop {
  from { opacity: 0; transform: scale(0.94) translateY(10px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
`;

function keyframeNameForPreset(preset: MotionPreset): string | null {
  switch (preset) {
    case "FADE_UP":
      return "fgFadeUp";
    case "FADE_DOWN":
      return "fgFadeDown";
    case "SCALE_POP":
      return "fgScalePop";
    case "SLIDE_LEFT":
      return "fgSlideLeft";
    case "SLIDE_RIGHT":
      return "fgSlideRight";
    case "SPRING_BOUNCE":
      return "fgSpringBounce";
    case "PULSE_GLOW":
      return "fgPulseGlow";
    case "FLOAT_BOB":
      return "fgFloatBob";
    case "SHAKE_WIGGLE":
      return "fgShakeWiggle";
    case "FLIP_IN":
      return "fgFlipIn";
    case "STAGGER_CHILDREN":
      return "fgFadeUp";
    case "NONE":
    default:
      return null;
  }
}

export function resolveMotionDurationMs(
  motion: NodeMotionConfig,
  mode: ThemeMode | undefined
): number {
  if (typeof motion.durationMs === "number" && motion.durationMs > 0) {
    return motion.durationMs;
  }
  const raw = resolveTokenValue(mode, motion.durationToken ?? "motion.duration.normal");
  if (typeof raw === "number" && raw > 0) return raw;
  if (motion.preset === "PULSE_GLOW" || motion.preset === "FLOAT_BOB") return 1800;
  return 280;
}

export function resolveMotionEasing(
  motion: NodeMotionConfig,
  mode: ThemeMode | undefined
): string {
  if (motion.easingCustom && motion.easingCustom.trim()) {
    return motion.easingCustom.trim();
  }
  const raw = resolveTokenValue(mode, motion.easingToken ?? "motion.easing.standard");
  return typeof raw === "string" ? raw : "cubic-bezier(0.22, 1, 0.36, 1)";
}

export function resolveNodeMotionProps(
  node: FigmaNode,
  mode: ThemeMode | undefined,
  siblingIndex = 0,
  parentMotion?: NodeMotionConfig
): {
  stylePatch: Record<string, string | number>;
  className: string;
} {
  const inheritedStaggerDelay =
    parentMotion?.preset === "STAGGER_CHILDREN"
      ? (parentMotion.delayMs ?? 0) +
        siblingIndex * (parentMotion.staggerMs ?? 80)
      : 0;

  let effectiveMotion: NodeMotionConfig | undefined;
  if (node.motion && node.motion.preset !== "NONE") {
    effectiveMotion =
      inheritedStaggerDelay > 0 && node.motion.preset !== "STAGGER_CHILDREN"
        ? {
            ...node.motion,
            delayMs: (node.motion.delayMs ?? 0) + inheritedStaggerDelay
          }
        : node.motion;
  } else if (parentMotion?.preset === "STAGGER_CHILDREN") {
    effectiveMotion = {
      preset: "FADE_UP" as const,
      trigger: parentMotion.trigger,
      durationToken: parentMotion.durationToken,
      easingToken: parentMotion.easingToken,
      durationMs: parentMotion.durationMs,
      easingCustom: parentMotion.easingCustom,
      distancePx: parentMotion.distancePx,
      scaleFrom: parentMotion.scaleFrom,
      rotateDeg: parentMotion.rotateDeg,
      delayMs: inheritedStaggerDelay
    };
  }

  if (!effectiveMotion || effectiveMotion.preset === "NONE") {
    return { stylePatch: {}, className: "" };
  }

  const durationMs = resolveMotionDurationMs(effectiveMotion, mode);
  const easing = resolveMotionEasing(effectiveMotion, mode);
  const cssVars: Record<string, string | number> = {
    "--fg-dur": `${durationMs}ms`,
    "--fg-ease": easing
  };
  if (effectiveMotion.distancePx !== undefined) {
    cssVars["--fg-dist"] = `${effectiveMotion.distancePx}px`;
  }
  if (effectiveMotion.scaleFrom !== undefined) {
    cssVars["--fg-scale"] = effectiveMotion.scaleFrom;
  }
  if (effectiveMotion.rotateDeg !== undefined) {
    cssVars["--fg-rot"] = `${effectiveMotion.rotateDeg}deg`;
  }

  if (effectiveMotion.trigger === "ON_HOVER") {
    return { stylePatch: cssVars, className: "fg-motion-hover" };
  }
  if (effectiveMotion.trigger === "ON_PRESS") {
    return { stylePatch: cssVars, className: "fg-motion-press" };
  }

  const keyframe = keyframeNameForPreset(effectiveMotion.preset);
  if (!keyframe) {
    return { stylePatch: {}, className: "" };
  }

  if (
    effectiveMotion.preset === "STAGGER_CHILDREN" &&
    node.motion?.preset === "STAGGER_CHILDREN"
  ) {
    return { stylePatch: {}, className: "" };
  }

  const delayMs = effectiveMotion.delayMs ?? 0;
  const isInfinite =
    effectiveMotion.repeat === "infinite" ||
    effectiveMotion.trigger === "LOOP_AMBIENT" ||
    effectiveMotion.preset === "PULSE_GLOW" ||
    effectiveMotion.preset === "FLOAT_BOB";

  return {
    stylePatch: {
      ...cssVars,
      animation: isInfinite
        ? `${keyframe} ${Math.max(400, durationMs)}ms ${easing} ${delayMs}ms infinite`
        : `${keyframe} ${durationMs}ms ${easing} ${delayMs}ms both`
    },
    className: ""
  };
}

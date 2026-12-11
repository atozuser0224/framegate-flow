import type {
  MotionPreset,
  MotionTrigger,
  NodeMotionConfig
} from "./figma-schema.js";

export interface MotionPresetMeta {
  preset: MotionPreset;
  label: string;
  description: string;
  defaultTrigger: MotionTrigger;
  defaultDurationMs: number;
  defaultDistancePx?: number;
  defaultScaleFrom?: number;
  defaultRotateDeg?: number;
  defaultStaggerMs?: number;
  defaultRepeat?: "once" | "infinite";
}

export const MOTION_PRESET_CATALOG: MotionPresetMeta[] = [
  {
    preset: "FADE_UP",
    label: "Fade Up",
    description: "아래에서 위로 부드럽게 떠오르며 등장",
    defaultTrigger: "ON_MOUNT",
    defaultDurationMs: 320,
    defaultDistancePx: 16,
    defaultScaleFrom: 1,
    defaultRotateDeg: 0
  },
  {
    preset: "FADE_DOWN",
    label: "Fade Down",
    description: "위에서 아래로 가볍게 내려오며 등장",
    defaultTrigger: "ON_MOUNT",
    defaultDurationMs: 320,
    defaultDistancePx: 16,
    defaultScaleFrom: 1,
    defaultRotateDeg: 0
  },
  {
    preset: "SCALE_POP",
    label: "Scale Pop",
    description: "작은 비율에서 톡 확대되며 강조 등장",
    defaultTrigger: "ON_MOUNT",
    defaultDurationMs: 260,
    defaultDistancePx: 0,
    defaultScaleFrom: 0.88,
    defaultRotateDeg: 0
  },
  {
    preset: "SLIDE_LEFT",
    label: "Slide Left",
    description: "오른쪽에서 왼쪽으로 슬라이드 진입",
    defaultTrigger: "ON_PAGE_ENTER",
    defaultDurationMs: 340,
    defaultDistancePx: 28,
    defaultScaleFrom: 1,
    defaultRotateDeg: 0
  },
  {
    preset: "SLIDE_RIGHT",
    label: "Slide Right",
    description: "왼쪽에서 오른쪽으로 슬라이드 진입",
    defaultTrigger: "ON_PAGE_ENTER",
    defaultDurationMs: 340,
    defaultDistancePx: 28,
    defaultScaleFrom: 1,
    defaultRotateDeg: 0
  },
  {
    preset: "SPRING_BOUNCE",
    label: "Spring Bounce",
    description: "탄성 있는 스프링 감속으로 쫀득하게 반응",
    defaultTrigger: "ON_HOVER",
    defaultDurationMs: 240,
    defaultDistancePx: 3,
    defaultScaleFrom: 1.04,
    defaultRotateDeg: 0
  },
  {
    preset: "FLOAT_BOB",
    label: "Float Bob",
    description: "공중에 떠 있듯 위아래로 은은하게 부유",
    defaultTrigger: "LOOP_AMBIENT",
    defaultDurationMs: 2200,
    defaultDistancePx: 8,
    defaultScaleFrom: 1,
    defaultRotateDeg: 1,
    defaultRepeat: "infinite"
  },
  {
    preset: "PULSE_GLOW",
    label: "Pulse Glow",
    description: "상태 배지·알림 주위로 파동 글로우 반복",
    defaultTrigger: "LOOP_AMBIENT",
    defaultDurationMs: 1800,
    defaultDistancePx: 8,
    defaultScaleFrom: 1.02,
    defaultRotateDeg: 0,
    defaultRepeat: "infinite"
  },
  {
    preset: "SHAKE_WIGGLE",
    label: "Shake Wiggle",
    description: "좌우로 재치 있게 흔들리며 시선 집중",
    defaultTrigger: "ON_MOUNT",
    defaultDurationMs: 460,
    defaultDistancePx: 6,
    defaultScaleFrom: 1,
    defaultRotateDeg: 4
  },
  {
    preset: "FLIP_IN",
    label: "3D Flip In",
    description: "입체 원근감으로 회전하며 카드 전개",
    defaultTrigger: "ON_MOUNT",
    defaultDurationMs: 420,
    defaultDistancePx: 0,
    defaultScaleFrom: 0.94,
    defaultRotateDeg: 22
  },
  {
    preset: "STAGGER_CHILDREN",
    label: "Stagger Children",
    description: "하위 카드·목록을 일정 간격으로 순차 등장",
    defaultTrigger: "ON_PAGE_ENTER",
    defaultDurationMs: 300,
    defaultDistancePx: 16,
    defaultScaleFrom: 1,
    defaultRotateDeg: 0,
    defaultStaggerMs: 85
  },
  {
    preset: "NONE",
    label: "None",
    description: "모션 없음",
    defaultTrigger: "ON_MOUNT",
    defaultDurationMs: 280
  }
];

export const EASING_PRESETS = [
  { label: "Smooth", value: "cubic-bezier(0.22, 1, 0.36, 1)" },
  { label: "Spring", value: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
  { label: "Crisp Snap", value: "cubic-bezier(0.16, 1, 0.3, 1)" },
  { label: "Ease In-Out", value: "cubic-bezier(0.45, 0, 0.55, 1)" },
  { label: "Linear", value: "linear" }
] as const;

export function parseMotionPrompt(prompt: string): NodeMotionConfig {
  const lower = prompt.toLowerCase();

  let preset: MotionPreset = "FADE_UP";
  if (/스태거|순차|차례|연달아|stagger/i.test(lower)) {
    preset = "STAGGER_CHILDREN";
  } else if (/둥실|떠다니|부유|둥둥|float|bob/i.test(lower)) {
    preset = "FLOAT_BOB";
  } else if (/흔들|진동|덜덜|wiggle|shake/i.test(lower)) {
    preset = "SHAKE_WIGGLE";
  } else if (/뒤집|플립|입체|flip/i.test(lower)) {
    preset = "FLIP_IN";
  } else if (/펄스|반짝|빛|글로우|숨쉬|pulse|glow/i.test(lower)) {
    preset = "PULSE_GLOW";
  } else if (/스프링|쫀득|튕기|통통|바운스|spring|bounce/i.test(lower)) {
    preset = "SPRING_BOUNCE";
  } else if (/커지|확대|팝|톡|pop|scale|zoom/i.test(lower)) {
    preset = "SCALE_POP";
  } else if (/위에서|내려오|fade\s*down/i.test(lower)) {
    preset = "FADE_DOWN";
  } else if (/오른쪽에서|왼쪽으로|slide\s*left/i.test(lower)) {
    preset = "SLIDE_LEFT";
  } else if (/왼쪽에서|오른쪽으로|slide\s*right/i.test(lower)) {
    preset = "SLIDE_RIGHT";
  } else if (/슬라이드|slide/i.test(lower)) {
    preset = "SLIDE_LEFT";
  }

  const meta =
    MOTION_PRESET_CATALOG.find((m) => m.preset === preset) ??
    MOTION_PRESET_CATALOG[0];

  let trigger: MotionTrigger = meta.defaultTrigger;
  if (/호버|마우스|hover/i.test(lower)) {
    trigger = "ON_HOVER";
  } else if (/클릭|누를|터치|눌렀|press|tap/i.test(lower)) {
    trigger = "ON_PRESS";
  } else if (/계속|무한|반복|항상|loop|infinite/i.test(lower)) {
    trigger = "LOOP_AMBIENT";
  } else if (/페이지|전환|들어가|enter/i.test(lower)) {
    trigger = "ON_PAGE_ENTER";
  } else if (/처음|등장|열릴|mount/i.test(lower)) {
    trigger = "ON_MOUNT";
  }

  let durationMs = meta.defaultDurationMs;
  const secMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:초|s\b)/);
  const msMatch = lower.match(/(\d+)\s*ms/);
  if (msMatch) {
    durationMs = Math.min(3000, Math.max(60, Number(msMatch[1])));
  } else if (secMatch) {
    durationMs = Math.min(3000, Math.max(60, Math.round(Number(secMatch[1]) * 1000)));
  } else if (/빠르|재빠르|즉시|fast|quick/i.test(lower)) {
    durationMs = 170;
  } else if (/천천히|느리|은은|여유|slow|gentle/i.test(lower)) {
    durationMs = preset === "FLOAT_BOB" || preset === "PULSE_GLOW" ? 2400 : 540;
  }

  let delayMs = 0;
  const delayMatch = lower.match(/(?:지연|뒤에|delay)\s*(\d+(?:\.\d+)?)\s*(ms|초|s)?/);
  if (delayMatch) {
    const num = Number(delayMatch[1]);
    delayMs =
      delayMatch[2] === "초" || delayMatch[2] === "s"
        ? Math.round(num * 1000)
        : Math.round(num);
  }

  let staggerMs = meta.defaultStaggerMs ?? 85;
  const staggerMatch = lower.match(/(?:간격|stagger)\s*(\d+)\s*(ms)?/);
  if (staggerMatch) {
    staggerMs = Math.min(400, Math.max(20, Number(staggerMatch[1])));
  }

  let distancePx = meta.defaultDistancePx ?? 16;
  const distMatch = lower.match(/(\d+)\s*px/);
  if (distMatch) {
    distancePx = Math.min(80, Math.max(0, Number(distMatch[1])));
  }

  let scaleFrom = meta.defaultScaleFrom ?? 1;
  if (trigger === "ON_HOVER" && preset === "SPRING_BOUNCE") {
    scaleFrom = 1.05;
  } else if (trigger === "ON_PRESS") {
    scaleFrom = 0.94;
  }

  let rotateDeg = meta.defaultRotateDeg ?? 0;
  const degMatch = lower.match(/(-?\d+)\s*(?:도|deg)/);
  if (degMatch) {
    rotateDeg = Math.min(45, Math.max(-45, Number(degMatch[1])));
  }

  const easingCustom =
    preset === "SPRING_BOUNCE" || /쫀득|탄성|스프링|spring/i.test(lower)
      ? "cubic-bezier(0.34, 1.56, 0.64, 1)"
      : "cubic-bezier(0.22, 1, 0.36, 1)";

  const repeat: "once" | "infinite" =
    trigger === "LOOP_AMBIENT" ||
    /계속|무한|반복|loop|infinite/i.test(lower)
      ? "infinite"
      : meta.defaultRepeat ?? "once";

  return {
    preset,
    trigger,
    durationToken: "motion.duration.normal",
    easingToken:
      easingCustom.includes("1.56")
        ? "motion.easing.spring"
        : "motion.easing.standard",
    durationMs,
    easingCustom,
    delayMs,
    staggerMs,
    distancePx,
    scaleFrom,
    rotateDeg,
    repeat
  };
}

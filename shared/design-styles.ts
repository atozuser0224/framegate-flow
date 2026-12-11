import {
  DEFAULT_MOTION_TOKENS,
  type ChatPromptOption,
  type DesignStyleLanguage,
  type ReferenceCard,
  type ThemeMode
} from "./figma-schema.js";

export type ColorMoodId =
  | "midnight-aurora"
  | "ocean-light"
  | "emerald-forest"
  | "coral-sunset"
  | "monochrome-slate";

export type DensityMotionId =
  | "airy-spring"
  | "compact-crisp"
  | "rounded-stagger";

export const STYLE_LANGUAGE_OPTIONS: ChatPromptOption[] = [
  {
    id: "minimal",
    label: "미니멀 에디토리얼 (Linear · Notion 스타일)",
    description: "절제된 1px 보더 · 명쾌한 타이포 위계 · 불필요한 장식 없는 실무형",
    value: "미니멀 에디토리얼",
    stylePreview: "minimal",
    swatches: ["#0B0D11", "#141820", "#3B82F6", "#F4F6FA"]
  },
  {
    id: "soft_bento",
    label: "소프트 클린 (토스 · 애플 스타일)",
    description: "넉넉한 여백과 맑은 표면 대비 · 깔끔한 한국형 프로덕트 감성",
    value: "소프트 벤토",
    stylePreview: "soft_bento",
    swatches: ["#F2F4F6", "#FFFFFF", "#3182F6", "#191F28"]
  },
  {
    id: "material",
    label: "머터리얼 디자인 3 (톤 서피스)",
    description: "보더 대신 배경 명암으로 영역을 구분하는 정돈된 입체 레이어",
    value: "머터리얼 디자인",
    stylePreview: "material",
    swatches: ["#F8FAFC", "#EFF3F9", "#2563EB", "#0F172A"]
  },
  {
    id: "glassmorphism",
    label: "프로스트 글래스 (차분한 반투명)",
    description: "과한 네온 없이 절제된 슬레이트 반투명 유리와 얇은 하이라이트",
    value: "글래스모피즘",
    stylePreview: "glassmorphism",
    swatches: ["#0F141E", "#192130", "#38BDF8", "#F8FAFC"]
  },
  {
    id: "neobrutalism",
    label: "네오 브루탈리즘 (에디토리얼 팝)",
    description: "선명한 2px 잉크 보더 · 오프셋 그림자 · 대담한 타이포",
    value: "네오 브루탈리즘",
    stylePreview: "neobrutalism",
    swatches: ["#FEF9C3", "#FFFFFF", "#EF4444", "#111827"]
  }
];

export const COLOR_MOOD_OPTIONS: ChatPromptOption[] = [
  {
    id: "ocean-light",
    label: "클린 화이트 · 코발트 블루",
    description: "가장 범용적인 맑은 화이트 바탕과 선명한 블루 포인트",
    value: "오션 블루·화이트",
    swatches: ["#F6F8FB", "#FFFFFF", "#2563EB", "#0F172A"]
  },
  {
    id: "monochrome-slate",
    label: "웜 페이퍼 · 슬레이트 잉크",
    description: "노션·에디토리얼 계열의 눈이 편한 중성 톤",
    value: "모노크롬·슬레이트",
    swatches: ["#FAF9F5", "#FFFFFF", "#18181B", "#3F3F46"]
  },
  {
    id: "midnight-aurora",
    label: "딥 슬레이트 다크 · 인디고",
    description: "Linear/Vercel 스타일의 차분한 다크 서피스",
    value: "미드나잇 퍼플·시안",
    swatches: ["#0B0D11", "#141820", "#3B82F6", "#F4F6FA"]
  },
  {
    id: "emerald-forest",
    label: "세이지 라이트 · 딥 에메랄드",
    description: "핀테크·헬스케어에 어울리는 안정적인 그린 포인트",
    value: "에메랄드·포레스트",
    swatches: ["#F4FBF8", "#FFFFFF", "#059669", "#064E3B"]
  },
  {
    id: "coral-sunset",
    label: "크림 · 웜 코랄",
    description: "생활·커머스 서비스용 따뜻한 뉴트럴 톤",
    value: "코랄·선셋 웜",
    swatches: ["#FFF9F5", "#FFFFFF", "#EA580C", "#27140A"]
  }
];

export const DENSITY_MOTION_OPTIONS: ChatPromptOption[] = [
  {
    id: "airy-spring",
    label: "여유로운 여백 + 쫀득한 스프링 모션",
    description: "넓은 패딩과 탄성 있는 Spring Bounce 인터랙션",
    value: "여유로운 여백 + 스프링 모션"
  },
  {
    id: "compact-crisp",
    label: "컴팩트 고밀도 + 빠르고 절제된 모션",
    description: "한 화면에 많은 정보를 담고 160ms Fast 전환 적용",
    value: "컴팩트 밀도 + 빠른 모션"
  },
  {
    id: "rounded-stagger",
    label: "시원한 둥근 카드 + 순차 스태거 등장",
    description: "부드러운 곡률과 카드들이 차례로 떠오르는 모션",
    value: "둥근 카드 + 순차 스태거"
  }
];

export function detectStyleLanguageFromText(text: string): DesignStyleLanguage | null {
  const s = text.toLowerCase();
  if (/글래스|glass|유리|반투명|블러|blur|frost/i.test(s)) return "glassmorphism";
  if (/머터리얼|material|매터리얼|구글|tonal|엘리베이션/i.test(s)) return "material";
  if (/브루탈|brutal|팝|만화|두꺼운\s*테두리|키치/i.test(s)) return "neobrutalism";
  if (/벤토|bento|토스|toss|소프트|둥글/i.test(s)) return "soft_bento";
  if (/미니멀|minimal|리니어|linear|에디토리얼|editorial|모노/i.test(s)) return "minimal";
  return null;
}

export function detectColorMoodFromText(text: string): ColorMoodId | null {
  const s = text.toLowerCase();
  if (/퍼플|보라|네온|사이버|미드나잇|다크|밤|오로라/i.test(s)) return "midnight-aurora";
  if (/블루|파랑|오션|클린|화이트|스카이|밝은/i.test(s)) return "ocean-light";
  if (/에메랄드|그린|초록|민트|포레스트/i.test(s)) return "emerald-forest";
  if (/코랄|선셋|오렌지|웜|따뜻|버터|옐로우|레드/i.test(s)) return "coral-sunset";
  if (/모노크롬|무채색|블랙|흑백|슬레이트|그레이/i.test(s)) return "monochrome-slate";
  return null;
}

export function detectDensityMotionFromText(text: string): DensityMotionId | null {
  const s = text.toLowerCase();
  if (/스프링|쫀득|탄성|여유|넓/i.test(s)) return "airy-spring";
  if (/컴팩트|고밀도|좁|빠른|절제|정보/i.test(s)) return "compact-crisp";
  if (/스태거|순차|둥근|차례/i.test(s)) return "rounded-stagger";
  return null;
}

interface PaletteConfig {
  isDark: boolean;
  bgCanvas: string;
  bgSurface: string;
  border: string;
  brand: string;
  textPrimary: string;
  textSecondary: string;
  textOnBrand: string;
  danger: string;
  glowA: string;
  glowB: string;
  glassFillDark: string;
  glassFillLight: string;
  materialCanvas: string;
  materialSurface: string;
  brutalCanvas: string;
}

const MOOD_PALETTES: Record<ColorMoodId, PaletteConfig> = {
  "midnight-aurora": {
    isDark: true,
    bgCanvas: "#0B0D11",
    bgSurface: "#131720",
    border: "#252B37",
    brand: "#3B82F6",
    textPrimary: "#F4F6FA",
    textSecondary: "#94A3B8",
    textOnBrand: "#FFFFFF",
    danger: "#EF4444",
    glowA: "rgba(59, 130, 246, 0.14)",
    glowB: "rgba(148, 163, 184, 0.08)",
    glassFillDark: "rgba(255, 255, 255, 0.045)",
    glassFillLight: "rgba(255, 255, 255, 0.72)",
    materialCanvas: "#111318",
    materialSurface: "#1B1E26",
    brutalCanvas: "#EDE9FE"
  },
  "ocean-light": {
    isDark: false,
    bgCanvas: "#EEF4FC",
    bgSurface: "#FFFFFF",
    border: "#D4E0F0",
    brand: "#2563EB",
    textPrimary: "#0F172A",
    textSecondary: "#475569",
    textOnBrand: "#FFFFFF",
    danger: "#DC2626",
    glowA: "rgba(37, 99, 235, 0.22)",
    glowB: "rgba(14, 165, 233, 0.22)",
    glassFillDark: "rgba(255, 255, 255, 0.10)",
    glassFillLight: "rgba(255, 255, 255, 0.62)",
    materialCanvas: "#F5F7FF",
    materialSurface: "#E8EEFA",
    brutalCanvas: "#DBEAFE"
  },
  "emerald-forest": {
    isDark: false,
    bgCanvas: "#ECFDF5",
    bgSurface: "#FFFFFF",
    border: "#CBECE0",
    brand: "#059669",
    textPrimary: "#064E3B",
    textSecondary: "#2F6B59",
    textOnBrand: "#FFFFFF",
    danger: "#DC2626",
    glowA: "rgba(16, 185, 129, 0.28)",
    glowB: "rgba(52, 211, 153, 0.22)",
    glassFillDark: "rgba(16, 185, 129, 0.12)",
    glassFillLight: "rgba(255, 255, 255, 0.66)",
    materialCanvas: "#F1F8F5",
    materialSurface: "#E0F0E9",
    brutalCanvas: "#D1FAE5"
  },
  "coral-sunset": {
    isDark: false,
    bgCanvas: "#FFF7ED",
    bgSurface: "#FFFFFF",
    border: "#F6D9BE",
    brand: "#EA580C",
    textPrimary: "#27140A",
    textSecondary: "#6E4A35",
    textOnBrand: "#FFFFFF",
    danger: "#DC2626",
    glowA: "rgba(249, 115, 22, 0.26)",
    glowB: "rgba(244, 63, 94, 0.22)",
    glassFillDark: "rgba(249, 115, 22, 0.11)",
    glassFillLight: "rgba(255, 255, 255, 0.65)",
    materialCanvas: "#FFF6F0",
    materialSurface: "#FCEBDF",
    brutalCanvas: "#FEF08A"
  },
  "monochrome-slate": {
    isDark: false,
    bgCanvas: "#F4F4F5",
    bgSurface: "#FFFFFF",
    border: "#D4D4D8",
    brand: "#18181B",
    textPrimary: "#09090B",
    textSecondary: "#52525B",
    textOnBrand: "#FFFFFF",
    danger: "#E11D48",
    glowA: "rgba(113, 113, 122, 0.20)",
    glowB: "rgba(24, 24, 27, 0.14)",
    glassFillDark: "rgba(255, 255, 255, 0.09)",
    glassFillLight: "rgba(255, 255, 255, 0.72)",
    materialCanvas: "#F5F5F5",
    materialSurface: "#EAEAEA",
    brutalCanvas: "#F4F4F5"
  }
};

const STYLE_LABELS: Record<DesignStyleLanguage, string> = {
  glassmorphism: "Glassmorphism Frost",
  material: "Material Design 3",
  neobrutalism: "Neo-Brutalism Pop",
  soft_bento: "Soft Bento",
  minimal: "Minimal Editorial"
};

export function buildThemeAndReferenceForStyle(params: {
  styleLanguage: DesignStyleLanguage;
  colorMood?: ColorMoodId;
  densityMotion?: DensityMotionId;
  suffixId?: string;
}): { themeMode: ThemeMode; reference: ReferenceCard } {
  const moodId: ColorMoodId =
    params.colorMood ??
    (params.styleLanguage === "glassmorphism"
      ? "midnight-aurora"
      : params.styleLanguage === "neobrutalism"
        ? "coral-sunset"
        : params.styleLanguage === "minimal"
          ? "midnight-aurora"
          : "ocean-light");
  const density: DensityMotionId = params.densityMotion ?? "rounded-stagger";
  const pal = MOOD_PALETTES[moodId];

  const padCard =
    density === "compact-crisp" ? 16 : density === "airy-spring" ? 26 : 22;
  const gapMd =
    density === "compact-crisp" ? 12 : density === "airy-spring" ? 20 : 16;

  let isDark = pal.isDark;
  let bgCanvas = pal.bgCanvas;
  let bgSurface = pal.bgSurface;
  let border = pal.border;
  const brand = pal.brand;
  let textPrimary = pal.textPrimary;
  let textSecondary = pal.textSecondary;
  const textOnBrand = pal.textOnBrand;

  let radiusCard = 12;
  let radiusButton = 8;
  let radiusBadge = 8;
  let strokeWidth = 1;
  let backdropBlur = 0;
  let glassFill = "";
  let canvasGradient = "";
  let surfaceShadow = "none";
  let buttonShadow = "none";
  let summary = "";

  if (params.styleLanguage === "glassmorphism") {
    isDark = moodId === "midnight-aurora" ? true : pal.isDark;
    bgCanvas = isDark ? "#0D1117" : pal.bgCanvas;
    bgSurface = isDark ? "#161B22" : "#FFFFFF";
    border = isDark ? "#30363D" : "#D0D7DE";
    glassFill = isDark ? pal.glassFillDark : pal.glassFillLight;
    backdropBlur = 14;
    radiusCard = 16;
    radiusButton = 10;
    radiusBadge = 10;
    strokeWidth = 1;
    canvasGradient = isDark
      ? `radial-gradient(circle at 18% 8%, ${pal.glowA}, transparent 42%), ${bgCanvas}`
      : `radial-gradient(circle at 18% 8%, ${pal.glowA}, transparent 42%), ${bgCanvas}`;
    surfaceShadow = isDark
      ? "0 8px 24px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.09)"
      : "0 4px 16px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.85)";
    buttonShadow = "none";
    summary = "프로스트 글래스: 과도한 네온 그라데이션을 배제하고 얇은 하이라이트와 반투명 슬레이트 톤을 적용했어요.";
  } else if (params.styleLanguage === "material") {
    bgCanvas = pal.materialCanvas;
    bgSurface = pal.materialSurface;
    border = isDark ? "#383542" : "#DCD5EA";
    radiusCard = 24;
    radiusButton = 999;
    radiusBadge = 16;
    strokeWidth = 0;
    surfaceShadow = isDark
      ? "0 6px 20px rgba(0, 0, 0, 0.38)"
      : "0 4px 16px rgba(15, 23, 42, 0.08)";
    buttonShadow = isDark
      ? "0 2px 10px rgba(0,0,0,0.4)"
      : "0 2px 8px rgba(15, 23, 42, 0.14)";
    summary = "머터리얼 디자인 3: 톤별 입체 컨테이너와 둥근 알약(Pill) CTA, 엘리베이션 그림자를 적용했어요.";
  } else if (params.styleLanguage === "neobrutalism") {
    isDark = false;
    bgCanvas = pal.brutalCanvas;
    bgSurface = "#FFFFFF";
    border = "#111827";
    textPrimary = "#111827";
    textSecondary = "#374151";
    radiusCard = 6;
    radiusButton = 4;
    radiusBadge = 4;
    strokeWidth = 2;
    surfaceShadow = "5px 5px 0px #111827";
    buttonShadow = "3px 3px 0px #111827";
    summary = "네오 브루탈리즘: 2px 굵은 블랙 보더와 선명한 오프셋 그림자, 고대비 팝 컬러를 적용했어요.";
  } else if (params.styleLanguage === "soft_bento") {
    radiusCard = 20;
    radiusButton = 14;
    radiusBadge = 16;
    strokeWidth = 1;
    surfaceShadow = isDark
      ? "0 10px 26px rgba(0, 0, 0, 0.35)"
      : "0 8px 24px rgba(15, 23, 42, 0.06)";
    summary = "소프트 벤토: 넉넉한 곡률과 부드러운 그림자로 편안하고 직관적인 카드 그리드를 적용했어요.";
  } else {
    radiusCard = 10;
    radiusButton = 8;
    radiusBadge = 6;
    strokeWidth = 1;
    surfaceShadow = "none";
    summary = "미니멀 에디토리얼: 1px 헤어라인 보더와 명쾌한 타이포 위계로 군더더기 없이 정돈했어요.";
  }

  const keySuffix = params.suffixId ?? `${params.styleLanguage}-${moodId}`;
  const modeId = `mode-${keySuffix}`;
  const refId = `ref-${keySuffix}`;
  const title = `${STYLE_LABELS[params.styleLanguage]} · ${
    COLOR_MOOD_OPTIONS.find((m) => m.id === moodId)?.label ?? moodId
  }`;

  const themeMode: ThemeMode = {
    modeId,
    name: title,
    sourceReferenceId: refId,
    isDark,
    styleLanguage: params.styleLanguage,
    tokens: {
      "color.bg.canvas": bgCanvas,
      "color.bg.surface": bgSurface,
      "color.border": border,
      "color.brand.primary": brand,
      "color.text.primary": textPrimary,
      "color.text.secondary": textSecondary,
      "color.text.onBrand": textOnBrand,
      "color.danger": pal.danger,
      "font.family.sans":
        params.styleLanguage === "neobrutalism"
          ? "'Space Grotesk', Pretendard, Inter, sans-serif"
          : "Pretendard, Inter, -apple-system, sans-serif",
      "font.size.title": 26,
      "font.size.heading": 17,
      "font.size.body": density === "compact-crisp" ? 13 : 14,
      "font.size.caption": 12,
      "space.padding.card": padCard,
      "space.padding.buttonX": density === "compact-crisp" ? 13 : 17,
      "space.padding.buttonY": density === "compact-crisp" ? 7 : 10,
      "space.gap.md": gapMd,
      "space.gap.sm": Math.max(6, Math.round(gapMd / 2)),
      "space.none": 0,
      "radius.card": radiusCard,
      "radius.button": radiusButton,
      "radius.badge": radiusBadge,
      "radius.none": 0,
      "surface.style": params.styleLanguage,
      "surface.strokeWidth": strokeWidth,
      "surface.backdropBlur": backdropBlur,
      "surface.glassFill": glassFill,
      "surface.canvasGradient": canvasGradient,
      "surface.shadow": surfaceShadow,
      "surface.buttonShadow": buttonShadow,
      ...DEFAULT_MOTION_TOKENS
    }
  };

  const reference: ReferenceCard = {
    id: refId,
    title,
    url: `https://framegate.design/${params.styleLanguage}`,
    themeModeId: modeId,
    summary,
    layoutPattern: "SIDEBAR_DASHBOARD",
    swatches: [bgCanvas, bgSurface, brand, textPrimary],
    metrics: {
      paddingCard: padCard,
      gapMd,
      radiusCard,
      fontBody: density === "compact-crisp" ? 13 : 14
    },
    extractedAt: new Date().toISOString()
  };

  return { themeMode, reference };
}

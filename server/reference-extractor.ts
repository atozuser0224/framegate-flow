import {
  DEFAULT_MOTION_TOKENS,
  type ReferenceCard,
  type ThemeMode
} from "../shared/figma-schema.js";

interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

interface Oklab {
  L: number;
  a: number;
  b: number;
}

interface Oklch {
  L: number;
  C: number;
  H: number;
}

interface ColorSample {
  hex: string;
  oklch: Oklch;
  oklab: Oklab;
  weight: number;
  areaRatio?: number;
}

interface DomTelemetry {
  url: string;
  title: string;
  hasSidebar: boolean;
  canvasSamples: Array<{ color: string; weight: number }>;
  surfaceSamples: Array<{
    color: string;
    borderColor: string;
    padding: number;
    radius: number;
    weight: number;
  }>;
  interactiveSamples: Array<{
    color: string;
    borderColor: string;
    radius: number;
    height: number;
    weight: number;
  }>;
  textSamples: Array<{
    color: string;
    fontSize: number;
    isHeading: boolean;
    weight: number;
    fontFamily: string;
  }>;
  gapSamples: number[];
}

export interface ReferenceSearchResult {
  references: ReferenceCard[];
  themeModes: ThemeMode[];
  diagnostics: string[];
}

// ============================================================================
// OKLCH & WCAG 2.1 색공간 수학 유틸리티
// ============================================================================

function parseCssColor(raw: string | undefined | null): RgbaColor | null {
  if (!raw) return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === "transparent" || trimmed === "none") return null;

  const rgbaMatch = trimmed.match(
    /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/
  );
  if (rgbaMatch) {
    const r = Math.min(255, Math.max(0, Number(rgbaMatch[1])));
    const g = Math.min(255, Math.max(0, Number(rgbaMatch[2])));
    const b = Math.min(255, Math.max(0, Number(rgbaMatch[3])));
    let a = 1;
    if (rgbaMatch[4] !== undefined) {
      a = rgbaMatch[4].endsWith("%")
        ? Number(rgbaMatch[4].slice(0, -1)) / 100
        : Number(rgbaMatch[4]);
    }
    if (a <= 0.05) return null;
    return { r, g, b, a };
  }

  const hexMatch = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    let hex = hexMatch[1];
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((c) => c + c)
        .join("");
    }
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: 1
    };
  }
  return null;
}

function rgbaToHex(c: RgbaColor): string {
  const toHex = (n: number) =>
    Math.round(Math.min(255, Math.max(0, n)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toHex(c.r)}${toHex(c.g)}${toHex(c.b)}`;
}

function srgbToLinear(c255: number): number {
  const c = c255 / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(lin: number): number {
  const clamped = Math.min(1, Math.max(0, lin));
  const v =
    clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(v * 255);
}

function rgbToOklab(c: RgbaColor): Oklab {
  const r = srgbToLinear(c.r);
  const g = srgbToLinear(c.g);
  const b = srgbToLinear(c.b);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_
  };
}

function oklabToOklch(lab: Oklab): Oklch {
  const C = Math.hypot(lab.a, lab.b);
  let H = (Math.atan2(lab.b, lab.a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { L: lab.L, C, H };
}

function oklchToLinearRgb(lch: Oklch): [number, number, number] {
  const rad = (lch.H * Math.PI) / 180;
  const a = lch.C * Math.cos(rad);
  const b = lch.C * Math.sin(rad);

  const l_ = lch.L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = lch.L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = lch.L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return [r, g, bl];
}

function oklchToHex(lch: Oklch): string {
  // sRGB 영역을 벗어나면 채도를 단계적으로 낮춰 색감 왜곡 최소화
  let c = Math.max(0, lch.C);
  const L = Math.min(1, Math.max(0, lch.L));
  for (let i = 0; i < 16; i++) {
    const [r, g, b] = oklchToLinearRgb({ L, C: c, H: lch.H });
    if (r >= -0.005 && r <= 1.005 && g >= -0.005 && g <= 1.005 && b >= -0.005 && b <= 1.005) {
      return rgbaToHex({
        r: linearToSrgb(r),
        g: linearToSrgb(g),
        b: linearToSrgb(b),
        a: 1
      });
    }
    c *= 0.85;
  }
  const [r, g, b] = oklchToLinearRgb({ L, C: 0, H: lch.H });
  return rgbaToHex({
    r: linearToSrgb(r),
    g: linearToSrgb(g),
    b: linearToSrgb(b),
    a: 1
  });
}

function deltaEOklab(x: Oklab, y: Oklab): number {
  return Math.hypot(x.L - y.L, x.a - y.a, x.b - y.b);
}

export function relativeLuminance(hex: string): number {
  const c = parseCssColor(hex);
  if (!c) return 0;
  return (
    0.2126 * srgbToLinear(c.r) +
    0.7152 * srgbToLinear(c.g) +
    0.0722 * srgbToLinear(c.b)
  );
}

export function contrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function ensureWcagContrast(
  fgHex: string,
  bgHex: string,
  minRatio: number
): string {
  if (contrastRatio(fgHex, bgHex) >= minRatio) return fgHex;
  const fgRgb = parseCssColor(fgHex);
  const bgRgb = parseCssColor(bgHex);
  if (!fgRgb || !bgRgb) return fgHex;

  const bgIsDark = rgbToOklab(bgRgb).L < 0.5;
  const fgLch = oklabToOklch(rgbToOklab(fgRgb));
  let curL = fgLch.L;

  for (let i = 0; i < 34; i++) {
    curL = bgIsDark ? Math.min(0.98, curL + 0.03) : Math.max(0.08, curL - 0.03);
    const candidate = oklchToHex({ L: curL, C: fgLch.C, H: fgLch.H });
    if (contrastRatio(candidate, bgHex) >= minRatio) {
      return candidate;
    }
  }
  return bgIsDark ? "#F4F6FA" : "#111827";
}

function clusterColorSamples(
  rawSamples: Array<{ color: string; weight: number }>,
  threshold = 0.03
): ColorSample[] {
  const clusters: ColorSample[] = [];
  for (const item of rawSamples) {
    const rgba = parseCssColor(item.color);
    if (!rgba) continue;
    const oklab = rgbToOklab(rgba);
    const oklch = oklabToOklch(oklab);
    const hex = rgbaToHex(rgba);

    const existing = clusters.find((c) => deltaEOklab(c.oklab, oklab) < threshold);
    if (existing) {
      existing.weight += item.weight;
    } else {
      clusters.push({ hex, oklab, oklch, weight: item.weight });
    }
  }
  const totalWeight = clusters.reduce((acc, c) => acc + c.weight, 0) || 1;
  for (const c of clusters) {
    c.areaRatio = c.weight / totalWeight;
  }
  return clusters.sort((a, b) => b.weight - a.weight);
}

function weightedMedian(items: Array<{ value: number; weight: number }>, fallback: number): number {
  if (items.length === 0) return fallback;
  const sorted = [...items].sort((a, b) => a.value - b.value);
  const total = sorted.reduce((acc, i) => acc + i.weight, 0);
  let acc = 0;
  for (const item of sorted) {
    acc += item.weight;
    if (acc >= total / 2) return item.value;
  }
  return sorted[sorted.length - 1].value;
}

function percentile(values: number[], p: number, fallback: number): number {
  if (values.length === 0) return fallback;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p));
  return sorted[idx];
}

function modeValue(values: number[], step: number, fallback: number): number {
  if (values.length === 0) return fallback;
  const counts = new Map<number, number>();
  for (const v of values) {
    const snapped = Math.round(v / step) * step;
    counts.set(snapped, (counts.get(snapped) ?? 0) + 1);
  }
  let best = fallback;
  let bestCount = -1;
  for (const [val, count] of counts.entries()) {
    if (count > bestCount) {
      bestCount = count;
      best = val;
    }
  }
  return best;
}

function snap(value: number, step: number, min: number, max: number): number {
  const clamped = Math.min(max, Math.max(min, value));
  return Math.min(max, Math.max(min, Math.round(clamped / step) * step));
}

// ============================================================================
// 1단계: Playwright Headless DOM 계측
// ============================================================================

async function captureDomTelemetry(targetUrl: string): Promise<DomTelemetry> {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 }
    });
    const page = await context.newPage();
    try {
      await page.goto(targetUrl, { waitUntil: "networkidle", timeout: 12000 });
    } catch {
      await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 10000 });
    }
    await page.waitForTimeout(800);

    const telemetry = await page.evaluate((): DomTelemetry => {
      const canvasSamples: DomTelemetry["canvasSamples"] = [];
      const surfaceSamples: DomTelemetry["surfaceSamples"] = [];
      const interactiveSamples: DomTelemetry["interactiveSamples"] = [];
      const textSamples: DomTelemetry["textSamples"] = [];
      const gapSamples: number[] = [];
      let hasSidebar = false;

      const elements = Array.from(document.querySelectorAll("*"));
      for (const el of elements) {
        const rect = el.getBoundingClientRect();
        if (rect.top > 1800 || rect.width <= 0 || rect.height <= 0) continue;

        const style = window.getComputedStyle(el);
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          parseFloat(style.opacity || "1") <= 0
        ) {
          continue;
        }

        const tag = el.tagName.toLowerCase();
        const area = rect.width * rect.height;
        const bg = style.backgroundColor;
        const borderTop = style.borderTopColor;
        const borderWidth = parseFloat(style.borderTopWidth || "0");
        const radius = parseFloat(style.borderTopLeftRadius || "0");
        const padding = parseFloat(style.paddingTop || "0");

        if (tag === "html" || tag === "body" || tag === "main") {
          if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
            canvasSamples.push({ color: bg, weight: Math.max(1, area) });
          }
        }

        if (
          (tag === "aside" || tag === "nav") &&
          rect.left < 60 &&
          rect.width >= 180 &&
          rect.width <= 340 &&
          rect.height >= 450
        ) {
          hasSidebar = true;
        }

        const isInteractive =
          tag === "button" ||
          el.getAttribute("role") === "button" ||
          (tag === "a" &&
            ((bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") ||
              borderWidth > 0));

        if (isInteractive) {
          interactiveSamples.push({
            color: bg,
            borderColor: borderTop,
            radius,
            height: rect.height,
            weight: Math.max(1, area)
          });
        }

        const isSurfaceTag =
          tag === "section" ||
          tag === "article" ||
          tag === "aside" ||
          (tag === "div" && rect.width >= 160 && rect.height >= 64);

        if (
          isSurfaceTag &&
          ((bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") ||
            borderWidth > 0)
        ) {
          surfaceSamples.push({
            color: bg,
            borderColor: borderWidth > 0 ? borderTop : "",
            padding,
            radius,
            weight: Math.max(1, area)
          });
        }

        if (style.display.includes("flex") || style.display.includes("grid")) {
          const gapVal = parseFloat(style.gap || style.rowGap || "0");
          if (gapVal > 0 && gapVal <= 80) {
            gapSamples.push(gapVal);
          }
        }

        // 직접 텍스트 노드만 추출해 가중치 계산
        let directTextLen = 0;
        for (const child of Array.from(el.childNodes)) {
          if (child.nodeType === Node.TEXT_NODE) {
            directTextLen += (child.textContent ?? "").trim().length;
          }
        }
        if (directTextLen > 0) {
          const fontSize = parseFloat(style.fontSize || "14");
          const isHeading = /^h[1-3]$/.test(tag) || fontSize >= 18;
          textSamples.push({
            color: style.color,
            fontSize,
            isHeading,
            weight: directTextLen * fontSize,
            fontFamily: style.fontFamily || "Inter, sans-serif"
          });
        }
      }

      return {
        url: window.location.href,
        title: document.title || window.location.hostname,
        hasSidebar,
        canvasSamples,
        surfaceSamples,
        interactiveSamples,
        textSamples,
        gapSamples
      };
    });

    return telemetry;
  } finally {
    await browser.close();
  }
}

// ============================================================================
// 2~4단계: OKLCH 클러스터링, WCAG 대비 보정, 양자화
// ============================================================================

function buildThemeAndReferenceFromTelemetry(
  telemetry: DomTelemetry,
  customTitle?: string
): { reference: ReferenceCard; themeMode: ThemeMode } {
  const canvasClusters = clusterColorSamples(telemetry.canvasSamples);
  const canvasHex = canvasClusters[0]?.hex ?? "#0B0D11";
  const canvasLab = rgbToOklab(parseCssColor(canvasHex)!);
  const isDark = canvasLab.L < 0.5;

  const surfaceClusters = clusterColorSamples(
    telemetry.surfaceSamples.map((s) => ({ color: s.color, weight: s.weight }))
  );
  const distinctSurface = surfaceClusters.find(
    (s) => deltaEOklab(s.oklab, canvasLab) > 0.035
  );
  const surfaceHex =
    distinctSurface?.hex ??
    oklchToHex({
      L: isDark ? Math.min(0.95, canvasLab.L + 0.045) : Math.max(0.08, canvasLab.L - 0.025),
      C: oklabToOklch(canvasLab).C,
      H: oklabToOklch(canvasLab).H
    });

  const borderClusters = clusterColorSamples(
    telemetry.surfaceSamples
      .filter((s) => s.borderColor)
      .map((s) => ({ color: s.borderColor, weight: s.weight }))
  );
  const borderHex =
    borderClusters[0]?.hex ??
    oklchToHex({
      L: isDark ? Math.min(0.9, canvasLab.L + 0.12) : Math.max(0.15, canvasLab.L - 0.12),
      C: oklabToOklch(canvasLab).C * 0.6,
      H: oklabToOklch(canvasLab).H
    });

  const interactiveClusters = clusterColorSamples(
    telemetry.interactiveSamples.map((i) => ({ color: i.color, weight: i.weight }))
  );
  const brandCandidate = interactiveClusters
    .filter((c) => c.oklch.C > 0.08 && (c.areaRatio ?? 0) < 0.65)
    .sort(
      (a, b) =>
        b.oklch.C * Math.log10(b.weight + 10) -
        a.oklch.C * Math.log10(a.weight + 10)
    )[0];
  const brandPrimaryHex =
    brandCandidate?.hex ?? (isDark ? "#5E6AD2" : "#3182F6");

  const textClusters = clusterColorSamples(
    telemetry.textSamples.map((t) => ({ color: t.color, weight: t.weight }))
  );
  const rawTextPrimary =
    textClusters[0]?.hex ?? (isDark ? "#F4F6FA" : "#111827");
  const rawTextSecondary =
    textClusters.find(
      (c) => deltaEOklab(c.oklab, rgbToOklab(parseCssColor(rawTextPrimary)!)) > 0.08
    )?.hex ?? (isDark ? "#9BA3B4" : "#4B5563");

  // 3단계: WCAG 2.1 명도 대비 자동 보정 (4.5:1 / 3.2:1)
  const textPrimaryHex = ensureWcagContrast(
    ensureWcagContrast(rawTextPrimary, surfaceHex, 4.5),
    canvasHex,
    4.5
  );
  const textSecondaryHex = ensureWcagContrast(rawTextSecondary, surfaceHex, 3.2);
  const onBrandHex =
    contrastRatio("#FFFFFF", brandPrimaryHex) >= 4.5 ? "#FFFFFF" : "#0B0D11";
  const dangerHex = oklchToHex({
    L: isDark ? 0.65 : 0.54,
    C: 0.21,
    H: 22
  });

  // 4단계: 타이포 · 여백 · 곡률 양자화 및 그리드 스냅
  const bodySizes = telemetry.textSamples
    .filter((t) => !t.isHeading)
    .map((t) => ({ value: t.fontSize, weight: t.weight }));
  const fontBody = Math.round(
    Math.min(16, Math.max(13, weightedMedian(bodySizes, 14)))
  );

  const headingSizes = telemetry.textSamples
    .filter((t) => t.isHeading)
    .map((t) => t.fontSize);
  const fontTitle = snap(percentile(headingSizes, 0.85, 24), 4, 20, 36);
  const fontHeading = Math.round(Math.min(22, Math.max(15, fontTitle * 0.72)));
  const fontCaption = Math.max(11, fontBody - 2);

  const paddings = telemetry.surfaceSamples
    .map((s) => ({ value: s.padding, weight: s.weight }))
    .filter((p) => p.value > 0);
  const paddingCard = snap(weightedMedian(paddings, 20), 4, 12, 32);

  const gapMedian =
    telemetry.gapSamples.length > 0
      ? telemetry.gapSamples.sort((a, b) => a - b)[
          Math.floor(telemetry.gapSamples.length / 2)
        ]
      : 16;
  const gapMd = snap(gapMedian, 4, 12, 28);
  const gapSm = Math.max(4, Math.round(gapMd / 2 / 4) * 4);

  const cardRadii = telemetry.surfaceSamples
    .map((s) => s.radius)
    .filter((r) => r >= 0 && r <= 32);
  const radiusCard = snap(modeValue(cardRadii, 2, 12), 2, 0, 24);

  const rawBtnRadii = telemetry.interactiveSamples.map((i) =>
    i.radius >= i.height / 2 ? 20 : i.radius
  );
  const radiusButton = snap(modeValue(rawBtnRadii, 2, 8), 2, 0, 20);

  const slug = new URL(telemetry.url).hostname.replace(/[^a-z0-9]+/gi, "-");
  const suffix = Date.now().toString(36).slice(-4);
  const modeId = `mode-${slug}-${suffix}`;
  const refId = `ref-${slug}-${suffix}`;
  const title = customTitle?.trim() || telemetry.title || new URL(telemetry.url).hostname;
  const primaryFont = telemetry.textSamples[0]?.fontFamily || "Inter, sans-serif";

  const themeMode: ThemeMode = {
    modeId,
    name: title.slice(0, 36),
    sourceReferenceId: refId,
    isDark,
    tokens: {
      "color.bg.canvas": canvasHex,
      "color.bg.surface": surfaceHex,
      "color.border": borderHex,
      "color.brand.primary": brandPrimaryHex,
      "color.text.primary": textPrimaryHex,
      "color.text.secondary": textSecondaryHex,
      "color.text.onBrand": onBrandHex,
      "color.danger": dangerHex,
      "font.family.sans": primaryFont,
      "font.size.title": fontTitle,
      "font.size.heading": fontHeading,
      "font.size.body": fontBody,
      "font.size.caption": fontCaption,
      "space.padding.card": paddingCard,
      "space.padding.buttonX": Math.max(12, Math.round(paddingCard * 0.7)),
      "space.padding.buttonY": Math.max(8, gapSm),
      "space.gap.md": gapMd,
      "space.gap.sm": gapSm,
      "space.none": 0,
      "radius.card": radiusCard,
      "radius.button": radiusButton,
      "radius.badge": Math.min(20, Math.max(4, radiusButton)),
      "radius.none": 0,
      ...DEFAULT_MOTION_TOKENS
    }
  };

  const reference: ReferenceCard = {
    id: refId,
    title: title.slice(0, 40),
    url: telemetry.url,
    themeModeId: modeId,
    summary: `${isDark ? "다크" : "라이트"} 팔레트 · 카드 패딩 ${paddingCard}px · 간격 ${gapMd}px · 곡률 ${radiusCard}px`,
    layoutPattern: telemetry.hasSidebar ? "SIDEBAR_DASHBOARD" : "TOP_KPI_GRID",
    swatches: [canvasHex, surfaceHex, brandPrimaryHex, textPrimaryHex],
    metrics: {
      paddingCard,
      gapMd,
      radiusCard,
      fontBody
    },
    extractedAt: new Date().toISOString()
  };

  return { reference, themeMode };
}

// ============================================================================
// 5단계: 오프라인/봇 차단 폴백 쇼케이스 카탈로그
// ============================================================================

interface ShowcasePreset {
  keywords: string[];
  reference: Omit<ReferenceCard, "extractedAt">;
  themeMode: ThemeMode;
}

const SHOWCASE_CATALOG: ShowcasePreset[] = [
  {
    keywords: ["linear", "dark", "saas", "developer", "issue", "ops", "minimal"],
    reference: {
      id: "ref-linear",
      title: "Linear Precision Dark",
      url: "https://linear.app",
      themeModeId: "mode-linear-dark",
      summary: "고밀도 다크 서피스, 1px 헤어라인 보더, 정교한 인디고 포인트",
      layoutPattern: "SIDEBAR_DASHBOARD",
      swatches: ["#0B0D11", "#141820", "#5E6AD2", "#F4F6FA"],
      metrics: { paddingCard: 20, gapMd: 16, radiusCard: 10, fontBody: 14 }
    },
    themeMode: {
      modeId: "mode-linear-dark",
      name: "Linear Precision Dark",
      sourceReferenceId: "ref-linear",
      isDark: true,
      tokens: {
        "color.bg.canvas": "#0B0D11",
        "color.bg.surface": "#141820",
        "color.border": "#262C3A",
        "color.brand.primary": "#5E6AD2",
        "color.text.primary": "#F4F6FA",
        "color.text.secondary": "#9BA3B4",
        "color.text.onBrand": "#FFFFFF",
        "color.danger": "#E5484D",
        "font.family.sans": "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
        "font.size.title": 24,
        "font.size.heading": 16,
        "font.size.body": 14,
        "font.size.caption": 12,
        "space.padding.card": 20,
        "space.padding.buttonX": 14,
        "space.padding.buttonY": 8,
        "space.gap.md": 16,
        "space.gap.sm": 8,
        "space.none": 0,
        "radius.card": 10,
        "radius.button": 8,
        "radius.badge": 6,
        "radius.none": 0,
        ...DEFAULT_MOTION_TOKENS
      }
    }
  },
  {
    keywords: ["stripe", "light", "fintech", "editorial", "billing", "payment", "dashboard"],
    reference: {
      id: "ref-stripe",
      title: "Stripe Editorial Light",
      url: "https://stripe.com",
      themeModeId: "mode-stripe-light",
      summary: "쿨 그레이 캔버스, 순백 카드 계층, 바이올렛 액션 위계",
      layoutPattern: "TOP_KPI_GRID",
      swatches: ["#F6F9FC", "#FFFFFF", "#635BFF", "#0A2540"],
      metrics: { paddingCard: 24, gapMd: 20, radiusCard: 12, fontBody: 14 }
    },
    themeMode: {
      modeId: "mode-stripe-light",
      name: "Stripe Editorial Light",
      sourceReferenceId: "ref-stripe",
      isDark: false,
      tokens: {
        "color.bg.canvas": "#F6F9FC",
        "color.bg.surface": "#FFFFFF",
        "color.border": "#E3E8EE",
        "color.brand.primary": "#635BFF",
        "color.text.primary": "#0A2540",
        "color.text.secondary": "#425466",
        "color.text.onBrand": "#FFFFFF",
        "color.danger": "#DF1B41",
        "font.family.sans": "Plus Jakarta Sans, Inter, sans-serif",
        "font.size.title": 24,
        "font.size.heading": 16,
        "font.size.body": 14,
        "font.size.caption": 12,
        "space.padding.card": 24,
        "space.padding.buttonX": 16,
        "space.padding.buttonY": 10,
        "space.gap.md": 20,
        "space.gap.sm": 10,
        "space.none": 0,
        "radius.card": 12,
        "radius.button": 8,
        "radius.badge": 12,
        "radius.none": 0,
        ...DEFAULT_MOTION_TOKENS
      }
    }
  },
  {
    keywords: ["toss", "korean", "friendly", "soft", "mobile", "finance", "clean"],
    reference: {
      id: "ref-toss",
      title: "Toss Friendly Soft",
      url: "https://toss.im",
      themeModeId: "mode-toss-soft",
      summary: "부드러운 16px 곡률, 넉넉한 카드 패딩, 신뢰감 있는 블루",
      layoutPattern: "SIDEBAR_DASHBOARD",
      swatches: ["#F2F4F6", "#FFFFFF", "#3182F6", "#191F28"],
      metrics: { paddingCard: 24, gapMd: 16, radiusCard: 16, fontBody: 15 }
    },
    themeMode: {
      modeId: "mode-toss-soft",
      name: "Toss Friendly Soft",
      sourceReferenceId: "ref-toss",
      isDark: false,
      tokens: {
        "color.bg.canvas": "#F2F4F6",
        "color.bg.surface": "#FFFFFF",
        "color.border": "#E5E8EB",
        "color.brand.primary": "#3182F6",
        "color.text.primary": "#191F28",
        "color.text.secondary": "#4E5968",
        "color.text.onBrand": "#FFFFFF",
        "color.danger": "#F04452",
        "font.family.sans": "Pretendard, Inter, sans-serif",
        "font.size.title": 24,
        "font.size.heading": 17,
        "font.size.body": 15,
        "font.size.caption": 13,
        "space.padding.card": 24,
        "space.padding.buttonX": 18,
        "space.padding.buttonY": 11,
        "space.gap.md": 16,
        "space.gap.sm": 8,
        "space.none": 0,
        "radius.card": 16,
        "radius.button": 12,
        "radius.badge": 20,
        "radius.none": 0,
        ...DEFAULT_MOTION_TOKENS
      }
    }
  },
  {
    keywords: ["shadcn", "monochrome", "zinc", "minimal", "ui", "clean", "admin"],
    reference: {
      id: "ref-shadcn",
      title: "Shadcn Minimal Monochrome",
      url: "https://ui.shadcn.com",
      themeModeId: "mode-shadcn-mono",
      summary: "무채색 하이 콘트라스트, 8px 절제된 곡률, 깔끔한 보더 중심 UI",
      layoutPattern: "SIDEBAR_DASHBOARD",
      swatches: ["#FFFFFF", "#FAFAFA", "#18181B", "#09090B"],
      metrics: { paddingCard: 20, gapMd: 16, radiusCard: 8, fontBody: 14 }
    },
    themeMode: {
      modeId: "mode-shadcn-mono",
      name: "Shadcn Minimal Monochrome",
      sourceReferenceId: "ref-shadcn",
      isDark: false,
      tokens: {
        "color.bg.canvas": "#FFFFFF",
        "color.bg.surface": "#FAFAFA",
        "color.border": "#E4E4E7",
        "color.brand.primary": "#18181B",
        "color.text.primary": "#09090B",
        "color.text.secondary": "#71717A",
        "color.text.onBrand": "#FAFAFA",
        "color.danger": "#EF4444",
        "font.family.sans": "Geist, Inter, sans-serif",
        "font.size.title": 24,
        "font.size.heading": 16,
        "font.size.body": 14,
        "font.size.caption": 12,
        "space.padding.card": 20,
        "space.padding.buttonX": 16,
        "space.padding.buttonY": 8,
        "space.gap.md": 16,
        "space.gap.sm": 8,
        "space.none": 0,
        "radius.card": 8,
        "radius.button": 6,
        "radius.badge": 6,
        "radius.none": 0,
        ...DEFAULT_MOTION_TOKENS
      }
    }
  },
  {
    keywords: [
      "notion",
      "calendar",
      "schedule",
      "campus",
      "student",
      "시간표",
      "공강",
      "학점",
      "대학",
      "노트",
      "에디토리얼",
      "플래너"
    ],
    reference: {
      id: "ref-notion-editorial",
      title: "Notion Warm Paper",
      url: "https://notion.so",
      themeModeId: "mode-notion-paper",
      summary: "따뜻한 오프화이트 캔버스, 정돈된 타이포 위계, 차분한 슬레이트 강조",
      layoutPattern: "MINIMAL_WORKSPACE",
      swatches: ["#FAF9F5", "#FFFFFF", "#2383E2", "#1F1E1B"],
      metrics: { paddingCard: 20, gapMd: 14, radiusCard: 10, fontBody: 14 }
    },
    themeMode: {
      modeId: "mode-notion-paper",
      name: "Notion Warm Paper",
      sourceReferenceId: "ref-notion-editorial",
      isDark: false,
      styleLanguage: "minimal",
      tokens: {
        "color.bg.canvas": "#FAF9F5",
        "color.bg.surface": "#FFFFFF",
        "color.border": "#E8E5DC",
        "color.brand.primary": "#2383E2",
        "color.text.primary": "#1F1E1B",
        "color.text.secondary": "#6B6860",
        "color.text.onBrand": "#FFFFFF",
        "color.danger": "#D44C47",
        "font.family.sans": "Pretendard, Inter, -apple-system, sans-serif",
        "font.size.title": 26,
        "font.size.heading": 17,
        "font.size.body": 14,
        "font.size.caption": 12,
        "space.padding.card": 20,
        "space.padding.buttonX": 14,
        "space.padding.buttonY": 8,
        "space.gap.md": 14,
        "space.gap.sm": 8,
        "space.none": 0,
        "radius.card": 10,
        "radius.button": 6,
        "radius.badge": 6,
        "radius.none": 0,
        ...DEFAULT_MOTION_TOKENS
      }
    }
  },
  {
    keywords: [
      "vercel",
      "devops",
      "console",
      "deploy",
      "monitor",
      "infra",
      "배포",
      "장애",
      "개발자",
      "saas",
      "b2b"
    ],
    reference: {
      id: "ref-vercel-geist",
      title: "Vercel Geist Contrast",
      url: "https://vercel.com",
      themeModeId: "mode-vercel-geist",
      summary: "순흑·딥 그레이 대비, 1px 정교한 보더, 무채색 기반의 고밀도 프로 콘솔",
      layoutPattern: "SIDEBAR_DASHBOARD",
      swatches: ["#000000", "#111111", "#0070F3", "#EDEDED"],
      metrics: { paddingCard: 20, gapMd: 14, radiusCard: 8, fontBody: 14 }
    },
    themeMode: {
      modeId: "mode-vercel-geist",
      name: "Vercel Geist Contrast",
      sourceReferenceId: "ref-vercel-geist",
      isDark: true,
      styleLanguage: "minimal",
      tokens: {
        "color.bg.canvas": "#060608",
        "color.bg.surface": "#111114",
        "color.border": "#262629",
        "color.brand.primary": "#0070F3",
        "color.text.primary": "#F2F2F3",
        "color.text.secondary": "#8E8E93",
        "color.text.onBrand": "#FFFFFF",
        "color.danger": "#EE4444",
        "font.family.sans": "Geist, Pretendard, Inter, sans-serif",
        "font.size.title": 26,
        "font.size.heading": 16,
        "font.size.body": 14,
        "font.size.caption": 12,
        "space.padding.card": 20,
        "space.padding.buttonX": 14,
        "space.padding.buttonY": 8,
        "space.gap.md": 14,
        "space.gap.sm": 8,
        "space.none": 0,
        "radius.card": 8,
        "radius.button": 6,
        "radius.badge": 6,
        "radius.none": 0,
        ...DEFAULT_MOTION_TOKENS
      }
    }
  },
  {
    keywords: [
      "raycast",
      "productivity",
      "freelancer",
      "견적",
      "계약",
      "정산",
      "crm",
      "workflow",
      "프리랜서"
    ],
    reference: {
      id: "ref-raycast-craft",
      title: "Raycast Warm Dark",
      url: "https://raycast.com",
      themeModeId: "mode-raycast-warm",
      summary: "차콜 다크 서피스 위에 절제된 코랄 포인트와 빠른 스캔 위계를 둔 프로 툴",
      layoutPattern: "TOP_KPI_GRID",
      swatches: ["#101114", "#1A1B1E", "#FF6363", "#F4F4F5"],
      metrics: { paddingCard: 20, gapMd: 16, radiusCard: 12, fontBody: 14 }
    },
    themeMode: {
      modeId: "mode-raycast-warm",
      name: "Raycast Warm Dark",
      sourceReferenceId: "ref-raycast-craft",
      isDark: true,
      styleLanguage: "soft_bento",
      tokens: {
        "color.bg.canvas": "#101114",
        "color.bg.surface": "#18191E",
        "color.border": "#2A2C33",
        "color.brand.primary": "#FF6363",
        "color.text.primary": "#F4F4F5",
        "color.text.secondary": "#9CA3AF",
        "color.text.onBrand": "#FFFFFF",
        "color.danger": "#F43F5E",
        "font.family.sans": "Pretendard, Inter, sans-serif",
        "font.size.title": 26,
        "font.size.heading": 17,
        "font.size.body": 14,
        "font.size.caption": 12,
        "space.padding.card": 20,
        "space.padding.buttonX": 15,
        "space.padding.buttonY": 9,
        "space.gap.md": 16,
        "space.gap.sm": 8,
        "space.none": 0,
        "radius.card": 12,
        "radius.button": 8,
        "radius.badge": 8,
        "radius.none": 0,
        ...DEFAULT_MOTION_TOKENS
      }
    }
  }
];

function validateSafePublicHttpUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error("URL이 비어 있습니다.");
  }
  const withScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error(`유효하지 않은 URL 형식입니다: ${trimmed}`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`허용되지 않는 프로토콜(${parsed.protocol})입니다. http/https만 허용됩니다.`);
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    throw new Error(`내부망·로컬 호스트(${host}) 접근은 보안상 차단되었습니다.`);
  }

  return parsed.toString();
}

export async function searchDesignReferences(params: {
  query: string;
  customUrls?: string[];
  limit?: number;
}): Promise<ReferenceSearchResult> {
  const limit = Math.min(8, Math.max(1, params.limit ?? 3));
  const references: ReferenceCard[] = [];
  const themeModes: ThemeMode[] = [];
  const diagnostics: string[] = [];

  if (params.customUrls && params.customUrls.length > 0) {
    for (const rawUrl of params.customUrls) {
      let normalizedUrl = rawUrl.trim();
      try {
        normalizedUrl = validateSafePublicHttpUrl(rawUrl);
        const telemetry = await captureDomTelemetry(normalizedUrl);
        const extracted = buildThemeAndReferenceFromTelemetry(
          telemetry,
          params.query !== rawUrl ? params.query : undefined
        );
        references.push(extracted.reference);
        themeModes.push(extracted.themeMode);
        diagnostics.push(`Playwright 실측 추출 완료: ${normalizedUrl}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        diagnostics.push(
          `실측 추출 실패(${normalizedUrl}: ${msg}) → 쇼케이스 폴백 카탈로그를 사용합니다.`
        );
      }
    }
  }

  if (references.length < limit) {
    const terms = params.query
      .toLowerCase()
      .split(/[\s,]+/)
      .filter(Boolean);

    const scored = SHOWCASE_CATALOG.map((item) => {
      let score = 0;
      for (const term of terms) {
        if (item.reference.title.toLowerCase().includes(term)) score += 3;
        if (item.reference.url.toLowerCase().includes(term)) score += 2;
        if (item.keywords.some((k) => k.includes(term) || term.includes(k))) score += 2;
      }
      return { item, score };
    }).sort((a, b) => b.score - a.score);

    for (const { item } of scored) {
      if (references.length >= limit) break;
      if (references.some((r) => r.themeModeId === item.themeMode.modeId)) continue;
      references.push({
        ...item.reference,
        extractedAt: new Date().toISOString()
      });
      themeModes.push(structuredClone(item.themeMode));
    }
  }

  return {
    references: references.slice(0, limit),
    themeModes: themeModes.slice(0, limit),
    diagnostics
  };
}

/**
 * 사용자의 기획 프롬프트에서 도메인 키워드 및 URL을 분석해
 * 실제 프로덕트 디자인 시안 3종(컬러·타이포·패딩·곡률·레이아웃 패턴)을 사전 리서치합니다.
 */
export async function researchDesignBenchmarksForPlan(planPrompt: string): Promise<{
  references: ReferenceCard[];
  themeModes: ThemeMode[];
  rationale: string;
  diagnostics: string[];
}> {
  const urlMatches = planPrompt.match(/https?:\/\/[^\s)]+/gi) ?? [];
  const lower = planPrompt.toLowerCase();

  const expandedKeywords: string[] = [planPrompt];
  if (/시간표|캠퍼스|학점|강의|대학|공강|플래너/i.test(lower)) {
    expandedKeywords.push("notion calendar schedule campus toss clean");
  }
  if (/가계부|송금|핀테크|결제|금융|자산/i.test(lower)) {
    expandedKeywords.push("toss stripe fintech finance clean");
  }
  if (/개발자|배포|장애|devops|콘솔|모니터링|서버/i.test(lower)) {
    expandedKeywords.push("vercel linear devops console shadcn");
  }
  if (/견적|계약|정산|프리랜서|crm|비즈니스|관리/i.test(lower)) {
    expandedKeywords.push("raycast stripe linear notion editorial");
  }

  const res = await searchDesignReferences({
    query: expandedKeywords.join(" "),
    customUrls: urlMatches.slice(0, 2),
    limit: 3
  });

  const lead = res.references[0]?.title ?? "Notion Warm Paper";
  const rationale = `'${planPrompt.slice(0, 36)}' 도메인 기준으로 ${res.references.map((r) => r.title).join(" · ")} 시안 3종(여백·곡률·색대비 4.5:1)을 먼저 리서치해 확보했어요.`;

  return {
    references: res.references,
    themeModes: res.themeModes,
    rationale,
    diagnostics: [rationale, ...res.diagnostics, `추천 1순위 기준 시안: ${lead}`]
  };
}

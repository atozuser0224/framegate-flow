import {
  COLOR_MOOD_OPTIONS,
  DENSITY_MOTION_OPTIONS,
  STYLE_LANGUAGE_OPTIONS,
  buildThemeAndReferenceForStyle,
  detectColorMoodFromText,
  detectDensityMotionFromText,
  detectStyleLanguageFromText,
  type ColorMoodId,
  type DensityMotionId
} from "../shared/design-styles.js";
import {
  DEFAULT_MOTION_TOKENS,
  findNodeRootPageId,
  getActiveThemeMode,
  type DesignStyleLanguage,
  type FigmaDocument,
  type FigmaNode,
  type FlowchartLayoutKind,
  type FlowchartNodeSpec,
  type FlowchartSpec,
  type NodeMotionConfig,
  type ReferenceCard,
  type ThemeMode
} from "../shared/figma-schema.js";
import { parseMotionPrompt } from "../shared/motion-prompt-parser.js";
import { runAgentJsonPrompt } from "./agent-registry.js";
import { mutateDocSerialized, writeDocAtomic } from "./doc-store.js";
import {
  buildDistinctCreativeFallbackTree,
  compileCreativeScreenDocument,
  designCreativeScreensWithAi
} from "./creative-scene-compiler.js";
import { lintFigmaDocument } from "./figma-linter.js";
import {
  deleteNodeRecursiveInDoc,
  duplicateNodeInDoc,
  harmonizeAroundNode,
  reorderOrReparentNode,
  resizeNodeInDoc
} from "./canvas-ops.js";
import {
  contrastRatio,
  researchDesignBenchmarksForPlan
} from "./reference-extractor.js";
import {
  blueprintToFlowchart,
  buildWireframeDocFromBlueprint,
  buildWireframeFromFlowchart,
  synthesizeBlueprintFromPlan,
  type ScreenLayoutKind,
  type WireframeBlueprint,
  type WireframeScreenSpec,
  type WireframeSideRow
} from "./wireframe-generator.js";

export interface AiExecutionOutcome {
  engine: string;
  summary: string;
}

export const ANTI_AI_SLOP_PROMPT_RULES = [
  "STRICT ANTI-AI-SLOP DISCIPLINE (Write like a senior product designer shipping real software, NOT generic AI output):",
  "- FORBIDDEN buzzwords & template leakage: NEVER use 'AI 스마트', 'AI 실시간', '최적화 제안', '혁신적', '차세대', '올인원', 'Studio Flow', 'Live Workspace', 'Feature Highlight', 'Sarah Chen', 'Acme', '주문 결제', '장바구니', '요일별 일정 비중', '이번 주 진척도 84%', '+12.4% vs last month', or 'lorem ipsum'.",
  "- GROUNDED KOREAN UX COPY: Use concrete domain nouns, real endpoints/metrics/states specific ONLY to the user's requested product, short crisp verbs (2~5 words), and meaningful badges.",
  "- LAYOUT DIVERSITY: Do NOT repeat a uniform 3-card KPI grid on every screen. Tailor each screen's layoutKind to its actual job (chat_onboarding, workspace_editor, gallery_compare, audit_checklist, mobile_relay, ledger_split) and omit emoji clutter.",
  "- VISUAL RESTRAINT: Anchor on calm high-contrast neutrals + ONE restrained domain accent + clear whitespace instead of purple-cyan neon glows or nested card prisons."
].join("\n");

const suggestionCache = new Map<
  string,
  { editSuggestions: string[]; motionSuggestions: string[]; engine: string; generatedAt: string }
>();

function isNodeOrAncestorLocked(doc: FigmaDocument, nodeId: string): string | null {
  let cur: FigmaNode | undefined = doc.nodes[nodeId];
  const visited = new Set<string>();
  while (cur) {
    if (visited.has(cur.id)) break;
    visited.add(cur.id);
    if (cur.locked) return `${cur.name}(${cur.id})`;
    cur = cur.parentId ? doc.nodes[cur.parentId] : undefined;
  }
  return null;
}

function isValidHexColor(val: unknown): val is string {
  return typeof val === "string" && /^#[0-9a-fA-F]{6}$/.test(val.trim());
}

function clampGrid(val: unknown, step: number, min: number, max: number, fallback: number): number {
  if (typeof val !== "number" || Number.isNaN(val)) return fallback;
  const clamped = Math.min(max, Math.max(min, val));
  return Math.min(max, Math.max(min, Math.round(clamped / step) * step));
}

function ensureAccessibleTextHex(candidateHex: string | undefined, surfaceHex: string, isDark: boolean): string {
  const safeDefault = isDark ? "#F4F6FA" : "#111827";
  const initial = isValidHexColor(candidateHex) ? candidateHex.trim() : safeDefault;
  try {
    if (contrastRatio(initial, surfaceHex) >= 4.5) return initial;
  } catch {
    return safeDefault;
  }
  return safeDefault;
}

function buildContextualFallbackSuggestions(
  doc: FigmaDocument,
  node: FigmaNode
): { editSuggestions: string[]; motionSuggestions: string[] } {
  const label = node.textContent || node.placeholder || node.name;
  const pageNames = doc.pages.map((p) => p.name);
  const otherPage = pageNames.find((name) => name !== doc.pages.find((p) => p.id === findNodeRootPageId(doc, node.id))?.name) ?? pageNames[0] ?? "다음 화면";

  if (node.type === "BUTTON") {
    if (node.actionBinding?.behavior === "OPEN_MODAL") {
      return {
        editSuggestions: [
          `'${label}' 버튼을 더 눈에 띄는 강조 액션 문구로 다듬어줘`,
          "클릭 후 피드백 토스트 문구를 더 친절하게 바꿔줘",
          "버튼 좌우 여백을 넉넉하게 키우고 둥글게 정리해줘"
        ],
        motionSuggestions: [
          "마우스 올리면 스프링처럼 쫀득하게 220ms 튀어오르게",
          "클릭 시 살짝 눌렸다가 탄성 있게 복귀",
          "은은한 글로우 펄스로 핵심 CTA 강조"
        ]
      };
    }
    return {
      editSuggestions: [
        `'${label}' 문구를 직관적인 행동 중심 라벨로 다듬어줘`,
        `클릭 시 '${otherPage}' 화면으로 부드럽게 이동하게 바꿔줘`,
        "테마를 토스 스타일 라이트 톤으로 전환해줘"
      ],
      motionSuggestions: [
        "호버 시 4px 떠오르며 밝아지는 스프링 반응",
        "클릭할 때 재빠르게 140ms 눌림 반응",
        "페이지 진입 시 280ms 부드러운 페이드업"
      ]
    };
  }

  if (node.type === "INPUT") {
    return {
      editSuggestions: [
        "플레이스홀더를 도메인 핵심 검색 예시로 더 구체화해줘",
        "입력창 모서리를 둥글게 하고 여백을 넓혀줘",
        "검색 바 배치를 상단 강조형으로 정돈해줘"
      ],
      motionSuggestions: [
        "등장 시 부드럽게 240ms 페이드업",
        "오른쪽에서 가볍게 슬라이드 진입",
        "호버 시 은은하게 확대 반응"
      ]
    };
  }

  if (node.type === "MODAL") {
    return {
      editSuggestions: [
        `'${label}' 모달 내부 간격을 여유 있게 늘려줘`,
        "모달 카드 모서리를 16px 수준으로 부드럽게 다듬어줘",
        "모달 안 항목을 세로 정렬로 깔끔하게 정리해줘"
      ],
      motionSuggestions: [
        "작은 비율에서 톡 확대되며 260ms 스케일 팝 등장",
        "입체 플립으로 18도 회전하며 등장",
        "탄성 있는 스프링 바운스로 모달 팝업"
      ]
    };
  }

  if (node.type === "TEXT" || node.type === "BADGE") {
    return {
      editSuggestions: [
        `'${label}' 텍스트를 heading 크기로 키워 시선을 끌어줘`,
        "실무 서비스 톤에 맞는 더 명확한 한국어 카피로 바꿔줘",
        "캡션 보조 정보 수준으로 크기를 정돈해줘"
      ],
      motionSuggestions: [
        "아래에서 18px 부드럽게 0.35초 페이드업",
        "살짝 흔들리며 상태 알림 시선 집중",
        "은은하게 펄스 글로우 반복"
      ]
    };
  }

  // FRAME
  const hasManyChildren = node.childrenIds.length >= 2;
  return {
    editSuggestions: [
      hasManyChildren
        ? `'${node.name}' 내부 카드들을 모바일 친화적 세로 배치로 바꿔줘`
        : `'${node.name}' 컨테이너 여백과 간격을 넓게 재정돈해줘`,
      hasManyChildren
        ? `'${node.name}' 카드들에 90ms 순차 등장 스태거 모션을 넣어줘`
        : `'${node.name}' 카드가 촘촘한 고밀도 배치로 보이게 다듬어줘`,
      "전체 화면 룩을 Linear 다크 테마로 바꿔줘"
    ],
    motionSuggestions: hasManyChildren
      ? [
          "하위 카드들이 90ms 간격으로 순차 등장하게",
          "페이지 진입 시 아래에서 20px 부드럽게 페이드업",
          "은은하게 공중에 떠다니는 플로팅 효과"
        ]
      : [
          "페이지 진입 시 320ms 부드러운 페이드업",
          "작게 팝업되며 강조 등장",
          "입체 플립으로 20도 회전하며 전개"
        ]
  };
}

function synthesizeFallbackReferences(prompt: string, count: number): {
  references: ReferenceCard[];
  themeModes: ThemeMode[];
} {
  const lower = prompt.toLowerCase();
  const presets = [
    {
      match: /토스|핀테크|금융|fintech|toss|송금|결제/i,
      id: `ref-ai-fintech-${Date.now().toString(36)}`,
      modeId: `mode-ai-fintech-${Date.now().toString(36)}`,
      title: "AI · Cobalt Fintech Clean",
      url: "ai://prompt/cobalt-fintech",
      summary: "신뢰감 있는 딥 블루 CTA와 여백 중심 카드 계층이 돋보이는 금융 UI 컨셉",
      layoutPattern: "TOP_KPI_GRID" as const,
      isDark: false,
      bgCanvas: "#F3F6FA",
      bgSurface: "#FFFFFF",
      border: "#E2E8F0",
      brandPrimary: "#2563EB",
      textPrimary: "#0F172A",
      textSecondary: "#475569",
      danger: "#E11D48",
      radiusCard: 16,
      radiusButton: 12,
      gapMd: 16,
      paddingCard: 24,
      fontTitle: 26,
      fontBody: 15
    },
    {
      match: /네온|사이버|ai|개발자|다크|devops|터미널|cyber|neon|dark/i,
      id: `ref-ai-neon-${Date.now().toString(36)}`,
      modeId: `mode-ai-neon-${Date.now().toString(36)}`,
      title: "AI · Midnight Emerald Ops",
      url: "ai://prompt/midnight-emerald",
      summary: "깊은 슬레이트 다크 배경 위 에메랄드 시그널이 살아나는 개발자 콘솔 컨셉",
      layoutPattern: "SIDEBAR_DASHBOARD" as const,
      isDark: true,
      bgCanvas: "#090D16",
      bgSurface: "#111827",
      border: "#1F2937",
      brandPrimary: "#10B981",
      textPrimary: "#F8FAFC",
      textSecondary: "#94A3B8",
      danger: "#F43F5E",
      radiusCard: 10,
      radiusButton: 8,
      gapMd: 16,
      paddingCard: 20,
      fontTitle: 24,
      fontBody: 14
    },
    {
      match: /에디토리얼|미니멀|웜|노션|notion|브랜드|luxury|warm|apple/i,
      id: `ref-ai-editorial-${Date.now().toString(36)}`,
      modeId: `mode-ai-editorial-${Date.now().toString(36)}`,
      title: "AI · Warm Stone Editorial",
      url: "ai://prompt/warm-editorial",
      summary: "따뜻한 스톤 캔버스와 앰버-인디고 악센트로 가독성을 극대화한 워크스페이스 컨셉",
      layoutPattern: "MINIMAL_WORKSPACE" as const,
      isDark: false,
      bgCanvas: "#F7F5F2",
      bgSurface: "#FFFFFF",
      border: "#E7E2DA",
      brandPrimary: "#D97706",
      textPrimary: "#1C1917",
      textSecondary: "#57534E",
      danger: "#DC2626",
      radiusCard: 14,
      radiusButton: 10,
      gapMd: 20,
      paddingCard: 24,
      fontTitle: 26,
      fontBody: 15
    }
  ];

  const sorted = [...presets].sort((a, b) => {
    const as = a.match.test(lower) ? 1 : 0;
    const bs = b.match.test(lower) ? 1 : 0;
    return bs - as;
  });

  const chosen = sorted.slice(0, count);
  const now = new Date().toISOString();
  const references: ReferenceCard[] = [];
  const themeModes: ThemeMode[] = [];

  for (const p of chosen) {
    references.push({
      id: p.id,
      title: p.title,
      url: p.url,
      themeModeId: p.modeId,
      summary: p.summary,
      layoutPattern: p.layoutPattern,
      swatches: [p.bgCanvas, p.bgSurface, p.brandPrimary, p.textPrimary],
      metrics: {
        paddingCard: p.paddingCard,
        gapMd: p.gapMd,
        radiusCard: p.radiusCard,
        fontBody: p.fontBody
      },
      extractedAt: now
    });
    themeModes.push({
      modeId: p.modeId,
      name: p.title,
      sourceReferenceId: p.id,
      isDark: p.isDark,
      tokens: {
        "color.bg.canvas": p.bgCanvas,
        "color.bg.surface": p.bgSurface,
        "color.border": p.border,
        "color.brand.primary": p.brandPrimary,
        "color.text.primary": p.textPrimary,
        "color.text.secondary": p.textSecondary,
        "color.text.onBrand": "#FFFFFF",
        "color.danger": p.danger,
        "font.family.sans": "Pretendard, Inter, -apple-system, sans-serif",
        "font.size.title": p.fontTitle,
        "font.size.heading": 17,
        "font.size.body": p.fontBody,
        "font.size.caption": 12,
        "space.padding.card": p.paddingCard,
        "space.padding.buttonX": 16,
        "space.padding.buttonY": 10,
        "space.gap.md": p.gapMd,
        "space.gap.sm": Math.max(6, Math.round(p.gapMd / 2)),
        "space.none": 0,
        "radius.card": p.radiusCard,
        "radius.button": p.radiusButton,
        "radius.badge": 12,
        "radius.none": 0,
        ...DEFAULT_MOTION_TOKENS
      }
    });
  }

  return { references, themeModes };
}

export async function generateAiDesignReferences(
  prompt: string,
  count = 2
): Promise<{
  references: ReferenceCard[];
  themeModes: ThemeMode[];
  engine: string;
}> {
  const safeCount = Math.min(3, Math.max(1, count));
  const cleanPrompt = prompt.trim() || "현재 프로젝트 도메인에 어울리는 감각적인 UI 레퍼런스 2종";

  const snapshot = await mutateDocSerialized((doc) => ({
    projectName: doc.projectName,
    pages: doc.pages.map((p) => p.name)
  }));

  const aiPrompt = [
    ANTI_AI_SLOP_PROMPT_RULES,
    `Generate ${safeCount} cohesive UI design reference themes for "${snapshot.projectName}" (pages: ${snapshot.pages.join(", ")}).`,
    `User concept prompt: ${cleanPrompt}`,
    "Return ONLY one JSON object (no markdown):",
    `{"themes":[{"title":"Short Editorial Theme Name","summary":"1-line grounded Korean summary","isDark":true,"layoutPattern":"SIDEBAR_DASHBOARD","bgCanvas":"#0B0D11","bgSurface":"#141820","border":"#262C3A","brandPrimary":"#2563EB","textPrimary":"#F4F6FA","textSecondary":"#9BA3B4","danger":"#E5484D","paddingCard":20,"gapMd":16,"radiusCard":10,"radiusButton":8,"fontBody":14,"fontTitle":26}]}`
  ].join("\n");

  const { json, agentLabel } = await runAgentJsonPrompt(aiPrompt, 22000);
  let generatedRefs: ReferenceCard[] = [];
  let generatedModes: ThemeMode[] = [];
  let engine = `${agentLabel} (Fallback)`;

  if (json && Array.isArray(json.themes) && json.themes.length > 0) {
    const now = new Date().toISOString();
    for (let i = 0; i < Math.min(safeCount, json.themes.length); i++) {
      const t = json.themes[i] as Record<string, unknown>;
      const isDark = Boolean(t.isDark);
      const bgCanvas = isValidHexColor(t.bgCanvas) ? t.bgCanvas : isDark ? "#0B0D11" : "#F6F9FC";
      const bgSurface = isValidHexColor(t.bgSurface) ? t.bgSurface : isDark ? "#141820" : "#FFFFFF";
      const border = isValidHexColor(t.border) ? t.border : isDark ? "#262C3A" : "#E3E8EE";
      const brandPrimary = isValidHexColor(t.brandPrimary) ? t.brandPrimary : "#5E6AD2";
      const textPrimary = ensureAccessibleTextHex(
        isValidHexColor(t.textPrimary) ? t.textPrimary : undefined,
        bgSurface,
        isDark
      );
      const textSecondary = isValidHexColor(t.textSecondary)
        ? t.textSecondary
        : isDark
          ? "#9BA3B4"
          : "#475569";
      const danger = isValidHexColor(t.danger) ? t.danger : "#E5484D";
      const paddingCard = clampGrid(t.paddingCard, 4, 12, 32, 20);
      const gapMd = clampGrid(t.gapMd, 4, 8, 28, 16);
      const radiusCard = clampGrid(t.radiusCard, 2, 4, 24, 12);
      const radiusButton = clampGrid(t.radiusButton, 2, 4, 20, 8);
      const fontBody = clampGrid(t.fontBody, 1, 13, 16, 14);
      const fontTitle = clampGrid(t.fontTitle, 2, 20, 32, 24);
      const suffix = `${Date.now().toString(36)}-${i}`;
      const refId = `ref-ai-${suffix}`;
      const modeId = `mode-ai-${suffix}`;
      const title =
        typeof t.title === "string" && t.title.trim()
          ? t.title.trim().slice(0, 48)
          : `AI · Concept #${i + 1}`;
      const summary =
        typeof t.summary === "string" && t.summary.trim()
          ? t.summary.trim().slice(0, 120)
          : "선택된 AI가 생성한 도메인 맞춤형 디자인 시스템 토큰";
      const lp =
        t.layoutPattern === "TOP_KPI_GRID" || t.layoutPattern === "MINIMAL_WORKSPACE"
          ? t.layoutPattern
          : "SIDEBAR_DASHBOARD";

      generatedRefs.push({
        id: refId,
        title,
        url: `ai://generated/${suffix}`,
        themeModeId: modeId,
        summary,
        layoutPattern: lp,
        swatches: [bgCanvas, bgSurface, brandPrimary, textPrimary],
        metrics: { paddingCard, gapMd, radiusCard, fontBody },
        extractedAt: now
      });

      generatedModes.push({
        modeId,
        name: title,
        sourceReferenceId: refId,
        isDark,
        tokens: {
          "color.bg.canvas": bgCanvas,
          "color.bg.surface": bgSurface,
          "color.border": border,
          "color.brand.primary": brandPrimary,
          "color.text.primary": textPrimary,
          "color.text.secondary": textSecondary,
          "color.text.onBrand": "#FFFFFF",
          "color.danger": danger,
          "font.family.sans": "Pretendard, Inter, -apple-system, sans-serif",
          "font.size.title": fontTitle,
          "font.size.heading": Math.max(16, fontBody + 3),
          "font.size.body": fontBody,
          "font.size.caption": 12,
          "space.padding.card": paddingCard,
          "space.padding.buttonX": 16,
          "space.padding.buttonY": 9,
          "space.gap.md": gapMd,
          "space.gap.sm": Math.max(6, Math.round(gapMd / 2)),
          "space.none": 0,
          "radius.card": radiusCard,
          "radius.button": radiusButton,
          "radius.badge": Math.min(20, radiusButton + 4),
          "radius.none": 0,
          ...DEFAULT_MOTION_TOKENS
        }
      });
    }
    engine = agentLabel;
  }

  if (generatedRefs.length === 0) {
    const fb = synthesizeFallbackReferences(cleanPrompt, safeCount);
    generatedRefs = fb.references;
    generatedModes = fb.themeModes;
  }

  await mutateDocSerialized((doc) => {
    const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
    for (const mode of generatedModes) {
      doc.themeModes.unshift(mode);
    }
    for (const ref of generatedRefs) {
      doc.references.unshift(ref);
    }
    if (generatedModes[0]) {
      doc.activeThemeModeId = generatedModes[0].modeId;
    }
    doc.aiCursor = {
      active: true,
      agentName: engine,
      targetNodeId: doc.pages[0]?.rootNodeIds[0] ?? null,
      x: doc.aiCursor.x,
      y: doc.aiCursor.y,
      statusMessage: `AI 레퍼런스 ${generatedRefs.length}종 생성 및 테마 즉시 적용`,
      updatedAt: new Date().toISOString()
    };
    writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
  });

  return { references: generatedRefs, themeModes: generatedModes, engine };
}

export async function generateNodeContextualSuggestions(
  doc: FigmaDocument,
  nodeId: string,
  forceRefresh = false
): Promise<{
  nodeId: string;
  editSuggestions: string[];
  motionSuggestions: string[];
  engine: string;
  generatedAt: string;
}> {
  const node = doc.nodes[nodeId];
  if (!node) {
    throw new Error(`노드(${nodeId})를 찾을 수 없습니다.`);
  }

  const cacheKey = `${doc.projectName}::${node.id}`;
  if (!forceRefresh) {
    const hit = suggestionCache.get(cacheKey);
    if (hit) {
      return { nodeId: node.id, ...hit };
    }
  }

  const fallback = buildContextualFallbackSuggestions(doc, node);
  const aiPrompt = [
    ANTI_AI_SLOP_PROMPT_RULES,
    `Generate 3 concise Korean UI edit suggestions and 3 Korean animation motion suggestions specifically for this node in project "${doc.projectName}".`,
    `Node: ${JSON.stringify({ id: node.id, type: node.type, name: node.name, textContent: node.textContent, placeholder: node.placeholder, hasAction: Boolean(node.actionBinding), childCount: node.childrenIds.length })}`,
    `Pages: ${doc.pages.map((p) => p.name).join(", ")}`,
    'Return ONLY one JSON object: {"editSuggestions":["...","...","..."],"motionSuggestions":["...","...","..."]}'
  ].join("\n");

  const { json, agentLabel } = await runAgentJsonPrompt(aiPrompt, 12000);

  let editSuggestions = fallback.editSuggestions;
  let motionSuggestions = fallback.motionSuggestions;
  let engine = "Contextual AI Preset";

  if (json) {
    if (Array.isArray(json.editSuggestions)) {
      const cleaned = json.editSuggestions
        .filter((s): s is string => typeof s === "string" && s.trim().length > 2)
        .slice(0, 4);
      if (cleaned.length >= 2) editSuggestions = cleaned;
    }
    if (Array.isArray(json.motionSuggestions)) {
      const cleaned = json.motionSuggestions
        .filter((s): s is string => typeof s === "string" && s.trim().length > 2)
        .slice(0, 4);
      if (cleaned.length >= 2) motionSuggestions = cleaned;
    }
    engine = agentLabel;
  }

  const result = {
    editSuggestions,
    motionSuggestions,
    engine,
    generatedAt: new Date().toISOString()
  };
  suggestionCache.set(cacheKey, result);
  return { nodeId: node.id, ...result };
}

function deriveConciseLabelFromPrompt(prompt: string, fallback = "실행"): string {
  const quoted = prompt.match(/["'「]([^"'」]{2,40})["'」]/);
  if (quoted) return quoted[1].trim();
  const cleaned = prompt
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\b(GET|POST|PUT|PATCH|DELETE)\s*\/?\S*/gi, "")
    .replace(/\/api\/\S+/gi, "")
    .replace(
      /(?:백엔드|api|엔드포인트|서버|연동|호출|연결|요청|모달|화면|이동|버튼|카드|입력창|필드|영역|블록|으로|로|을|를|하는|해주는|만들어줘|바꿔줘|수정해줘|설정해줘|넣어줘|붙여줘|해줘)/gi,
      " "
    )
    .replace(/[.,!?;:]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length >= 2) {
    return cleaned.length > 22 ? `${cleaned.slice(0, 21).trim()}…` : cleaned;
  }
  return fallback;
}

function applyDeterministicComponentRequest(
  doc: FigmaDocument,
  targetNode: FigmaNode,
  prompt: string
): string {
  const lower = prompt.toLowerCase();
  const changes: string[] = [];
  const isDroppedBlock = /_Block/i.test(targetNode.id);
  const isScreenRoot = targetNode.parentId === null && targetNode.type !== "MODAL";
  const hasSidebarSkeleton =
    isScreenRoot &&
    targetNode.childrenIds.some((cid) => /Sidebar|Nav/i.test(cid));

  if (isScreenRoot) {
    targetNode.size.widthMode = "FIXED";
    targetNode.size.heightMode = "FIXED";
  }

  if (/모션|애니메이션|페이드|스태거|stagger|스프링|둥실|흔들|플립|fade|bounce|pulse/i.test(lower)) {
    const parsed = parseMotionPrompt(prompt);
    targetNode.motion = parsed;
    changes.push(`모션 ${parsed.preset}(${parsed.durationMs}ms) 적용`);
  }

  if (!isScreenRoot) {
    if (/세로|수직|모바일|vertical|column/i.test(lower)) {
      targetNode.autoLayout.direction = "VERTICAL";
      changes.push("세로(VERTICAL) 배치 전환");
    } else if (/가로|수평|horizontal|row/i.test(lower)) {
      targetNode.autoLayout.direction = "HORIZONTAL";
      changes.push("가로(HORIZONTAL) 배치 전환");
    }
  }

  if (/여백|넓|넉넉|여유|padding|compact|촘촘/i.test(lower)) {
    const compact = /촘촘|좁|compact/i.test(lower);
    targetNode.autoLayout.gapToken = compact ? "space.gap.sm" : "space.gap.md";
    if (targetNode.type === "FRAME" && !hasSidebarSkeleton) {
      targetNode.autoLayout.paddingXToken = "space.padding.card";
      targetNode.autoLayout.paddingYToken = "space.padding.card";
    }
    changes.push(compact ? "촘촘한 간격(space.gap.sm) 정리" : "여백·간격(space.gap.md) 확장");
  }

  const quoted = prompt.match(/["'「]([^"'」]{2,40})["'」]/);
  if (quoted && (targetNode.type === "TEXT" || targetNode.type === "BUTTON" || targetNode.type === "BADGE")) {
    targetNode.textContent = quoted[1].trim();
    changes.push(`문구를 '${targetNode.textContent}'로 변경`);
  } else if (isDroppedBlock && (targetNode.type === "BUTTON" || targetNode.type === "BADGE" || targetNode.type === "TEXT")) {
    const derived = deriveConciseLabelFromPrompt(prompt, "");
    if (derived) {
      targetNode.textContent = derived;
      changes.push(`역할에 맞게 '${derived}' 라벨 구성`);
    }
  } else if (isDroppedBlock && targetNode.type === "INPUT") {
    const derived = deriveConciseLabelFromPrompt(prompt, "");
    if (derived) {
      targetNode.placeholder = `${derived} 입력...`;
      changes.push(`입력창 안내 문구('${targetNode.placeholder}') 반영`);
    }
  } else if (
    isDroppedBlock &&
    (targetNode.type === "FRAME" || targetNode.type === "MODAL") &&
    targetNode.childrenIds.length > 0
  ) {
    const derived = deriveConciseLabelFromPrompt(prompt, "");
    if (derived) {
      const descendants: FigmaNode[] = [];
      const q = [...targetNode.childrenIds];
      const seen = new Set<string>();
      while (q.length > 0) {
        const cid = q.shift()!;
        if (seen.has(cid)) continue;
        seen.add(cid);
        const child = doc.nodes[cid];
        if (!child) continue;
        descendants.push(child);
        q.push(...child.childrenIds);
      }
      const titleChild = descendants.find((n) => n.type === "TEXT");
      if (titleChild) {
        titleChild.textContent = derived;
        titleChild.visual = {
          ...(titleChild.visual ?? {}),
          subtext: prompt.length > 60 ? `${prompt.slice(0, 58)}…` : prompt
        };
      }
      const btnChild = descendants.find((n) => n.type === "BUTTON");
      if (btnChild) {
        const hasApi =
          /백엔드|api|서버|연동|호출/i.test(lower) ||
          /\b(GET|POST|PUT|PATCH|DELETE)\s+\//i.test(prompt) ||
          /https?:\/\/\S+/i.test(prompt);
        if (hasApi) {
          const methodMatch = prompt.match(/\b(GET|POST|PUT|PATCH|DELETE)\b/i);
          const urlMatch = prompt.match(/(https?:\/\/[^\s"'」]+|\/api\/[a-zA-Z0-9_\-/{}:]+)/i);
          const method = (methodMatch?.[1]?.toUpperCase() ?? "POST") as
            | "GET"
            | "POST"
            | "PUT"
            | "PATCH"
            | "DELETE";
          const endpoint = urlMatch?.[1] ?? "/api/items";
          btnChild.textContent = `${derived} 실행`;
          btnChild.actionBinding = {
            actionId: btnChild.actionBinding?.actionId ?? `act-${btnChild.id}`,
            trigger: "onClick",
            behavior: "API_REQUEST",
            targetNodeId: targetNode.id,
            feedbackText: `${method} ${endpoint} 실행 완료`,
            backend: {
              enabled: true,
              method,
              endpoint,
              handlerName: "handleBlockAction",
              payloadTemplate: method === "GET" ? "" : '{\n  "query": "{{searchQuery}}"\n}',
              responseTargetState: "toast"
            }
          };
          changes.push(`블록 내부 버튼에 ${method} ${endpoint} API 연결`);
        } else {
          btnChild.textContent = `${derived} 실행`;
        }
      }
      changes.push(`설명('${derived}') 기반으로 블록 콘텐츠 구성`);
    }
  }

  if (/크게|제목|타이틀|heading|title/i.test(lower) && (targetNode.type === "TEXT" || targetNode.type === "BUTTON")) {
    targetNode.styleTokens.fontSizeToken = /title|타이틀/.test(lower)
      ? "font.size.title"
      : "font.size.heading";
    targetNode.styleTokens.fontWeight = 700;
    changes.push(`폰트 토큰(${targetNode.styleTokens.fontSizeToken}) 상향`);
  } else if (/작게|캡션|본문|body|caption/i.test(lower) && targetNode.type === "TEXT") {
    targetNode.styleTokens.fontSizeToken = /caption|캡션/.test(lower)
      ? "font.size.caption"
      : "font.size.body";
    changes.push(`폰트 토큰(${targetNode.styleTokens.fontSizeToken}) 조정`);
  }

  if (
    (/백엔드|api|엔드포인트|endpoint|서버|연동|호출|fetch|rest/i.test(lower) ||
      /\b(GET|POST|PUT|PATCH|DELETE)\s+\//i.test(prompt) ||
      /https?:\/\/\S+/i.test(prompt)) &&
    targetNode.type === "BUTTON"
  ) {
    const methodMatch = prompt.match(/\b(GET|POST|PUT|PATCH|DELETE)\b/i);
    const urlMatch = prompt.match(/(https?:\/\/[^\s"'」]+|\/api\/[a-zA-Z0-9_\-/{}:]+)/i);
    const method = (methodMatch?.[1]?.toUpperCase() ?? "POST") as
      | "GET"
      | "POST"
      | "PUT"
      | "PATCH"
      | "DELETE";
    const endpoint = urlMatch?.[1] ?? "/api/items";
    const safeName = targetNode.id
      .replace(/[^a-zA-Z0-9]+(.)/g, (_, c: string) => c.toUpperCase())
      .replace(/[^a-zA-Z0-9]/g, "");
    const existing = targetNode.actionBinding;
    const isNav = existing?.behavior === "NAVIGATE_PAGE" || existing?.behavior === "OPEN_MODAL";
    targetNode.actionBinding = {
      actionId: existing?.actionId ?? `act-${targetNode.id}`,
      trigger: existing?.trigger ?? "onClick",
      behavior: isNav ? existing.behavior : "API_REQUEST",
      targetNodeId:
        existing?.targetNodeId && doc.nodes[existing.targetNodeId]
          ? existing.targetNodeId
          : targetNode.parentId ?? doc.pages[0]?.rootNodeIds[0] ?? targetNode.id,
      ...(existing?.targetPageId ? { targetPageId: existing.targetPageId } : {}),
      ...(existing?.transitionPreset ? { transitionPreset: existing.transitionPreset } : {}),
      feedbackText: existing?.feedbackText || `${method} ${endpoint} 요청을 실행했어요.`,
      backend: {
        enabled: true,
        method,
        endpoint,
        handlerName: `handle${safeName.slice(0, 1).toUpperCase()}${safeName.slice(1)}`,
        payloadTemplate:
          method === "GET" || method === "DELETE"
            ? ""
            : '{\n  "query": "{{searchQuery}}"\n}',
        responseTargetState:
          existing?.behavior === "MUTATE_ITEM" ? "createdItems" : "toast"
      }
    };
    changes.push(`백엔드 API(${method} ${endpoint}) 연결`);
  }

  if (/페이지|화면|이동|navigate/i.test(lower) && targetNode.type === "BUTTON") {
    const currentPageIdx = doc.pages.findIndex((p) => p.id === doc.activePageId);
    const altPage = doc.pages.find((_, idx) => idx !== Math.max(0, currentPageIdx)) ?? doc.pages[0];
    const altRoot = altPage?.rootNodeIds[0];
    if (altPage && altRoot) {
      targetNode.actionBinding = {
        actionId: targetNode.actionBinding?.actionId ?? `act-${targetNode.id}`,
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: altRoot,
        targetPageId: altPage.id,
        transitionPreset: "SMART_ANIMATE",
        feedbackText: `${altPage.name} 화면으로 이동했어요.`
      };
      changes.push(`${altPage.name} 페이지 이동(NAVIGATE_PAGE) 바인딩`);
    }
  }

  if (/다크|linear|어둡/i.test(lower)) {
    const dark = doc.themeModes.find((m) => m.isDark);
    if (dark) {
      doc.activeThemeModeId = dark.modeId;
      changes.push(`테마 '${dark.name}' 적용`);
    }
  } else if (/라이트|밝|stripe|toss|토스/i.test(lower)) {
    const light = doc.themeModes.find((m) =>
      /toss|토스/i.test(lower) ? m.modeId.includes("toss") : !m.isDark
    );
    if (light) {
      doc.activeThemeModeId = light.modeId;
      changes.push(`테마 '${light.name}' 적용`);
    }
  }

  // 공간 조작: 복제 / 삭제 / 다른 컨테이너로 이동 + 주변 자동 정돈 / 크기 / 정렬
  if (/복제|복사|하나\s*더|duplicate|clone/i.test(lower)) {
    const out = duplicateNodeInDoc(doc, targetNode.id);
    harmonizeAroundNode(doc, out.clonedRootId);
    changes.push(`컴포넌트 복제(${out.clonedRootId}) 및 주변 정렬`);
  } else if (/삭제|지워|제거|remove|delete/i.test(lower)) {
    const out = deleteNodeRecursiveInDoc(doc, targetNode.id);
    changes.push(`노드 ${out.deletedCount}개 삭제 및 주변 레이아웃 정리`);
    return changes.join(" · ");
  }

  if (
    /사이드바|헤더|툴바|모달|인사이트|리스트|보드|위로|아래로|앞으로|뒤로|옮겨|이동해/i.test(lower) &&
    targetNode.parentId !== null &&
    !/페이지|화면/.test(lower)
  ) {
    const rootPageId = findNodeRootPageId(doc, targetNode.id) ?? doc.activePageId;
    const allNodes = Object.values(doc.nodes);
    let destParent: FigmaNode | undefined;
    if (/사이드바|sidebar/i.test(lower)) {
      destParent = allNodes.find(
        (n) => findNodeRootPageId(doc, n.id) === rootPageId && /SideTop|Sidebar/i.test(n.id) && n.type === "FRAME"
      );
    } else if (/헤더|header|상단/i.test(lower)) {
      destParent = allNodes.find(
        (n) => findNodeRootPageId(doc, n.id) === rootPageId && /Header/i.test(n.id) && n.type === "FRAME"
      );
    } else if (/툴바|toolbar|검색/i.test(lower)) {
      destParent = allNodes.find(
        (n) => findNodeRootPageId(doc, n.id) === rootPageId && /Toolbar/i.test(n.id) && n.type === "FRAME"
      );
    } else if (/인사이트|오른쪽|insight/i.test(lower)) {
      destParent = allNodes.find(
        (n) => findNodeRootPageId(doc, n.id) === rootPageId && /SideInsight/i.test(n.id) && n.type === "FRAME"
      );
    }

    if (destParent && destParent.id !== targetNode.parentId) {
      const moved = reorderOrReparentNode(doc, {
        nodeId: targetNode.id,
        targetParentId: destParent.id,
        autoHarmonize: true
      });
      changes.push(`'${destParent.name}'으로 이동 (${moved.harmonized.join(", ")})`);
    } else if (/위로|앞으로|맨\s*앞|맨\s*위/i.test(lower)) {
      const curParent = doc.nodes[targetNode.parentId];
      if (curParent) {
        reorderOrReparentNode(doc, {
          nodeId: targetNode.id,
          targetParentId: curParent.id,
          insertIndex: 0,
          autoHarmonize: true
        });
        changes.push("부모 컨테이너 첫 번째 위치로 이동 및 정돈");
      }
    } else if (/아래로|뒤로|맨\s*끝|맨\s*아래/i.test(lower)) {
      const curParent = doc.nodes[targetNode.parentId];
      if (curParent) {
        reorderOrReparentNode(doc, {
          nodeId: targetNode.id,
          targetParentId: curParent.id,
          insertIndex: curParent.childrenIds.length,
          autoHarmonize: true
        });
        changes.push("부모 컨테이너 마지막 위치로 이동 및 정돈");
      }
    }
  }

  const widthPxMatch = prompt.match(/(\d{2,4})\s*px/i);
  if (isScreenRoot) {
    if (/모바일\s*(사이즈|크기|뷰|화면)|390/i.test(lower)) {
      targetNode.size = { ...targetNode.size, width: 390, height: 844, widthMode: "FIXED", heightMode: "FIXED" };
      changes.push("화면 규격 390×844(모바일) 고정 적용");
    } else if (/태블릿\s*(사이즈|크기|뷰|화면)|768/i.test(lower)) {
      targetNode.size = { ...targetNode.size, width: 768, height: 1024, widthMode: "FIXED", heightMode: "FIXED" };
      changes.push("화면 규격 768×1024(태블릿) 고정 적용");
    } else if (/데스크톱\s*(사이즈|크기|뷰|화면)|1280/i.test(lower)) {
      targetNode.size = { ...targetNode.size, width: 1280, height: 800, widthMode: "FIXED", heightMode: "FIXED" };
      changes.push("화면 규격 1280×800(데스크톱) 고정 적용");
    }
  } else if (widthPxMatch) {
    const px = Math.min(1280, Math.max(60, Number(widthPxMatch[1])));
    resizeNodeInDoc(doc, targetNode.id, { width: px, widthMode: "FIXED" }, true);
    changes.push(`너비 ${px}px 조절 및 주변 다듬기`);
  } else if (/채우|꽉|full|fill/i.test(lower)) {
    resizeNodeInDoc(doc, targetNode.id, { widthMode: "FILL" }, true);
    changes.push("너비 FILL(채우기) 확장");
  }

  if (/주변|다듬|균형|정돈|맞춰|가운데|중앙|center|양끝|space.?between/i.test(lower)) {
    if (/가운데|중앙|center/i.test(lower)) {
      targetNode.autoLayout.alignMain = "CENTER";
      targetNode.autoLayout.alignCross = "CENTER";
    } else if (/양끝|분배|between/i.test(lower)) {
      targetNode.autoLayout.alignMain = "SPACE_BETWEEN";
    }
    const acts = harmonizeAroundNode(doc, targetNode.id);
    changes.push(...acts);
  }

  if (changes.length === 0) {
    if (!isScreenRoot) {
      targetNode.styleTokens.radiusToken = targetNode.type === "BUTTON" ? "radius.button" : "radius.card";
    }
    if (!targetNode.motion) {
      targetNode.motion = parseMotionPrompt("부드럽게 260ms 페이드업");
    }
    changes.push(
      isScreenRoot
        ? "고정 화면 크기·레이아웃을 유지한 채 진입 모션과 토큰만 다듬었습니다"
        : "컴포넌트 토큰 정돈 및 주변 레이아웃 맞춤"
    );
  }

  return changes.join(" · ");
}

function validateAndApplyAiPatch(
  doc: FigmaDocument,
  node: FigmaNode,
  patch: Record<string, unknown>
): string | null {
  const activeMode = getActiveThemeMode(doc);
  const validTokens = new Set(Object.keys(activeMode?.tokens ?? {}));
  const isScreenRoot = node.parentId === null && node.type !== "MODAL";
  const hasSidebarSkeleton =
    isScreenRoot && node.childrenIds.some((cid) => /Sidebar|Nav/i.test(cid));

  if (isScreenRoot) {
    // 루트 화면 아트보드의 고정 스크린 규격(FIXED × FIXED)은 AI 패치 중 절대 풀리지 않게 고정합니다.
    node.size.widthMode = "FIXED";
    node.size.heightMode = "FIXED";
  }

  if (typeof patch.textContent === "string" && patch.textContent.trim().length > 0) {
    node.textContent = patch.textContent.trim();
  }
  if (typeof patch.placeholder === "string" && patch.placeholder.trim().length > 0) {
    node.placeholder = patch.placeholder.trim();
  }
  if (patch.styleTokens && typeof patch.styleTokens === "object") {
    const st = patch.styleTokens as Record<string, unknown>;
    for (const k of ["fillToken", "strokeToken", "radiusToken", "textColorToken", "fontSizeToken"] as const) {
      const v = st[k];
      if (typeof v === "string" && validTokens.has(v)) {
        node.styleTokens[k] = v;
      }
    }
    if (typeof st.fontWeight === "number") {
      node.styleTokens.fontWeight = st.fontWeight;
    }
  }
  if (patch.autoLayout && typeof patch.autoLayout === "object") {
    const al = patch.autoLayout as Record<string, unknown>;
    // 루트 화면 아트보드는 사이드바+메인 등 화면 골격 방향을 임의로 뒤집지 않습니다.
    if (!isScreenRoot && (al.direction === "HORIZONTAL" || al.direction === "VERTICAL")) {
      node.autoLayout.direction = al.direction;
    }
    if (typeof al.gapToken === "string" && validTokens.has(al.gapToken)) {
      node.autoLayout.gapToken = al.gapToken;
    }
    if (!hasSidebarSkeleton && typeof al.paddingXToken === "string" && validTokens.has(al.paddingXToken)) {
      node.autoLayout.paddingXToken = al.paddingXToken;
    }
    if (!hasSidebarSkeleton && typeof al.paddingYToken === "string" && validTokens.has(al.paddingYToken)) {
      node.autoLayout.paddingYToken = al.paddingYToken;
    }
  }
  if (patch.motion && typeof patch.motion === "object") {
    const m = patch.motion as Partial<NodeMotionConfig>;
    if (m.preset && m.trigger) {
      node.motion = {
        preset: m.preset,
        trigger: m.trigger,
        durationMs: typeof m.durationMs === "number" ? Math.min(3000, Math.max(60, m.durationMs)) : 300,
        delayMs: typeof m.delayMs === "number" ? Math.min(2000, Math.max(0, m.delayMs)) : 0,
        staggerMs: typeof m.staggerMs === "number" ? Math.min(500, Math.max(20, m.staggerMs)) : 85,
        distancePx: typeof m.distancePx === "number" ? Math.min(100, Math.max(0, m.distancePx)) : 16,
        scaleFrom: typeof m.scaleFrom === "number" ? Math.min(1.8, Math.max(0.4, m.scaleFrom)) : 1,
        rotateDeg: typeof m.rotateDeg === "number" ? Math.min(45, Math.max(-45, m.rotateDeg)) : 0,
        easingCustom: typeof m.easingCustom === "string" ? m.easingCustom : "cubic-bezier(0.22, 1, 0.36, 1)",
        repeat: m.repeat === "infinite" ? "infinite" : "once"
      };
    }
  }

  return typeof patch.summary === "string" ? patch.summary : null;
}

export async function executeAiRequestInDoc(requestId: string): Promise<AiExecutionOutcome> {
  const snapshot = await mutateDocSerialized((doc) => {
    const req = doc.aiRequests?.find((r) => r.id === requestId);
    if (!req) throw new Error(`요청(${requestId})을 찾을 수 없습니다.`);
    const targetId = req.targetNodeId ?? doc.pages[0]?.rootNodeIds[0] ?? "";
    const target = doc.nodes[targetId];
    if (!target) throw new Error(`대상 컴포넌트(${targetId})가 존재하지 않습니다.`);
    const lockedBy = isNodeOrAncestorLocked(doc, target.id);
    if (lockedBy) {
      throw new Error(`잠긴 레이어 [${lockedBy}]는 AI가 수정할 수 없습니다.`);
    }
    req.status = "running";
    writeDocAtomic(doc);
    return {
      prompt: req.prompt,
      targetNode: JSON.parse(JSON.stringify(target)) as FigmaNode,
      tokenKeys: Object.keys(getActiveThemeMode(doc)?.tokens ?? {})
    };
  });

  const isRootTarget = snapshot.targetNode.parentId === null && snapshot.targetNode.type !== "MODAL";
  const aiSystemPrompt = [
    ANTI_AI_SLOP_PROMPT_RULES,
    "Return ONLY one valid JSON object matching this schema (no markdown):",
    `{"textContent"?:string,"placeholder"?:string,"styleTokens"?:{"fillToken"?:string,"strokeToken"?:string,"radiusToken"?:string,"textColorToken"?:string,"fontSizeToken"?:string,"fontWeight"?:number},"autoLayout"?:{"direction": "HORIZONTAL"|"VERTICAL","gapToken"?:string},"motion"?:{"preset":"FADE_UP"|"FADE_DOWN"|"SCALE_POP"|"SLIDE_LEFT"|"SLIDE_RIGHT"|"SPRING_BOUNCE"|"PULSE_GLOW"|"FLOAT_BOB"|"SHAKE_WIGGLE"|"FLIP_IN"|"STAGGER_CHILDREN","trigger":"ON_MOUNT"|"ON_HOVER"|"ON_PRESS"|"ON_PAGE_ENTER"|"LOOP_AMBIENT","durationMs":number,"distancePx"?:number,"staggerMs"?:number,"scaleFrom"?:number,"rotateDeg"?:number,"repeat"?:"once"|"infinite"},"summary":string}`,
    ...(isRootTarget
      ? [
          `CRITICAL SCREEN SIZE INVARIANT: Target is a fixed-viewport root screen (${snapshot.targetNode.size.width}x${snapshot.targetNode.size.height}). NEVER change autoLayout.direction, NEVER add outer padding over a Sidebar+Workspace root, and keep everything strictly inside the fixed viewport bounds.`
        ]
      : []),
    `Valid tokenKeys: ${snapshot.tokenKeys.join(", ")}`,
    `Target node: ${JSON.stringify({ id: snapshot.targetNode.id, type: snapshot.targetNode.type, textContent: snapshot.targetNode.textContent, styleTokens: snapshot.targetNode.styleTokens, autoLayout: snapshot.targetNode.autoLayout })}`,
    `User request (Korean/English): ${snapshot.prompt}`
  ].join("\n");

  const { json: llmPatch, agentLabel } = await runAgentJsonPrompt(aiSystemPrompt, 22000);

  return mutateDocSerialized((doc) => {
    const req = doc.aiRequests?.find((r) => r.id === requestId);
    const targetId = req?.targetNodeId ?? doc.pages[0]?.rootNodeIds[0] ?? "";
    const target = doc.nodes[targetId];
    if (!req || !target) {
      throw new Error("실행 완료 시점에 대상 노드를 찾을 수 없습니다.");
    }

    const beforeDoc = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
    let engine = "Local AI Engine";
    let summary = "";

    if (llmPatch) {
      const llmSummary = validateAndApplyAiPatch(doc, target, llmPatch);
      const lint = lintFigmaDocument(doc);
      if (lint.passed) {
        engine = agentLabel;
        summary = llmSummary ?? `'${target.name}' AI 패치 적용 완료`;
      } else {
        doc.nodes[target.id] = beforeDoc.nodes[target.id];
        summary = applyDeterministicComponentRequest(doc, doc.nodes[target.id], req.prompt);
      }
    } else {
      summary = applyDeterministicComponentRequest(doc, target, req.prompt);
    }

    req.status = "resolved";
    req.resultSummary = `[${engine}] ${summary}`;
    doc.aiCursor = {
      active: true,
      agentName: engine,
      targetNodeId: target.id,
      x: doc.aiCursor.x,
      y: doc.aiCursor.y,
      statusMessage: `${target.name} · ${summary}`,
      updatedAt: new Date().toISOString()
    };
    writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: beforeDoc });
    return { engine, summary };
  });
}

export async function interpretMotionPromptWithAi(
  nodeId: string,
  prompt: string
): Promise<{ motion: NodeMotionConfig; engine: string }> {
  const aiPrompt = [
    "Convert the UI animation prompt into ONLY one JSON object:",
    `{"preset":"FADE_UP"|"FADE_DOWN"|"SCALE_POP"|"SLIDE_LEFT"|"SLIDE_RIGHT"|"SPRING_BOUNCE"|"PULSE_GLOW"|"FLOAT_BOB"|"SHAKE_WIGGLE"|"FLIP_IN"|"STAGGER_CHILDREN","trigger":"ON_MOUNT"|"ON_HOVER"|"ON_PRESS"|"ON_PAGE_ENTER"|"LOOP_AMBIENT","durationMs":number,"delayMs":number,"staggerMs":number,"distancePx":number,"scaleFrom":number,"rotateDeg":number,"repeat":"once"|"infinite","easingCustom":string}`,
    `Prompt: ${prompt}`
  ].join("\n");

  const { json: llmJson, agentLabel } = await runAgentJsonPrompt(aiPrompt, 15000);
  const fallback = parseMotionPrompt(prompt);

  let finalMotion: NodeMotionConfig = fallback;
  let engine = "Local Motion Parser";

  if (llmJson && typeof llmJson.preset === "string" && typeof llmJson.trigger === "string") {
    finalMotion = {
      ...fallback,
      preset: llmJson.preset as NodeMotionConfig["preset"],
      trigger: llmJson.trigger as NodeMotionConfig["trigger"],
      durationMs:
        typeof llmJson.durationMs === "number"
          ? Math.min(3000, Math.max(60, llmJson.durationMs))
          : fallback.durationMs,
      delayMs:
        typeof llmJson.delayMs === "number"
          ? Math.min(2000, Math.max(0, llmJson.delayMs))
          : fallback.delayMs,
      staggerMs:
        typeof llmJson.staggerMs === "number"
          ? Math.min(500, Math.max(20, llmJson.staggerMs))
          : fallback.staggerMs,
      distancePx:
        typeof llmJson.distancePx === "number"
          ? Math.min(100, Math.max(0, llmJson.distancePx))
          : fallback.distancePx,
      scaleFrom:
        typeof llmJson.scaleFrom === "number"
          ? Math.min(1.8, Math.max(0.4, llmJson.scaleFrom))
          : fallback.scaleFrom,
      rotateDeg:
        typeof llmJson.rotateDeg === "number"
          ? Math.min(45, Math.max(-45, llmJson.rotateDeg))
          : fallback.rotateDeg,
      easingCustom:
        typeof llmJson.easingCustom === "string"
          ? llmJson.easingCustom
          : fallback.easingCustom,
      repeat: llmJson.repeat === "infinite" ? "infinite" : "once"
    };
    engine = agentLabel;
  }

  await mutateDocSerialized((doc) => {
    const node = doc.nodes[nodeId];
    if (!node) throw new Error(`노드(${nodeId})를 찾을 수 없습니다.`);
    const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
    node.motion = finalMotion;
    writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
  });

  return { motion: finalMotion, engine };
}

async function synthesizePlanBlueprint(
  planPrompt: string
): Promise<{ blueprint: WireframeBlueprint; engine: string }> {
  const cleanPlan = planPrompt.trim();
  const existingSnapshot = await mutateDocSerialized((doc) => ({
    references: doc.references ?? []
  }));
  const researchedRefs =
    existingSnapshot.references.length > 0
      ? existingSnapshot.references
      : (await researchDesignBenchmarksForPlan(cleanPlan)).references;
  const refContext = researchedRefs
    .slice(0, 3)
    .map((r) => `${r.title} (${r.layoutPattern}, pad=${r.metrics.paddingCard}, radius=${r.metrics.radiusCard})`)
    .join(" | ");

  const validLayoutKinds = new Set<ScreenLayoutKind>([
    "chat_onboarding",
    "workspace_editor",
    "gallery_compare",
    "audit_checklist",
    "mobile_relay",
    "ledger_split"
  ]);
  const bannedLeakRe = /주문\s*결제|장바구니|요일별\s*일정|화\s*·\s*목\s*집중|이번\s*주\s*진척도\s*84%|lorem\s+ipsum/i;

  const aiPrompt = [
    ANTI_AI_SLOP_PROMPT_RULES,
    `Researched benchmark references: ${refContext}`,
    "Design the COMPLETE Information Architecture & Page Flowchart (4 to 6 distinct Korean screens covering every core workflow in the user plan; NEVER collapse into 2-3 generic pages).",
    "Keep JSON compact: omit deep boilerplate; just give projectName and for each screen: key, pageName, layoutKind ('chat_onboarding'|'workspace_editor'|'gallery_compare'|'audit_checklist'|'mobile_relay'|'ledger_split'), title, subtitle, features (3-4 crisp domain UI features/blocks), and modalTitle.",
    `User plan: ${cleanPlan}`,
    "Return ONLY one JSON object (no markdown):",
    '{"projectName":"Short Grounded App Name","screens":[{"key":"screen_key","pageName":"1. Screen Name","layoutKind":"workspace_editor","title":"Concise Heading","subtitle":"1-line concrete Korean subtitle","features":["Feature 1","Feature 2","Feature 3","Feature 4"],"modalTitle":"Screen Modal Title"}]}'
  ].join("\n");

  const { json, agentLabel } = await runAgentJsonPrompt(aiPrompt, 45000);
  const fallbackBp = synthesizeBlueprintFromPlan(cleanPlan);
  let chosenBp: WireframeBlueprint = fallbackBp;
  let engine = `${agentLabel} (Flow & UI Architect)`;

  if (
    json &&
    typeof json.projectName === "string" &&
    Array.isArray(json.screens) &&
    json.screens.length >= 2
  ) {
    const parsedScreens = json.screens
      .slice(0, 7)
      .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === "object"))
      .map((s, idx) => {
        const fbScreen = fallbackBp.screens[idx] ?? fallbackBp.screens[idx % fallbackBp.screens.length];
        const rawKpis = Array.isArray(s.kpis) ? s.kpis : fbScreen.kpis;
        const rawItems = Array.isArray(s.features)
          ? s.features
          : Array.isArray(s.items)
            ? s.items
            : fbScreen.items;
        const rawSideRows = Array.isArray(s.sidePanelRows) ? s.sidePanelRows : fbScreen.sidePanelRows ?? [];
        const rawKind = typeof s.layoutKind === "string" ? (s.layoutKind as ScreenLayoutKind) : undefined;
        const modalTitleStr = typeof s.modalTitle === "string" && s.modalTitle.trim() ? s.modalTitle.trim() : undefined;
        const sm = (s.modal && typeof s.modal === "object" ? s.modal : null) as Record<string, unknown> | null;

        const cleanItems = rawItems
          .slice(0, 5)
          .map((it: unknown, iIdx: number) => {
            if (typeof it === "string") {
              const title = it.trim() && !bannedLeakRe.test(it) ? it.trim() : fbScreen.items[iIdx]?.title ?? it.trim();
              return {
                title: title || `기능 ${iIdx + 1}`,
                badge: fbScreen.items[iIdx]?.badge ?? "핵심",
                rowActionLabel: fbScreen.items[iIdx]?.rowActionLabel ?? "열기"
              };
            }
            const io = (it && typeof it === "object" ? it : {}) as Record<string, unknown>;
            const fbi = fbScreen.items[iIdx] ?? fbScreen.items[0];
            const rawTitle = typeof io.title === "string" ? io.title.trim() : "";
            const title = rawTitle && !bannedLeakRe.test(rawTitle) ? rawTitle : fbi.title;
            return {
              title,
              badge: typeof io.badge === "string" && io.badge.trim() ? io.badge.trim() : fbi.badge,
              rowActionLabel:
                typeof io.rowActionLabel === "string" && io.rowActionLabel.trim()
                  ? io.rowActionLabel.trim()
                  : fbi.rowActionLabel
            };
          });

        const sidePanelRows: WireframeSideRow[] = rawSideRows.slice(0, 3).map((sr: unknown, sIdx: number) => {
          const sro = (sr && typeof sr === "object" ? sr : {}) as Record<string, unknown>;
          const fbsr = fbScreen.sidePanelRows?.[sIdx];
          return {
            label: typeof sro.label === "string" && sro.label.trim() ? sro.label.trim() : fbsr?.label ?? `항목 ${sIdx + 1}`,
            value: typeof sro.value === "string" && sro.value.trim() ? sro.value.trim() : fbsr?.value ?? "구성 완료",
            note: typeof sro.note === "string" && sro.note.trim() ? sro.note.trim() : fbsr?.note
          };
        });

        return {
          key: typeof s.key === "string" && s.key.trim() ? s.key.trim() : `screen${idx + 1}`,
          pageName:
            typeof s.pageName === "string" && s.pageName.trim()
              ? s.pageName.trim()
              : fbScreen.pageName,
          layoutKind: rawKind && validLayoutKinds.has(rawKind) ? rawKind : fbScreen.layoutKind,
          title:
            typeof s.title === "string" && s.title.trim() && !bannedLeakRe.test(s.title)
              ? s.title.trim()
              : fbScreen.title,
          subtitle:
            typeof s.subtitle === "string" && s.subtitle.trim() && !bannedLeakRe.test(s.subtitle)
              ? s.subtitle.trim()
              : fbScreen.subtitle,
          searchPlaceholder:
            typeof s.searchPlaceholder === "string" && s.searchPlaceholder.trim()
              ? s.searchPlaceholder.trim()
              : fbScreen.searchPlaceholder,
          filterLabel:
            typeof s.filterLabel === "string" && s.filterLabel.trim()
              ? s.filterLabel.trim()
              : fbScreen.filterLabel,
          primaryCtaLabel:
            typeof s.primaryCtaLabel === "string" && s.primaryCtaLabel.trim()
              ? s.primaryCtaLabel.trim()
              : fbScreen.primaryCtaLabel,
          kpis: rawKpis.slice(0, 2).map((k: unknown, kIdx: number) => {
            const ko = (k && typeof k === "object" ? k : {}) as Record<string, unknown>;
            const fbk = fbScreen.kpis[kIdx] ?? fbScreen.kpis[0];
            return {
              label: typeof ko.label === "string" && ko.label.trim() ? ko.label.trim() : fbk.label,
              value: typeof ko.value === "string" && ko.value.trim() ? ko.value.trim() : fbk.value,
              delta: typeof ko.delta === "string" && ko.delta.trim() ? ko.delta.trim() : fbk.delta
            };
          }),
          items: cleanItems,
          sidePanelTitle:
            typeof s.sidePanelTitle === "string" && s.sidePanelTitle.trim() && !bannedLeakRe.test(s.sidePanelTitle)
              ? s.sidePanelTitle.trim()
              : fbScreen.sidePanelTitle,
          sidePanelActionLabel:
            typeof s.sidePanelActionLabel === "string" && s.sidePanelActionLabel.trim()
              ? s.sidePanelActionLabel.trim()
              : fbScreen.sidePanelActionLabel,
          sidePanelRows,
          emptyMessage:
            typeof s.emptyMessage === "string" && s.emptyMessage.trim()
              ? s.emptyMessage.trim()
              : fbScreen.emptyMessage,
          loadingMessage:
            typeof s.loadingMessage === "string" && s.loadingMessage.trim()
              ? s.loadingMessage.trim()
              : fbScreen.loadingMessage,
          errorMessage:
            typeof s.errorMessage === "string" && s.errorMessage.trim()
              ? s.errorMessage.trim()
              : fbScreen.errorMessage,
          ...(sm
            ? {
                modal: {
                  title: typeof sm.title === "string" && sm.title.trim() ? sm.title.trim() : fbScreen.modal?.title ?? fbScreen.title,
                  description: typeof sm.description === "string" && sm.description.trim() ? sm.description.trim() : fbScreen.modal?.description ?? fbScreen.subtitle,
                  inputPlaceholder: typeof sm.inputPlaceholder === "string" && sm.inputPlaceholder.trim() ? sm.inputPlaceholder.trim() : fbScreen.modal?.inputPlaceholder ?? fbScreen.searchPlaceholder,
                  submitLabel: typeof sm.submitLabel === "string" && sm.submitLabel.trim() ? sm.submitLabel.trim() : fbScreen.modal?.submitLabel ?? "확인"
                }
              }
            : modalTitleStr
              ? {
                  modal: {
                    title: modalTitleStr,
                    description: `${modalTitleStr} 작업을 입력하고 화면에 반영합니다.`,
                    inputPlaceholder: `${modalTitleStr} 내용 입력...`,
                    submitLabel: "반영"
                  }
                }
              : fbScreen.modal
                ? { modal: fbScreen.modal }
                : {})
        };
      });

    // LLM이 3개 이하의 축약된 화면만 반환한 경우, 도메인 필수 나머지 페이지까지 보충해 전체 화면 커버리지를 보장합니다.
    const finalScreens: WireframeScreenSpec[] = [...parsedScreens];
    if (finalScreens.length < fallbackBp.screens.length) {
      const seenKeys = new Set(finalScreens.map((s) => s.key));
      for (const fbSc of fallbackBp.screens) {
        if (finalScreens.length >= 6) break;
        if (!seenKeys.has(fbSc.key) && !finalScreens.some((s) => s.pageName === fbSc.pageName)) {
          finalScreens.push({
            ...fbSc,
            pageName: `${finalScreens.length + 1}. ${fbSc.pageName.replace(/^\d+\.\s*/, "")}`
          });
          seenKeys.add(fbSc.key);
        }
      }
    }

    const m = (json.modal && typeof json.modal === "object"
      ? json.modal
      : {}) as Record<string, unknown>;
    chosenBp = {
      projectName: json.projectName.trim(),
      screens: finalScreens.length >= 2 ? finalScreens : fallbackBp.screens,
      modal: {
        title:
          typeof m.title === "string" && m.title.trim()
            ? m.title.trim()
            : fallbackBp.modal.title,
        description:
          typeof m.description === "string" && m.description.trim()
            ? m.description.trim()
            : fallbackBp.modal.description,
        inputPlaceholder:
          typeof m.inputPlaceholder === "string" && m.inputPlaceholder.trim()
            ? m.inputPlaceholder.trim()
            : fallbackBp.modal.inputPlaceholder,
        submitLabel:
          typeof m.submitLabel === "string" && m.submitLabel.trim()
            ? m.submitLabel.trim()
            : fallbackBp.modal.submitLabel
      }
    };
  } else {
    engine = "Local Flow & Wireframe Architect";
  }

  return { blueprint: chosenBp, engine };
}

export async function generateFlowchartFromPlan(
  planPrompt: string,
  options?: { skipChatAppend?: boolean }
): Promise<{ doc: FigmaDocument; flowchart: FlowchartSpec; engine: string; summary: string }> {
  const cleanPlan = planPrompt.trim();
  const { blueprint, engine } = await synthesizePlanBlueprint(cleanPlan);
  const summary = `기획을 분석해 ${blueprint.screens.length}개 화면 흐름도(${blueprint.screens.map((s) => s.pageName).join(" → ")})를 먼저 구성했어요. 여기서 화면 노드를 직접 추가·삭제·연결한 뒤 '와이어프레임 짜기'를 눌러주세요.`;
  const flowchart = blueprintToFlowchart(blueprint, cleanPlan, summary);

  const nextDoc = await mutateDocSerialized((prevDoc) => {
    const prevSnapshot = JSON.parse(JSON.stringify(prevDoc)) as FigmaDocument;
    prevDoc.projectName = blueprint.projectName;
    prevDoc.workspaceStage = "flowchart";
    prevDoc.flowchart = flowchart;
    prevDoc.designInterview = undefined;
    const now = new Date().toISOString();
    prevDoc.chatHistory = options?.skipChatAppend
      ? [...(prevDoc.chatHistory ?? [])]
      : [
          ...(prevDoc.chatHistory ?? []),
          {
            id: `chat-user-${Date.now().toString(36)}`,
            role: "user",
            text: cleanPlan,
            stage: "chat_onboarding",
            createdAt: now
          },
          {
            id: `chat-ai-${Date.now().toString(36)}`,
            role: "assistant",
            text: `[${engine}] ${summary}`,
            stage: "flowchart",
            createdAt: now
          }
        ];
    writeDocAtomic(prevDoc, { recordHistory: true, prevDocSnapshot: prevSnapshot });
    return prevDoc;
  });

  return { doc: nextDoc, flowchart, engine, summary };
}

export async function compileFlowchartToWireframe(): Promise<{
  doc: FigmaDocument;
  summary: string;
}> {
  const preDoc = await mutateDocSerialized((d) => d);
  const flowchart = preDoc.flowchart;
  if (!flowchart || flowchart.nodes.length === 0) {
    throw new Error("와이어프레임으로 변환할 흐름도 노드가 없습니다.");
  }

  const creative = await designCreativeScreensWithAi(flowchart);

  const nextDoc = await mutateDocSerialized((prevDoc) => {
    const prevSnapshot = JSON.parse(JSON.stringify(prevDoc)) as FigmaDocument;
    const latestFlowchart = prevDoc.flowchart ?? flowchart;
    let next = compileCreativeScreenDocument(
      latestFlowchart.projectName,
      creative.screens,
      latestFlowchart,
      prevDoc
    );
    if (!lintFigmaDocument(next).passed) {
      const fbScreens = latestFlowchart.nodes
        .slice(0, 8)
        .map((n, i) =>
          buildDistinctCreativeFallbackTree(n, latestFlowchart.nodes, i, latestFlowchart.projectName)
        );
      next = compileCreativeScreenDocument(
        latestFlowchart.projectName,
        fbScreens,
        latestFlowchart,
        prevDoc
      );
    }
    const now = new Date().toISOString();
    const summary = `[${creative.engine}] 확정된 흐름도(${latestFlowchart.nodes.length}개 화면)를 바탕으로 화면 성격에 맞춘 1280×800 자유 레이아웃 와이어프레임을 구성했어요. 캔버스·채팅에서 수정한 뒤 '실제 프로덕션 UI 생성'을 눌러 완성하세요!`;
    next.chatHistory = [
      ...(prevDoc.chatHistory ?? []),
      {
        id: `chat-wf-${Date.now().toString(36)}`,
        role: "assistant",
        text: summary,
        stage: "wireframe",
        createdAt: now
      }
    ];
    writeDocAtomic(next, { recordHistory: true, prevDocSnapshot: prevSnapshot });
    return next;
  });

  const summary = `확정된 흐름도(${nextDoc.pages.length}개 페이지)를 바탕으로 화면별 맞춤 와이어프레임을 생성했어요.`;
  return { doc: nextDoc, summary };
}

async function editFlowchartViaChat(
  message: string
): Promise<{ stage: string; summary: string }> {
  const trimmed = message.trim();
  if (/와이어프레임|화면\s*만들|다음\s*단계|확정/i.test(trimmed)) {
    const out = await compileFlowchartToWireframe();
    return { stage: "wireframe", summary: out.summary };
  }

  const curDoc = await mutateDocSerialized((d) => d);
  const currentFlow = curDoc.flowchart;
  if (!currentFlow) {
    const out = await generateFlowchartFromPlan(trimmed);
    return { stage: "flowchart", summary: out.summary };
  }

  const validKinds = new Set<FlowchartLayoutKind>([
    "chat_onboarding",
    "workspace_editor",
    "gallery_compare",
    "audit_checklist",
    "mobile_relay",
    "ledger_split"
  ]);

  const aiPrompt = [
    ANTI_AI_SLOP_PROMPT_RULES,
    "The user wants to modify this interactive UI Flowchart (User Flow).",
    `Current Flowchart JSON: ${JSON.stringify(currentFlow.nodes.map((n) => ({
      id: n.id,
      pageName: n.pageName,
      roleSummary: n.roleSummary,
      layoutKind: n.layoutKind,
      features: n.features,
      modalTitle: n.modalTitle,
      nextIds: n.nextIds,
      entryPoint: n.entryPoint
    })))}`,
    `User edit request: ${trimmed}`,
    "Return ONLY one JSON object:",
    '{"summary":"1-line Korean summary of changes","nodes":[{"id":"flow_id","pageName":"1. Name","roleSummary":"Role","layoutKind":"workspace_editor","features":["Feature 1","Feature 2","Feature 3"],"modalTitle":"Optional Modal","nextIds":["flow_next"],"entryPoint":true}]}'
  ].join("\n");

  const { json, agentLabel } = await runAgentJsonPrompt(aiPrompt, 24000);
  let updatedNodes: FlowchartNodeSpec[] | null = null;
  let summaryText = "";
  let engine = `${agentLabel} (Flowchart Editor)`;

  if (json && Array.isArray(json.nodes) && json.nodes.length >= 1) {
    const rawList = json.nodes
      .slice(0, 10)
      .filter((n): n is Record<string, unknown> => Boolean(n && typeof n === "object"));
    const prelimIds = rawList.map((n, i) =>
      typeof n.id === "string" && n.id.trim() ? n.id.trim() : `flow_step_${i + 1}`
    );
    const idSet = new Set(prelimIds);
    updatedNodes = rawList.map((n, idx) => {
      const id = prelimIds[idx];
      const existing = currentFlow.nodes.find((c) => c.id === id) ?? currentFlow.nodes[idx];
      const rk = typeof n.layoutKind === "string" ? (n.layoutKind as FlowchartLayoutKind) : undefined;
      return {
        id,
        pageName: typeof n.pageName === "string" && n.pageName.trim() ? n.pageName.trim() : existing?.pageName ?? `${idx + 1}. 화면`,
        roleSummary: typeof n.roleSummary === "string" && n.roleSummary.trim() ? n.roleSummary.trim() : existing?.roleSummary ?? "핵심 화면",
        layoutKind: rk && validKinds.has(rk) ? rk : existing?.layoutKind ?? "workspace_editor",
        features: Array.isArray(n.features)
          ? n.features.filter((f): f is string => typeof f === "string" && f.trim().length > 0).slice(0, 5)
          : existing?.features ?? ["핵심 목록", "검색 필터"],
        modalTitle: typeof n.modalTitle === "string" && n.modalTitle.trim() ? n.modalTitle.trim() : undefined,
        nextIds: Array.isArray(n.nextIds)
          ? n.nextIds.filter((tid): tid is string => typeof tid === "string" && idSet.has(tid) && tid !== id)
          : existing?.nextIds.filter((tid) => idSet.has(tid)) ?? [],
        entryPoint: idx === 0 || Boolean(n.entryPoint),
        position: existing?.position ?? {
          x: 64 + (idx % 3) * 380,
          y: 56 + Math.floor(idx / 3) * 330
        }
      };
    });
    summaryText =
      typeof json.summary === "string" && json.summary.trim()
        ? json.summary.trim()
        : `요청을 반영해 흐름도를 ${updatedNodes.length}개 화면으로 수정했어요.`;
  }

  if (!updatedNodes) {
    engine = "Local Flowchart Editor";
    const cloned = currentFlow.nodes.map((n) => ({ ...n, features: [...n.features], nextIds: [...n.nextIds] }));
    if (/(제거|삭제|빼|없애)/i.test(trimmed) && cloned.length > 1) {
      const targetIdx = cloned.findIndex((n) => {
        const clean = n.pageName.replace(/^\d+\.\s*/, "");
        return clean.split(/\s+/).some((tok) => tok.length >= 2 && trimmed.includes(tok));
      });
      const removeIdx = targetIdx >= 0 ? targetIdx : cloned.length - 1;
      const removed = cloned.splice(removeIdx, 1)[0];
      for (const node of cloned) {
        node.nextIds = node.nextIds.filter((id) => id !== removed.id);
      }
      updatedNodes = cloned.map((n, idx) => ({
        ...n,
        pageName: `${idx + 1}. ${n.pageName.replace(/^\d+\.\s*/, "")}`,
        entryPoint: idx === 0
      }));
      summaryText = `'${removed.pageName}' 노드를 흐름도에서 제거했어요 (남은 화면 ${updatedNodes.length}개).`;
    } else {
      const nameMatch = trimmed.match(/['"]([^'"]+)['"]|([가-힣a-zA-Z0-9\s]{2,18})(?=\s*(?:화면|페이지|단계)?\s*(?:추가|넣어|만들))/);
      const rawNewName = (nameMatch?.[1] || nameMatch?.[2] || "신규 검토").trim();
      const newId = `flow_custom_${Date.now().toString(36)}`;
      const prevLast = cloned[cloned.length - 1];
      if (prevLast && !prevLast.nextIds.includes(newId)) {
        prevLast.nextIds.push(newId);
      }
      cloned.push({
        id: newId,
        pageName: `${cloned.length + 1}. ${rawNewName}`,
        roleSummary: trimmed,
        layoutKind: "audit_checklist",
        features: [`${rawNewName} 목록`, `${rawNewName} 상세 검수`, "상태 업데이트"],
        modalTitle: `${rawNewName} 설정`,
        nextIds: cloned[0] ? [cloned[0].id] : [],
        entryPoint: false,
        position: {
          x: 64 + (cloned.length % 3) * 380,
          y: 56 + Math.floor(cloned.length / 3) * 330
        }
      });
      updatedNodes = cloned;
      summaryText = `'${rawNewName}' 화면 노드를 흐름도에 추가하고 연결했어요 (총 ${updatedNodes.length}개 화면).`;
    }
  }

  await mutateDocSerialized((doc) => {
    const prevSnapshot = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
    if (doc.flowchart && updatedNodes) {
      doc.flowchart = {
        ...doc.flowchart,
        summary: summaryText,
        nodes: updatedNodes,
        updatedAt: new Date().toISOString()
      };
    }
    const now = new Date().toISOString();
    doc.chatHistory = [
      ...(doc.chatHistory ?? []),
      { id: `chat-user-${Date.now().toString(36)}`, role: "user", text: trimmed, stage: "flowchart", createdAt: now },
      { id: `chat-ai-${Date.now().toString(36)}`, role: "assistant", text: `[${engine}] ${summaryText}`, stage: "flowchart", createdAt: now }
    ];
    writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prevSnapshot });
  });

  return { stage: "flowchart", summary: summaryText };
}

export async function generateWireframeFromPlan(
  planPrompt: string,
  options?: { skipChatAppend?: boolean }
): Promise<{ doc: FigmaDocument; engine: string; summary: string }> {
  const cleanPlan = planPrompt.trim();
  const { blueprint: chosenBp, engine: bpEngine } = await synthesizePlanBlueprint(cleanPlan);
  const summary = `기획을 바탕으로 ${chosenBp.screens.length}개 화면(${chosenBp.screens.map((s) => s.pageName).join(" · ")})을 각 화면 역할에 맞는 자유 레이아웃으로 설계했어요.`;
  const flowchart = blueprintToFlowchart(chosenBp, cleanPlan, summary);
  const creative = await designCreativeScreensWithAi(flowchart);
  const engine = creative.engine || bpEngine;

  const nextDoc = await mutateDocSerialized((prevDoc) => {
    const prevSnapshot = JSON.parse(JSON.stringify(prevDoc)) as FigmaDocument;
    let next = compileCreativeScreenDocument(
      flowchart.projectName,
      creative.screens,
      flowchart,
      prevDoc
    );
    if (!lintFigmaDocument(next).passed) {
      const fbScreens = flowchart.nodes
        .slice(0, 8)
        .map((n, i) =>
          buildDistinctCreativeFallbackTree(n, flowchart.nodes, i, flowchart.projectName)
        );
      next = compileCreativeScreenDocument(
        flowchart.projectName,
        fbScreens,
        flowchart,
        prevDoc
      );
    }
    const now = new Date().toISOString();
    next.chatHistory = options?.skipChatAppend
      ? [...(prevDoc.chatHistory ?? [])]
      : [
          ...(prevDoc.chatHistory ?? []),
          {
            id: `chat-user-${Date.now().toString(36)}`,
            role: "user",
            text: cleanPlan,
            stage: prevDoc.workspaceStage,
            createdAt: now
          },
          {
            id: `chat-ai-${Date.now().toString(36)}`,
            role: "assistant",
            text: `[${engine}] ${summary}`,
            stage: "wireframe",
            createdAt: now
          }
        ];
    writeDocAtomic(next, { recordHistory: true, prevDocSnapshot: prevSnapshot });
    return next;
  });

  return { doc: nextDoc, engine, summary };
}

function buildComparisonPresets(
  primaryStyle: DesignStyleLanguage,
  moodId?: ColorMoodId,
  densityId?: DensityMotionId
): { primary: ReturnType<typeof buildThemeAndReferenceForStyle>; all: ReturnType<typeof buildThemeAndReferenceForStyle>[] } {
  const primary = buildThemeAndReferenceForStyle({
    styleLanguage: primaryStyle,
    colorMood: moodId,
    densityMotion: densityId,
    suffixId: `${primaryStyle}-${Date.now().toString(36)}`
  });
  const backupStyles: DesignStyleLanguage[] = (
    ["glassmorphism", "material", "neobrutalism", "soft_bento", "minimal"] as DesignStyleLanguage[]
  )
    .filter((s) => s !== primaryStyle)
    .slice(0, 2);
  const backups = backupStyles.map((st, idx) =>
    buildThemeAndReferenceForStyle({
      styleLanguage: st,
      colorMood: moodId,
      densityMotion: densityId,
      suffixId: `${st}-cmp-${idx}`
    })
  );
  return { primary, all: [primary, ...backups] };
}

function applyDensityMotionTuning(
  doc: FigmaDocument,
  densityId?: DensityMotionId
): void {
  const allNodes = Object.values(doc.nodes);
  for (const node of allNodes) {
    if (node.motion && node.motion.preset === "STAGGER_CHILDREN") {
      if (densityId === "compact-crisp") {
        node.motion = { ...node.motion, durationMs: 160, staggerMs: 40, distancePx: 8 };
      } else if (densityId === "airy-spring") {
        node.motion = { ...node.motion, durationMs: 360, staggerMs: 110, distancePx: 18 };
      } else {
        node.motion = { ...node.motion, durationMs: 280, staggerMs: 85, distancePx: 14 };
      }
    }
    if (node.type === "BUTTON" && node.styleTokens.fillToken === "color.brand.primary") {
      if (densityId === "airy-spring") {
        node.motion = {
          preset: "SPRING_BOUNCE",
          trigger: "ON_HOVER",
          durationMs: 320,
          distancePx: 6,
          scaleFrom: 1.04
        };
      } else if (densityId === "compact-crisp") {
        node.motion = {
          preset: "SCALE_POP",
          trigger: "ON_HOVER",
          durationMs: 160,
          scaleFrom: 1.02
        };
      } else {
        node.motion = {
          preset: "SPRING_BOUNCE",
          trigger: "ON_HOVER",
          durationMs: 260,
          distancePx: 4,
          scaleFrom: 1.03
        };
      }
    }
  }
}

export async function applyDesignSkinToWireframe(
  stylePrompt?: string
): Promise<{ engine: string; summary: string }> {
  const snapshot = await mutateDocSerialized((doc) => ({
    projectName: doc.projectName,
    pages: doc.pages.map((p) => p.name)
  }));

  const targetPrompt =
    stylePrompt?.trim() ||
    `${snapshot.projectName} (${snapshot.pages.join(", ")}) 와이어프레임에 어울리는 현대적인 UI 레퍼런스 3종`;

  const pickedStyle = detectStyleLanguageFromText(targetPrompt);
  const pickedMood = detectColorMoodFromText(targetPrompt) ?? undefined;
  const pickedDensity = detectDensityMotionFromText(targetPrompt) ?? undefined;

  if (pickedStyle) {
    const bundle = buildComparisonPresets(pickedStyle, pickedMood, pickedDensity);
    const summary = `${bundle.primary.reference.title} 스타일로 전체 디자인을 싹 바꿨어요! (${bundle.primary.reference.summary}) 좌측 무드보드나 상단 테마 메뉴에서 다른 스타일과 바로 비교해 보세요.`;

    await mutateDocSerialized((doc) => {
      const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
      for (const item of [...bundle.all].reverse()) {
        doc.themeModes = [
          item.themeMode,
          ...doc.themeModes.filter((m) => m.modeId !== item.themeMode.modeId)
        ];
        doc.references = [
          item.reference,
          ...doc.references.filter((r) => r.id !== item.reference.id)
        ];
      }
      doc.activeThemeModeId = bundle.primary.themeMode.modeId;
      doc.workspaceStage = "styled_design";
      if (pickedDensity) {
        applyDensityMotionTuning(doc, pickedDensity);
      }
      doc.chatHistory = [
        ...(doc.chatHistory ?? []),
        {
          id: `chat-style-${Date.now().toString(36)}`,
          role: "assistant",
          text: `[Design Style Engine] ${summary}`,
          stage: "styled_design",
          createdAt: new Date().toISOString()
        }
      ];
      writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
    });

    return { engine: "Design Style Engine", summary };
  }

  const refOut = await generateAiDesignReferences(targetPrompt, 3);

  const summary = `${refOut.references.length}종의 AI 레퍼런스 테마('${refOut.references[0]?.title ?? "AI Theme"}')를 추출해 와이어프레임 전체에 입혔어요! 좌측 무드보드에서 다른 스타일을 클릭해 0.1초 만에 비교할 수 있어요.`;

  await mutateDocSerialized((doc) => {
    const prev = JSON.parse(JSON.stringify(doc)) as FigmaDocument;
    doc.workspaceStage = "styled_design";
    doc.chatHistory = [
      ...(doc.chatHistory ?? []),
      {
        id: `chat-style-${Date.now().toString(36)}`,
        role: "assistant",
        text: `[${refOut.engine}] ${summary}`,
        stage: "styled_design",
        createdAt: new Date().toISOString()
      }
    ];
    writeDocAtomic(doc, { recordHistory: true, prevDocSnapshot: prev });
  });

  return { engine: refOut.engine, summary };
}

function resolveMentionedNodeIds(
  doc: FigmaDocument,
  message: string,
  explicitIds?: string[]
): string[] {
  const valid = new Set<string>();
  for (const id of explicitIds ?? []) {
    if (doc.nodes[id]) valid.add(id);
  }
  if (valid.size > 0) return Array.from(valid);

  const mentionMatches = Array.from(message.matchAll(/@\[([^\]]+)\]/g));
  if (mentionMatches.length === 0) return [];
  const allNodes = Object.values(doc.nodes);
  for (const match of mentionMatches) {
    const label = match[1].trim();
    const found = allNodes.find(
      (n) =>
        n.id === label ||
        n.name === label ||
        (n.textContent && n.textContent.trim() === label) ||
        (n.placeholder && n.placeholder.trim() === label)
    );
    if (found) valid.add(found.id);
  }
  return Array.from(valid);
}

const STYLE_DISPLAY_KOREAN: Record<DesignStyleLanguage, string> = {
  glassmorphism: "글래스모피즘 (반투명 유리 & 블러)",
  material: "머터리얼 디자인 3 (입체 톤 & 알약 버튼)",
  neobrutalism: "네오 브루탈리즘 (2px 볼드 보더 & 오프셋 섀도우)",
  soft_bento: "소프트 벤토 (넉넉한 곡률 & 깔끔한 대비)",
  minimal: "미니멀 에디토리얼 (정교한 1px 헤어라인)"
};

export async function handleStudioChatTurn(
  message: string,
  targetNodeIds?: string[]
): Promise<{ stage: string; summary: string }> {
  const trimmed = message.trim();
  if (!trimmed) throw new Error("채팅 메시지가 비어 있습니다.");

  const curDoc = await mutateDocSerialized((doc) => doc);
  const stage = curDoc.workspaceStage ?? "styled_design";

  if (stage === "chat_onboarding" || (!curDoc.flowchart && curDoc.pages.length === 0)) {
    const interview = curDoc.designInterview;

    // 1단계: 기획 입력 시 즉시 흐름도(User Flow)를 생성해 사용자가 화면 노드를 추가·제거·연결하도록 제공
    const planText =
      /질문\s*없이|건너뛰|스킵/i.test(trimmed) && interview?.planPrompt
        ? interview.planPrompt
        : trimmed;
    const flowOut = await generateFlowchartFromPlan(planText);
    return { stage: "flowchart", summary: flowOut.summary };
  }

  if (stage === "flowchart") {
    return editFlowchartViaChat(trimmed);
  }

  const taggedIds = resolveMentionedNodeIds(curDoc, trimmed, targetNodeIds);

  // @태그로 특정 버튼·컴포넌트가 지정된 경우 전체 스킨/리셋으로 빠지지 않고 해당 컴포넌트만 직접 수정
  if (taggedIds.length === 0) {
    if (/프로덕션|디자인\s*입|스타일|레퍼런스|테마|컬러|색상|다크|라이트|토스|리니어|stripe|룩|글래스|glass|머터리얼|material|브루탈|brutal|벤토|미니멀/i.test(trimmed)) {
      const now = new Date().toISOString();
      await mutateDocSerialized((doc) => {
        doc.chatHistory = [
          ...(doc.chatHistory ?? []),
          {
            id: `chat-user-${Date.now().toString(36)}`,
            role: "user",
            text: trimmed,
            stage: doc.workspaceStage,
            createdAt: now
          }
        ];
        writeDocAtomic(doc);
      });
      const out = await applyDesignSkinToWireframe(trimmed);
      return { stage: "styled_design", summary: out.summary };
    }

    if (/새로\s*기획|다시\s*짜|흐름도\s*다시|새\s*앱/i.test(trimmed)) {
      const out = await generateFlowchartFromPlan(trimmed);
      return { stage: "flowchart", summary: out.summary };
    }
  }

  // 태그된 노드(들) 또는 현재 활성 페이지 루트에 대해 AI 수정 실행 + 채팅 히스토리 기록
  const activePage =
    curDoc.pages.find((p) => p.id === curDoc.activePageId) ?? curDoc.pages[0];
  const fallbackNodeId = activePage?.rootNodeIds[0] ?? null;
  const targetsToRun: Array<string | null> =
    taggedIds.length > 0 ? taggedIds : [fallbackNodeId];
  const cleanPrompt =
    taggedIds.length > 0
      ? trimmed.replace(/@\[[^\]]+\]\s*/g, "").trim() || trimmed
      : trimmed;

  const createdReqIds: string[] = [];
  await mutateDocSerialized((doc) => {
    const now = new Date().toISOString();
    doc.chatHistory = [
      ...(doc.chatHistory ?? []),
      {
        id: `chat-user-${Date.now().toString(36)}`,
        role: "user",
        text: trimmed,
        stage: doc.workspaceStage,
        createdAt: now
      }
    ];
    if (!doc.aiRequests) doc.aiRequests = [];
    targetsToRun.forEach((tid, idx) => {
      const reqId = `chat-req-${Date.now().toString(36)}-${idx}`;
      createdReqIds.push(reqId);
      const pageId =
        (tid ? findNodeRootPageId(doc, tid) : null) ??
        activePage?.id ??
        "page-1";
      doc.aiRequests!.unshift({
        id: reqId,
        targetNodeId: tid,
        pageId,
        prompt: cleanPrompt,
        status: "pending",
        createdAt: now
      });
    });
    writeDocAtomic(doc);
  });

  const summaries: string[] = [];
  let lastEngine = "FrameGate AI";
  for (const reqId of createdReqIds) {
    const outcome = await executeAiRequestInDoc(reqId);
    lastEngine = outcome.engine;
    summaries.push(outcome.summary);
  }
  const combinedSummary = summaries.join(" / ");

  await mutateDocSerialized((doc) => {
    doc.chatHistory = [
      ...(doc.chatHistory ?? []),
      {
        id: `chat-ai-${Date.now().toString(36)}`,
        role: "assistant",
        text: `[${lastEngine}] ${combinedSummary}`,
        stage: doc.workspaceStage,
        createdAt: new Date().toISOString()
      }
    ];
    writeDocAtomic(doc);
  });

  return { stage: curDoc.workspaceStage ?? "wireframe", summary: combinedSummary };
}


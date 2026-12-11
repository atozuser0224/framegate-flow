import {
  DEFAULT_MOTION_TOKENS,
  type FigmaDocument,
  type FigmaNode,
  type ReferenceCard,
  type ThemeMode
} from "./figma-schema.js";

export function createSeedThemeModes(): ThemeMode[] {
  return [
    {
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
    },
    {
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
    },
    {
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
  ];
}

export function createSeedReferences(): ReferenceCard[] {
  const now = new Date().toISOString();
  return [
    {
      id: "ref-linear",
      title: "Linear Precision Dark",
      url: "https://linear.app",
      themeModeId: "mode-linear-dark",
      summary: "고밀도 다크 서피스, 1px 헤어라인 보더, 정교한 인디고 포인트",
      layoutPattern: "SIDEBAR_DASHBOARD",
      swatches: ["#0B0D11", "#141820", "#5E6AD2", "#F4F6FA"],
      metrics: { paddingCard: 20, gapMd: 16, radiusCard: 10, fontBody: 14 },
      extractedAt: now
    },
    {
      id: "ref-stripe",
      title: "Stripe Editorial Light",
      url: "https://stripe.com",
      themeModeId: "mode-stripe-light",
      summary: "쿨 그레이 캔버스, 순백 카드 계층, 바이올렛 액션 위계",
      layoutPattern: "TOP_KPI_GRID",
      swatches: ["#F6F9FC", "#FFFFFF", "#635BFF", "#0A2540"],
      metrics: { paddingCard: 24, gapMd: 20, radiusCard: 12, fontBody: 14 },
      extractedAt: now
    },
    {
      id: "ref-toss",
      title: "Toss Friendly Soft",
      url: "https://toss.im",
      themeModeId: "mode-toss-soft",
      summary: "부드러운 16px 곡률, 넉넉한 카드 패딩, 신뢰감 있는 블루",
      layoutPattern: "SIDEBAR_DASHBOARD",
      swatches: ["#F2F4F6", "#FFFFFF", "#3182F6", "#191F28"],
      metrics: { paddingCard: 24, gapMd: 16, radiusCard: 16, fontBody: 15 },
      extractedAt: now
    }
  ];
}

function makeNode(
  partial: Partial<FigmaNode> & Pick<FigmaNode, "id" | "name" | "type">
): FigmaNode {
  return {
    parentId: null,
    childrenIds: [],
    locked: false,
    visible: true,
    position: { x: 0, y: 0 },
    size: {
      width: 0,
      height: 0,
      widthMode: "FILL",
      heightMode: "HUG"
    },
    autoLayout: {
      enabled: true,
      direction: "VERTICAL",
      gapToken: "space.gap.md",
      paddingXToken: "space.none",
      paddingYToken: "space.none",
      alignMain: "START",
      alignCross: "STRETCH"
    },
    styleTokens: {},
    ...partial
  };
}

export function createSeedDocument(): FigmaDocument {
  const themeModes = createSeedThemeModes();
  const references = createSeedReferences();
  const now = new Date().toISOString();

  const nodes: Record<string, FigmaNode> = {
    // =========================================================================
    // PAGE 1: 실시간 현황 콘솔 (x: 40, y: 40)
    // =========================================================================
    Artboard_Dashboard: makeNode({
      id: "Artboard_Dashboard",
      name: "Page 1 · 실시간 현황 콘솔",
      type: "FRAME",
      parentId: null,
      childrenIds: ["Sidebar_Nav", "Main_Workspace"],
      position: { x: 40, y: 40 },
      size: { width: 1020, height: 640, widthMode: "FIXED", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      }
    }),

    Sidebar_Nav: makeNode({
      id: "Sidebar_Nav",
      name: "Sidebar_Nav",
      type: "FRAME",
      parentId: "Artboard_Dashboard",
      childrenIds: [
        "Brand_Title",
        "Nav_Btn_Overview",
        "Nav_Btn_Deployments",
        "Nav_Btn_Alerts"
      ],
      locked: true,
      size: { width: 210, height: 640, widthMode: "FIXED", heightMode: "FILL" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.none"
      }
    }),

    Brand_Title: makeNode({
      id: "Brand_Title",
      name: "Brand_Title",
      type: "TEXT",
      parentId: "Sidebar_Nav",
      textContent: "OrbitOps Cloud",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 700
      }
    }),

    Nav_Btn_Overview: makeNode({
      id: "Nav_Btn_Overview",
      name: "Nav_Btn_Overview",
      type: "BUTTON",
      parentId: "Sidebar_Nav",
      textContent: "실시간 현황",
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      actionBinding: {
        actionId: "act-nav-overview",
        trigger: "onClick",
        behavior: "SWITCH_TAB",
        targetNodeId: "Main_Workspace",
        feedbackText: "실시간 현황 콘솔을 보고 있어요."
      }
    }),

    Nav_Btn_Deployments: makeNode({
      id: "Nav_Btn_Deployments",
      name: "Nav_Btn_Deployments",
      type: "BUTTON",
      parentId: "Sidebar_Nav",
      textContent: "배포 파이프라인 →",
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      },
      actionBinding: {
        actionId: "act-nav-deployments",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Artboard_Pipelines",
        targetPageId: "page-pipelines",
        transitionPreset: "SMART_ANIMATE",
        feedbackText: "배포 파이프라인 상세 페이지로 이동했어요."
      },
      motion: {
        preset: "SPRING_BOUNCE",
        trigger: "ON_HOVER",
        durationToken: "motion.duration.fast",
        easingToken: "motion.easing.spring"
      }
    }),

    Nav_Btn_Alerts: makeNode({
      id: "Nav_Btn_Alerts",
      name: "Nav_Btn_Alerts",
      type: "BUTTON",
      parentId: "Sidebar_Nav",
      textContent: "장애 알림 센터 →",
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      },
      actionBinding: {
        actionId: "act-nav-alerts",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Artboard_Alerts",
        targetPageId: "page-alerts",
        feedbackText: "장애 알림 & SLA 센터로 이동했어요."
      }
    }),

    Main_Workspace: makeNode({
      id: "Main_Workspace",
      name: "Main_Workspace",
      type: "FRAME",
      parentId: "Artboard_Dashboard",
      childrenIds: ["Header_Bar", "KPI_Grid", "Filter_Toolbar", "Deployment_Table_Frame"],
      size: { width: 810, height: 640, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        radiusToken: "radius.none"
      }
    }),

    Header_Bar: makeNode({
      id: "Header_Bar",
      name: "Header_Bar",
      type: "FRAME",
      parentId: "Main_Workspace",
      childrenIds: ["Header_Title_Group", "Primary_CTA_Create"],
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        radiusToken: "radius.none"
      }
    }),

    Header_Title_Group: makeNode({
      id: "Header_Title_Group",
      name: "Header_Title_Group",
      type: "FRAME",
      parentId: "Header_Bar",
      childrenIds: ["Header_Title", "Header_Subtitle"],
      size: { width: 420, height: 48, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "START"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        radiusToken: "radius.none"
      }
    }),

    Header_Title: makeNode({
      id: "Header_Title",
      name: "Header_Title",
      type: "TEXT",
      parentId: "Header_Title_Group",
      textContent: "프로덕션 배포 콘솔",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      }
    }),

    Header_Subtitle: makeNode({
      id: "Header_Subtitle",
      name: "Header_Subtitle",
      type: "TEXT",
      parentId: "Header_Title_Group",
      textContent: "무중단 릴리스 파이프라인과 클러스터 지표를 실시간으로 추적합니다.",
      styleTokens: {
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.body",
        fontWeight: 400
      }
    }),

    Primary_CTA_Create: makeNode({
      id: "Primary_CTA_Create",
      name: "Primary_CTA_Create",
      type: "BUTTON",
      parentId: "Header_Bar",
      textContent: "+ 새 배포 생성",
      size: { width: 140, height: 40, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.brand.primary",
        radiusToken: "radius.button",
        textColorToken: "color.text.onBrand",
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      actionBinding: {
        actionId: "act-open-create-modal",
        trigger: "onClick",
        behavior: "OPEN_MODAL",
        targetNodeId: "Create_Deploy_Modal",
        transitionPreset: "MODAL_POP",
        feedbackText: "새 배포 생성 모달을 열었어요."
      },
      motion: {
        preset: "SPRING_BOUNCE",
        trigger: "ON_HOVER",
        durationToken: "motion.duration.fast",
        easingToken: "motion.easing.spring"
      }
    }),

    KPI_Grid: makeNode({
      id: "KPI_Grid",
      name: "KPI_Grid",
      type: "FRAME",
      parentId: "Main_Workspace",
      childrenIds: ["KPI_Card_Success", "KPI_Card_Latency", "KPI_Card_Active"],
      motion: {
        preset: "STAGGER_CHILDREN",
        trigger: "ON_PAGE_ENTER",
        durationToken: "motion.duration.normal",
        easingToken: "motion.easing.standard",
        staggerMs: 85
      },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "SPACE_BETWEEN",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        radiusToken: "radius.none"
      }
    }),

    KPI_Card_Success: makeNode({
      id: "KPI_Card_Success",
      name: "KPI_Card_Success",
      type: "FRAME",
      parentId: "KPI_Grid",
      childrenIds: ["KPI_Success_Label", "KPI_Success_Value", "KPI_Success_Badge"],
      size: { width: 220, height: 110, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "START"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      },
      motion: {
        preset: "SCALE_POP",
        trigger: "ON_MOUNT",
        durationToken: "motion.duration.normal",
        easingToken: "motion.easing.spring"
      }
    }),

    KPI_Success_Label: makeNode({
      id: "KPI_Success_Label",
      name: "KPI_Success_Label",
      type: "TEXT",
      parentId: "KPI_Card_Success",
      textContent: "배포 성공률 (30일)",
      styleTokens: {
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.caption",
        fontWeight: 500
      }
    }),

    KPI_Success_Value: makeNode({
      id: "KPI_Success_Value",
      name: "KPI_Success_Value",
      type: "TEXT",
      parentId: "KPI_Card_Success",
      textContent: "99.94%",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      }
    }),

    KPI_Success_Badge: makeNode({
      id: "KPI_Success_Badge",
      name: "KPI_Success_Badge",
      type: "BADGE",
      parentId: "KPI_Card_Success",
      textContent: "+0.4% vs 지난주",
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.gap.sm",
        paddingYToken: "space.none",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.badge",
        textColorToken: "color.brand.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      motion: {
        preset: "PULSE_GLOW",
        trigger: "LOOP_AMBIENT",
        durationToken: "motion.duration.slow",
        easingToken: "motion.easing.standard"
      }
    }),

    KPI_Card_Latency: makeNode({
      id: "KPI_Card_Latency",
      name: "KPI_Card_Latency",
      type: "FRAME",
      parentId: "KPI_Grid",
      childrenIds: ["KPI_Latency_Label", "KPI_Latency_Value"],
      size: { width: 220, height: 110, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "START"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      },
      motion: {
        preset: "SCALE_POP",
        trigger: "ON_MOUNT",
        durationToken: "motion.duration.normal",
        easingToken: "motion.easing.spring"
      }
    }),

    KPI_Latency_Label: makeNode({
      id: "KPI_Latency_Label",
      name: "KPI_Latency_Label",
      type: "TEXT",
      parentId: "KPI_Card_Latency",
      textContent: "평균 P95 응답 지연",
      styleTokens: {
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.caption",
        fontWeight: 500
      }
    }),

    KPI_Latency_Value: makeNode({
      id: "KPI_Latency_Value",
      name: "KPI_Latency_Value",
      type: "TEXT",
      parentId: "KPI_Card_Latency",
      textContent: "42ms",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      }
    }),

    KPI_Card_Active: makeNode({
      id: "KPI_Card_Active",
      name: "KPI_Card_Active",
      type: "FRAME",
      parentId: "KPI_Grid",
      childrenIds: ["KPI_Active_Label", "KPI_Active_Value"],
      size: { width: 220, height: 110, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "START"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      },
      motion: {
        preset: "SCALE_POP",
        trigger: "ON_MOUNT",
        durationToken: "motion.duration.normal",
        easingToken: "motion.easing.spring"
      }
    }),

    KPI_Active_Label: makeNode({
      id: "KPI_Active_Label",
      name: "KPI_Active_Label",
      type: "TEXT",
      parentId: "KPI_Card_Active",
      textContent: "활성 클러스터 노드",
      styleTokens: {
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.caption",
        fontWeight: 500
      }
    }),

    KPI_Active_Value: makeNode({
      id: "KPI_Active_Value",
      name: "KPI_Active_Value",
      type: "TEXT",
      parentId: "KPI_Card_Active",
      textContent: "18 / 18 정상",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      }
    }),

    Filter_Toolbar: makeNode({
      id: "Filter_Toolbar",
      name: "Filter_Toolbar",
      type: "FRAME",
      parentId: "Main_Workspace",
      childrenIds: ["Search_Deploy_Input", "Filter_Prod_Btn"],
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        radiusToken: "radius.none"
      }
    }),

    Search_Deploy_Input: makeNode({
      id: "Search_Deploy_Input",
      name: "Search_Deploy_Input",
      type: "INPUT",
      parentId: "Filter_Toolbar",
      placeholder: "서비스명 또는 릴리스 태그 검색...",
      size: { width: 320, height: 38, widthMode: "FILL", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body"
      },
      actionBinding: {
        actionId: "act-search-deploy",
        trigger: "onChange",
        behavior: "FILTER_DATA",
        targetNodeId: "Deployment_Table_Frame",
        feedbackText: "검색어로 배포 내역을 필터링했어요."
      }
    }),

    Filter_Prod_Btn: makeNode({
      id: "Filter_Prod_Btn",
      name: "Filter_Prod_Btn",
      type: "BUTTON",
      parentId: "Filter_Toolbar",
      textContent: "Production만 보기",
      size: { width: 140, height: 38, widthMode: "HUG", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      },
      actionBinding: {
        actionId: "act-filter-prod",
        trigger: "onClick",
        behavior: "FILTER_DATA",
        targetNodeId: "Deployment_Table_Frame",
        feedbackText: "Production 환경 필터를 토글했어요."
      }
    }),

    Deployment_Table_Frame: makeNode({
      id: "Deployment_Table_Frame",
      name: "Deployment_Table_Frame",
      type: "FRAME",
      parentId: "Main_Workspace",
      childrenIds: ["Table_Section_Header", "Deploy_Row_1", "Deploy_Row_2"],
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      },
      stateVariants: {
        normal: { visible: true },
        empty: {
          visible: true,
          textOverride: "조건에 일치하는 배포 이력이 없습니다. '+ 새 배포 생성'으로 첫 릴리스를 시작하세요."
        },
        loading: {
          visible: true,
          textOverride: "클러스터 배포 파이프라인 상태를 동기화하는 중..."
        },
        error: {
          visible: true,
          textOverride: "게이트웨이 응답 지연으로 배포 목록을 불러오지 못했습니다. 다시 시도해 주세요."
        }
      }
    }),

    Table_Section_Header: makeNode({
      id: "Table_Section_Header",
      name: "Table_Section_Header",
      type: "TEXT",
      parentId: "Deployment_Table_Frame",
      textContent: "최근 릴리스 스트림",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 600
      }
    }),

    Deploy_Row_1: makeNode({
      id: "Deploy_Row_1",
      name: "Deploy_Row_1",
      type: "FRAME",
      parentId: "Deployment_Table_Frame",
      childrenIds: ["Row1_Title", "Row1_Badge", "Row1_Inspect_Btn"],
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button"
      }
    }),

    Row1_Title: makeNode({
      id: "Row1_Title",
      name: "Row1_Title",
      type: "TEXT",
      parentId: "Deploy_Row_1",
      textContent: "api-gateway-v2.14.0 · ap-northeast-2",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      }
    }),

    Row1_Badge: makeNode({
      id: "Row1_Badge",
      name: "Row1_Badge",
      type: "BADGE",
      parentId: "Deploy_Row_1",
      textContent: "Production · 정상",
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.gap.sm",
        paddingYToken: "space.none",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.badge",
        textColorToken: "color.brand.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      }
    }),

    Row1_Inspect_Btn: makeNode({
      id: "Row1_Inspect_Btn",
      name: "Row1_Inspect_Btn",
      type: "BUTTON",
      parentId: "Deploy_Row_1",
      textContent: "파이프라인 상세 →",
      size: { width: 124, height: 32, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      actionBinding: {
        actionId: "act-inspect-row1",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Artboard_Pipelines",
        targetPageId: "page-pipelines",
        feedbackText: "api-gateway-v2.14.0 파이프라인 상세로 이동했어요."
      }
    }),

    Deploy_Row_2: makeNode({
      id: "Deploy_Row_2",
      name: "Deploy_Row_2",
      type: "FRAME",
      parentId: "Deployment_Table_Frame",
      childrenIds: ["Row2_Title", "Row2_Badge", "Row2_Rollback_Btn"],
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button"
      }
    }),

    Row2_Title: makeNode({
      id: "Row2_Title",
      name: "Row2_Title",
      type: "TEXT",
      parentId: "Deploy_Row_2",
      textContent: "billing-worker-v1.9.3 · us-west-2",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      }
    }),

    Row2_Badge: makeNode({
      id: "Row2_Badge",
      name: "Row2_Badge",
      type: "BADGE",
      parentId: "Deploy_Row_2",
      textContent: "Staging · 카나리",
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.gap.sm",
        paddingYToken: "space.none",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.badge",
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      }
    }),

    Row2_Rollback_Btn: makeNode({
      id: "Row2_Rollback_Btn",
      name: "Row2_Rollback_Btn",
      type: "BUTTON",
      parentId: "Deploy_Row_2",
      textContent: "트래픽 승격",
      size: { width: 92, height: 32, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      actionBinding: {
        actionId: "act-promote-row2",
        trigger: "onClick",
        behavior: "MUTATE_ITEM",
        targetNodeId: "Deploy_Row_2",
        feedbackText: "billing-worker-v1.9.3 프로덕션 트래픽 승격을 예약했어요."
      }
    }),

    // =========================================================================
    // MODAL: 새 프로덕션 배포 실행 (x: 40, y: 760)
    // =========================================================================
    Create_Deploy_Modal: makeNode({
      id: "Create_Deploy_Modal",
      name: "Create_Deploy_Modal",
      type: "MODAL",
      parentId: null,
      childrenIds: ["Modal_Header", "Modal_Input_Service", "Modal_Actions"],
      position: { x: 40, y: 760 },
      size: { width: 420, height: 260, widthMode: "FIXED", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      },
      motion: {
        preset: "SCALE_POP",
        trigger: "ON_MOUNT",
        durationToken: "motion.duration.normal",
        easingToken: "motion.easing.spring"
      }
    }),

    Modal_Header: makeNode({
      id: "Modal_Header",
      name: "Modal_Header",
      type: "FRAME",
      parentId: "Create_Deploy_Modal",
      childrenIds: ["Modal_Title", "Modal_Close_Btn"],
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        radiusToken: "radius.none"
      }
    }),

    Modal_Title: makeNode({
      id: "Modal_Title",
      name: "Modal_Title",
      type: "TEXT",
      parentId: "Modal_Header",
      textContent: "새 프로덕션 배포 실행",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 700
      }
    }),

    Modal_Close_Btn: makeNode({
      id: "Modal_Close_Btn",
      name: "Modal_Close_Btn",
      type: "BUTTON",
      parentId: "Modal_Header",
      textContent: "닫기",
      size: { width: 64, height: 32, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      actionBinding: {
        actionId: "act-close-create-modal",
        trigger: "onClick",
        behavior: "CLOSE_MODAL",
        targetNodeId: "Create_Deploy_Modal",
        feedbackText: "배포 생성 모달을 닫았어요."
      }
    }),

    Modal_Input_Service: makeNode({
      id: "Modal_Input_Service",
      name: "Modal_Input_Service",
      type: "INPUT",
      parentId: "Create_Deploy_Modal",
      placeholder: "배포할 서비스 이미지 태그 (예: v2.15.0)",
      size: { width: 372, height: 40, widthMode: "FILL", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body"
      },
      actionBinding: {
        actionId: "act-modal-input",
        trigger: "onChange",
        behavior: "MUTATE_ITEM",
        targetNodeId: "Create_Deploy_Modal",
        feedbackText: "배포 태그 입력값을 갱신했어요."
      }
    }),

    Modal_Actions: makeNode({
      id: "Modal_Actions",
      name: "Modal_Actions",
      type: "FRAME",
      parentId: "Create_Deploy_Modal",
      childrenIds: ["Modal_Cancel_Btn", "Modal_Submit_Btn"],
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "END",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        radiusToken: "radius.none"
      }
    }),

    Modal_Cancel_Btn: makeNode({
      id: "Modal_Cancel_Btn",
      name: "Modal_Cancel_Btn",
      type: "BUTTON",
      parentId: "Modal_Actions",
      textContent: "취소",
      size: { width: 80, height: 36, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      },
      actionBinding: {
        actionId: "act-modal-cancel",
        trigger: "onClick",
        behavior: "CLOSE_MODAL",
        targetNodeId: "Create_Deploy_Modal",
        feedbackText: "배포 생성을 취소했어요."
      }
    }),

    Modal_Submit_Btn: makeNode({
      id: "Modal_Submit_Btn",
      name: "Modal_Submit_Btn",
      type: "BUTTON",
      parentId: "Modal_Actions",
      textContent: "지금 배포 실행",
      size: { width: 120, height: 36, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.brand.primary",
        radiusToken: "radius.button",
        textColorToken: "color.text.onBrand",
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      actionBinding: {
        actionId: "act-modal-submit",
        trigger: "onClick",
        behavior: "MUTATE_ITEM",
        targetNodeId: "Deployment_Table_Frame",
        feedbackText: "새 프로덕션 배포 파이프라인을 시작했어요."
      }
    }),

    // =========================================================================
    // PAGE 2: 배포 파이프라인 상세 (x: 1200, y: 40)
    // =========================================================================
    Artboard_Pipelines: makeNode({
      id: "Artboard_Pipelines",
      name: "Page 2 · 배포 파이프라인 상세",
      type: "FRAME",
      parentId: null,
      childrenIds: ["Pipe_Header", "Pipe_Stages_Card"],
      motion: {
        preset: "FADE_UP",
        trigger: "ON_PAGE_ENTER",
        durationToken: "motion.duration.normal",
        easingToken: "motion.easing.standard"
      },
      position: { x: 1320, y: 40 },
      size: { width: 760, height: 480, widthMode: "FIXED", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      }
    }),

    Pipe_Header: makeNode({
      id: "Pipe_Header",
      name: "Pipe_Header",
      type: "FRAME",
      parentId: "Artboard_Pipelines",
      childrenIds: ["Pipe_Nav_Group", "Pipe_Primary_Trigger"],
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        radiusToken: "radius.none"
      }
    }),

    Pipe_Nav_Group: makeNode({
      id: "Pipe_Nav_Group",
      name: "Pipe_Nav_Group",
      type: "FRAME",
      parentId: "Pipe_Header",
      childrenIds: ["Pipe_Back_Overview_Btn", "Pipe_Go_Alerts_Btn", "Pipe_Title"],
      size: { width: 420, height: 40, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        radiusToken: "radius.none"
      }
    }),

    Pipe_Back_Overview_Btn: makeNode({
      id: "Pipe_Back_Overview_Btn",
      name: "Pipe_Back_Overview_Btn",
      type: "BUTTON",
      parentId: "Pipe_Nav_Group",
      textContent: "← 현황 콘솔",
      size: { width: 100, height: 34, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      actionBinding: {
        actionId: "act-pipe-back",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Artboard_Dashboard",
        targetPageId: "page-dashboard",
        feedbackText: "실시간 현황 콘솔로 돌아왔어요."
      }
    }),

    Pipe_Go_Alerts_Btn: makeNode({
      id: "Pipe_Go_Alerts_Btn",
      name: "Pipe_Go_Alerts_Btn",
      type: "BUTTON",
      parentId: "Pipe_Nav_Group",
      textContent: "알림 센터 →",
      size: { width: 100, height: 34, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      actionBinding: {
        actionId: "act-pipe-alerts",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Artboard_Alerts",
        targetPageId: "page-alerts",
        feedbackText: "장애 알림 & SLA 센터로 이동했어요."
      }
    }),

    Pipe_Title: makeNode({
      id: "Pipe_Title",
      name: "Pipe_Title",
      type: "TEXT",
      parentId: "Pipe_Nav_Group",
      textContent: "파이프라인 스테이지",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 700
      }
    }),

    Pipe_Primary_Trigger: makeNode({
      id: "Pipe_Primary_Trigger",
      name: "Pipe_Primary_Trigger",
      type: "BUTTON",
      parentId: "Pipe_Header",
      textContent: "+ 수동 재배포",
      size: { width: 120, height: 36, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.brand.primary",
        radiusToken: "radius.button",
        textColorToken: "color.text.onBrand",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      actionBinding: {
        actionId: "act-pipe-open-modal",
        trigger: "onClick",
        behavior: "OPEN_MODAL",
        targetNodeId: "Create_Deploy_Modal",
        feedbackText: "재배포 설정 모달을 열었어요."
      }
    }),

    Pipe_Stages_Card: makeNode({
      id: "Pipe_Stages_Card",
      name: "Pipe_Stages_Card",
      type: "FRAME",
      parentId: "Artboard_Pipelines",
      childrenIds: ["Pipe_Stage_1", "Pipe_Stage_2"],
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      },
      stateVariants: {
        normal: { visible: true },
        empty: { visible: true, textOverride: "실행 중인 파이프라인 스테이지가 없습니다." },
        loading: { visible: true, textOverride: "빌드 아티팩트와 카나리 로그를 불러오는 중..." },
        error: { visible: true, textOverride: "컨테이너 레지스트리 연결이 일시 중단되었습니다." }
      }
    }),

    Pipe_Stage_1: makeNode({
      id: "Pipe_Stage_1",
      name: "Pipe_Stage_1",
      type: "FRAME",
      parentId: "Pipe_Stages_Card",
      childrenIds: ["Pipe_S1_Text", "Pipe_S1_Badge"],
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button"
      }
    }),

    Pipe_S1_Text: makeNode({
      id: "Pipe_S1_Text",
      name: "Pipe_S1_Text",
      type: "TEXT",
      parentId: "Pipe_Stage_1",
      textContent: "1. Build & Container Sign (Docker 2.14.0)",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      }
    }),

    Pipe_S1_Badge: makeNode({
      id: "Pipe_S1_Badge",
      name: "Pipe_S1_Badge",
      type: "BADGE",
      parentId: "Pipe_Stage_1",
      textContent: "완료 · 38초",
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.gap.sm",
        paddingYToken: "space.none",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.badge",
        textColorToken: "color.brand.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      }
    }),

    Pipe_Stage_2: makeNode({
      id: "Pipe_Stage_2",
      name: "Pipe_Stage_2",
      type: "FRAME",
      parentId: "Pipe_Stages_Card",
      childrenIds: ["Pipe_S2_Text", "Pipe_S2_Badge"],
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button"
      }
    }),

    Pipe_S2_Text: makeNode({
      id: "Pipe_S2_Text",
      name: "Pipe_S2_Text",
      type: "TEXT",
      parentId: "Pipe_Stage_2",
      textContent: "2. Canary 25% Rollout & Health Probe",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      }
    }),

    Pipe_S2_Badge: makeNode({
      id: "Pipe_S2_Badge",
      name: "Pipe_S2_Badge",
      type: "BADGE",
      parentId: "Pipe_Stage_2",
      textContent: "통과 · 0 에러",
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.gap.sm",
        paddingYToken: "space.none",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.badge",
        textColorToken: "color.brand.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      }
    }),

    // =========================================================================
    // PAGE 3: 장애 알림 & SLA 센터 (x: 1200, y: 600)
    // =========================================================================
    Artboard_Alerts: makeNode({
      id: "Artboard_Alerts",
      name: "Page 3 · 장애 알림 & SLA 센터",
      type: "FRAME",
      parentId: null,
      childrenIds: ["Alerts_Header", "Alerts_Rules_Card"],
      position: { x: 1320, y: 620 },
      size: { width: 760, height: 420, widthMode: "FIXED", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      }
    }),

    Alerts_Header: makeNode({
      id: "Alerts_Header",
      name: "Alerts_Header",
      type: "FRAME",
      parentId: "Artboard_Alerts",
      childrenIds: ["Alerts_Nav_Group", "Alerts_Primary_Test_Btn"],
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        radiusToken: "radius.none"
      }
    }),

    Alerts_Nav_Group: makeNode({
      id: "Alerts_Nav_Group",
      name: "Alerts_Nav_Group",
      type: "FRAME",
      parentId: "Alerts_Header",
      childrenIds: ["Alerts_Back_Overview_Btn", "Alerts_Go_Pipe_Btn", "Alerts_Title"],
      size: { width: 420, height: 40, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        radiusToken: "radius.none"
      }
    }),

    Alerts_Back_Overview_Btn: makeNode({
      id: "Alerts_Back_Overview_Btn",
      name: "Alerts_Back_Overview_Btn",
      type: "BUTTON",
      parentId: "Alerts_Nav_Group",
      textContent: "← 현황 콘솔",
      size: { width: 100, height: 34, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      actionBinding: {
        actionId: "act-alerts-back",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Artboard_Dashboard",
        targetPageId: "page-dashboard",
        feedbackText: "실시간 현황 콘솔로 돌아왔어요."
      }
    }),

    Alerts_Go_Pipe_Btn: makeNode({
      id: "Alerts_Go_Pipe_Btn",
      name: "Alerts_Go_Pipe_Btn",
      type: "BUTTON",
      parentId: "Alerts_Nav_Group",
      textContent: "파이프라인 →",
      size: { width: 100, height: 34, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      actionBinding: {
        actionId: "act-alerts-pipe",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Artboard_Pipelines",
        targetPageId: "page-pipelines",
        feedbackText: "배포 파이프라인 상세로 이동했어요."
      }
    }),

    Alerts_Title: makeNode({
      id: "Alerts_Title",
      name: "Alerts_Title",
      type: "TEXT",
      parentId: "Alerts_Nav_Group",
      textContent: "알림 임계치 & SLA",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 700
      }
    }),

    Alerts_Primary_Test_Btn: makeNode({
      id: "Alerts_Primary_Test_Btn",
      name: "Alerts_Primary_Test_Btn",
      type: "BUTTON",
      parentId: "Alerts_Header",
      textContent: "테스트 알림 발송",
      size: { width: 128, height: 36, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.brand.primary",
        radiusToken: "radius.button",
        textColorToken: "color.text.onBrand",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      actionBinding: {
        actionId: "act-alerts-test",
        trigger: "onClick",
        behavior: "SHOW_TOAST",
        targetNodeId: "Alerts_Rules_Card",
        feedbackText: "Slack #ops-oncall 채널로 테스트 알림을 전송했어요."
      }
    }),

    Alerts_Rules_Card: makeNode({
      id: "Alerts_Rules_Card",
      name: "Alerts_Rules_Card",
      type: "FRAME",
      parentId: "Artboard_Alerts",
      childrenIds: ["Alerts_Rule_Row_1"],
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      },
      stateVariants: {
        normal: { visible: true },
        empty: { visible: true, textOverride: "등록된 SLA 경보 규칙이 없습니다." },
        loading: { visible: true, textOverride: "경보 채널 웹훅 연결 상태를 점검하는 중..." },
        error: { visible: true, textOverride: "PagerDuty API 키 인증에 실패했습니다." }
      }
    }),

    Alerts_Rule_Row_1: makeNode({
      id: "Alerts_Rule_Row_1",
      name: "Alerts_Rule_Row_1",
      type: "FRAME",
      parentId: "Alerts_Rules_Card",
      childrenIds: ["Alerts_Rule1_Text", "Alerts_Rule1_Badge"],
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button"
      }
    }),

    Alerts_Rule1_Text: makeNode({
      id: "Alerts_Rule1_Text",
      name: "Alerts_Rule1_Text",
      type: "TEXT",
      parentId: "Alerts_Rule_Row_1",
      textContent: "5xx 에러율 0.5% 초과 시 Slack #ops-oncall 즉시 경보",
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      }
    }),

    Alerts_Rule1_Badge: makeNode({
      id: "Alerts_Rule1_Badge",
      name: "Alerts_Rule1_Badge",
      type: "BADGE",
      parentId: "Alerts_Rule_Row_1",
      textContent: "활성 · P1 경보",
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.gap.sm",
        paddingYToken: "space.none",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.badge",
        textColorToken: "color.brand.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      }
    })
  };

  return {
    version: "1.1.0",
    projectName: "OrbitOps Multi-Page Console",
    workspaceStage: "styled_design",
    activePageId: "page-dashboard",
    activeThemeModeId: "mode-linear-dark",
    previewState: "normal",
    themeModes,
    references,
    pages: [
      {
        id: "page-dashboard",
        name: "Page 1 · 실시간 현황 콘솔",
        rootNodeIds: ["Artboard_Dashboard", "Create_Deploy_Modal"]
      },
      {
        id: "page-pipelines",
        name: "Page 2 · 배포 파이프라인 상세",
        rootNodeIds: ["Artboard_Pipelines"]
      },
      {
        id: "page-alerts",
        name: "Page 3 · 장애 알림 & SLA 센터",
        rootNodeIds: ["Artboard_Alerts"]
      }
    ],
    nodes,
    aiRequests: [],
    aiCursor: {
      active: true,
      agentName: "FrameGate AI",
      targetNodeId: "Nav_Btn_Deployments",
      x: 180,
      y: 190,
      statusMessage: "3개 페이지 와이어프레임 플로우 그래프 연결 완료",
      updatedAt: now
    }
  };
}

/**
 * 첫 실행 시 아무 화면도 미리 그려두지 않고 AI 기획 채팅창에서 시작하는 빈 프로젝트 상태입니다.
 */
export function createEmptyChatDocument(): FigmaDocument {
  const themeModes = createSeedThemeModes();
  const now = new Date().toISOString();

  return {
    version: "1.1.0",
    projectName: "새 AI 디자인 프로젝트",
    workspaceStage: "chat_onboarding",
    chatHistory: [
      {
        id: "chat-welcome",
        role: "assistant",
        stage: "chat_onboarding",
        createdAt: now,
        text: "안녕하세요! 어떤 서비스나 앱을 만들고 싶으신가요? 기획이나 아이디어를 말씀해 주시면 먼저 화면 구조와 버튼 흐름(와이어프레임)부터 깔끔하게 뽑아드릴게요."
      }
    ],
    activePageId: "",
    activeThemeModeId: themeModes[0].modeId,
    previewState: "normal",
    themeModes,
    references: [],
    pages: [],
    nodes: {},
    aiRequests: [],
    aiCursor: {
      active: false,
      agentName: "FrameGate AI",
      targetNodeId: null,
      x: 100,
      y: 100,
      statusMessage: "AI 기획 입력 대기 중",
      updatedAt: now
    }
  };
}

import type {
  FigmaDocument,
  FigmaNode,
  ProjectTemplateId
} from "./figma-schema.js";
import { computeGraphLayoutPositions } from "./graph-layout.js";
import {
  createSeedDocument,
  createSeedReferences,
  createSeedThemeModes
} from "./seed-document.js";

function createSaasCrmDocument(): FigmaDocument {
  const themeModes = createSeedThemeModes();
  const references = createSeedReferences();
  const now = new Date().toISOString();

  const nodes: Record<string, FigmaNode> = {
    Artboard_Overview: {
      id: "Artboard_Overview",
      name: "Artboard_Overview",
      type: "FRAME",
      parentId: null,
      childrenIds: ["CRM_Header", "CRM_KPI_Row", "CRM_Deals_Table"],
      locked: false,
      visible: true,
      position: { x: 40, y: 40 },
      size: { width: 1280, height: 800, widthMode: "FIXED", heightMode: "FIXED" },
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
    },
    CRM_Header: {
      id: "CRM_Header",
      name: "CRM_Header",
      type: "FRAME",
      parentId: "Artboard_Overview",
      childrenIds: ["CRM_Title", "CRM_Nav_Deals_Btn", "CRM_New_Deal_Btn"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      }
    },
    CRM_Title: {
      id: "CRM_Title",
      name: "CRM_Title",
      type: "TEXT",
      parentId: "CRM_Header",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      },
      textContent: "매출 파이프라인 현황"
    },
    CRM_Nav_Deals_Btn: {
      id: "CRM_Nav_Deals_Btn",
      name: "CRM_Nav_Deals_Btn",
      type: "BUTTON",
      parentId: "CRM_Header",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 150, height: 38, widthMode: "HUG", heightMode: "FIXED" },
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
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      textContent: "고객 상세 보기",
      actionBinding: {
        actionId: "act-crm-deals",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Artboard_Customer_Detail",
        targetPageId: "page-customer",
        transitionPreset: "SLIDE_OVER",
        feedbackText: "고객 상세 화면으로 이동했어요."
      }
    },
    CRM_New_Deal_Btn: {
      id: "CRM_New_Deal_Btn",
      name: "CRM_New_Deal_Btn",
      type: "BUTTON",
      parentId: "CRM_Header",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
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
        fillToken: "color.brand.primary",
        radiusToken: "radius.button",
        textColorToken: "color.text.onBrand",
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      textContent: "+ 신규 딜 등록",
      actionBinding: {
        actionId: "act-crm-open-modal",
        trigger: "onClick",
        behavior: "OPEN_MODAL",
        targetNodeId: "Create_Deal_Modal",
        transitionPreset: "MODAL_POP",
        feedbackText: "신규 딜 등록 모달을 열었어요."
      }
    },
    CRM_KPI_Row: {
      id: "CRM_KPI_Row",
      name: "CRM_KPI_Row",
      type: "FRAME",
      parentId: "Artboard_Overview",
      childrenIds: ["CRM_KPI_1", "CRM_KPI_2"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: { fillToken: "color.bg.canvas", radiusToken: "radius.none" },
      motion: {
        preset: "STAGGER_CHILDREN",
        trigger: "ON_PAGE_ENTER",
        durationMs: 300,
        staggerMs: 90,
        distancePx: 14
      }
    },
    CRM_KPI_1: {
      id: "CRM_KPI_1",
      name: "CRM_KPI_1",
      type: "FRAME",
      parentId: "CRM_KPI_Row",
      childrenIds: ["CRM_KPI1_Val"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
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
      }
    },
    CRM_KPI1_Val: {
      id: "CRM_KPI1_Val",
      name: "CRM_KPI1_Val",
      type: "TEXT",
      parentId: "CRM_KPI_1",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      },
      textContent: "월간 반복 매출 ₩142M"
    },
    CRM_KPI_2: {
      id: "CRM_KPI_2",
      name: "CRM_KPI_2",
      type: "FRAME",
      parentId: "CRM_KPI_Row",
      childrenIds: ["CRM_KPI2_Val"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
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
      }
    },
    CRM_KPI2_Val: {
      id: "CRM_KPI2_Val",
      name: "CRM_KPI2_Val",
      type: "TEXT",
      parentId: "CRM_KPI_2",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.brand.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      },
      textContent: "계약 전환율 34.8%"
    },
    CRM_Deals_Table: {
      id: "CRM_Deals_Table",
      name: "CRM_Deals_Table",
      type: "FRAME",
      parentId: "Artboard_Overview",
      childrenIds: ["CRM_Search_Input", "CRM_Deal_Row_1", "CRM_Deal_Row_2"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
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
          textOverride: "진행 중인 영업 딜이 없습니다. '+ 신규 딜 등록'으로 추가하세요."
        },
        loading: {
          visible: true,
          textOverride: "CRM 파이프라인 데이터를 동기화하는 중..."
        },
        error: {
          visible: true,
          textOverride: "CRM 서버 응답 지연으로 딜 목록을 불러오지 못했습니다."
        }
      }
    },
    CRM_Search_Input: {
      id: "CRM_Search_Input",
      name: "CRM_Search_Input",
      type: "INPUT",
      parentId: "CRM_Deals_Table",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 38, widthMode: "FILL", heightMode: "FIXED" },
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
      placeholder: "고객사 또는 담당자 검색...",
      actionBinding: {
        actionId: "act-crm-search",
        trigger: "onChange",
        behavior: "FILTER_DATA",
        targetNodeId: "CRM_Deals_Table",
        feedbackText: "영업 딜 목록을 실시간 필터링했어요."
      }
    },
    CRM_Deal_Row_1: {
      id: "CRM_Deal_Row_1",
      name: "CRM_Deal_Row_1",
      type: "FRAME",
      parentId: "CRM_Deals_Table",
      childrenIds: ["CRM_Deal1_Title", "CRM_Deal1_Badge"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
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
    },
    CRM_Deal1_Title: {
      id: "CRM_Deal1_Title",
      name: "CRM_Deal1_Title",
      type: "TEXT",
      parentId: "CRM_Deal_Row_1",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      },
      textContent: "한빛엔터프라이즈 · 연간 계약 ₩48M"
    },
    CRM_Deal1_Badge: {
      id: "CRM_Deal1_Badge",
      name: "CRM_Deal1_Badge",
      type: "BADGE",
      parentId: "CRM_Deal_Row_1",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "HUG", heightMode: "HUG" },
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
      },
      textContent: "최종 검토"
    },
    CRM_Deal_Row_2: {
      id: "CRM_Deal_Row_2",
      name: "CRM_Deal_Row_2",
      type: "FRAME",
      parentId: "CRM_Deals_Table",
      childrenIds: ["CRM_Deal2_Title", "CRM_Deal2_Badge"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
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
    },
    CRM_Deal2_Title: {
      id: "CRM_Deal2_Title",
      name: "CRM_Deal2_Title",
      type: "TEXT",
      parentId: "CRM_Deal_Row_2",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      },
      textContent: "노바클라우드 · 시범 도입 ₩18M"
    },
    CRM_Deal2_Badge: {
      id: "CRM_Deal2_Badge",
      name: "CRM_Deal2_Badge",
      type: "BADGE",
      parentId: "CRM_Deal_Row_2",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "HUG", heightMode: "HUG" },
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
      },
      textContent: "제안 발송"
    },
    Artboard_Customer_Detail: {
      id: "Artboard_Customer_Detail",
      name: "Artboard_Customer_Detail",
      type: "FRAME",
      parentId: null,
      childrenIds: ["Cust_Header", "Cust_Timeline_Card"],
      locked: false,
      visible: true,
      position: { x: 1560, y: 40 },
      size: { width: 1280, height: 800, widthMode: "FIXED", heightMode: "FIXED" },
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
    },
    Cust_Header: {
      id: "Cust_Header",
      name: "Cust_Header",
      type: "FRAME",
      parentId: "Artboard_Customer_Detail",
      childrenIds: ["Cust_Title", "Cust_Back_Btn"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      }
    },
    Cust_Title: {
      id: "Cust_Title",
      name: "Cust_Title",
      type: "TEXT",
      parentId: "Cust_Header",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      },
      textContent: "한빛엔터프라이즈 상세"
    },
    Cust_Back_Btn: {
      id: "Cust_Back_Btn",
      name: "Cust_Back_Btn",
      type: "BUTTON",
      parentId: "Cust_Header",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 130, height: 36, widthMode: "HUG", heightMode: "FIXED" },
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
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      textContent: "개요로 돌아가기",
      actionBinding: {
        actionId: "act-cust-back",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Artboard_Overview",
        targetPageId: "page-overview",
        transitionPreset: "SMART_ANIMATE",
        feedbackText: "매출 파이프라인 화면으로 돌아갔어요."
      }
    },
    Cust_Timeline_Card: {
      id: "Cust_Timeline_Card",
      name: "Cust_Timeline_Card",
      type: "FRAME",
      parentId: "Artboard_Customer_Detail",
      childrenIds: ["Cust_Timeline_Text"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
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
        empty: { visible: true, textOverride: "최근 미팅 및 활동 로그가 없습니다." },
        loading: { visible: true, textOverride: "고객 히스토리를 불러오는 중..." },
        error: { visible: true, textOverride: "고객 활동 조회 중 오류가 발생했습니다." }
      }
    },
    Cust_Timeline_Text: {
      id: "Cust_Timeline_Text",
      name: "Cust_Timeline_Text",
      type: "TEXT",
      parentId: "Cust_Timeline_Card",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      },
      textContent: "보안 심의 서류 전달 완료 · 이번 주 금요일 최종 서명 예정"
    },
    Create_Deal_Modal: {
      id: "Create_Deal_Modal",
      name: "Create_Deal_Modal",
      type: "MODAL",
      parentId: null,
      childrenIds: ["Modal_Deal_Title", "Modal_Deal_Close_Btn"],
      locked: false,
      visible: true,
      position: { x: 40, y: 740 },
      size: { width: 420, height: 220, widthMode: "FIXED", heightMode: "HUG" },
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
      }
    },
    Modal_Deal_Title: {
      id: "Modal_Deal_Title",
      name: "Modal_Deal_Title",
      type: "TEXT",
      parentId: "Create_Deal_Modal",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 700
      },
      textContent: "신규 영업 딜 등록"
    },
    Modal_Deal_Close_Btn: {
      id: "Modal_Deal_Close_Btn",
      name: "Modal_Deal_Close_Btn",
      type: "BUTTON",
      parentId: "Create_Deal_Modal",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 120, height: 36, widthMode: "FILL", heightMode: "FIXED" },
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
      textContent: "등록 완료 및 닫기",
      actionBinding: {
        actionId: "act-modal-deal-close",
        trigger: "onClick",
        behavior: "CLOSE_MODAL",
        targetNodeId: "Create_Deal_Modal",
        feedbackText: "신규 딜 등록 창을 닫았어요."
      }
    }
  };

  const doc: FigmaDocument = {
    version: "1.0.0",
    projectName: "NovaCRM · B2B Revenue Flow",
    workspaceStage: "styled_design",
    activePageId: "page-overview",
    activeThemeModeId: "mode-stripe-light",
    previewState: "normal",
    themeModes,
    references,
    pages: [
      {
        id: "page-overview",
        name: "1. 매출 파이프라인",
        rootNodeIds: ["Artboard_Overview", "Create_Deal_Modal"]
      },
      {
        id: "page-customer",
        name: "2. 고객 상세",
        rootNodeIds: ["Artboard_Customer_Detail"]
      }
    ],
    nodes,
    aiRequests: [],
    aiCursor: {
      active: true,
      agentName: "FrameGate AI",
      targetNodeId: "CRM_Nav_Deals_Btn",
      x: 180,
      y: 120,
      statusMessage: "SaaS CRM 스타터 템플릿 로드 완료",
      updatedAt: now
    }
  };

  const laidOut = computeGraphLayoutPositions(doc);
  for (const [id, pos] of Object.entries(laidOut)) {
    if (doc.nodes[id]) doc.nodes[id].position = pos;
  }
  return doc;
}

function createBlankStarterDocument(): FigmaDocument {
  const themeModes = createSeedThemeModes();
  const references = createSeedReferences();
  const now = new Date().toISOString();

  const nodes: Record<string, FigmaNode> = {
    Screen_Home: {
      id: "Screen_Home",
      name: "Screen_Home",
      type: "FRAME",
      parentId: null,
      childrenIds: ["Home_TopBar", "Home_Feed_Card"],
      locked: false,
      visible: true,
      position: { x: 40, y: 40 },
      size: { width: 1280, height: 800, widthMode: "FIXED", heightMode: "FIXED" },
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
    },
    Home_TopBar: {
      id: "Home_TopBar",
      name: "Home_TopBar",
      type: "FRAME",
      parentId: "Screen_Home",
      childrenIds: ["Home_Heading", "Home_Go_Detail_Btn"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      }
    },
    Home_Heading: {
      id: "Home_Heading",
      name: "Home_Heading",
      type: "TEXT",
      parentId: "Home_TopBar",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      },
      textContent: "새 프로젝트 홈 화면"
    },
    Home_Go_Detail_Btn: {
      id: "Home_Go_Detail_Btn",
      name: "Home_Go_Detail_Btn",
      type: "BUTTON",
      parentId: "Home_TopBar",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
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
        fillToken: "color.brand.primary",
        radiusToken: "radius.button",
        textColorToken: "color.text.onBrand",
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      textContent: "다음 화면으로",
      actionBinding: {
        actionId: "act-home-next",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Screen_Detail",
        targetPageId: "page-detail",
        transitionPreset: "SMART_ANIMATE",
        feedbackText: "상세 화면으로 이동했어요."
      }
    },
    Home_Feed_Card: {
      id: "Home_Feed_Card",
      name: "Home_Feed_Card",
      type: "FRAME",
      parentId: "Screen_Home",
      childrenIds: ["Home_Placeholder_Copy"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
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
        empty: { visible: true, textOverride: "아직 등록된 콘텐츠가 없습니다." },
        loading: { visible: true, textOverride: "화면을 준비하는 중..." },
        error: { visible: true, textOverride: "데이터를 불러오지 못했습니다." }
      }
    },
    Home_Placeholder_Copy: {
      id: "Home_Placeholder_Copy",
      name: "Home_Placeholder_Copy",
      type: "TEXT",
      parentId: "Home_Feed_Card",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      },
      textContent: "원하는 컴포넌트를 고른 뒤 우측 AI 요청으로 자유롭게 확장하세요."
    },
    Screen_Detail: {
      id: "Screen_Detail",
      name: "Screen_Detail",
      type: "FRAME",
      parentId: null,
      childrenIds: ["Detail_Heading_Card", "Detail_Back_Btn"],
      locked: false,
      visible: true,
      position: { x: 1560, y: 40 },
      size: { width: 1280, height: 800, widthMode: "FIXED", heightMode: "FIXED" },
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
    },
    Detail_Heading_Card: {
      id: "Detail_Heading_Card",
      name: "Detail_Heading_Card",
      type: "FRAME",
      parentId: "Screen_Detail",
      childrenIds: ["Detail_Heading"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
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
        empty: { visible: true, textOverride: "세부 항목이 비어 있습니다." },
        loading: { visible: true, textOverride: "상세 정보를 불러오는 중..." },
        error: { visible: true, textOverride: "상세 정보 조회 실패" }
      }
    },
    Detail_Heading: {
      id: "Detail_Heading",
      name: "Detail_Heading",
      type: "TEXT",
      parentId: "Detail_Heading_Card",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      },
      textContent: "상세 화면 스타터"
    },
    Detail_Back_Btn: {
      id: "Detail_Back_Btn",
      name: "Detail_Back_Btn",
      type: "BUTTON",
      parentId: "Screen_Detail",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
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
        fontWeight: 600
      },
      textContent: "홈으로 돌아가기",
      actionBinding: {
        actionId: "act-detail-back",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Screen_Home",
        targetPageId: "page-home",
        transitionPreset: "DISSOLVE",
        feedbackText: "홈 화면으로 돌아갔어요."
      }
    }
  };

  return {
    version: "1.0.0",
    projectName: "Starter Blank Flow",
    workspaceStage: "styled_design",
    activePageId: "page-home",
    activeThemeModeId: "mode-toss-soft",
    previewState: "normal",
    themeModes,
    references,
    pages: [
      { id: "page-home", name: "1. 홈", rootNodeIds: ["Screen_Home"] },
      { id: "page-detail", name: "2. 상세", rootNodeIds: ["Screen_Detail"] }
    ],
    nodes,
    aiRequests: [],
    aiCursor: {
      active: true,
      agentName: "FrameGate AI",
      targetNodeId: "Home_Go_Detail_Btn",
      x: 160,
      y: 120,
      statusMessage: "빈 2화면 스타터 로드 완료",
      updatedAt: now
    }
  };
}

function createFrameGateSelfDocument(): FigmaDocument {
  const themeModes = createSeedThemeModes();
  const references = createSeedReferences();
  const now = new Date().toISOString();

  const nodes: Record<string, FigmaNode> = {
    Artboard_Self_Studio: {
      id: "Artboard_Self_Studio",
      name: "Page 1 · 통합 데스크톱 스튜디오",
      type: "FRAME",
      parentId: null,
      childrenIds: ["Self_TopToolbar", "Self_Workspace_Body"],
      locked: false,
      visible: true,
      position: { x: 40, y: 40 },
      size: { width: 1280, height: 800, widthMode: "FIXED", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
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
    },
    Self_TopToolbar: {
      id: "Self_TopToolbar",
      name: "Self_TopToolbar",
      type: "FRAME",
      parentId: "Artboard_Self_Studio",
      childrenIds: ["Self_Brand_Label", "Self_Nav_Mobile_Btn", "Self_Open_Modal_Btn"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 52, widthMode: "FILL", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.gap.sm",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.none"
      }
    },
    Self_Brand_Label: {
      id: "Self_Brand_Label",
      name: "Self_Brand_Label",
      type: "TEXT",
      parentId: "Self_TopToolbar",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 700
      },
      textContent: "FrameGate Flow · 자기개선 스튜디오"
    },
    Self_Nav_Mobile_Btn: {
      id: "Self_Nav_Mobile_Btn",
      name: "Self_Nav_Mobile_Btn",
      type: "BUTTON",
      parentId: "Self_TopToolbar",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 152, height: 34, widthMode: "HUG", heightMode: "FIXED" },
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
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      textContent: "모바일 · 오라클 화면",
      actionBinding: {
        actionId: "act-self-go-mobile",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Artboard_Self_Mobile",
        targetPageId: "page-self-mobile",
        transitionPreset: "SMART_ANIMATE",
        feedbackText: "모바일 & 오라클 연동 화면 설계로 이동했어요."
      }
    },
    Self_Open_Modal_Btn: {
      id: "Self_Open_Modal_Btn",
      name: "Self_Open_Modal_Btn",
      type: "BUTTON",
      parentId: "Self_TopToolbar",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 136, height: 34, widthMode: "HUG", heightMode: "FIXED" },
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
        strokeToken: "color.brand.primary",
        radiusToken: "radius.button",
        textColorToken: "color.text.onBrand",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      textContent: "패널·채팅 도크 설정",
      actionBinding: {
        actionId: "act-self-open-modal",
        trigger: "onClick",
        behavior: "OPEN_MODAL",
        targetNodeId: "Modal_Self_Chat_Settings",
        transitionPreset: "MODAL_POP",
        feedbackText: "스튜디오 도크 설정 모달을 열었어요."
      }
    },
    Self_Workspace_Body: {
      id: "Self_Workspace_Body",
      name: "Self_Workspace_Body",
      type: "FRAME",
      parentId: "Artboard_Self_Studio",
      childrenIds: ["Self_LeftDock", "Self_CanvasStage", "Self_RightDock"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "FILL" },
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
        radiusToken: "radius.none"
      }
    },
    Self_LeftDock: {
      id: "Self_LeftDock",
      name: "Self_LeftDock",
      type: "FRAME",
      parentId: "Self_Workspace_Body",
      childrenIds: ["Self_LeftDock_Title", "Self_LeftDock_LayerItem"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 224, height: 748, widthMode: "FIXED", heightMode: "FILL" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.gap.md",
        paddingYToken: "space.padding.card",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.none"
      }
    },
    Self_LeftDock_Title: {
      id: "Self_LeftDock_Title",
      name: "Self_LeftDock_Title",
      type: "TEXT",
      parentId: "Self_LeftDock",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 700
      },
      textContent: "화면 목록 | 조립 블록 (단일 전환)"
    },
    Self_LeftDock_LayerItem: {
      id: "Self_LeftDock_LayerItem",
      name: "Self_LeftDock_LayerItem",
      type: "TEXT",
      parentId: "Self_LeftDock",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.caption",
        fontWeight: 500
      },
      textContent: "좌측 1개 패널만 유지해 캔버스 가로폭 72% 확보"
    },
    Self_CanvasStage: {
      id: "Self_CanvasStage",
      name: "Self_CanvasStage",
      type: "FRAME",
      parentId: "Self_Workspace_Body",
      childrenIds: ["Self_TopToastSlot", "Self_StageCenterCard", "Self_BottomDockBar"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "FILL" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.md",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "SPACE_BETWEEN",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        radiusToken: "radius.none"
      }
    },
    Self_TopToastSlot: {
      id: "Self_TopToastSlot",
      name: "Self_TopToastSlot",
      type: "BADGE",
      parentId: "Self_CanvasStage",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "HUG", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.gap.sm",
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
      },
      textContent: "상단 토스트 분리 · 하단 줌 도크와 겹침 0건"
    },
    Self_StageCenterCard: {
      id: "Self_StageCenterCard",
      name: "Self_StageCenterCard",
      type: "FRAME",
      parentId: "Self_CanvasStage",
      childrenIds: ["Self_StageHeadline", "Self_StageSubtext"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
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
      }
    },
    Self_StageHeadline: {
      id: "Self_StageHeadline",
      name: "Self_StageHeadline",
      type: "TEXT",
      parentId: "Self_StageCenterCard",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      },
      textContent: "중앙 캔버스 가시 영역 +42% 확장"
    },
    Self_StageSubtext: {
      id: "Self_StageSubtext",
      name: "Self_StageSubtext",
      type: "TEXT",
      parentId: "Self_StageCenterCard",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.body",
        fontWeight: 400
      },
      textContent: "1440px 노트북에서 우측 인스펙터·시안 패널을 탭 전환으로 통합하고 토스트를 상단으로 올렸습니다."
    },
    Self_BottomDockBar: {
      id: "Self_BottomDockBar",
      name: "Self_BottomDockBar",
      type: "FRAME",
      parentId: "Self_CanvasStage",
      childrenIds: ["Self_Dock_Summary", "Self_Dock_ZoomBtn"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.gap.sm",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      }
    },
    Self_Dock_Summary: {
      id: "Self_Dock_Summary",
      name: "Self_Dock_Summary",
      type: "TEXT",
      parentId: "Self_BottomDockBar",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.caption",
        fontWeight: 500
      },
      textContent: "전체 | Page 1..3 | Ctrl+휠 캔버스 전용 줌 15%~300%"
    },
    Self_Dock_ZoomBtn: {
      id: "Self_Dock_ZoomBtn",
      name: "Self_Dock_ZoomBtn",
      type: "BUTTON",
      parentId: "Self_BottomDockBar",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 96, height: 30, widthMode: "HUG", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.gap.sm",
        alignMain: "CENTER",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      textContent: "100% 맞추기",
      actionBinding: {
        actionId: "act-self-zoom-fit",
        trigger: "onClick",
        behavior: "SHOW_TOAST",
        targetNodeId: "Self_CanvasStage",
        feedbackText: "캔버스 전체 맞춤 배율을 적용했어요."
      }
    },
    Self_RightDock: {
      id: "Self_RightDock",
      name: "Self_RightDock (통합 우측 탭 레일)",
      type: "FRAME",
      parentId: "Self_Workspace_Body",
      childrenIds: ["Self_RightDock_Tabs", "Self_RightDock_Desc"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 300, height: 748, widthMode: "FIXED", heightMode: "FILL" },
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
        radiusToken: "radius.none"
      },
      stateVariants: {
        normal: { visible: true },
        empty: { visible: true, textOverride: "선택된 노드 없음 · 캔버스에서 요소를 클릭하세요." },
        loading: { visible: true, textOverride: "AI 시안 및 Lint 8대 검증 실행 중..." },
        error: { visible: true, textOverride: "오류 발생 · 이전 안전 스냅샷으로 복구 가능합니다." }
      }
    },
    Self_RightDock_Tabs: {
      id: "Self_RightDock_Tabs",
      name: "Self_RightDock_Tabs",
      type: "TEXT",
      parentId: "Self_RightDock",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 700
      },
      textContent: "[속성 · AI수정]  ⇄  [시안 비교 3종]"
    },
    Self_RightDock_Desc: {
      id: "Self_RightDock_Desc",
      name: "Self_RightDock_Desc",
      type: "TEXT",
      parentId: "Self_RightDock",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.caption",
        fontWeight: 400
      },
      textContent: "2개 패널이 동시에 열려 캔버스를 가리지 않도록 1760px 이하에서 1탭 레일로 자동 전환합니다."
    },
    Artboard_Self_Mobile: {
      id: "Artboard_Self_Mobile",
      name: "Page 2 · 모바일 · 오라클 연동",
      type: "FRAME",
      parentId: null,
      childrenIds: ["Self_Mobile_Header", "Self_Mobile_Card"],
      locked: false,
      visible: true,
      position: { x: 1560, y: 40 },
      size: { width: 1280, height: 800, widthMode: "FIXED", heightMode: "FIXED" },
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
    },
    Self_Mobile_Header: {
      id: "Self_Mobile_Header",
      name: "Self_Mobile_Header",
      type: "FRAME",
      parentId: "Artboard_Self_Mobile",
      childrenIds: ["Self_Mobile_Title", "Self_Back_Studio_Btn", "Self_Mobile_Sync_Btn"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.card",
        paddingYToken: "space.padding.card",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      }
    },
    Self_Mobile_Title: {
      id: "Self_Mobile_Title",
      name: "Self_Mobile_Title",
      type: "TEXT",
      parentId: "Self_Mobile_Header",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      },
      textContent: "모바일 컴패니언 · 오라클 릴레이"
    },
    Self_Back_Studio_Btn: {
      id: "Self_Back_Studio_Btn",
      name: "Self_Back_Studio_Btn",
      type: "BUTTON",
      parentId: "Self_Mobile_Header",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 136, height: 36, widthMode: "HUG", heightMode: "FIXED" },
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
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      textContent: "스튜디오로 돌아가기",
      actionBinding: {
        actionId: "act-self-back-studio",
        trigger: "onClick",
        behavior: "NAVIGATE_PAGE",
        targetNodeId: "Artboard_Self_Studio",
        targetPageId: "page-self-studio",
        transitionPreset: "DISSOLVE",
        feedbackText: "데스크톱 스튜디오 설계 화면으로 돌아갔어요."
      }
    },
    Self_Mobile_Sync_Btn: {
      id: "Self_Mobile_Sync_Btn",
      name: "Self_Mobile_Sync_Btn",
      type: "BUTTON",
      parentId: "Self_Mobile_Header",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 136, height: 36, widthMode: "HUG", heightMode: "FIXED" },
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
        strokeToken: "color.brand.primary",
        radiusToken: "radius.button",
        textColorToken: "color.text.onBrand",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      textContent: "릴레이 연결 점검",
      actionBinding: {
        actionId: "act-self-check-relay",
        trigger: "onClick",
        behavior: "API_REQUEST",
        targetNodeId: "Self_Mobile_Card",
        feedbackText: "오라클 릴레이 상태를 확인했어요.",
        backend: {
          enabled: true,
          method: "GET",
          endpoint: "https://framegate.168-107-20-114.sslip.io/health",
          handlerName: "checkOracleRelayHealth",
          payloadTemplate: "{}",
          responseTargetState: "toast"
        }
      }
    },
    Self_Mobile_Card: {
      id: "Self_Mobile_Card",
      name: "Self_Mobile_Card",
      type: "FRAME",
      parentId: "Artboard_Self_Mobile",
      childrenIds: ["Self_Mobile_Desc"],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "FILL" },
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
        empty: { visible: true, textOverride: "연결된 모바일 기기가 없습니다. QR로 연동하세요." },
        loading: { visible: true, textOverride: "Google OAuth 세션 확인 중..." },
        error: { visible: true, textOverride: "릴레이 접속 지연 · 네트워크 상태를 확인하세요." }
      }
    },
    Self_Mobile_Desc: {
      id: "Self_Mobile_Desc",
      name: "Self_Mobile_Desc",
      type: "TEXT",
      parentId: "Self_Mobile_Card",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        textColorToken: "color.text.secondary",
        fontSizeToken: "font.size.body",
        fontWeight: 500
      },
      textContent: "framegate.168-107-20-114.sslip.io 경유 Google 계정 실시간 동기화 화면"
    },
    Modal_Self_Chat_Settings: {
      id: "Modal_Self_Chat_Settings",
      name: "Modal_Self_Chat_Settings",
      type: "MODAL",
      parentId: null,
      childrenIds: ["Modal_Self_Title", "Modal_Self_Close_Btn"],
      locked: false,
      visible: true,
      position: { x: 40, y: 900 },
      size: { width: 420, height: 220, widthMode: "FIXED", heightMode: "HUG" },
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
      }
    },
    Modal_Self_Title: {
      id: "Modal_Self_Title",
      name: "Modal_Self_Title",
      type: "TEXT",
      parentId: "Modal_Self_Chat_Settings",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.none",
        paddingXToken: "space.none",
        paddingYToken: "space.none",
        alignMain: "START",
        alignCross: "CENTER"
      },
      styleTokens: {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 700
      },
      textContent: "도크 · 채팅 배치 설정"
    },
    Modal_Self_Close_Btn: {
      id: "Modal_Self_Close_Btn",
      name: "Modal_Self_Close_Btn",
      type: "BUTTON",
      parentId: "Modal_Self_Chat_Settings",
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 120, height: 36, widthMode: "FILL", heightMode: "FIXED" },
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
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      textContent: "닫기",
      actionBinding: {
        actionId: "act-self-modal-close",
        trigger: "onClick",
        behavior: "CLOSE_MODAL",
        targetNodeId: "Modal_Self_Chat_Settings",
        feedbackText: "도크 설정 모달을 닫았어요."
      }
    }
  };

  return {
    version: "1.1.0",
    projectName: "FrameGate Flow Self-UI",
    workspaceStage: "styled_design",
    activePageId: "page-self-studio",
    activeThemeModeId: "mode-linear-dark",
    previewState: "normal",
    themeModes,
    references,
    pages: [
      { id: "page-self-studio", name: "1. 통합 스튜디오", rootNodeIds: ["Artboard_Self_Studio", "Modal_Self_Chat_Settings"] },
      { id: "page-self-mobile", name: "2. 모바일 연동", rootNodeIds: ["Artboard_Self_Mobile"] }
    ],
    nodes,
    aiRequests: [],
    aiCursor: {
      active: true,
      agentName: "FrameGate AI",
      targetNodeId: "Self_RightDock",
      x: 180,
      y: 120,
      statusMessage: "FrameGate Flow 자기개선 UI 씬 그래프 로드 완료",
      updatedAt: now
    }
  };
}

export function createTemplateDocument(
  templateId: ProjectTemplateId
): FigmaDocument {
  if (templateId === "saas-crm") {
    return createSaasCrmDocument();
  }
  if (templateId === "blank") {
    return createBlankStarterDocument();
  }
  if (templateId === "framegate-self") {
    return createFrameGateSelfDocument();
  }
  return createSeedDocument();
}

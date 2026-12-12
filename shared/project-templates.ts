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

export function createTemplateDocument(
  templateId: ProjectTemplateId
): FigmaDocument {
  if (templateId === "saas-crm") {
    return createSaasCrmDocument();
  }
  if (templateId === "blank") {
    return createBlankStarterDocument();
  }
  return createSeedDocument();
}

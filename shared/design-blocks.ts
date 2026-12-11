export type BlockCategory = "layout" | "data" | "interactive" | "container";

export type BlockPresetId =
  | "hero_banner"
  | "kpi_row"
  | "toolbar_search"
  | "split_two_col"
  | "data_list"
  | "insight_card"
  | "feature_grid"
  | "action_button"
  | "nav_jump_button"
  | "form_input"
  | "status_badge"
  | "new_dialog"
  | "new_screen";

export interface DesignBlockSpec {
  id: BlockPresetId;
  category: BlockCategory;
  categoryLabel: string;
  accentHex: string;
  label: string;
  description: string;
  rootOnly?: boolean;
}

export const BLOCK_CATEGORY_META: Record<
  BlockCategory,
  { label: string; color: string }
> = {
  layout: { label: "레이아웃 블록", color: "#0D99FF" },
  data: { label: "데이터 · 카드", color: "#10B981" },
  interactive: { label: "버튼 · 입력", color: "#A259FF" },
  container: { label: "화면 · 다이얼로그", color: "#F59E0B" }
};

export const DESIGN_BLOCK_CATALOG: DesignBlockSpec[] = [
  {
    id: "action_button",
    category: "interactive",
    categoryLabel: "버튼 · 입력",
    accentHex: "#A259FF",
    label: "버튼 블록",
    description: "원하는 위치에 붙이고 기능·백엔드 API 설명 추가"
  },
  {
    id: "nav_jump_button",
    category: "interactive",
    categoryLabel: "버튼 · 입력",
    accentHex: "#A259FF",
    label: "화면 이동 버튼 블록",
    description: "다른 화면·모달로 이어지는 이동 버튼 추가"
  },
  {
    id: "form_input",
    category: "interactive",
    categoryLabel: "버튼 · 입력",
    accentHex: "#A259FF",
    label: "입력 필드 블록",
    description: "검색·파라미터·폼 입력창 붙이고 역할 지정"
  },
  {
    id: "status_badge",
    category: "interactive",
    categoryLabel: "버튼 · 입력",
    accentHex: "#A259FF",
    label: "배지 · 상태 라벨",
    description: "상태·카테고리 태그 블록 붙이고 라벨 지정"
  },
  {
    id: "insight_card",
    category: "data",
    categoryLabel: "데이터 · 카드",
    accentHex: "#10B981",
    label: "카드 블록",
    description: "빈 카드 붙인 뒤 용도 설명하면 내용·기능 생성"
  },
  {
    id: "data_list",
    category: "data",
    categoryLabel: "데이터 · 카드",
    accentHex: "#10B981",
    label: "리스트 컨테이너 블록",
    description: "4대 상태 내장 목록 틀에 데이터 역할 부여"
  },
  {
    id: "toolbar_search",
    category: "layout",
    categoryLabel: "레이아웃 블록",
    accentHex: "#0D99FF",
    label: "컨트롤 툴바 블록",
    description: "입력창+버튼 가로 줄 붙이고 필터·API 설명"
  },
  {
    id: "feature_grid",
    category: "layout",
    categoryLabel: "레이아웃 블록",
    accentHex: "#0D99FF",
    label: "다단 카드 묶음 블록",
    description: "나란히 놓이는 3칸 구조에 섹션 역할 부여"
  },
  {
    id: "hero_banner",
    category: "layout",
    categoryLabel: "레이아웃 블록",
    accentHex: "#0D99FF",
    label: "강조 배너 블록",
    description: "제목·안내·액션 묶음 틀에 도메인 설명 불어넣기"
  },
  {
    id: "kpi_row",
    category: "layout",
    categoryLabel: "레이아웃 블록",
    accentHex: "#0D99FF",
    label: "3열 요약 지표 블록",
    description: "핵심 수치 3칸 영역에 원하는 지표 설명 추가"
  },
  {
    id: "new_dialog",
    category: "container",
    categoryLabel: "화면 · 다이얼로그",
    accentHex: "#F59E0B",
    label: "모달 창 블록",
    description: "빈 다이얼로그 띄우고 폼·확인 기능 설명하기",
    rootOnly: true
  },
  {
    id: "new_screen",
    category: "container",
    categoryLabel: "화면 · 다이얼로그",
    accentHex: "#F59E0B",
    label: "새 풀스크린 블록",
    description: "1280×800 새 화면 붙이고 용도 설명하기",
    rootOnly: true
  }
];

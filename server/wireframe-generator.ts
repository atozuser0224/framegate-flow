import {
  type FigmaDocument,
  type FigmaNode,
  type FigmaPage,
  type VisualAccentTone,
  type VisualBarPoint
} from "../shared/figma-schema.js";
import { computeGraphLayoutPositions } from "../shared/graph-layout.js";
import { createSeedThemeModes } from "../shared/seed-document.js";

export interface WireframeModalSpec {
  title: string;
  description: string;
  inputPlaceholder: string;
  submitLabel: string;
}

export interface WireframeScreenSpec {
  key: string;
  pageName: string;
  title: string;
  subtitle: string;
  searchPlaceholder: string;
  filterLabel: string;
  primaryCtaLabel: string;
  kpis: Array<{ label: string; value: string; delta: string }>;
  items: Array<{ title: string; badge: string; rowActionLabel: string }>;
  emptyMessage: string;
  loadingMessage: string;
  errorMessage: string;
  modal?: WireframeModalSpec;
}

export interface WireframeBlueprint {
  projectName: string;
  screens: WireframeScreenSpec[];
  modal: {
    title: string;
    description: string;
    inputPlaceholder: string;
    submitLabel: string;
  };
}

export function synthesizeBlueprintFromPlan(planPrompt: string): WireframeBlueprint {
  const clean = planPrompt.trim();
  const lower = clean.toLowerCase();

  if (/시간표|캠퍼스|학점|강의|대학|공강|campus|schedule|student/i.test(lower)) {
    return {
      projectName: "CampusFlow · 대학 생활 & 공강 매칭",
      screens: [
        {
          key: "home",
          pageName: "1. 시간표 & 공강 홈",
          title: "이번 학기 스마트 시간표",
          subtitle: "공강 시간과 이수 학점을 한눈에 확인하고 친구와 즉시 일정을 조율해요.",
          searchPlaceholder: "과목명, 교수명, 강의실 검색...",
          filterLabel: "전공만 보기",
          primaryCtaLabel: "+ 새 일정 추가",
          kpis: [
            { label: "이번 학기 이수", value: "18학점", delta: "전공 12 · 교양 6" },
            { label: "오늘 황금 공강", value: "14:00~16:00", delta: "친구 3명 접속 중" },
            { label: "누적 평점 (GPA)", value: "4.15", delta: "+0.12 상승" }
          ],
          items: [
            { title: "운영체제론 · 공학관 302호 · 월/수 10:30", badge: "전공필수", rowActionLabel: "노트" },
            { title: "UI 프로토타이핑 스튜디오 · 디자인랩 201 · 화 13:00", badge: "전공선택", rowActionLabel: "과제" },
            { title: "데이터베이스 설계 · IT관 405호 · 목 15:00", badge: "실습", rowActionLabel: "팀플" },
            { title: "스타트업 제품 전략 · 경영관 B102 · 금 11:00", badge: "교양", rowActionLabel: "출석" }
          ],
          emptyMessage: "등록된 강의가 없습니다. '+ 새 일정 추가'로 시간표를 채워보세요.",
          loadingMessage: "학교 포털에서 시간표와 강의실을 동기화하는 중...",
          errorMessage: "학사 정보 서버 연결이 지연되고 있습니다."
        },
        {
          key: "matching",
          pageName: "2. 공강 매칭 & 스터디",
          title: "실시간 공강 매칭 허브",
          subtitle: "지금 캠퍼스에 있는 친구들과 빈 스터디룸을 1탭으로 연결합니다.",
          searchPlaceholder: "친구 이름 또는 스터디 주제 검색...",
          filterLabel: "오늘 가능",
          primaryCtaLabel: "+ 매칭 요청",
          kpis: [
            { label: "공강 겹치는 친구", value: "5명", delta: "14:00 공강 일치" },
            { label: "예약 가능 스터디룸", value: "3곳", delta: "중앙도서관 B1" }
          ],
          items: [
            { title: "민준 · 김서연 — 14:00 중앙도서관 3층 스터디 · 공강 2시간 일치", badge: "매칭 가능", rowActionLabel: "요청 보내기" },
            { title: "알고리즘 코딩테스트 대비 그룹 · 4명 참여 · 목 16:00", badge: "모집 중", rowActionLabel: "참여하기" },
            { title: "UI 디자인 크리틱 커피챗 · 학생회관 라운지 15:30", badge: "추천", rowActionLabel: "자리 잡기" },
            { title: "영문 에세이 교차 첨삭 파트너 · 온라인 병행 · 주 2회", badge: "인기", rowActionLabel: "일정 조율" }
          ],
          emptyMessage: "현재 같은 공강 시간대 매칭 요청이 없습니다.",
          loadingMessage: "친구들의 공강 일정을 비교하는 중...",
          errorMessage: "공강 매칭 데이터를 불러오지 못했습니다."
        },
        {
          key: "grades",
          pageName: "3. 학점 시뮬레이터",
          title: "졸업 요건 & 평점 시뮬레이터",
          subtitle: "남은 졸업 학점과 예상 성적 시나리오를 실시간으로 시뮬레이션합니다.",
          searchPlaceholder: "이수 구분 또는 과목 검색...",
          filterLabel: "미이수만",
          primaryCtaLabel: "목표 재계산",
          kpis: [
            { label: "총 졸업 이수율", value: "102 / 130", delta: "78% 달성" },
            { label: "예상 졸업 평점", value: "4.18", delta: "목표 4.10 초과" }
          ],
          items: [
            { title: "캡스톤 디자인 I · 예상 성적 A+ 반영 시 GPA +0.04", badge: "시뮬레이션", rowActionLabel: "반영" },
            { title: "영어 회화 심화 · 교양 필수 요건 자동 충족", badge: "교양필수", rowActionLabel: "요건 확인" },
            { title: "컴퓨터 네트워크 · 전공 핵심 3학점 이수 완료", badge: "완료", rowActionLabel: "성적 상세" },
            { title: "졸업 프로젝트 마일스톤 · 지도교수 최종 승인 대기", badge: "승인 대기", rowActionLabel: "현황" }
          ],
          emptyMessage: "시뮬레이션 중인 과목이 없습니다.",
          loadingMessage: "졸업 사정 데이터를 계산하는 중...",
          errorMessage: "학점 계산기 연동 중 오류가 발생했습니다."
        }
      ],
      modal: {
        title: "새 시간표 · 일정 추가",
        description: "과목명 또는 개인 일정을 입력해 이번 주 시간표에 즉시 추가합니다.",
        inputPlaceholder: "예: 데이터베이스 개론 (화/목 13:00)",
        submitLabel: "시간표에 저장"
      }
    };
  }

  if (/가계부|송금|핀테크|결제|금융|자산|fintech|budget|bank|wallet/i.test(lower)) {
    return {
      projectName: "FinFlow · 스마트 자산 & 소비 분석",
      screens: [
        {
          key: "home",
          pageName: "1. 자산 홈 & 내역",
          title: "총 자산 & 소비 브리핑",
          subtitle: "연결된 계좌 잔액과 이번 달 예산 소진 흐름을 한눈에 관리합니다.",
          searchPlaceholder: "가맹점명 또는 카테고리 검색...",
          filterLabel: "고정지출만",
          primaryCtaLabel: "+ 빠른 송금",
          kpis: [
            { label: "총 순자산", value: "₩48,920,000", delta: "+2.4% 지난달 대비" },
            { label: "이번 달 지출", value: "₩1,240,000", delta: "예산 62% 사용" },
            { label: "예정 자동이체", value: "3건", delta: "이번 주 D-2" }
          ],
          items: [
            { title: "스타벅스 강남역점 · 식비/카페 · -₩5,800", badge: "카드 결제", rowActionLabel: "상세" },
            { title: "월세 자동이체 · 주거/관리 · -₩750,000", badge: "고정지출", rowActionLabel: "예산" },
            { title: "쿠팡 로켓와우 · 생활용품 · -₩32,400", badge: "생활비", rowActionLabel: "영수증" },
            { title: "청약저축 자동납입 · 매월 15일 · -₩300,000", badge: "저축 완료", rowActionLabel: "현황" }
          ],
          emptyMessage: "조건에 맞는 거래 내역이 없습니다.",
          loadingMessage: "오픈뱅킹 계좌 및 카드 내역을 동기화하는 중...",
          errorMessage: "금융사 연결 응답이 지연되고 있습니다."
        },
        {
          key: "budget",
          pageName: "2. 카테고리 예산 분석",
          title: "카테고리별 지출 인사이트",
          subtitle: "과소비 위험 카테고리를 조기에 감지하고 월 예산을 유동적으로 배분합니다.",
          searchPlaceholder: "카테고리 검색...",
          filterLabel: "초과 주의",
          primaryCtaLabel: "예산 목표 설정",
          kpis: [
            { label: "구독 고정비", value: "₩89,000", delta: "5개 활성 중" },
            { label: "절감 여력", value: "₩210,000", delta: "이번 달 추정" }
          ],
          items: [
            { title: "식비 · ₩420,000 / ₩550,000 · 월간 목표 76% 소진", badge: "양호", rowActionLabel: "내역" },
            { title: "여가/쇼핑 · ₩310,000 / ₩300,000 · 예산 3% 초과", badge: "초과 주의", rowActionLabel: "조정" },
            { title: "교통/통신 · ₩118,000 / ₩150,000 · 안정 구간 유지", badge: "안정", rowActionLabel: "분석" },
            { title: "도서/자기계발 · ₩64,000 / ₩120,000 · 여유 예산 있음", badge: "여유", rowActionLabel: "세부" }
          ],
          emptyMessage: "설정된 예산 카테고리가 없습니다.",
          loadingMessage: "소비 패턴 리포트를 생성하는 중...",
          errorMessage: "분석 데이터를 불러오지 못했습니다."
        },
        {
          key: "transfer",
          pageName: "3. 간편 송금 & 예약",
          title: "계좌 이체 및 예약 관리",
          subtitle: "자주 보내는 계좌를 원클릭으로 선택해 수수료 없이 안전하게 송금합니다.",
          searchPlaceholder: "예금주 또는 은행명 검색...",
          filterLabel: "즐겨찾기",
          primaryCtaLabel: "보안 점검",
          kpis: [
            { label: "1일 잔여 한도", value: "₩9,250,000", delta: "보안 1등급 활성" },
            { label: "등록된 예약 이체", value: "4건", delta: "수수료 0원" }
          ],
          items: [
            { title: "김민수 · 토스뱅크 · 최근 이체 ₩50,000", badge: "즐겨찾기", rowActionLabel: "바로 송금" },
            { title: "비상금 모으기 · 매주 금요일 ₩100,000 자동 저축", badge: "자동 저축", rowActionLabel: "편집" },
            { title: "관리비 공용계좌 · 매달 25일 예약 이체 활성", badge: "예약됨", rowActionLabel: "변경" },
            { title: "해외주식 예수금 · 실시간 환전 자동 연동", badge: "투자", rowActionLabel: "충전" }
          ],
          emptyMessage: "등록된 즐겨찾기 계좌가 없습니다.",
          loadingMessage: "수취인 계좌 유효성을 확인하는 중...",
          errorMessage: "이체 서버 점검 중입니다."
        }
      ],
      modal: {
        title: "빠른 송금 · 지출 기록",
        description: "금액과 메모를 입력해 즉시 반영합니다.",
        inputPlaceholder: "예: 점심 식사 12,000원",
        submitLabel: "즉시 반영하기"
      }
    };
  }

  const shortTitle =
    clean.length > 26
      ? clean.replace(/만들어줘|기획해줘|구성해줘|뽑아줘|해주세요|해줘/g, "").trim().slice(0, 26)
      : clean.replace(/만들어줘|기획해줘|구성해줘|뽑아줘|해주세요|해줘/g, "").trim() || "AI 맞춤 서비스";

  return {
    projectName: shortTitle,
    screens: [
      {
        key: "home",
        pageName: `1. ${shortTitle} 홈`,
        title: `${shortTitle} 작업 현황`,
        subtitle: `주요 일정과 진행 항목을 한 화면에서 정리하고 관리합니다.`,
        searchPlaceholder: `${shortTitle} 항목 또는 태그 검색...`,
        filterLabel: "진행 중만",
        primaryCtaLabel: "+ 새로 만들기",
        kpis: [
          { label: "진행 중인 작업", value: "24건", delta: "+4 이번 주" },
          { label: "주간 완료율", value: "84%", delta: "+6% 지난주 대비" },
          { label: "우선 확인 필요", value: "3건", delta: "오늘 마감" }
        ],
        items: [
          { title: `${shortTitle} 1차 초안 · 담당: 김민준 · 오늘 17:00 마감`, badge: "진행 중", rowActionLabel: "상세" },
          { title: `${shortTitle} 검수 요청 · 담당: 박서연 · 리뷰 대기`, badge: "검토 대기", rowActionLabel: "관리" },
          { title: `${shortTitle} 정산·배포 체크 · 12개 항목 통과`, badge: "정상", rowActionLabel: "내역" },
          { title: `${shortTitle} 주간 마감 보고 · 목요일 오전 회의`, badge: "완료", rowActionLabel: "열기" }
        ],
        emptyMessage: "아직 등록된 데이터가 없습니다. '+ 새로 만들기'로 첫 항목을 추가하세요.",
        loadingMessage: "최신 워크스페이스 데이터를 불러오는 중...",
        errorMessage: "데이터 동기화 중 일시적인 오류가 발생했습니다."
      },
      {
        key: "detail",
        pageName: "2. 탐색 & 카드 허브",
        title: `${shortTitle} 스마트 허브`,
        subtitle: "주요 항목을 카드 그리드로 비교하고 진행률과 상태를 즉시 전환합니다.",
        searchPlaceholder: "활동 로그 또는 코멘트 검색...",
        filterLabel: "추천 항목",
        primaryCtaLabel: "상태 업데이트",
        kpis: [
          { label: "팀 리뷰 속도", value: "1.4시간", delta: "평균 -32% 단축" },
          { label: "누적 피드백", value: "18건", delta: "실시간 반영" }
        ],
        items: [
          { title: "요구사항 정의서 초안 · 핵심 사용자 플로우 검증 완료", badge: "완료", rowActionLabel: "확인" },
          { title: "인터랙션 QA 점검 · 반응형 & 4대 상태 무결성 통과", badge: "진행 중", rowActionLabel: "점검" },
          { title: "사용자 피드백 v2 반영 · 온보딩 이탈률 24% 개선", badge: "검토 중", rowActionLabel: "리포트" },
          { title: "접근성 명도 대비 4.5:1 검증 · 다크/라이트 동시 지원", badge: "통과", rowActionLabel: "열기" }
        ],
        emptyMessage: "표시할 상세 활동 내역이 없습니다.",
        loadingMessage: "상세 히스토리를 조회하는 중...",
        errorMessage: "상세 정보를 불러오지 못했습니다."
      },
      {
        key: "settings",
        pageName: "3. 설정 & 자동화",
        title: `${shortTitle} 자동화 규칙`,
        subtitle: "알림, 권한, AI 자동화 트리거를 목표 달성률과 함께 정밀하게 제어합니다.",
        searchPlaceholder: "설정 규칙 검색...",
        filterLabel: "활성만",
        primaryCtaLabel: "규칙 저장",
        kpis: [
          { label: "활성 자동화", value: "5 / 6", delta: "83% 가동 중" },
          { label: "보안 & 감사", value: "안전", delta: "방금 점검 완료" }
        ],
        items: [
          { title: "신규 항목 등록 시 즉시 AI 요약 및 담당자 자동 배정", badge: "활성", rowActionLabel: "편집" },
          { title: "매주 월요일 오전 09:00 주간 인사이트 자동 발송", badge: "스케줄", rowActionLabel: "수정" },
          { title: "역할 기반 접근 제어(RBAC) 및 변경 감사 로그 보관", badge: "보안", rowActionLabel: "권한" },
          { title: "외부 웹훅 연동 및 90일 주기 API 키 자동 로테이션", badge: "연동됨", rowActionLabel: "키 확인" }
        ],
        emptyMessage: "설정된 자동화 규칙이 없습니다.",
        loadingMessage: "시스템 설정 상태를 불러오는 중...",
        errorMessage: "설정 저장소 연결에 실패했습니다."
      }
    ],
    modal: {
      title: `새 ${shortTitle} 항목 생성`,
      description: "제목이나 핵심 내용을 입력하면 목록에 즉시 반영됩니다.",
      inputPlaceholder: "항목 이름을 입력하세요...",
      submitLabel: "생성 완료"
    }
  };
}

function splitItemTitleAndMeta(raw: string): { title: string; subtext: string } {
  const parts = raw
    .split(/\s*[·—-]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return {
      title: parts[0],
      subtext: parts.slice(1).join(" · ")
    };
  }
  return {
    title: raw.trim(),
    subtext: "실시간 상태 동기화"
  };
}

function pickToneForBadge(badge: string): VisualAccentTone {
  const s = badge.toLowerCase();
  if (/완료|정상|통과|양호|가능|안정|활성|안전|예약/.test(s)) return "emerald";
  if (/전공필수|추천|인기|중요|핵심/.test(s)) return "brand";
  return "neutral";
}

function pickIconForItem(idx: number, key: string): string {
  if (/matching|budget|detail/.test(key)) {
    return ["users", "pie", "sparkles", "target"][idx % 4];
  }
  if (/grades|transfer|settings/.test(key)) {
    return ["award", "shield", "zap", "settings"][idx % 4];
  }
  return ["calendar", "layers", "activity", "check"][idx % 4];
}

function buildDomainBars(screenIdx: number, screenKey: string): VisualBarPoint[] {
  if (/matching|budget|detail/.test(screenKey) || screenIdx === 1) {
    return [
      { label: "식비/생활", value: 64 },
      { label: "핵심", value: 92, highlight: true },
      { label: "스터디", value: 78 },
      { label: "협업", value: 85, highlight: true },
      { label: "기타", value: 42 }
    ];
  }
  if (/grades|transfer|settings/.test(screenKey) || screenIdx === 2) {
    return [
      { label: "1학년", value: 58 },
      { label: "2학년", value: 72 },
      { label: "3학년", value: 86 },
      { label: "현재", value: 95, highlight: true },
      { label: "목표", value: 100 }
    ];
  }
  return [
    { label: "월", value: 68 },
    { label: "화", value: 94, highlight: true },
    { label: "수", value: 76 },
    { label: "목", value: 88, highlight: true },
    { label: "금", value: 52 }
  ];
}

function expandItemsToFour(sc: WireframeScreenSpec): WireframeScreenSpec["items"] {
  const base = [...sc.items];
  const extras = [
    { title: `${sc.title} · 진행 상태 자동 점검 · 방금 업데이트`, badge: "실시간", rowActionLabel: "확인" },
    { title: `${sc.title} · 팀 공유 아카이브 · 동기화 완료`, badge: "동기화", rowActionLabel: "열기" }
  ];
  let i = 0;
  while (base.length < 4) {
    base.push(extras[i % extras.length]);
    i++;
  }
  return base.slice(0, 4);
}

function makeTextNode(
  id: string,
  parentId: string,
  textContent: string,
  styleTokens: FigmaNode["styleTokens"],
  options?: {
    widthMode?: "FIXED" | "FILL" | "HUG";
    visual?: FigmaNode["visual"];
  }
): FigmaNode {
  return {
    id,
    name: id,
    type: "TEXT",
    parentId,
    childrenIds: [],
    locked: false,
    visible: true,
    position: { x: 0, y: 0 },
    size: { width: 0, height: 0, widthMode: options?.widthMode ?? "HUG", heightMode: "HUG" },
    autoLayout: {
      enabled: true,
      direction: "HORIZONTAL",
      gapToken: "space.none",
      paddingXToken: "space.none",
      paddingYToken: "space.none",
      alignMain: "START",
      alignCross: "CENTER"
    },
    styleTokens,
    visual: options?.visual,
    textContent
  };
}

function makeWrapperFrame(
  id: string,
  parentId: string,
  childrenIds: string[],
  direction: "HORIZONTAL" | "VERTICAL",
  options?: {
    widthMode?: "FIXED" | "FILL" | "HUG";
    heightMode?: "FIXED" | "FILL" | "HUG";
    gapToken?: string;
    alignMain?: FigmaNode["autoLayout"]["alignMain"];
    alignCross?: FigmaNode["autoLayout"]["alignCross"];
    motion?: FigmaNode["motion"];
  }
): FigmaNode {
  return {
    id,
    name: id,
    type: "FRAME",
    parentId,
    childrenIds,
    locked: false,
    visible: true,
    position: { x: 0, y: 0 },
    size: {
      width: 0,
      height: 0,
      widthMode: options?.widthMode ?? "FILL",
      heightMode: options?.heightMode ?? "HUG"
    },
    autoLayout: {
      enabled: true,
      direction,
      gapToken: options?.gapToken ?? "space.gap.sm",
      paddingXToken: "space.none",
      paddingYToken: "space.none",
      alignMain: options?.alignMain ?? "START",
      alignCross: options?.alignCross ?? "STRETCH"
    },
    // radius.none + no strokeToken => transparent layout wrapper
    styleTokens: {
      fillToken: "color.bg.canvas",
      radiusToken: "radius.none"
    },
    motion: options?.motion
  };
}

export function buildWireframeDocFromBlueprint(
  blueprint: WireframeBlueprint,
  existingDoc?: FigmaDocument
): FigmaDocument {
  const themeModes =
    existingDoc?.themeModes && existingDoc.themeModes.length > 0
      ? existingDoc.themeModes
      : createSeedThemeModes();
  const activeModeId = existingDoc?.activeThemeModeId || themeModes[0].modeId;
  const now = new Date().toISOString();

  const screens = blueprint.screens.slice(0, 3);
  while (screens.length < 2) {
    const fb = synthesizeBlueprintFromPlan(blueprint.projectName);
    screens.push(fb.screens[screens.length]);
  }

  const nodes: Record<string, FigmaNode> = {};
  const pages: FigmaPage[] = [];

  const screenIds = screens.map((_, idx) => `Artboard_Screen_${idx + 1}`);
  const pageIds = screens.map(
    (s, idx) => `page-${idx + 1}-${s.key.replace(/[^a-zA-Z0-9_-]/g, "")}`
  );
  const modalId = "Modal_Quick_Create";
  const shortBrand = blueprint.projectName.split("·")[0].trim();
  const brandInitials = shortBrand.slice(0, 2).toUpperCase();

  screens.forEach((sc, idx) => {
    const artId = screenIds[idx];
    const pageId = pageIds[idx];
    const items4 = expandItemsToFour(sc);
    const listId = `${artId}_DataList`;

    const screenModalId = idx === 0 ? modalId : `Modal_Screen_${idx + 1}_Dialog`;
    const screenModalSpec: WireframeModalSpec =
      sc.modal ??
      (idx === 0
        ? blueprint.modal
        : {
            title: `${sc.pageName.replace(/^\d+\.\s*/, "")} · 빠른 설정`,
            description: `'${sc.title}' 화면의 작업 또는 규칙을 입력해 바로 반영합니다.`,
            inputPlaceholder: sc.searchPlaceholder.replace(/검색\.\.\.$/, "항목 입력..."),
            submitLabel: sc.primaryCtaLabel.replace(/^\+\s*/, "")
          });

    // ------------------------------------------------------------------
    // 1. Sidebar Navigation (236px, Brand Monogram + Icon Nav + Quota Meter)
    // ------------------------------------------------------------------
    const sidebarId = `${artId}_Sidebar`;
    const sideTopId = `${artId}_SideTop`;
    const sideBrandId = `${artId}_SideBrand`;
    const navChildren: string[] = [sideBrandId];

    screens.forEach((targetSc, navIdx) => {
      const btnId = `${artId}_Nav_${navIdx + 1}`;
      const isCurrent = navIdx === idx;
      const navIcons = ["home", "compass", "settings"];
      navChildren.push(btnId);
      nodes[btnId] = {
        id: btnId,
        name: btnId,
        type: "BUTTON",
        parentId: sideTopId,
        childrenIds: [],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 38, widthMode: "FILL", heightMode: "FIXED" },
        autoLayout: {
          enabled: true,
          direction: "HORIZONTAL",
          gapToken: "space.gap.sm",
          paddingXToken: "space.padding.buttonX",
          paddingYToken: "space.padding.buttonY",
          alignMain: "SPACE_BETWEEN",
          alignCross: "CENTER"
        },
        styleTokens: {
          fillToken: "color.bg.surface",
          radiusToken: "radius.button",
          textColorToken: isCurrent ? "color.text.primary" : "color.text.secondary",
          fontSizeToken: "font.size.body",
          fontWeight: isCurrent ? 600 : 500
        },
        visual: {
          variant: isCurrent ? "nav_active" : "nav_item",
          iconName: navIcons[navIdx % navIcons.length],
          accentTone: "neutral"
        },
        textContent: targetSc.pageName.replace(/^\d+\.\s*/, ""),
        actionBinding: isCurrent
          ? {
              actionId: `act-${btnId}`,
              trigger: "onClick",
              behavior: "SWITCH_TAB",
              targetNodeId: listId,
              feedbackText: `현재 '${targetSc.pageName.replace(/^\d+\.\s*/, "")}' 화면을 보고 있어요.`
            }
          : {
              actionId: `act-${btnId}`,
              trigger: "onClick",
              behavior: "NAVIGATE_PAGE",
              targetNodeId: screenIds[navIdx],
              targetPageId: pageIds[navIdx],
              transitionPreset: navIdx > idx ? "SMART_ANIMATE" : "SLIDE_OVER",
              feedbackText: `${targetSc.pageName} 화면으로 이동했어요.`
            }
      };
    });

    const sideFooterId = `${artId}_SideFooter`;
    const sideFooterTextId = `${artId}_SideFooterInfo`;

    nodes[sidebarId] = {
      id: sidebarId,
      name: sidebarId,
      type: "FRAME",
      parentId: artId,
      childrenIds: [sideTopId, sideFooterId],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 252, height: 0, widthMode: "FIXED", heightMode: "FILL" },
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
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      }
    };

    nodes[sideTopId] = makeWrapperFrame(sideTopId, sidebarId, navChildren, "VERTICAL", {
      gapToken: "space.gap.sm"
    });

    nodes[sideBrandId] = makeTextNode(
      sideBrandId,
      sideTopId,
      shortBrand,
      {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 700
      },
      {
        widthMode: "FILL",
        visual: {
          variant: "logo",
          avatarText: brandInitials,
          subtext: "Workspace",
          accentTone: "neutral"
        }
      }
    );

    nodes[sideFooterId] = {
      id: sideFooterId,
      name: sideFooterId,
      type: "FRAME",
      parentId: sidebarId,
      childrenIds: [sideFooterTextId],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button"
      }
    };

    nodes[sideFooterTextId] = makeTextNode(
      sideFooterTextId,
      sideFooterId,
      `${shortBrand} · ${screens.length}개 화면`,
      {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      {
        widthMode: "FILL",
        visual: {
          subtext: "최종 저장됨 · 방금 전",
          accentTone: "neutral"
        }
      }
    );

    // ------------------------------------------------------------------
    // 2. Clean Editorial Top Header (No bulky outer box wrapper!)
    // ------------------------------------------------------------------
    const mainColId = `${artId}_Main`;
    const headerId = `${artId}_Header`;
    const titleGroupId = `${artId}_TitleGroup`;
    const titleId = `${artId}_Title`;
    const ctaBtnId = `${artId}_PrimaryBtn`;

    nodes[headerId] = makeWrapperFrame(headerId, mainColId, [titleGroupId, ctaBtnId], "HORIZONTAL", {
      gapToken: "space.gap.md",
      alignMain: "SPACE_BETWEEN",
      alignCross: "CENTER"
    });

    nodes[titleGroupId] = makeWrapperFrame(titleGroupId, headerId, [titleId], "VERTICAL", {
      gapToken: "space.gap.sm"
    });

    nodes[titleId] = makeTextNode(
      titleId,
      titleGroupId,
      sc.title,
      {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      },
      {
        widthMode: "FILL",
        visual: {
          subtext: sc.subtitle,
          accentTone: "neutral"
        }
      }
    );

    nodes[ctaBtnId] = {
      id: ctaBtnId,
      name: ctaBtnId,
      type: "BUTTON",
      parentId: headerId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 148, height: 40, widthMode: "HUG", heightMode: "FIXED" },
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
      visual: {
        iconName: "plus",
        accentTone: "brand"
      },
      textContent: sc.primaryCtaLabel,
      actionBinding: {
        actionId: `act-${ctaBtnId}`,
        trigger: "onClick",
        behavior: "OPEN_MODAL",
        targetNodeId: screenModalId,
        transitionPreset: "MODAL_POP",
        feedbackText: `${screenModalSpec.title} 다이얼로그를 열었어요.`
      }
    };

    // ------------------------------------------------------------------
    // 3. Quiet Structured KPI Strip (Tabular numerals + Progress only when % exists)
    // ------------------------------------------------------------------
    const kpiRowId = `${artId}_KPI_Row`;
    const kpis = sc.kpis.slice(0, idx === 0 ? 3 : 2);
    const kpiCardIds: string[] = [];

    kpis.forEach((k, kIdx) => {
      const cardId = `${artId}_KPI_${kIdx + 1}`;
      const topRowId = `${cardId}_Top`;
      const labelId = `${cardId}_Label`;
      const badgeId = `${cardId}_Delta`;
      const valId = `${cardId}_Val`;
      const pctMatch = `${k.value} ${k.delta}`.match(/(\d{1,3})%/);
      const parsedPct = pctMatch ? Number(pctMatch[1]) : undefined;
      kpiCardIds.push(cardId);

      nodes[cardId] = {
        id: cardId,
        name: cardId,
        type: "FRAME",
        parentId: kpiRowId,
        childrenIds: [topRowId, valId],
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
        visual:
          typeof parsedPct === "number" && parsedPct > 0 && parsedPct <= 100
            ? { variant: "metric", progressPct: parsedPct, accentTone: "brand" }
            : { variant: "metric", accentTone: "neutral" }
      };

      nodes[topRowId] = makeWrapperFrame(topRowId, cardId, [labelId, badgeId], "HORIZONTAL", {
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      });

      nodes[labelId] = makeTextNode(
        labelId,
        topRowId,
        k.label,
        {
          textColorToken: "color.text.secondary",
          fontSizeToken: "font.size.caption",
          fontWeight: 500
        }
      );

      nodes[badgeId] = {
        id: badgeId,
        name: badgeId,
        type: "BADGE",
        parentId: topRowId,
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
          fillToken: "color.bg.canvas",
          strokeToken: "color.border",
          radiusToken: "radius.badge",
          textColorToken: "color.text.secondary",
          fontSizeToken: "font.size.caption",
          fontWeight: 500
        },
        visual: {
          accentTone: "neutral"
        },
        textContent: k.delta
      };

      nodes[valId] = makeTextNode(valId, cardId, k.value, {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.title",
        fontWeight: 700
      });
    });

    nodes[kpiRowId] = makeWrapperFrame(kpiRowId, mainColId, kpiCardIds, "HORIZONTAL", {
      gapToken: "space.gap.md",
      alignCross: "STRETCH",
      motion: {
        preset: "STAGGER_CHILDREN",
        trigger: "ON_PAGE_ENTER",
        durationMs: 280,
        staggerMs: 85,
        distancePx: 14
      }
    });

    // ------------------------------------------------------------------
    // 4. Search + Filter Toolbar (with Cmd+K Shortcut Hint!)
    // ------------------------------------------------------------------
    const toolbarId = `${artId}_Toolbar`;
    const searchId = `${artId}_Search`;
    const filterBtnId = `${artId}_FilterBtn`;

    nodes[toolbarId] = makeWrapperFrame(toolbarId, mainColId, [searchId, filterBtnId], "HORIZONTAL", {
      gapToken: "space.gap.sm",
      alignMain: "SPACE_BETWEEN",
      alignCross: "CENTER"
    });

    nodes[searchId] = {
      id: searchId,
      name: searchId,
      type: "INPUT",
      parentId: toolbarId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 320, height: 40, widthMode: "FILL", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body"
      },
      visual: {
        iconName: "search",
        shortcutHint: "⌘K"
      },
      placeholder: sc.searchPlaceholder,
      actionBinding: {
        actionId: `act-${searchId}`,
        trigger: "onChange",
        behavior: "FILTER_DATA",
        targetNodeId: listId,
        feedbackText: "목록을 실시간 검색 필터링했어요."
      }
    };

    nodes[filterBtnId] = {
      id: filterBtnId,
      name: filterBtnId,
      type: "BUTTON",
      parentId: toolbarId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 128, height: 40, widthMode: "HUG", heightMode: "FIXED" },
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
      visual: {
        iconName: "filter"
      },
      textContent: sc.filterLabel,
      actionBinding: {
        actionId: `act-${filterBtnId}`,
        trigger: "onClick",
        behavior: "FILTER_DATA",
        targetNodeId: listId,
        feedbackText: `'${sc.filterLabel}' 필터를 적용했어요.`
      }
    };

    // ------------------------------------------------------------------
    // 5. Screen-Specific Body Layout (List vs 2x2 Bento Grid + Analytics Chart)
    // ------------------------------------------------------------------
    const bodySplitId = `${artId}_BodySplit`;
    const listHeaderId = `${artId}_ListHeader`;
    const listTitleId = `${artId}_ListTitle`;
    const listCountBadgeId = `${artId}_ListCount`;

    const isBentoGridScreen = idx === 1;
    const listChildren: string[] = [listHeaderId];

    nodes[listHeaderId] = makeWrapperFrame(listHeaderId, listId, [listTitleId, listCountBadgeId], "HORIZONTAL", {
      alignMain: "SPACE_BETWEEN",
      alignCross: "CENTER"
    });

    nodes[listTitleId] = makeTextNode(
      listTitleId,
      listHeaderId,
      isBentoGridScreen ? `${sc.pageName.replace(/^\d+\.\s*/, "")} 카드 허브` : `${sc.pageName.replace(/^\d+\.\s*/, "")} 보드`,
      {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 600
      },
      {
        visual: {
          iconName: isBentoGridScreen ? "layers" : "kanban",
          accentTone: "brand"
        }
      }
    );

    nodes[listCountBadgeId] = {
      id: listCountBadgeId,
      name: listCountBadgeId,
      type: "BADGE",
      parentId: listHeaderId,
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
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.badge",
        textColorToken: "color.brand.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      visual: {
        iconName: "dot",
        accentTone: "emerald"
      },
      textContent: `${items4.length}개 활성`
    };

    if (isBentoGridScreen) {
      // 2×2 Rich Bento Card Grid for Screen 2!
      const gridRows = [
        [items4[0], items4[1]],
        [items4[2], items4[3]]
      ];
      gridRows.forEach((pair, gIdx) => {
        const pairRowId = `${artId}_GridRow_${gIdx + 1}`;
        const pairChildren: string[] = [];
        listChildren.push(pairRowId);

        pair.forEach((item, colIdx) => {
          const itemIdx = gIdx * 2 + colIdx;
          const cardId = `${artId}_Row_${itemIdx + 1}`;
          const parsed = splitItemTitleAndMeta(item.title);
          const tone = pickToneForBadge(item.badge);
          const cardTopId = `${cardId}_Top`;
          const cardBadgeId = `${cardId}_Badge`;
          const cardTitleId = `${cardId}_Title`;
          const cardBtnId = `${cardId}_Btn`;
          pairChildren.push(cardId);

          nodes[cardId] = {
            id: cardId,
            name: cardId,
            type: "FRAME",
            parentId: pairRowId,
            childrenIds: [cardTopId, cardTitleId, cardBtnId],
            locked: false,
            visible: true,
            position: { x: 0, y: 0 },
            size: { width: 0, height: 0, widthMode: "FILL", heightMode: "FILL" },
            autoLayout: {
              enabled: true,
              direction: "VERTICAL",
              gapToken: "space.gap.sm",
              paddingXToken: "space.padding.buttonX",
              paddingYToken: "space.padding.buttonY",
              alignMain: "SPACE_BETWEEN",
              alignCross: "STRETCH"
            },
            styleTokens: {
              fillToken: "color.bg.canvas",
              strokeToken: "color.border",
              radiusToken: "radius.button"
            },
            visual: {
              progressPct: 65 + itemIdx * 9,
              accentTone: tone
            }
          };

          nodes[cardTopId] = makeWrapperFrame(cardTopId, cardId, [cardBadgeId], "HORIZONTAL", {
            alignMain: "SPACE_BETWEEN",
            alignCross: "CENTER"
          });

          nodes[cardBadgeId] = {
            id: cardBadgeId,
            name: cardBadgeId,
            type: "BADGE",
            parentId: cardTopId,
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
            visual: { iconName: "dot", accentTone: tone },
            textContent: item.badge
          };

          nodes[cardTitleId] = makeTextNode(
            cardTitleId,
            cardId,
            parsed.title,
            {
              textColorToken: "color.text.primary",
              fontSizeToken: "font.size.body",
              fontWeight: 600
            },
            {
              widthMode: "FILL",
              visual: {
                iconName: pickIconForItem(itemIdx, sc.key),
                subtext: parsed.subtext,
                accentTone: tone
              }
            }
          );

          nodes[cardBtnId] = {
            id: cardBtnId,
            name: cardBtnId,
            type: "BUTTON",
            parentId: cardId,
            childrenIds: [],
            locked: false,
            visible: true,
            position: { x: 0, y: 0 },
            size: { width: 0, height: 34, widthMode: "FILL", heightMode: "FIXED" },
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
              fontSizeToken: "font.size.caption",
              fontWeight: 600
            },
            textContent: item.rowActionLabel,
            actionBinding: {
              actionId: `act-${cardBtnId}`,
              trigger: "onClick",
              behavior: "MUTATE_ITEM",
              targetNodeId: listId,
              feedbackText: `'${parsed.title}' 항목을 실행했어요.`
            }
          };
        });

        nodes[pairRowId] = makeWrapperFrame(pairRowId, listId, pairChildren, "HORIZONTAL", {
          heightMode: "FILL",
          gapToken: "space.gap.sm",
          alignCross: "STRETCH"
        });
      });
    } else {
      // Structured 2-line Rich Rows with Icon Tile, Subtext, Status Badge & Action Button
      items4.forEach((item, rIdx) => {
        const rowId = `${artId}_Row_${rIdx + 1}`;
        const rowTitleId = `${rowId}_Title`;
        const rowBadgeId = `${rowId}_Badge`;
        const rowBtnId = `${rowId}_Btn`;
        const parsed = splitItemTitleAndMeta(item.title);
        const tone = pickToneForBadge(item.badge);
        listChildren.push(rowId);

        nodes[rowId] = {
          id: rowId,
          name: rowId,
          type: "FRAME",
          parentId: listId,
          childrenIds: [rowTitleId, rowBadgeId, rowBtnId],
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
        };

        nodes[rowTitleId] = makeTextNode(
          rowTitleId,
          rowId,
          parsed.title,
          {
            textColorToken: "color.text.primary",
            fontSizeToken: "font.size.body",
            fontWeight: 600
          },
          {
            widthMode: "FILL",
            visual: {
              iconName: pickIconForItem(rIdx, sc.key),
              subtext: parsed.subtext,
              accentTone: tone
            }
          }
        );

        nodes[rowBadgeId] = {
          id: rowBadgeId,
          name: rowBadgeId,
          type: "BADGE",
          parentId: rowId,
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
          visual: {
            iconName: "dot",
            accentTone: tone
          },
          textContent: item.badge
        };

        nodes[rowBtnId] = {
          id: rowBtnId,
          name: rowBtnId,
          type: "BUTTON",
          parentId: rowId,
          childrenIds: [],
          locked: false,
          visible: true,
          position: { x: 0, y: 0 },
          size: { width: 96, height: 34, widthMode: "HUG", heightMode: "FIXED" },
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
            fontSizeToken: "font.size.caption",
            fontWeight: 600
          },
          textContent: item.rowActionLabel,
          actionBinding: {
            actionId: `act-${rowBtnId}`,
            trigger: "onClick",
            behavior: "MUTATE_ITEM",
            targetNodeId: listId,
            feedbackText: `'${parsed.title}' 항목을 업데이트했어요.`
          }
        };
      });
    }

    nodes[listId] = {
      id: listId,
      name: listId,
      type: "FRAME",
      parentId: bodySplitId,
      childrenIds: listChildren,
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
        empty: { visible: true, textOverride: sc.emptyMessage },
        loading: { visible: true, textOverride: sc.loadingMessage },
        error: { visible: true, textOverride: sc.errorMessage }
      }
    };

    // ------------------------------------------------------------------
    // 6. Right Analytics & Bar Chart Panel (Unique Visual Data, No KPI Clones!)
    // ------------------------------------------------------------------
    const insightId = `${artId}_SideInsight`;
    const insightTopId = `${artId}_InsightTop`;
    const insightHeadingId = `${artId}_InsightHeading`;
    const chartCardId = `${artId}_ChartCard`;
    const chartTitleId = `${artId}_ChartTitle`;
    const goalCardId = `${artId}_GoalCard`;
    const goalTitleId = `${artId}_GoalTitle`;
    const insightBtnId = `${artId}_InsightBtn`;

    nodes[insightId] = {
      id: insightId,
      name: insightId,
      type: "FRAME",
      parentId: bodySplitId,
      childrenIds: [insightTopId, insightBtnId],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 300, height: 0, widthMode: "FIXED", heightMode: "FILL" },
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
        fillToken: "color.bg.surface",
        strokeToken: "color.border",
        radiusToken: "radius.card"
      }
    };

    nodes[insightTopId] = makeWrapperFrame(
      insightTopId,
      insightId,
      [insightHeadingId, chartCardId, goalCardId],
      "VERTICAL",
      { gapToken: "space.gap.sm" }
    );

    nodes[insightHeadingId] = makeTextNode(
      insightHeadingId,
      insightTopId,
      idx === 0 ? "요일별 일정 비중" : idx === 1 ? "매칭 분포" : "달성 추이",
      {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 600
      }
    );

    nodes[chartCardId] = {
      id: chartCardId,
      name: chartCardId,
      type: "FRAME",
      parentId: insightTopId,
      childrenIds: [chartTitleId],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button"
      },
      visual: {
        variant: "chart",
        bars: buildDomainBars(idx, sc.key),
        accentTone: "brand"
      }
    };

    nodes[chartTitleId] = makeTextNode(
      chartTitleId,
      chartCardId,
      idx === 0 ? "화 · 목 집중 구간" : idx === 1 ? "오후 시간대 매칭 92%" : "목표 도달 예측",
      {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      {
        widthMode: "FILL",
        visual: {
          subtext: "최근 4주 기록 기준",
          metricRight: "+14%",
          accentTone: "neutral"
        }
      }
    );

    nodes[goalCardId] = {
      id: goalCardId,
      name: goalCardId,
      type: "FRAME",
      parentId: insightTopId,
      childrenIds: [goalTitleId],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
      autoLayout: {
        enabled: true,
        direction: "VERTICAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "START",
        alignCross: "STRETCH"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button"
      },
      visual: {
        progressPct: 84,
        accentTone: "brand"
      }
    };

    nodes[goalTitleId] = makeTextNode(
      goalTitleId,
      goalCardId,
      "이번 주 진척도",
      {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body",
        fontWeight: 600
      },
      {
        widthMode: "FILL",
        visual: {
          subtext: "계획한 주요 항목 84% 반영됨",
          metricRight: "84%",
          accentTone: "neutral"
        }
      }
    );

    nodes[insightBtnId] = {
      id: insightBtnId,
      name: insightBtnId,
      type: "BUTTON",
      parentId: insightId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 38, widthMode: "FILL", heightMode: "FIXED" },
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
      textContent: "요약 새로고침",
      actionBinding: {
        actionId: `act-${insightBtnId}`,
        trigger: "onClick",
        behavior: "MUTATE_ITEM",
        targetNodeId: listId,
        feedbackText: `'${sc.pageName}' 요약 인사이트를 최신 상태로 갱신했어요.`
      }
    };

    nodes[bodySplitId] = makeWrapperFrame(bodySplitId, mainColId, [listId, insightId], "HORIZONTAL", {
      heightMode: "FILL",
      gapToken: "space.gap.md",
      alignCross: "STRETCH"
    });

    nodes[mainColId] = makeWrapperFrame(
      mainColId,
      artId,
      [headerId, kpiRowId, toolbarId, bodySplitId],
      "VERTICAL",
      {
        heightMode: "FILL",
        gapToken: "space.gap.md",
        alignCross: "STRETCH"
      }
    );

    nodes[artId] = {
      id: artId,
      name: artId,
      type: "FRAME",
      parentId: null,
      childrenIds: [sidebarId, mainColId],
      locked: false,
      visible: true,
      position: { x: 40 + idx * 1440, y: 40 },
      size: { width: 1280, height: 800, widthMode: "FIXED", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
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
    };

    // ------------------------------------------------------------------
    // 7. Screen-Dedicated Modal Dialog (R3 CLOSE_MODAL Escape Hatch)
    // ------------------------------------------------------------------
    const mTitleId = `${screenModalId}_Title`;
    const mInputId = `${screenModalId}_Input`;
    const mActionsId = `${screenModalId}_Actions`;
    const mCancelId = `${screenModalId}_CancelBtn`;
    const mConfirmId = `${screenModalId}_ConfirmBtn`;

    nodes[screenModalId] = {
      id: screenModalId,
      name: screenModalId,
      type: "MODAL",
      parentId: null,
      childrenIds: [mTitleId, mInputId, mActionsId],
      locked: false,
      visible: true,
      position: { x: 40, y: 960 },
      size: { width: 480, height: 240, widthMode: "FIXED", heightMode: "HUG" },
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
    };

    nodes[mTitleId] = makeTextNode(
      mTitleId,
      screenModalId,
      screenModalSpec.title,
      {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 700
      },
      {
        widthMode: "FILL",
        visual: {
          iconName: "sparkles",
          subtext: screenModalSpec.description,
          accentTone: "brand"
        }
      }
    );

    nodes[mInputId] = {
      id: mInputId,
      name: mInputId,
      type: "INPUT",
      parentId: screenModalId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 0, height: 42, widthMode: "FILL", heightMode: "FIXED" },
      autoLayout: {
        enabled: true,
        direction: "HORIZONTAL",
        gapToken: "space.gap.sm",
        paddingXToken: "space.padding.buttonX",
        paddingYToken: "space.padding.buttonY",
        alignMain: "SPACE_BETWEEN",
        alignCross: "CENTER"
      },
      styleTokens: {
        fillToken: "color.bg.canvas",
        strokeToken: "color.border",
        radiusToken: "radius.button",
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.body"
      },
      visual: {
        iconName: "plus",
        shortcutHint: "⏎"
      },
      placeholder: screenModalSpec.inputPlaceholder
    };

    nodes[mActionsId] = makeWrapperFrame(mActionsId, screenModalId, [mCancelId, mConfirmId], "HORIZONTAL", {
      gapToken: "space.gap.sm",
      alignMain: "END",
      alignCross: "CENTER"
    });

    nodes[mCancelId] = {
      id: mCancelId,
      name: mCancelId,
      type: "BUTTON",
      parentId: mActionsId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 88, height: 38, widthMode: "HUG", heightMode: "FIXED" },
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
        fontWeight: 500
      },
      textContent: "취소",
      actionBinding: {
        actionId: `act-${mCancelId}`,
        trigger: "onClick",
        behavior: "CLOSE_MODAL",
        targetNodeId: screenModalId,
        feedbackText: "다이얼로그를 닫았어요."
      }
    };

    nodes[mConfirmId] = {
      id: mConfirmId,
      name: mConfirmId,
      type: "BUTTON",
      parentId: mActionsId,
      childrenIds: [],
      locked: false,
      visible: true,
      position: { x: 0, y: 0 },
      size: { width: 120, height: 38, widthMode: "HUG", heightMode: "FIXED" },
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
      visual: {
        iconName: "check"
      },
      textContent: screenModalSpec.submitLabel,
      actionBinding: {
        actionId: `act-${mConfirmId}`,
        trigger: "onClick",
        behavior: "MUTATE_ITEM",
        targetNodeId: listId,
        feedbackText: `'${screenModalSpec.title}' 내용을 반영했어요.`
      }
    };

    pages.push({
      id: pageId,
      name: sc.pageName,
      rootNodeIds: [artId, screenModalId]
    });
  });

  const doc: FigmaDocument = {
    version: "1.1.0",
    projectName: blueprint.projectName,
    workspaceStage: "wireframe",
    chatHistory: existingDoc?.chatHistory ?? [],
    activePageId: pageIds[0],
    activeThemeModeId: activeModeId,
    previewState: "normal",
    themeModes,
    references: existingDoc?.references ?? [],
    pages,
    nodes,
    aiRequests: [],
    aiCursor: {
      active: true,
      agentName: "FrameGate AI",
      targetNodeId: screenIds[0],
      x: 180,
      y: 120,
      statusMessage: `${screens.length}개 풀스크린(1280×800) 시그니처 아키텍처 & 차트 레이아웃 설계 완료`,
      updatedAt: now
    }
  };

  const positions = computeGraphLayoutPositions(doc);
  for (const [id, pos] of Object.entries(positions)) {
    if (doc.nodes[id]) doc.nodes[id].position = pos;
  }

  return doc;
}

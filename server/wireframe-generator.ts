import {
  type FigmaDocument,
  type FigmaNode,
  type FigmaPage,
  type FlowchartLayoutKind,
  type FlowchartNodeSpec,
  type FlowchartSpec,
  type VisualAccentTone
} from "../shared/figma-schema.js";
import { computeGraphLayoutPositions } from "../shared/graph-layout.js";
import { createSeedThemeModes } from "../shared/seed-document.js";

export type ScreenLayoutKind =
  | "chat_onboarding"
  | "workspace_editor"
  | "gallery_compare"
  | "audit_checklist"
  | "mobile_relay"
  | "ledger_split";

export interface WireframeModalSpec {
  title: string;
  description: string;
  inputPlaceholder: string;
  submitLabel: string;
}

export interface WireframeSideRow {
  label: string;
  value: string;
  note?: string;
}

export interface WireframeScreenSpec {
  key: string;
  pageName: string;
  layoutKind?: ScreenLayoutKind;
  title: string;
  subtitle: string;
  searchPlaceholder: string;
  filterLabel: string;
  primaryCtaLabel: string;
  kpis: Array<{ label: string; value: string; delta: string }>;
  items: Array<{ title: string; badge: string; rowActionLabel: string }>;
  sidePanelTitle?: string;
  sidePanelActionLabel?: string;
  sidePanelRows?: WireframeSideRow[];
  emptyMessage: string;
  loadingMessage: string;
  errorMessage: string;
  modal?: WireframeModalSpec;
  nextScreenKey?: string;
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

  if (/피그마|씬\s*그래프|framegate|프레임게이트|디자인\s*스튜디오|무결점|tsx|오토\s*레이아웃|auto-layout/i.test(lower)) {
    return {
      projectName: "FrameGate Flow",
      screens: [
        {
          key: "kickoff",
          pageName: "1. AI 기획 채팅",
          layoutKind: "chat_onboarding",
          title: "기획 입력 · 에이전트 선택",
          subtitle: "서비스 아이디어를 입력하면 실행 에이전트를 선택해 멀티페이지 구조와 시안을 즉시 생성합니다.",
          searchPlaceholder: "만들고 싶은 앱 또는 웹서비스 기획을 입력하세요...",
          filterLabel: "에이전트: Pi DeepSeek",
          primaryCtaLabel: "+ 새 프로젝트 생성",
          kpis: [
            { label: "연결된 AI 엔진", value: "Pi · DeepSeek v4.1", delta: "실행 준비" },
            { label: "기본 출력 규격", value: "1280×800 FIXED", delta: "전 화면 고정" }
          ],
          items: [
            { title: "대학생 시간표 · 공강 매칭 및 학점 시뮬레이터 · 캠퍼스 앱 초안", badge: "추천 기획", rowActionLabel: "불러오기" },
            { title: "팀 법인 지출 정산 · 세금계산서 및 결재 워크스페이스 · B2B 핀테크", badge: "추천 기획", rowActionLabel: "불러오기" },
            { title: "배포 파이프라인 & 장애 SLA 관제 콘솔 · DevOps 운영 화면", badge: "추천 기획", rowActionLabel: "불러오기" },
            { title: "실시간 씬 그래프 기반 디자인 스튜디오 · 자기개선 메타 프롬프트", badge: "내 프로젝트", rowActionLabel: "실행" }
          ],
          sidePanelTitle: "3단계 설계 파이프라인",
          sidePanelActionLabel: "에이전트 변경",
          sidePanelRows: [
            { label: "1단계 · 기획 분석", value: "화면 목록 · 모달 분해", note: "4~7개 풀스크린 도출" },
            { label: "2단계 · 레퍼런스 추출", value: "OKLCH 색대비 4.5:1", note: "실제 사이트 토큰 바인딩" },
            { label: "3단계 · 무결점 검증", value: "8대 Lint · TSX 컴파일", note: "죽은 버튼 · 고립 화면 차단" }
          ],
          emptyMessage: "작성된 기획 히스토리가 없습니다. 아이디어를 입력해 시작하세요.",
          loadingMessage: "선택된 에이전트가 화면 아키텍처를 설계하는 중...",
          errorMessage: "에이전트 CLI 응답 지연으로 로컬 플래너로 전환했습니다.",
          modal: {
            title: "AI 에이전트 · 출력 규격 설정",
            description: "실행할 코딩 에이전트(Pi / Claude Code / Codex)와 기본 화면 해상도를 지정합니다.",
            inputPlaceholder: "모델명 또는 에이전트 ID (예: pi-deepseek)",
            submitLabel: "설정 저장"
          }
        },
        {
          key: "canvas",
          pageName: "2. 캔버스 · 씬 그래프",
          layoutKind: "workspace_editor",
          title: "무한 캔버스 · Auto-Layout 에디터",
          subtitle: "figma-doc.json 씬 그래프를 직접 편집하고 잠금 레이어 보호·모션·주변 정돈을 수행합니다.",
          searchPlaceholder: "노드 ID 또는 레이어 이름 검색 (예: Primary_CTA)...",
          filterLabel: "잠긴 레이어 포함",
          primaryCtaLabel: "+ 아트보드 · 블록 추가",
          kpis: [
            { label: "편집 중인 씬 노드", value: "68개", delta: "SSOT 실시간 동기화" },
            { label: "활성 뷰포트 규격", value: "Desktop 1280×800", delta: "Ctrl+휠 15~300%" }
          ],
          items: [
            { title: "[FRAME] Main_Workspace · VERTICAL · gap: space.gap.md · FILL×FILL", badge: "Auto-Layout", rowActionLabel: "속성" },
            { title: "[BUTTON] Primary_CTA_Deploy · OPEN_MODAL · SPRING_BOUNCE 160ms", badge: "액션 연결됨", rowActionLabel: "흐름 보기" },
            { title: "[FRAME] Sidebar_Nav · FIXED 248px · 사용자 잠금 보호 활성", badge: "잠김 🔒", rowActionLabel: "잠금 확인" },
            { title: "[MODAL] Quick_Create_Modal · ESC 닫기 · API POST /api/items", badge: "모달 탈출", rowActionLabel: "미리보기" }
          ],
          sidePanelTitle: "선택 노드 속성 · AI 수정",
          sidePanelActionLabel: "모션 프롬프트 적용",
          sidePanelRows: [
            { label: "크기 모드 (Size)", value: "FIXED 1280 × 800", note: "루트 화면 크기 잠금" },
            { label: "토큰 바인딩", value: "color.bg.surface / radius.card", note: "생 Hex 미사용" },
            { label: "동작 (Action)", value: "NAVIGATE_PAGE · SMART_ANIMATE", note: "흐름 따라가기 연결" }
          ],
          emptyMessage: "캔버스에 배치된 아트보드가 없습니다.",
          loadingMessage: "WebSocket 4821로 씬 그래프를 동기화하는 중...",
          errorMessage: "잠금 설정된 상위 노드는 수정할 수 없습니다.",
          modal: {
            title: "새 프레임 · 블록 삽입",
            description: "캔버스에 추가할 블록 유형과 연결할 백엔드 API 또는 화면 동작을 입력하세요.",
            inputPlaceholder: "예: 초대 메일 발송 버튼 POST /api/invite",
            submitLabel: "캔버스에 추가"
          }
        },
        {
          key: "references",
          pageName: "3. 시안 비교 · 토큰",
          layoutKind: "gallery_compare",
          title: "레퍼런스 시안 비교 & Variables",
          subtitle: "실제 서비스 URL에서 계측한 컬러·여백·곡률 토큰 세트를 클릭 한 번으로 전체 화면에 적용합니다.",
          searchPlaceholder: "추출할 레퍼런스 URL 또는 분위기 키워드 입력...",
          filterLabel: "WCAG 4.5:1 통과",
          primaryCtaLabel: "+ URL 토큰 추출",
          kpis: [
            { label: "확보된 테마 모드", value: "4종", delta: "0.1초 즉시 스왑" },
            { label: "최소 명도 대비비", value: "4.8 : 1", delta: "접근성 통과" }
          ],
          items: [
            { title: "Linear Precision Dark · #0B0D11 / #141820 · 패딩 20px · 곡률 10px", badge: "적용 중", rowActionLabel: "토큰 편집" },
            { title: "Stripe Editorial Light · #F6F9FC / #FFFFFF · 패딩 24px · 곡률 12px", badge: "라이트 시안", rowActionLabel: "즉시 적용" },
            { title: "Toss Friendly Soft · #F2F4F6 / #FFFFFF · 패딩 24px · 곡률 16px", badge: "소프트 톤", rowActionLabel: "즉시 적용" },
            { title: "Shadcn Minimal Monochrome · #FFFFFF / #FAFAFA · 패딩 20px · 곡률 8px", badge: "모노크롬", rowActionLabel: "즉시 적용" }
          ],
          sidePanelTitle: "활성 Variables 토큰",
          sidePanelActionLabel: "커스텀 토큰 저장",
          sidePanelRows: [
            { label: "color.bg.canvas / surface", value: "#0B0D11 / #141820", note: "OKLCH L=0.05 / 0.11" },
            { label: "space.padding.card / gap.md", value: "20px / 16px", note: "4px 그리드 스냅" },
            { label: "font.size.title / body", value: "24px / 14px", note: "단조 대비 보정 완료" }
          ],
          emptyMessage: "추출된 디자인 시안이 없습니다. URL을 입력해 추출하세요.",
          loadingMessage: "Playwright DOM 계측 및 OKLCH 색공간 양자화 실행 중...",
          errorMessage: "내부망 주소(SSRF) 또는 차단된 도메인은 추출할 수 없습니다.",
          modal: {
            title: "새 레퍼런스 URL 토큰 추출",
            description: "실제 서비스 URL을 입력하면 컬러·타이포·패딩·곡률을 계측해 새 테마 모드로 저장합니다.",
            inputPlaceholder: "https://vercel.com",
            submitLabel: "DOM 계측 실행"
          }
        },
        {
          key: "blocks",
          pageName: "4. 조립 블록 · API",
          layoutKind: "ledger_split",
          title: "디자인 블록 · 백엔드 API 바인딩",
          subtitle: "UI 블록을 배치한 뒤 자연어 설명으로 GET/POST 엔드포인트와 상태 전이를 즉시 연결합니다.",
          searchPlaceholder: "블록 이름 또는 API 엔드포인트 검색 (/api/...)...",
          filterLabel: "API 연결됨만",
          primaryCtaLabel: "+ API 액션 연결",
          kpis: [
            { label: "연결된 백엔드 액션", value: "6개", delta: "실테스트 가능" },
            { label: "4대 상태 커버리지", value: "100%", delta: "전 페이지 등록" }
          ],
          items: [
            { title: "POST /api/payouts · 지급 요청서 생성 · responseTarget: createdItems", badge: "POST 활성", rowActionLabel: "호출 테스트" },
            { title: "GET /api/deployments · 배포 목록 조회 · FILTER_DATA 검색 바인딩", badge: "GET 활성", rowActionLabel: "응답 보기" },
            { title: "PUT /api/nodes/motion · 컴포넌트별 모션 프리셋 및 duration 저장", badge: "PUT 활성", rowActionLabel: "수정" },
            { title: "DELETE /api/nodes/:id · 잠금 체인 검증 후 하위 노드 일괄 삭제", badge: "DELETE 보호", rowActionLabel: "권한" }
          ],
          sidePanelTitle: "블록 하이드레이션 요약",
          sidePanelActionLabel: "테스트 요청 실행",
          sidePanelRows: [
            { label: "허용 HTTP 메서드", value: "GET · POST · PUT · DELETE", note: "헤더 JSON 커스텀 지원" },
            { label: "목업 / 실서버 응답", value: "createdItems / toast 분기", note: "상태 프리뷰 연동" },
            { label: "가드레일 검증", value: "R1 죽은 버튼 · R7 대상 검증", note: "미연결 시 Export 차단" }
          ],
          emptyMessage: "연결된 API 액션이 없습니다. 블록에 엔드포인트를 지정하세요.",
          loadingMessage: "API 엔드포인트 테스트 응답을 기다리는 중...",
          errorMessage: "백엔드 응답 시간이 초과되었습니다.",
          modal: {
            title: "새 백엔드 API 액션 연결",
            description: "버튼 클릭 시 호출할 HTTP 메서드와 엔드포인트 경로를 지정합니다.",
            inputPlaceholder: "POST /api/deployments",
            submitLabel: "액션 바인딩 저장"
          }
        },
        {
          key: "export",
          pageName: "5. 8대 검증 · 내보내기",
          layoutKind: "audit_checklist",
          title: "Gatekeeper 8대 검증 & TSX 내보내기",
          subtitle: "죽은 버튼·하드코딩 색상·모달 탈출·화면 크기 이탈을 정적 검증한 뒤 단일 React TSX로 컴파일합니다.",
          searchPlaceholder: "검증 규칙 ID 또는 노드 이름으로 필터링 (R1~R8)...",
          filterLabel: "위반 항목만",
          primaryCtaLabel: "React TSX 내보내기",
          kpis: [
            { label: "Gatekeeper Lint", value: "8 / 8 PASS", delta: "Export 가능" },
            { label: "컴파일 출력 타깃", value: "React 19 + Tailwind", delta: "타입 에러 0건" }
          ],
          items: [
            { title: "R1~R2 · 죽은 BUTTON 0건 & styleTokens 생 Hex/px 하드코딩 차단", badge: "통과", rowActionLabel: "규칙 상세" },
            { title: "R3~R4 · 모든 MODAL CLOSE_MODAL 탈출구 & 화면당 Primary CTA 1개 제한", badge: "통과", rowActionLabel: "검증" },
            { title: "R5~R6 · 전 페이지 4대 상태 등록 & 루트 화면 FIXED×FIXED 규격 준수", badge: "통과", rowActionLabel: "확인" },
            { title: "R7~R8 · 고립 페이지 0건(양방향 NAVIGATE_PAGE) & 더미 텍스트 금지", badge: "통과", rowActionLabel: "TSX 보기" }
          ],
          sidePanelTitle: "결정론적 React TSX 미리보기",
          sidePanelActionLabel: "TSX 코드 복사",
          sidePanelRows: [
            { label: "생성된 컴포넌트", value: "export function App()", note: "useState 모달 · 필터 포함" },
            { label: "스타일 출력 형식", value: "Inline Token CSS / Tailwind", note: "원클릭 형식 전환" },
            { label: "ESC 모달 닫기", value: "window.keydown 자동 삽입", note: "접근성 기본 내장" }
          ],
          emptyMessage: "검증할 씬 노드가 없습니다.",
          loadingMessage: "8대 규칙 정적 분석 및 TSX 컴파일을 실행하는 중...",
          errorMessage: "Lint 위반이 남아 있어 React TSX 내보내기가 차단되었습니다.",
          modal: {
            title: "React TSX 단일 파일 Export",
            description: "인라인 스타일 또는 Tailwind CSS 모드 중 선택해 실행 가능한 TSX 코드를 출력합니다.",
            inputPlaceholder: "FrameGateExport.tsx",
            submitLabel: ".tsx 파일 저장"
          }
        },
        {
          key: "mobile",
          pageName: "6. 모바일 · 오라클 연동",
          layoutKind: "mobile_relay",
          title: "모바일 컴패니언 · 오라클 Google 릴레이",
          subtitle: "오라클 클라우드 중계 서버와 Google 계정을 연동해 외부 LTE/5G에서도 PC 스튜디오를 실시간 수정합니다.",
          searchPlaceholder: "릴레이 주소 또는 연결 기기 이름 검색...",
          filterLabel: "온라인 기기만",
          primaryCtaLabel: "+ Google 계정 연동",
          kpis: [
            { label: "오라클 중계 서버", value: "framegate.168-107-20-114.sslip.io", delta: "TLS 정상" },
            { label: "PC · 모바일 동기화", value: "WS 양방향 실시간", delta: "100ms 이내" }
          ],
          items: [
            { title: "PC 호스트 · FrameGate PC (ARC) · Google 계정 인증 완료", badge: "온라인", rowActionLabel: "상태 점검" },
            { title: "오라클 Caddy HTTPS 프록시 · wss://.../ws 토큰 검증 활성화", badge: "보안 401 가드", rowActionLabel: "헤더 보기" },
            { title: "Android 컴패니언 APK (v1.2.2) · 터치 팬·핀치줌 및 노드 편집 지원", badge: "배포됨", rowActionLabel: "APK 안내" },
            { title: "모바일 웹 뷰포트 (?mode=mobile) · QR 스캔 1초 즉시 접속", badge: "준비됨", rowActionLabel: "QR 열기" }
          ],
          sidePanelTitle: "Google 계정 · 기기 페어링 절차",
          sidePanelActionLabel: "릴레이 헬스 체크",
          sidePanelRows: [
            { label: "1. OAuth 장치 승인", value: "connect.168-107-20-114.sslip.io", note: "Google Sign-In 검증" },
            { label: "2. 릴레이 토큰 발급", value: "googleId 스코프 격리", note: "타 계정 접근 불가" },
            { label: "3. 로컬 Wi-Fi 폴백", value: "ws://<PC_LAN_IP>:4821", note: "오프라인 망 지원" }
          ],
          emptyMessage: "연동된 모바일 기기가 없습니다. QR 또는 Google 로그인으로 연결하세요.",
          loadingMessage: "오라클 릴레이 WebSocket 세션을 확인하는 중...",
          errorMessage: "인증 토큰이 만료되었습니다. Google 로그인을 다시 진행하세요.",
          modal: {
            title: "모바일 QR · Google OAuth 연동",
            description: "모바일 카메라로 QR을 스캔하거나 동일 Google 계정으로 로그인해 PC 캔버스에 접속하세요.",
            inputPlaceholder: "https://framegate.168-107-20-114.sslip.io",
            submitLabel: "연동 세션 시작"
          }
        }
      ],
      modal: {
        title: "새 프레임 · 블록 삽입",
        description: "캔버스에 추가할 요소와 연결할 동작을 입력하세요.",
        inputPlaceholder: "예: 초대 메일 발송 버튼",
        submitLabel: "추가하기"
      }
    };
  }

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

function splitItemTitleAndMeta(raw: string): { title: string; subtext?: string } {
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
    title: raw.trim()
  };
}

function pickToneForBadge(badge: string): VisualAccentTone {
  const s = badge.toLowerCase();
  if (/완료|정상|통과|양호|가능|안정|활성|안전|예약|온라인|적용|배포|준비/.test(s)) return "emerald";
  if (/전공필수|추천|인기|중요|핵심|내 프로젝트|모달/.test(s)) return "brand";
  if (/오류|차단|초과|대기|잠김/.test(s)) return "amber";
  return "neutral";
}

function pickIconForItem(idx: number, layoutKind: ScreenLayoutKind): string {
  if (layoutKind === "chat_onboarding") return ["sparkles", "layers", "compass", "zap"][idx % 4];
  if (layoutKind === "workspace_editor") return ["layers", "zap", "shield", "activity"][idx % 4];
  if (layoutKind === "gallery_compare") return ["sparkles", "book", "layers", "target"][idx % 4];
  if (layoutKind === "audit_checklist") return ["check", "shield", "activity", "book"][idx % 4];
  if (layoutKind === "mobile_relay") return ["send", "shield", "zap", "compass"][idx % 4];
  return ["layers", "activity", "check", "target"][idx % 4];
}

function deriveMonogram(shortBrand: string): string {
  const asciiWords = shortBrand.match(/[A-Za-z0-9]+/g);
  if (asciiWords && asciiWords.length >= 2) {
    return (asciiWords[0][0] + asciiWords[1][0]).toUpperCase();
  }
  if (asciiWords && asciiWords[0].length >= 2) {
    return asciiWords[0].slice(0, 2).toUpperCase();
  }
  return shortBrand.slice(0, 1) || "F";
}

function expandItemsToFour(sc: WireframeScreenSpec): WireframeScreenSpec["items"] {
  const base = [...sc.items].filter((it) => it && it.title.trim().length > 0);
  if (base.length >= 4) return base.slice(0, 5);
  const cleanTitle = sc.pageName.replace(/^\d+\.\s*/, "");
  const fallbacks = [
    { title: `${cleanTitle} 기본 항목 · 세부 정보 확인`, badge: "활성", rowActionLabel: "열기" },
    { title: `${cleanTitle} 보조 항목 · 상태 동기화됨`, badge: "정상", rowActionLabel: "확인" },
    { title: `${cleanTitle} 기록 내역 · 최신 반영`, badge: "기록", rowActionLabel: "보기" },
    { title: `${cleanTitle} 규칙 설정 · 구성 완료`, badge: "설정됨", rowActionLabel: "편집" }
  ];
  let i = 0;
  while (base.length < 4) {
    base.push(fallbacks[i % fallbacks.length]);
    i++;
  }
  return base;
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

  const screens = blueprint.screens.slice(0, 10);
  if (screens.length === 0) {
    const fb = synthesizeBlueprintFromPlan(blueprint.projectName);
    screens.push(...fb.screens);
  }

  const nodes: Record<string, FigmaNode> = {};
  const pages: FigmaPage[] = [];

  const screenIds = screens.map((_, idx) => `Artboard_Screen_${idx + 1}`);
  const pageIds = screens.map(
    (s, idx) => `page-${idx + 1}-${s.key.replace(/[^a-zA-Z0-9_-]/g, "")}`
  );
  const modalId = "Modal_Quick_Create";
  const shortBrand = blueprint.projectName.split("·")[0].trim();
  const brandInitials = deriveMonogram(shortBrand);

  screens.forEach((sc, idx) => {
    const artId = screenIds[idx];
    const pageId = pageIds[idx];
    const layoutKind: ScreenLayoutKind =
      sc.layoutKind ??
      (idx === 1
        ? "gallery_compare"
        : idx === 2
          ? "audit_checklist"
          : idx === 3
            ? "mobile_relay"
            : "ledger_split");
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
    // 1. Sidebar Navigation (248px, Compact for up to 7 pages)
    // ------------------------------------------------------------------
    const sidebarId = `${artId}_Sidebar`;
    const sideTopId = `${artId}_SideTop`;
    const sideBrandId = `${artId}_SideBrand`;
    const navChildren: string[] = [sideBrandId];
    const navBtnHeight = screens.length >= 5 ? 34 : 38;

    screens.forEach((targetSc, navIdx) => {
      const btnId = `${artId}_Nav_${navIdx + 1}`;
      const isCurrent = navIdx === idx;
      const navIcons = ["home", "layers", "sparkles", "zap", "check", "send", "settings"];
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
        size: { width: 0, height: navBtnHeight, widthMode: "FILL", heightMode: "FIXED" },
        autoLayout: {
          enabled: true,
          direction: "HORIZONTAL",
          gapToken: "space.gap.sm",
          paddingXToken: "space.gap.md",
          paddingYToken: "space.gap.sm",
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
    // 3. Asymmetric Metric / Status Strip (No Cookie-Cutter 3-Box Clones)
    // ------------------------------------------------------------------
    const kpiRowId = `${artId}_KPI_Row`;
    const kpis = sc.kpis.slice(0, 2);
    const kpiCardIds: string[] = [];

    kpis.forEach((k, kIdx) => {
      const cardId = `${artId}_KPI_${kIdx + 1}`;
      const topRowId = `${cardId}_Top`;
      const labelId = `${cardId}_Label`;
      const badgeId = `${cardId}_Delta`;
      const valId = `${cardId}_Val`;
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
          paddingYToken: "space.padding.buttonY",
          alignMain: "START",
          alignCross: "STRETCH"
        },
        styleTokens: {
          fillToken: "color.bg.surface",
          strokeToken: "color.border",
          radiusToken: "radius.card"
        },
        visual: { variant: "metric", accentTone: kIdx === 0 ? "brand" : "neutral" }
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
    // 5. Layout-Kind Tailored Body (Editor / Gallery / Audit / Mobile / Chat / Ledger)
    // ------------------------------------------------------------------
    const bodySplitId = `${artId}_BodySplit`;
    const listHeaderId = `${artId}_ListHeader`;
    const listTitleId = `${artId}_ListTitle`;
    const listCountBadgeId = `${artId}_ListCount`;

    const isGalleryGridScreen = layoutKind === "gallery_compare";
    const isCanvasWorkspaceScreen =
      layoutKind === "workspace_editor" ||
      /(캔버스|에디터|화이트보드|다이어그램|드로잉)/i.test(sc.pageName);
    const listChildren: string[] = [listHeaderId];
    const cleanScreenName = sc.pageName.replace(/^\d+\.\s*/, "");
    const listTitleLabel =
      layoutKind === "workspace_editor"
        ? `${cleanScreenName} · 캔버스 스테이지`
        : layoutKind === "gallery_compare"
          ? `${cleanScreenName} · 시안 카드 비교`
          : layoutKind === "audit_checklist"
            ? `${cleanScreenName} · 정적 규칙 점검`
            : layoutKind === "mobile_relay"
              ? `${cleanScreenName} · 연동 기기 목록`
              : layoutKind === "chat_onboarding"
                ? `${cleanScreenName} · 기획 프롬프트 큐`
                : `${cleanScreenName} · 상세 내역`;

    nodes[listHeaderId] = makeWrapperFrame(listHeaderId, listId, [listTitleId, listCountBadgeId], "HORIZONTAL", {
      alignMain: "SPACE_BETWEEN",
      alignCross: "CENTER"
    });

    nodes[listTitleId] = makeTextNode(
      listTitleId,
      listHeaderId,
      listTitleLabel,
      {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 600
      },
      {
        visual: {
          iconName: pickIconForItem(0, layoutKind),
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
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.caption",
        fontWeight: 600
      },
      textContent: `${items4.length}개 항목`
    };

    if (isCanvasWorkspaceScreen) {
      // Dedicated Canvas Workspace Layout: Tool Strip + Left Layer Tree + Dot-Grid Canvas Stage w/ Live Artboard Mockups
      const canvasToolsId = `${artId}_CanvasTools`;
      const toolBtnV = `${artId}_Tool_Select`;
      const toolBtnF = `${artId}_Tool_Frame`;
      const toolBtnA = `${artId}_Tool_Align`;
      const zoomBadgeId = `${artId}_ZoomBadge`;

      const canvasSplitId = `${artId}_CanvasSplit`;
      const layerTreeId = `${artId}_LayerTree`;
      const layerHdrId = `${artId}_LayerHdr`;
      const layerChildIds: string[] = [layerHdrId];

      const canvasStageId = `${artId}_CanvasStage`;
      const mockMainId = `${artId}_MockMainArtboard`;
      const mockTopBarId = `${artId}_MockTopBar`;
      const mockTopBadgeId = `${artId}_MockTopBadge`;
      const mockTopMetaId = `${artId}_MockTopMeta`;
      const mockMainBodyId = `${artId}_MockMainBody`;
      const mockKpiRowId = `${artId}_MockKpiRow`;
      const mockKpi1Id = `${artId}_MockKpi1`;
      const mockKpi1TxtId = `${artId}_MockKpi1Txt`;
      const mockKpi2Id = `${artId}_MockKpi2`;
      const mockKpi2TxtId = `${artId}_MockKpi2Txt`;
      const mockPreviewBtnId = `${artId}_MockPreviewBtn`;

      const mockSubId = `${artId}_MockLinkedArtboard`;
      const mockSubBadgeId = `${artId}_MockSubBadge`;
      const mockSubDescId = `${artId}_MockSubDesc`;
      const mockSubBtnId = `${artId}_MockSubBtn`;

      listChildren.push(canvasToolsId, canvasSplitId);

      // 1. Top Canvas Toolbar
      nodes[canvasToolsId] = {
        id: canvasToolsId,
        name: canvasToolsId,
        type: "FRAME",
        parentId: listId,
        childrenIds: [toolBtnV, toolBtnF, toolBtnA, zoomBadgeId],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 0, widthMode: "FILL", heightMode: "HUG" },
        autoLayout: {
          enabled: true,
          direction: "HORIZONTAL",
          gapToken: "space.gap.sm",
          paddingXToken: "space.gap.sm",
          paddingYToken: "space.gap.sm",
          alignMain: "SPACE_BETWEEN",
          alignCross: "CENTER"
        },
        styleTokens: {
          fillToken: "color.bg.canvas",
          strokeToken: "color.border",
          radiusToken: "radius.button"
        }
      };

      const toolSpecs = [
        { id: toolBtnV, label: "선택 (V)", feedback: "선택(V) 도구로 캔버스 노드를 선택했어요." },
        { id: toolBtnF, label: "프레임 (F)", feedback: "새 프레임(F) 삽입 모드로 전환했어요." },
        { id: toolBtnA, label: "Auto-Layout", feedback: "선택 영역의 Auto-Layout 간격을 정렬했어요." }
      ];
      for (const ts of toolSpecs) {
        nodes[ts.id] = {
          id: ts.id,
          name: ts.id,
          type: "BUTTON",
          parentId: canvasToolsId,
          childrenIds: [],
          locked: false,
          visible: true,
          position: { x: 0, y: 0 },
          size: { width: 88, height: 30, widthMode: "HUG", heightMode: "FIXED" },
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
            radiusToken: "radius.button",
            textColorToken: "color.text.primary",
            fontSizeToken: "font.size.caption",
            fontWeight: 600
          },
          textContent: ts.label,
          actionBinding: {
            actionId: `act-${ts.id}`,
            trigger: "onClick",
            behavior: "MUTATE_ITEM",
            targetNodeId: listId,
            feedbackText: ts.feedback
          }
        };
      }

      nodes[zoomBadgeId] = {
        id: zoomBadgeId,
        name: zoomBadgeId,
        type: "BADGE",
        parentId: canvasToolsId,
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
        visual: { accentTone: "brand" },
        textContent: "100% · Grid 16px"
      };

      // 2. Left Mini Layers Tree
      nodes[layerHdrId] = makeTextNode(
        layerHdrId,
        layerTreeId,
        "레이어 트리",
        {
          textColorToken: "color.text.secondary",
          fontSizeToken: "font.size.caption",
          fontWeight: 700
        }
      );

      items4.forEach((item, lIdx) => {
        const lBtnId = `${artId}_Row_${lIdx + 1}`;
        const parsed = splitItemTitleAndMeta(item.title);
        layerChildIds.push(lBtnId);
        nodes[lBtnId] = {
          id: lBtnId,
          name: lBtnId,
          type: "BUTTON",
          parentId: layerTreeId,
          childrenIds: [],
          locked: false,
          visible: true,
          position: { x: 0, y: 0 },
          size: { width: 0, height: 34, widthMode: "FILL", heightMode: "FIXED" },
          autoLayout: {
            enabled: true,
            direction: "HORIZONTAL",
            gapToken: "space.gap.sm",
            paddingXToken: "space.gap.sm",
            paddingYToken: "space.none",
            alignMain: "START",
            alignCross: "CENTER"
          },
          styleTokens: {
            fillToken: lIdx === 0 ? "color.bg.surface" : "color.bg.canvas",
            strokeToken: "color.border",
            radiusToken: "radius.button",
            textColorToken: "color.text.primary",
            fontSizeToken: "font.size.caption",
            fontWeight: lIdx === 0 ? 600 : 500
          },
          visual: {
            iconName: lIdx === 1 ? "zap" : "layers"
          },
          textContent: parsed.title,
          actionBinding: {
            actionId: `act-${lBtnId}`,
            trigger: "onClick",
            behavior: "MUTATE_ITEM",
            targetNodeId: listId,
            feedbackText: `캔버스에서 '${parsed.title}' 레이어를 선택했어요.`
          }
        };
      });

      nodes[layerTreeId] = {
        id: layerTreeId,
        name: layerTreeId,
        type: "FRAME",
        parentId: canvasSplitId,
        childrenIds: layerChildIds,
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 158, height: 0, widthMode: "FIXED", heightMode: "FILL" },
        autoLayout: {
          enabled: true,
          direction: "VERTICAL",
          gapToken: "space.gap.sm",
          paddingXToken: "space.gap.sm",
          paddingYToken: "space.gap.sm",
          alignMain: "START",
          alignCross: "STRETCH"
        },
        styleTokens: {
          fillToken: "color.bg.canvas",
          strokeToken: "color.border",
          radiusToken: "radius.button"
        }
      };

      // 3. Center Dot-Grid Canvas Viewport + Live Artboard Mockups
      nodes[mockTopBadgeId] = {
        id: mockTopBadgeId,
        name: mockTopBadgeId,
        type: "BADGE",
        parentId: mockTopBarId,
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
          fontWeight: 700
        },
        visual: { accentTone: "brand" },
        textContent: "ARTBOARD · 1280×800"
      };

      nodes[mockTopMetaId] = makeTextNode(
        mockTopMetaId,
        mockTopBarId,
        splitItemTitleAndMeta(items4[0].title).title,
        {
          textColorToken: "color.text.secondary",
          fontSizeToken: "font.size.caption",
          fontWeight: 500
        }
      );

      nodes[mockTopBarId] = makeWrapperFrame(
        mockTopBarId,
        mockMainId,
        [mockTopBadgeId, mockTopMetaId],
        "HORIZONTAL",
        { alignMain: "SPACE_BETWEEN", alignCross: "CENTER" }
      );

      const shortMetricA = `${kpis[0]?.value ?? "68개"} · 활성 노드`;
      const shortMetricB = `${kpis[1]?.value ?? "1280×800"}`;

      nodes[mockKpi1TxtId] = makeTextNode(
        mockKpi1TxtId,
        mockKpi1Id,
        shortMetricA,
        {
          textColorToken: "color.text.primary",
          fontSizeToken: "font.size.caption",
          fontWeight: 600
        }
      );
      nodes[mockKpi1Id] = {
        id: mockKpi1Id,
        name: mockKpi1Id,
        type: "FRAME",
        parentId: mockKpiRowId,
        childrenIds: [mockKpi1TxtId],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 0, widthMode: "FILL", heightMode: "FILL" },
        autoLayout: {
          enabled: true,
          direction: "VERTICAL",
          gapToken: "space.none",
          paddingXToken: "space.gap.sm",
          paddingYToken: "space.gap.sm",
          alignMain: "CENTER",
          alignCross: "START"
        },
        styleTokens: {
          fillToken: "color.bg.canvas",
          strokeToken: "color.border",
          radiusToken: "radius.button"
        }
      };

      nodes[mockKpi2TxtId] = makeTextNode(
        mockKpi2TxtId,
        mockKpi2Id,
        shortMetricB,
        {
          textColorToken: "color.text.primary",
          fontSizeToken: "font.size.caption",
          fontWeight: 600
        }
      );
      nodes[mockKpi2Id] = {
        id: mockKpi2Id,
        name: mockKpi2Id,
        type: "FRAME",
        parentId: mockKpiRowId,
        childrenIds: [mockKpi2TxtId],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 0, widthMode: "FILL", heightMode: "FILL" },
        autoLayout: {
          enabled: true,
          direction: "VERTICAL",
          gapToken: "space.none",
          paddingXToken: "space.gap.sm",
          paddingYToken: "space.gap.sm",
          alignMain: "CENTER",
          alignCross: "START"
        },
        styleTokens: {
          fillToken: "color.bg.canvas",
          strokeToken: "color.border",
          radiusToken: "radius.button"
        }
      };

      nodes[mockKpiRowId] = makeWrapperFrame(
        mockKpiRowId,
        mockMainBodyId,
        [mockKpi1Id, mockKpi2Id],
        "HORIZONTAL",
        { heightMode: "FILL", gapToken: "space.gap.sm", alignCross: "STRETCH" }
      );

      nodes[mockPreviewBtnId] = {
        id: mockPreviewBtnId,
        name: mockPreviewBtnId,
        type: "BUTTON",
        parentId: mockMainBodyId,
        childrenIds: [],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 34, widthMode: "FILL", heightMode: "FIXED" },
        autoLayout: {
          enabled: true,
          direction: "HORIZONTAL",
          gapToken: "space.gap.sm",
          paddingXToken: "space.gap.sm",
          paddingYToken: "space.none",
          alignMain: "CENTER",
          alignCross: "CENTER"
        },
        styleTokens: {
          fillToken: "color.bg.canvas",
          strokeToken: "color.brand.primary",
          radiusToken: "radius.button",
          textColorToken: "color.brand.primary",
          fontSizeToken: "font.size.caption",
          fontWeight: 600
        },
        textContent: items4[1].rowActionLabel,
        actionBinding: {
          actionId: `act-${mockPreviewBtnId}`,
          trigger: "onClick",
          behavior: "MUTATE_ITEM",
          targetNodeId: listId,
          feedbackText: `'${splitItemTitleAndMeta(items4[1].title).title}' 노드를 아트보드에서 편집했어요.`
        }
      };

      nodes[mockMainBodyId] = makeWrapperFrame(
        mockMainBodyId,
        mockMainId,
        [mockKpiRowId, mockPreviewBtnId],
        "VERTICAL",
        { widthMode: "FILL", heightMode: "FILL", gapToken: "space.gap.sm", alignCross: "STRETCH" }
      );

      nodes[mockMainId] = {
        id: mockMainId,
        name: mockMainId,
        type: "FRAME",
        parentId: canvasStageId,
        childrenIds: [mockTopBarId, mockMainBodyId],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 0, widthMode: "FILL", heightMode: "FILL" },
        autoLayout: {
          enabled: true,
          direction: "VERTICAL",
          gapToken: "space.gap.sm",
          paddingXToken: "space.gap.sm",
          paddingYToken: "space.gap.sm",
          alignMain: "START",
          alignCross: "STRETCH"
        },
        styleTokens: {
          fillToken: "color.bg.surface",
          strokeToken: "color.brand.primary",
          radiusToken: "radius.button"
        },
        visual: {
          variant: "hero"
        }
      };

      // Secondary Linked Modal / Board Card on Canvas
      nodes[mockSubBadgeId] = {
        id: mockSubBadgeId,
        name: mockSubBadgeId,
        type: "BADGE",
        parentId: mockSubId,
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
          textColorToken: "color.text.primary",
          fontSizeToken: "font.size.caption",
          fontWeight: 600
        },
        textContent: "LINKED MODAL"
      };

      nodes[mockSubDescId] = makeTextNode(
        mockSubDescId,
        mockSubId,
        splitItemTitleAndMeta(items4[3].title).title,
        {
          textColorToken: "color.text.secondary",
          fontSizeToken: "font.size.caption",
          fontWeight: 500
        },
        { widthMode: "FILL" }
      );

      nodes[mockSubBtnId] = {
        id: mockSubBtnId,
        name: mockSubBtnId,
        type: "BUTTON",
        parentId: mockSubId,
        childrenIds: [],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 30, widthMode: "FILL", heightMode: "FIXED" },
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
          radiusToken: "radius.button",
          textColorToken: "color.text.primary",
          fontSizeToken: "font.size.caption",
          fontWeight: 600
        },
        textContent: items4[3].rowActionLabel,
        actionBinding: {
          actionId: `act-${mockSubBtnId}`,
          trigger: "onClick",
          behavior: "OPEN_MODAL",
          targetNodeId: screenModalId,
          transitionPreset: "MODAL_POP",
          feedbackText: "캔버스에 연결된 모달을 열었어요."
        }
      };

      nodes[mockSubId] = {
        id: mockSubId,
        name: mockSubId,
        type: "FRAME",
        parentId: canvasStageId,
        childrenIds: [mockSubBadgeId, mockSubDescId, mockSubBtnId],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 132, height: 0, widthMode: "FIXED", heightMode: "FILL" },
        autoLayout: {
          enabled: true,
          direction: "VERTICAL",
          gapToken: "space.gap.sm",
          paddingXToken: "space.gap.sm",
          paddingYToken: "space.gap.sm",
          alignMain: "SPACE_BETWEEN",
          alignCross: "STRETCH"
        },
        styleTokens: {
          fillToken: "color.bg.surface",
          strokeToken: "color.border",
          radiusToken: "radius.button"
        }
      };

      nodes[canvasStageId] = {
        id: canvasStageId,
        name: canvasStageId,
        type: "FRAME",
        parentId: canvasSplitId,
        childrenIds: [mockMainId, mockSubId],
        locked: false,
        visible: true,
        position: { x: 0, y: 0 },
        size: { width: 0, height: 0, widthMode: "FILL", heightMode: "FILL" },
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
          radiusToken: "radius.button"
        },
        visual: {
          variant: "canvas_stage"
        }
      };

      nodes[canvasSplitId] = makeWrapperFrame(
        canvasSplitId,
        listId,
        [layerTreeId, canvasStageId],
        "HORIZONTAL",
        { widthMode: "FILL", heightMode: "FILL", gapToken: "space.gap.sm", alignCross: "STRETCH" }
      );
    } else if (isGalleryGridScreen) {
      // 2×2 Visual Comparison Cards (No forced % progress bars)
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
                iconName: pickIconForItem(itemIdx, layoutKind),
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
      // Structured Clean Rows (Borderless hairline separation inside main card; zero nested prison!)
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
            paddingXToken: "space.gap.sm",
            paddingYToken: "space.gap.sm",
            alignMain: "SPACE_BETWEEN",
            alignCross: "CENTER"
          },
          styleTokens: {
            fillToken: "color.bg.surface",
            radiusToken: "radius.none"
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
              iconName: pickIconForItem(rIdx, layoutKind),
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
            fillToken: "color.bg.canvas",
            strokeToken: "color.border",
            radiusToken: "radius.badge",
            textColorToken: "color.brand.primary",
            fontSizeToken: "font.size.caption",
            fontWeight: 600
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
            fillToken: "color.bg.canvas",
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
    // 6. Right Contextual Panel (Domain Properties / Code Preview / Relay Steps)
    // ------------------------------------------------------------------
    const insightId = `${artId}_SideInsight`;
    const insightTopId = `${artId}_InsightTop`;
    const insightHeadingId = `${artId}_InsightHeading`;
    const insightBtnId = `${artId}_InsightBtn`;

    const sideRows: WireframeSideRow[] =
      sc.sidePanelRows && sc.sidePanelRows.length > 0
        ? sc.sidePanelRows.slice(0, 3)
        : [
            ...kpis.map((k) => ({ label: k.label, value: k.value, note: k.delta })),
            { label: "검증 규칙", value: "8/8 PASS · 고정 1280×800", note: sc.filterLabel }
          ].slice(0, 3);

    const sideRowIds: string[] = [];
    sideRows.forEach((sr, sIdx) => {
      const cardId = `${artId}_SideRow_${sIdx + 1}`;
      const textId = `${cardId}_Text`;
      sideRowIds.push(cardId);

      nodes[cardId] = {
        id: cardId,
        name: cardId,
        type: "FRAME",
        parentId: insightTopId,
        childrenIds: [textId],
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

      nodes[textId] = makeTextNode(
        textId,
        cardId,
        sr.label,
        {
          textColorToken: "color.text.secondary",
          fontSizeToken: "font.size.caption",
          fontWeight: 600
        },
        {
          widthMode: "FILL",
          visual: {
            subtext: `${sr.value}${sr.note ? ` · ${sr.note}` : ""}`,
            accentTone: sIdx === 0 ? "brand" : "neutral"
          }
        }
      );
    });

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
      [insightHeadingId, ...sideRowIds],
      "VERTICAL",
      { gapToken: "space.gap.sm" }
    );

    nodes[insightHeadingId] = makeTextNode(
      insightHeadingId,
      insightTopId,
      sc.sidePanelTitle || `${cleanScreenName} 세부 정보`,
      {
        textColorToken: "color.text.primary",
        fontSizeToken: "font.size.heading",
        fontWeight: 600
      }
    );

    const nextTargetIdx = sc.nextScreenKey
      ? screens.findIndex((cand) => cand.key === sc.nextScreenKey)
      : -1;
    const insightActionBinding =
      nextTargetIdx >= 0 && nextTargetIdx !== idx
        ? {
            actionId: `act-${insightBtnId}`,
            trigger: "onClick" as const,
            behavior: "NAVIGATE_PAGE" as const,
            targetNodeId: screenIds[nextTargetIdx],
            targetPageId: pageIds[nextTargetIdx],
            transitionPreset: "SLIDE_OVER" as const,
            feedbackText: `'${screens[nextTargetIdx].pageName}' 화면으로 이동합니다.`
          }
        : {
            actionId: `act-${insightBtnId}`,
            trigger: "onClick" as const,
            behavior: "MUTATE_ITEM" as const,
            targetNodeId: listId,
            feedbackText: `'${sc.pageName}' 세부 패널 상태를 갱신했어요.`
          };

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
      textContent: sc.sidePanelActionLabel || `${cleanScreenName} 갱신`,
      actionBinding: insightActionBinding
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
    flowchart: existingDoc?.flowchart,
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

export function blueprintToFlowchart(
  bp: WireframeBlueprint,
  planPrompt: string,
  summary?: string
): FlowchartSpec {
  const list = bp.screens.slice(0, 8);
  const nodes: FlowchartNodeSpec[] = list.map((sc, idx) => {
    const id = `flow_${sc.key.replace(/[^a-zA-Z0-9_-]/g, "") || idx + 1}`;
    const nextIds: string[] = [];
    if (idx + 1 < list.length) {
      const nextKey = list[idx + 1].key.replace(/[^a-zA-Z0-9_-]/g, "") || String(idx + 2);
      nextIds.push(`flow_${nextKey}`);
    } else if (list.length >= 2) {
      const firstKey = list[0].key.replace(/[^a-zA-Z0-9_-]/g, "") || "1";
      nextIds.push(`flow_${firstKey}`);
    }
    return {
      id,
      pageName: sc.pageName,
      roleSummary: sc.subtitle,
      layoutKind: (sc.layoutKind ?? "workspace_editor") as FlowchartLayoutKind,
      features: sc.items.slice(0, 4).map((it) => it.title),
      modalTitle: sc.modal?.title ?? (idx === 0 ? bp.modal.title : undefined),
      nextIds,
      entryPoint: idx === 0,
      position: {
        x: 56 + (idx % 3) * 390,
        y: 48 + Math.floor(idx / 3) * 450
      }
    };
  });

  return {
    projectName: bp.projectName,
    planPrompt,
    summary:
      summary ||
      `${nodes.length}개 화면과 화면 전환 흐름을 생성했어요. 노드를 추가·삭제·연결한 뒤 와이어프레임으로 넘기세요.`,
    nodes,
    updatedAt: new Date().toISOString()
  };
}

export function buildWireframeFromFlowchart(
  flowchart: FlowchartSpec,
  existingDoc?: FigmaDocument
): FigmaDocument {
  const cleanNodes = flowchart.nodes.slice(0, 10);
  const fbBp = synthesizeBlueprintFromPlan(flowchart.planPrompt || flowchart.projectName);

  const screens: WireframeScreenSpec[] = cleanNodes.map((fn, idx) => {
    const fbScreen = fbBp.screens[idx] ?? fbBp.screens[idx % fbBp.screens.length];
    const cleanTitle = fn.pageName.replace(/^\d+\.\s*/, "").trim() || `화면 ${idx + 1}`;
    const numberedPageName = `${idx + 1}. ${cleanTitle}`;
    const nextTargetId = fn.nextIds.find((nid) => cleanNodes.some((candidate) => candidate.id === nid));
    const nextTargetNode = nextTargetId ? cleanNodes.find((candidate) => candidate.id === nextTargetId) : undefined;
    const features = fn.features.filter((f) => f.trim().length > 0);
    const items = (features.length > 0 ? features : fbScreen.items.map((it) => it.title))
      .slice(0, 5)
      .map((f, fIdx) => {
        const fbItem = fbScreen.items[fIdx] ?? fbScreen.items[0];
        return {
          title: f,
          badge: fbItem?.badge ?? (fIdx === 0 ? "핵심" : "구성"),
          rowActionLabel: fbItem?.rowActionLabel ?? "편집"
        };
      });

    return {
      key: fn.id.replace(/^flow_/, "") || `screen_${idx + 1}`,
      pageName: numberedPageName,
      layoutKind: fn.layoutKind ?? fbScreen.layoutKind ?? "workspace_editor",
      title: cleanTitle,
      subtitle: fn.roleSummary.trim() || fbScreen.subtitle,
      searchPlaceholder: `${cleanTitle} 검색...`,
      filterLabel: fbScreen.filterLabel,
      primaryCtaLabel: fn.modalTitle?.trim() ? `+ ${fn.modalTitle.trim()}` : fbScreen.primaryCtaLabel,
      kpis: fbScreen.kpis,
      items,
      sidePanelTitle: nextTargetNode ? "연결 흐름 & 핵심 속성" : fbScreen.sidePanelTitle,
      sidePanelActionLabel: nextTargetNode
        ? `다음: ${nextTargetNode.pageName.replace(/^\d+\.\s*/, "")} →`
        : fbScreen.sidePanelActionLabel,
      sidePanelRows: [
        {
          label: "레이아웃 유형",
          value: fn.layoutKind,
          note: fn.entryPoint ? "시작 진입 화면" : "흐름도 연결 화면"
        },
        {
          label: "포함 기능",
          value: `${items.length}개 블록`,
          note: items[0]?.title ?? cleanTitle
        },
        {
          label: "다음 이동",
          value: nextTargetNode ? nextTargetNode.pageName.replace(/^\d+\.\s*/, "") : "종료 / 복귀",
          note: fn.modalTitle?.trim() ? `모달: ${fn.modalTitle}` : "전용 모달 포함"
        }
      ],
      emptyMessage: fbScreen.emptyMessage,
      loadingMessage: fbScreen.loadingMessage,
      errorMessage: fbScreen.errorMessage,
      modal: fn.modalTitle?.trim()
        ? {
            title: fn.modalTitle.trim(),
            description: `${cleanTitle} 화면에서 '${fn.modalTitle.trim()}' 작업을 입력하고 반영합니다.`,
            inputPlaceholder: `${fn.modalTitle.trim()} 내용 입력...`,
            submitLabel: "반영"
          }
        : fbScreen.modal,
      nextScreenKey: nextTargetNode
        ? nextTargetNode.id.replace(/^flow_/, "")
        : undefined
    };
  });

  const bp: WireframeBlueprint = {
    projectName: flowchart.projectName.trim() || fbBp.projectName,
    screens,
    modal: screens[0]?.modal ?? fbBp.modal
  };

  return buildWireframeDocFromBlueprint(bp, {
    ...(existingDoc ?? ({} as FigmaDocument)),
    flowchart
  });
}

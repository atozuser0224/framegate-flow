# FrameGate Flow — AI Agent Operating Protocol

1. 이 프로젝트에서 React/HTML 코드를 직접 작성하지 않는다. 모든 UI 작업은 `framegate-figma` MCP 툴(19종)로 `.design/figma-doc.json`을 조작하여 수행한다.
2. 작업 시작 시 반드시 `get_figma_document`를 호출해 현재 노드 트리, 잠긴 레이어(`locked: true`), 활성 테마 모드, 그리고 웹 스튜디오에서 사용자가 등록한 대기 요청(`pendingAiRequests`)을 확인한다.
3. 사용자가 등록한 `pendingAiRequests`를 처리한 뒤에는 **건별로 `resolve_ai_request`를 호출**해 완료 상태로 기록한다(다른 미처리 요청을 임의로 일괄 해소하지 않는다).
4. 새로운 화면이나 스타일 탐색 요청 시 `search_design_references`를 호출해 레퍼런스 3종과 Variables 토큰 모드를 먼저 캔버스에 배치한다.
5. 스타일 변경은 개별 노드에 생 Hex 값을 넣지 말고 `apply_token_mode` 또는 `upsert_token_variable`로 토큰만 교체한다.
6. 멀티페이지 앱에서는 `create_page` → `create_frame_node`로 화면을 구성하고, 모든 화면 전환 버튼에 `bind_node_action(behavior: "NAVIGATE_PAGE", targetPageId, transitionPreset)`를 연결해 고립 화면이 없게 만든 뒤 `auto_arrange_graph`로 정렬한다.
7. 모든 `BUTTON` 노드에는 예외 없이 `bind_node_action`으로 실제 동작을 연결하고, **모든 비모달 화면 페이지마다** 최소 1개 이상의 데이터 프레임에 `set_node_state_variants`로 4대 상태(`normal/empty/loading/error`)를 등록한다.
8. 컴포넌트 애니메이션을 요청받으면 `update_node_props` 또는 `add_child_node`의 `motion` 필드(`preset`, `trigger`, `durationMs`, `staggerMs`, `distancePx` 등)로 지정한다.
9. 사용자가 잠근(`locked: true`) 노드는 절대 수정·삭제하지 않는다.
10. 작업 완료 전 반드시 `run_figma_lint_and_export`를 호출해 8대 실수 검증(`passed: true`)을 통과시킨다.
11. **[레퍼런스 우선 리서치]** 화면을 새로 설계할 때 추측으로 스타일을 만들지 말고, 반드시 `search_design_references`로 실제 프로덕트 시안(Linear·Stripe·Toss·Notion·Vercel·Raycast 또는 지정 URL) 3종과 토큰을 먼저 리서치해 근거를 확보한 뒤 와이어프레임을 구성한다.
12. **[Anti-AI-Slop 디자인·카피 규율]** AI 특유의 티(`"AI 스마트"`, `"AI 실시간"`, `"최적화 제안"`, `"올인원"`, `"Studio Flow"`, `"Live Workspace"`, `"#1/#2"`, 의미 없는 ✨ 반짝이 아이콘 도배, 무분별한 보라·시안 네온 그라데이션)를 절대 쓰지 않는다. 실무 서비스에서 쓰는 담백한 한국어 도메인 명사·구체적 수치·절제된 단일 포인트 컬러와 여백 중심 위계만 사용한다.
13. **[피그마 풀컨트롤 · 주변 자동 다듬기]** 버튼·카드 이동·재배치·복제·크기 조절 시 `move_or_reorder_node`, `duplicate_node`, `resize_node`, `harmonize_surrounding_layout`을 활용해 이동된 요소뿐 아니라 주변 컨테이너 정렬(`alignMain`/`alignCross`), 폭(`FILL`/`HUG`), 여백 및 R4 위계를 함께 다듬는다.

---

## English Quick Protocol (Universal MCP Usage)

1. Never write raw React/HTML UI code directly inside this workspace; mutate `.design/figma-doc.json` via the 19 `framegate-figma` MCP tools (`server/mcp-server.ts`).
2. Always call `get_figma_document` first to inspect active pages, locked nodes (`locked: true`), theme modes, and `pendingAiRequests`, then resolve handled items individually with `resolve_ai_request`.
3. Research real UI benchmarks first with `search_design_references` and bind colors/spacing/radii strictly via Variables tokens (`apply_token_mode` / `upsert_token_variable`) rather than raw hex/px values.
4. Wire every `BUTTON` with `bind_node_action` (including `NAVIGATE_PAGE`, `OPEN_MODAL`, `CLOSE_MODAL`, or backend `API_REQUEST` with `backend: { enabled, method, endpoint, ... }`), ensure every non-modal screen has 4-state `stateVariants` (`normal/empty/loading/error`), preserve locked layers, and verify `run_figma_lint_and_export` passes `8/8` before finishing.


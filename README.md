# FrameGate Flow

**AI-Controlled Figma-Style Scene Graph Studio** — Design multi-screen UIs from a single prompt, walk through interactive flows step by step, wire live backend APIs directly onto buttons, hydrate structural blocks with descriptions, pass an 8-rule UX gatekeeper linter, and deterministically compile to React TSX.

한국어 요약: 기획 채팅에서 멀티 스크린 와이어프레임과 디자인 시안을 즉시 생성하고, **`흐름 따라가기`** 모드로 화면 흐름을 따라가며 마음에 안 드는 파트를 하나하나 수정하고, 버튼에 **실제 백엔드 API(`GET/POST/PUT/PATCH/DELETE`)** 를 연결한 뒤 결정론적 React TSX 코드로 Export할 수 있는 오픈소스 피그마 스타일 스튜디오(웹 + Tauri 데스크톱 앱 + 19종 MCP 서버)입니다.

---

## Key Features

- **Chat-First Wireframing & Side Design Proposals**: Start with a plain product idea; FrameGate generates full-screen multi-page artboards (`1280x800`), dedicated modals, flow arrows, and real design-benchmark theme proposals (`Notion Warm Paper`, `Linear Precision Dark`, `Toss Friendly Soft`, `Stripe Editorial Light`, `Raycast Warm Dark`, `Vercel Geist Contrast`) in a docked proposal panel for 1-click comparison.
- **Interactive Flow Walkthrough (`흐름 따라가기`)**: Click through screens and modals as a live prototype (`▶ 버튼 실행`), switch to `✋ 파트 손보기` (or use `<` / `>` part stepping, right-click context menu, `Alt+Click`), and refine copy, spacing, alignment, motion, or AI prompts on every part one by one.
- **Backend API Binding & Live Execution**: Attach real HTTP endpoints (`GET/POST/PUT/PATCH/DELETE`, headers, handler name, JSON payload templates with `{{searchQuery}}` / `{{inputId}}`) directly to buttons, test live calls right inside the studio, and export React components with `apiBaseUrl`, `authToken`, and `onAction` props wired cleanly.
- **Description-Hydrated Design Blocks**: Drag or insert structural blocks (buttons, inputs, cards, toolbars, modals, screens) onto any container and describe what they should do — AI fills in labels, child elements, layout harmonization, and backend endpoints automatically.
- **Full Direct Manipulation + Auto-Harmonize**: Move artboards, drag-reorder children (`before` / `after` / `inside`), resize (`FIXED` / `FILL` / `HUG`), edit text inline, lock AI layers (`Ctrl+L`), duplicate (`Ctrl+D`), nudge (`Arrow` keys), or ask AI to harmonize surrounding containers automatically.
- **8-Rule Gatekeeper Linter (`8/8 PASS`)**: Blocks export when dead buttons, raw un-tokenized CSS colors, trap modals, competing Primary CTAs, missing 4-state (`normal/empty/loading/error`) containers, empty frames, broken page/node targets, or placeholder `Lorem Ipsum` copy exist.
- **19-Tool MCP Server + Multi-Agent Support**: Works out of the box with Claude Code, OpenCode, Codex CLI, Gemini CLI, Pi (`DeepSeek v4.1 Flash`), or zero-dependency offline deterministic fallback.

---

## Quick Start (Web & Local Studio)

### Prerequisites

- **Node.js 20+**
- *(Optional, for live URL Playwright extraction)* Chromium via `npx playwright install chromium` (built-in design showcase fallbacks work offline even without Playwright browsers)
- *(Optional, for Tauri desktop builds)* Rust (`rustup`) and platform webview/C++ build tools

### Run Locally

```bash
git clone https://github.com/atozuser0224/framegate-flow.git
cd framegate-flow
npm install
npm run dev
```

Open **http://localhost:4820** (WebSocket bridge runs on port `4821`).

#### Environment Variables (Optional)

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `FRAMEGATE_WEB_PORT` | `4820` | Vite web studio port |
| `FRAMEGATE_WS_PORT` | `4821` | WebSocket bridge port |
| `VITE_WS_PORT` | `4821` | Client WebSocket port override |
| `FRAMEGATE_DESIGN_DIR` | `.design` (repo) / `~/.framegate-flow` (packaged) | Scene graph SSOT storage directory |

---

## Desktop & Mobile Companion Apps

### Desktop App (Tauri — Windows / macOS / Linux)

Download prebuilt installers from **GitHub Releases**, or build locally:

```bash
# Development mode (hot reload)
npm run desktop:dev

# Production installer / bundle (bundles web UI + ws-bridge.cjs resource)
npm run desktop:build
```

> Note: Standalone desktop builds require **Node.js 20+** on `PATH` (standard installer locations on Windows, macOS Homebrew/pkg, and Linux are detected automatically) to run the local WebSocket + AI bridge sidecar.

### Mobile Companion App (Android APK + QR Phone Browser Sync)

Edit canvases, test backend APIs, chat with AI, switch design themes, and attach blocks from your phone while synced live with your PC:

- **Option 1 — Instant QR Pairing (iOS & Android browsers)**: Click the **`📱`** button in the PC toolbar to display a QR code and LAN URL (`http://<PC-LAN-IP>:4821/?mode=mobile&ws=ws://<PC-LAN-IP>:4821`). Scan from your phone on the same Wi-Fi network.
- **Option 2 — Native Android APK (Capacitor)**: Install `FrameGate-Flow-Mobile.apk` from **GitHub Releases**, enter your PC's LAN IP (`192.168.x.x:4821`), and edit `.design/figma-doc.json` on your PC in real time.

```bash
# Sync web build to Android project
npm run mobile:sync
```

---

## MCP Client Configuration (Claude Code / OpenCode / Cursor / Codex)

FrameGate exposes **19 MCP tools** over `stdio` (`server/mcp-server.ts`) so coding agents control `.design/figma-doc.json` instead of hacking fragile one-shot React JSX. Add [mcp.json](./mcp.json) to your client config:

```json
{
  "mcpServers": {
    "framegate-figma": {
      "command": "npx",
      "args": ["tsx", "./server/mcp-server.ts"],
      "env": {
        "NODE_ENV": "development"
      }
    }
  }
}
```

Or run directly:

```bash
npm run mcp
```

### Included MCP Tools (19)

`get_figma_document` · `search_design_references` · `apply_token_mode` · `upsert_token_variable` · `create_frame_node` · `add_child_node` · `update_node_props` · `delete_node` · `set_node_state_variants` · `bind_node_action` · `toggle_node_lock` · `run_figma_lint_and_export` · `resolve_ai_request` · `auto_arrange_graph` · `create_page` · `move_or_reorder_node` · `duplicate_node` · `harmonize_surrounding_layout` · `resize_node`

---

## Deterministic React Export & Backend Wiring

When Lint reports **`8/8 PASS`**, click **`Export`** in the top bar (or call `run_figma_lint_and_export` via MCP) to output a self-contained `.tsx` component with typed backend integration:

```tsx
import GeneratedFrameGateApp from "./GeneratedFrameGateApp";

export function App() {
  return (
    <GeneratedFrameGateApp
      apiBaseUrl="https://api.example.com"
      authToken={yourJwtToken}
      // Or intercept every button action with custom logic:
      // onAction={async ({ actionId, method, endpoint, payload }) => ...}
    />
  );
}
```

---

## Scripts & Verification

```bash
npm run build   # TypeScript type-check + Vite production build
npm test        # Full 5-phase E2E verification (WS bridge, OKLCH extractor, 8-rule linter, 19 MCP tools, TSX type-check)
```

---

## License

MIT © [FrameGate Flow Contributors](./LICENSE)

import { useEffect, useState } from "react";
import { MOTION_KEYFRAMES_CSS } from "../../shared/motion-styles";
import { AgentPickerModal } from "./components/AgentPickerModal";
import { BlockPalettePanel } from "./components/BlockPalettePanel";
import { ChatKickoffView } from "./components/ChatKickoffView";
import { DesignProposalPanel } from "./components/DesignProposalPanel";
import { ExportModal } from "./components/ExportModal";
import { FigmaCanvas } from "./components/FigmaCanvas";
import { FlowchartCanvasView } from "./components/FlowchartCanvasView";
import { LeftLayersPanel } from "./components/LeftLayersPanel";
import { MobileConnectModal } from "./components/MobileConnectModal";
import { MotionModal } from "./components/MotionModal";
import { RightInspector } from "./components/RightInspector";
import { StudioChatDrawer } from "./components/StudioChatDrawer";
import { TopToolbar } from "./components/TopToolbar";
import { MobileStudioApp } from "./components/mobile/MobileStudioApp";
import { isNativeMobileApp, useFigmaStore } from "./store/useFigmaStore";

function detectInitialMobileUrlFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const mode = new URLSearchParams(window.location.search).get("mode");
    if (mode === "mobile") return true;
    if (mode === "desktop") return false;
    if (window.location.hostname.includes("sslip.io")) return true;
  } catch {
    // ignore
  }
  return isNativeMobileApp();
}

export default function App() {
  const connect = useFigmaStore((s) => s.connect);
  const doc = useFigmaStore((s) => s.doc);
  const errorMessage = useFigmaStore((s) => s.errorMessage);
  const clearError = useFigmaStore((s) => s.clearError);
  const undo = useFigmaStore((s) => s.undo);
  const redo = useFigmaStore((s) => s.redo);
  const selectedNodeId = useFigmaStore((s) => s.selectedNodeId);
  const duplicateNode = useFigmaStore((s) => s.duplicateNode);
  const deleteNode = useFigmaStore((s) => s.deleteNode);
  const nudgeNode = useFigmaStore((s) => s.nudgeNode);
  const toggleNodeLock = useFigmaStore((s) => s.toggleNodeLock);
  const uiModeOverride = useFigmaStore((s) => s.uiModeOverride);

  const [isNarrowScreen, setIsNarrowScreen] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );
  const [urlOrNativeMobile] = useState<boolean>(detectInitialMobileUrlFlag);

  useEffect(() => {
    connect();
  }, [connect]);

  useEffect(() => {
    const onResize = () => setIsNarrowScreen(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || target?.isContentEditable) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d" && selectedNodeId) {
        e.preventDefault();
        duplicateNode(selectedNodeId);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l" && selectedNodeId) {
        e.preventDefault();
        toggleNodeLock(selectedNodeId);
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedNodeId) {
        e.preventDefault();
        deleteNode(selectedNodeId);
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === "=" || e.key === "+" || e.code === "NumpadAdd")
      ) {
        e.preventDefault();
        const st = useFigmaStore.getState();
        st.setZoom(st.zoom + 0.15);
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === "-" || e.key === "_" || e.code === "NumpadSubtract")
      ) {
        e.preventDefault();
        const st = useFigmaStore.getState();
        st.setZoom(st.zoom - 0.15);
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === "0" || e.code === "Numpad0")
      ) {
        e.preventDefault();
        useFigmaStore.getState().fitGraphOverview();
      } else if (
        selectedNodeId &&
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 16 : 4;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        nudgeNode(selectedNodeId, dx, dy);
      }
    };
    const onGlobalWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        // 브라우저(크롬) 자체 창 확대/축소를 원천 차단합니다.
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", onGlobalWheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onGlobalWheel);
    };
  }, [undo, redo, selectedNodeId, duplicateNode, deleteNode, nudgeNode, toggleNodeLock]);

  const useMobileUi =
    uiModeOverride === "mobile" ||
    (uiModeOverride === "auto" && (urlOrNativeMobile || isNarrowScreen));

  const showChatKickoff =
    !doc ||
    doc.workspaceStage === "chat_onboarding" ||
    (doc.workspaceStage !== "flowchart" && doc.pages.length === 0);
  const showFlowchartStage =
    Boolean(doc) && doc?.workspaceStage === "flowchart" && Boolean(doc?.flowchart);

  return (
    <div className="w-screen h-screen flex flex-col bg-[#1E1E1E] text-[#F4F4F5] overflow-hidden">
      <style>{MOTION_KEYFRAMES_CSS}</style>

      {errorMessage && (
        <div className="bg-[#F43F5E]/15 border-b border-[#F43F5E]/40 px-4 py-1.5 text-xs text-[#FECDD3] flex items-center justify-between z-50">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={clearError}
            className="text-[11px] underline cursor-pointer"
          >
            닫기
          </button>
        </div>
      )}

      {useMobileUi ? (
        <MobileStudioApp />
      ) : showChatKickoff ? (
        <ChatKickoffView />
      ) : showFlowchartStage ? (
        <>
          <TopToolbar />
          <FlowchartCanvasView />
          <StudioChatDrawer />
        </>
      ) : (
        <>
          <TopToolbar />
          <div className="flex-1 flex min-h-0">
            <BlockPalettePanel />
            <LeftLayersPanel />
            <FigmaCanvas />
            <DesignProposalPanel />
            <RightInspector />
          </div>
          <StudioChatDrawer />
        </>
      )}

      <MobileConnectModal />
      <AgentPickerModal />
      <MotionModal />
      <ExportModal />
    </div>
  );
}

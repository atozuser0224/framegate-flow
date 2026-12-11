import { useEffect } from "react";
import { MOTION_KEYFRAMES_CSS } from "../../shared/motion-styles";
import { AgentPickerModal } from "./components/AgentPickerModal";
import { BlockPalettePanel } from "./components/BlockPalettePanel";
import { ChatKickoffView } from "./components/ChatKickoffView";
import { DesignProposalPanel } from "./components/DesignProposalPanel";
import { ExportModal } from "./components/ExportModal";
import { FigmaCanvas } from "./components/FigmaCanvas";
import { LeftLayersPanel } from "./components/LeftLayersPanel";
import { MotionModal } from "./components/MotionModal";
import { RightInspector } from "./components/RightInspector";
import { StudioChatDrawer } from "./components/StudioChatDrawer";
import { TopToolbar } from "./components/TopToolbar";
import { useFigmaStore } from "./store/useFigmaStore";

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

  useEffect(() => {
    connect();
  }, [connect]);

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
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo, selectedNodeId, duplicateNode, deleteNode, nudgeNode, toggleNodeLock]);

  const showChatKickoff =
    !doc || doc.workspaceStage === "chat_onboarding" || doc.pages.length === 0;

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

      {showChatKickoff ? (
        <ChatKickoffView />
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

      <AgentPickerModal />
      <MotionModal />
      <ExportModal />
    </div>
  );
}

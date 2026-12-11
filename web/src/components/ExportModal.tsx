import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, Download, ShieldCheck, X } from "lucide-react";
import { compileSceneToReact } from "../../../shared/scene-to-react";
import { useFigmaStore } from "../store/useFigmaStore";

export function ExportModal() {
  const open = useFigmaStore((s) => s.exportModalOpen);
  const setOpen = useFigmaStore((s) => s.setExportModalOpen);
  const doc = useFigmaStore((s) => s.doc);
  const lintReport = useFigmaStore((s) => s.lintReport);

  const [copied, setCopied] = useState(false);
  const styleFormat = useFigmaStore((s) => s.exportStyleFormat);
  const setStyleFormat = useFigmaStore((s) => s.setExportStyleFormat);
  const [includePreviewBar, setIncludePreviewBar] = useState(true);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  const compiledCode = useMemo(() => {
    if (!doc || !lintReport?.passed) return "";
    return compileSceneToReact(doc, { styleFormat, includePreviewBar });
  }, [doc, lintReport?.passed, styleFormat, includePreviewBar]);

  if (!open || !doc) return null;

  const passed = Boolean(lintReport?.passed);
  const backendButtons = Object.values(doc.nodes).filter(
    (n) =>
      n.type === "BUTTON" &&
      (n.actionBinding?.behavior === "API_REQUEST" || n.actionBinding?.backend?.enabled)
  );

  const handleCopy = async () => {
    if (!passed || !compiledCode) return;
    await navigator.clipboard.writeText(compiledCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!passed || !compiledCode) return;
    const blob = new Blob([compiledCode], { type: "text/typescript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "GeneratedFrameGateApp.tsx";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[86vh] bg-[#2C2C2C] border border-[#3E3E3E] rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#3E3E3E] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {passed ? (
              <ShieldCheck className="w-5 h-5 text-[#10B981]" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#F43F5E]" />
            )}
            <div>
              <h2 className="text-sm font-semibold text-white">
                Deterministic React TSX Export
              </h2>
              <p className="text-xs text-[#9CA3AF]">
                {passed
                  ? "8대 Lint 무결점 검증 통과 · 결정론적 단일 파일 컴파일 완료"
                  : `Lint 위반 ${lintReport?.violations.length ?? 0}건이 해결되어야 Export할 수 있습니다.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-[#1E1E1E] p-0.5 rounded-md border border-[#3E3E3E] text-[11px]">
              <button
                type="button"
                onClick={() => setStyleFormat("inline")}
                className={`px-2 py-1 rounded cursor-pointer ${
                  styleFormat === "inline"
                    ? "bg-[#383838] text-white font-semibold"
                    : "text-[#9CA3AF] hover:text-white"
                }`}
              >
                Zero-Dep Inline
              </button>
              <button
                type="button"
                onClick={() => setStyleFormat("tailwind")}
                className={`px-2 py-1 rounded cursor-pointer ${
                  styleFormat === "tailwind"
                    ? "bg-[#383838] text-white font-semibold"
                    : "text-[#9CA3AF] hover:text-white"
                }`}
              >
                Tailwind + Tokens
              </button>
            </div>

            <label className="flex items-center gap-1.5 text-[11px] text-[#D4D4D8] cursor-pointer px-2 py-1 rounded bg-[#1E1E1E] border border-[#3E3E3E]">
              <input
                type="checkbox"
                checked={includePreviewBar}
                onChange={(e) => setIncludePreviewBar(e.target.checked)}
                className="accent-[#0D99FF]"
              />
              <span>프리뷰 바 포함</span>
            </label>

            <button
              type="button"
              disabled={!passed}
              onClick={handleCopy}
              className="h-8 px-3 rounded-md bg-[#383838] hover:bg-[#444444] disabled:opacity-40 disabled:cursor-not-allowed border border-[#3E3E3E] text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>복사됨</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>클립보드 복사</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!passed}
              onClick={handleDownload}
              className="h-8 px-3 rounded-md bg-[#0D99FF] hover:bg-[#0B87E3] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>.tsx 다운로드</span>
            </button>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-md text-[#9CA3AF] hover:text-white hover:bg-[#383838] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 bg-[#1E1E1E] space-y-3">
          {passed && backendButtons.length > 0 && (
            <div className="p-2.5 rounded-lg bg-[#0D99FF]/10 border border-[#0D99FF]/35 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-semibold text-[#60A5FA]">
                백엔드 API 연결 ({backendButtons.length}건)
              </span>
              {backendButtons.map((btn) => (
                <span
                  key={btn.id}
                  className="px-2 py-0.5 rounded bg-[#1E1E1E] border border-[#3E3E3E] font-mono text-[10px] text-[#E4E4E7]"
                >
                  {btn.actionBinding?.backend?.method ?? "POST"}{" "}
                  {btn.actionBinding?.backend?.endpoint} · {btn.textContent || btn.name}
                </span>
              ))}
              <span className="text-[10px] text-[#9CA3AF] ml-auto">
                props: apiBaseUrl / authToken / onAction 지원
              </span>
            </div>
          )}
          {passed ? (
            <pre className="text-xs font-mono text-[#E4E4E7] leading-relaxed whitespace-pre-wrap">
              <code>{compiledCode}</code>
            </pre>
          ) : (
            <div className="space-y-2.5">
              {(lintReport?.violations ?? []).map((v, idx) => (
                <div
                  key={`${v.ruleId}-${idx}`}
                  className="p-3 rounded-lg bg-[#F43F5E]/10 border border-[#F43F5E]/30 text-xs space-y-1"
                >
                  <div className="font-mono font-bold text-[#FB7185]">
                    {v.ruleId} {v.nodeId ? `· ${v.nodeId}` : ""}
                  </div>
                  <div className="text-[#FECDD3]">{v.message}</div>
                  <div className="text-[#FDA4AF]/80">해결 가이드: {v.fixHint}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

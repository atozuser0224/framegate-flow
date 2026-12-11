import { useEffect, useState } from "react";
import { Check, Copy, RefreshCw, Smartphone, Wifi, X } from "lucide-react";
import QRCode from "qrcode";
import { useFigmaStore } from "../store/useFigmaStore";

interface PairingInfo {
  hostName: string;
  hostIps: string[];
  wsPort: number;
  webPort: number;
  wsUrls: string[];
  mobileWebUrls: string[];
  projectName: string;
  pageCount: number;
}

export function MobileConnectModal() {
  const open = useFigmaStore((s) => s.mobileConnectModalOpen);
  const setOpen = useFigmaStore((s) => s.setMobileConnectModalOpen);
  const pcWsUrl = useFigmaStore((s) => s.pcWsUrl);
  const showToast = useFigmaStore((s) => s.showToast);
  const setUiModeOverride = useFigmaStore((s) => s.setUiModeOverride);

  const [pairing, setPairing] = useState<PairingInfo | null>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [qrSvg, setQrSvg] = useState<string>("");
  const [qrMode, setQrMode] = useState<"browser" | "app">("browser");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadPairingInfo = async () => {
    setLoading(true);
    try {
      let baseHttp = "http://localhost:4821";
      try {
        const u = new URL(pcWsUrl || "ws://localhost:4821");
        baseHttp = `http://${u.hostname}:${u.port || "4821"}`;
      } catch {
        // fallback localhost:4821
      }
      const res = await fetch(`${baseHttp}/api/pairing-info`);
      if (res.ok) {
        const data = (await res.json()) as PairingInfo;
        setPairing(data);
        setSelectedIdx(0);
      }
    } catch {
      setPairing(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void loadPairingInfo();
  }, [open]);

  const activeWsUrl =
    pairing?.wsUrls[selectedIdx] ?? "ws://127.0.0.1:4821";
  const activeMobileWebUrl =
    pairing?.mobileWebUrls[selectedIdx] ??
    `http://127.0.0.1:4820/?mode=mobile&ws=${encodeURIComponent(activeWsUrl)}`;
  const qrPayload = qrMode === "browser" ? activeMobileWebUrl : activeWsUrl;

  useEffect(() => {
    if (!open || !qrPayload) return;
    let cancelled = false;
    QRCode.toString(qrPayload, {
      type: "svg",
      margin: 1,
      width: 196,
      color: { dark: "#111827", light: "#FFFFFF" }
    })
      .then((svg) => {
        if (!cancelled) setQrSvg(svg);
      })
      .catch(() => {
        if (!cancelled) setQrSvg("");
      });
    return () => {
      cancelled = true;
    };
  }, [open, qrPayload]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  if (!open) return null;

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      showToast("모바일 연결 주소를 클립보드에 복사했어요.");
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div
      data-testid="mobile-connect-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#252529] border border-[#3E3E3E] shadow-2xl overflow-hidden text-white"
      >
        <div className="px-4 py-3 border-b border-[#3E3E3E] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#0D99FF]/20 border border-[#0D99FF]/50 flex items-center justify-center">
              <Smartphone className="w-4 h-4 text-[#60A5FA]" />
            </div>
            <div>
              <h2 className="text-xs font-bold">모바일 앱 · QR 실시간 연동</h2>
              <p className="text-[10px] text-[#9CA3AF]">
                같은 Wi-Fi의 스마트폰에서 PC 캔버스를 실시간으로 수정합니다
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded text-[#9CA3AF] hover:text-white hover:bg-[#383838] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          {/* QR 대상 모드 토글 */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center bg-[#1E1E1E] p-0.5 rounded-lg border border-[#3E3E3E] flex-1">
              <button
                type="button"
                onClick={() => setQrMode("browser")}
                className={`flex-1 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                  qrMode === "browser" ? "bg-[#0D99FF] text-white" : "text-[#9CA3AF]"
                }`}
              >
                QR · 폰 브라우저 바로 열기
              </button>
              <button
                type="button"
                onClick={() => setQrMode("app")}
                className={`flex-1 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                  qrMode === "app" ? "bg-[#A259FF] text-white" : "text-[#9CA3AF]"
                }`}
              >
                APK · PC WS 주소 복사
              </button>
            </div>
            <button
              type="button"
              onClick={loadPairingInfo}
              title="네트워크 IP 새로고침"
              className="p-1.5 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E] text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>

          {/* QR 코드 박스 */}
          <div className="flex flex-col items-center gap-2 py-2 bg-[#1E1E1E] rounded-xl border border-[#3E3E3E]">
            {qrSvg ? (
              <div
                className="p-2.5 bg-white rounded-xl shadow-md"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            ) : (
              <div className="w-[196px] h-[196px] flex items-center justify-center text-xs text-[#71717A]">
                QR 생성 중...
              </div>
            )}
            <div className="text-[10px] text-[#9CA3AF] flex items-center gap-1">
              <Wifi className="w-3 h-3 text-[#10B981]" />
              <span>
                {pairing
                  ? `${pairing.hostName} · ${pairing.pageCount}개 화면 실시간 동기화 대기`
                  : "로컬 PC 서버 주소 확인 중"}
              </span>
            </div>
          </div>

          {/* 네트워크 어댑터 선택 (여러 IP 있을 때) */}
          {pairing && pairing.hostIps.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] text-[#9CA3AF]">PC 로컬 IP 어댑터 선택</div>
              <div className="flex flex-wrap gap-1">
                {pairing.hostIps.map((ip, idx) => (
                  <button
                    key={ip}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono border cursor-pointer ${
                      selectedIdx === idx
                        ? "bg-[#0D99FF]/20 border-[#0D99FF] text-white"
                        : "bg-[#1E1E1E] border-[#3E3E3E] text-[#A1A1AA]"
                    }`}
                  >
                    {ip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 연결 주소 복사 카드 */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E]">
              <div className="min-w-0">
                <div className="text-[9px] text-[#9CA3AF]">모바일 앱(APK) 입력용 PC 주소</div>
                <div className="text-[11px] font-mono text-[#6EE7B7] truncate">
                  {activeWsUrl}
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyText("ws", activeWsUrl)}
                className="px-2 py-1 rounded bg-[#2C2C2C] hover:bg-[#383838] text-[10px] flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedKey === "ws" ? (
                  <Check className="w-3 h-3 text-[#10B981]" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>복사</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E]">
              <div className="min-w-0">
                <div className="text-[9px] text-[#9CA3AF]">모바일 웹/PWA 바로 접속 URL</div>
                <div className="text-[11px] font-mono text-[#93C5FD] truncate">
                  {activeMobileWebUrl}
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyText("web", activeMobileWebUrl)}
                className="px-2 py-1 rounded bg-[#2C2C2C] hover:bg-[#383838] text-[10px] flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedKey === "web" ? (
                  <Check className="w-3 h-3 text-[#10B981]" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>복사</span>
              </button>
            </div>
          </div>

          <div className="pt-1 flex items-center justify-between gap-2">
            <button
              type="button"
              data-testid="switch-to-mobile-preview-btn"
              onClick={() => {
                setUiModeOverride("mobile");
                setOpen(false);
              }}
              className="flex-1 h-8 rounded-lg bg-[#383838] hover:bg-[#444444] border border-[#3E3E3E] text-[11px] font-medium text-white cursor-pointer"
            >
              현재 창에서 모바일 앱 UI 미리보기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

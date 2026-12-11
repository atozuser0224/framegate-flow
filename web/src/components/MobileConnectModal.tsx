import { useEffect, useState } from "react";
import {
  Check,
  Cloud,
  Copy,
  ExternalLink,
  Loader2,
  LogOut,
  RefreshCw,
  Smartphone,
  Wifi,
  X
} from "lucide-react";
import QRCode from "qrcode";
import {
  DEFAULT_ORACLE_RELAY_URL,
  useFigmaStore
} from "../store/useFigmaStore";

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
  const cloudRelayStatus = useFigmaStore((s) => s.cloudRelayStatus);
  const startPcCloudAuth = useFigmaStore((s) => s.startPcCloudAuth);
  const logoutPcCloudAuth = useFigmaStore((s) => s.logoutPcCloudAuth);
  const showToast = useFigmaStore((s) => s.showToast);
  const setUiModeOverride = useFigmaStore((s) => s.setUiModeOverride);

  const [section, setSection] = useState<"cloud" | "lan">("cloud");
  const [relayInput, setRelayInput] = useState(
    cloudRelayStatus?.relayUrl || DEFAULT_ORACLE_RELAY_URL
  );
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
        if (u.protocol === "ws:") {
          baseHttp = `http://${u.hostname}:${u.port || "4821"}`;
        }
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

  const activeWsUrl = pairing?.wsUrls[selectedIdx] ?? "ws://127.0.0.1:4821";
  const activeMobileWebUrl =
    pairing?.mobileWebUrls[selectedIdx] ??
    `http://127.0.0.1:4820/?mode=mobile&ws=${encodeURIComponent(activeWsUrl)}`;

  const cloudMobileWebUrl = `${(
    cloudRelayStatus?.relayUrl || relayInput || DEFAULT_ORACLE_RELAY_URL
  ).replace(/\/$/, "")}/?mode=mobile`;

  const qrPayload =
    section === "cloud"
      ? cloudRelayStatus?.status === "pending_auth" &&
        cloudRelayStatus.verificationUrl
        ? cloudRelayStatus.verificationUrl
        : cloudMobileWebUrl
      : qrMode === "browser"
        ? activeMobileWebUrl
        : activeWsUrl;

  useEffect(() => {
    if (!open || !qrPayload) return;
    let cancelled = false;
    QRCode.toString(qrPayload, {
      type: "svg",
      margin: 1,
      width: 184,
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
      showToast("주소를 클립보드에 복사했어요.");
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
              <h2 className="text-xs font-bold">모바일 앱 · 오라클 Google 연동</h2>
              <p className="text-[10px] text-[#9CA3AF]">
                Google 계정으로 PC와 폰을 어디서나 실시간 연동합니다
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
          {/* 상단 연결 방식 탭 */}
          <div className="flex items-center bg-[#1E1E1E] p-0.5 rounded-lg border border-[#3E3E3E]">
            <button
              type="button"
              data-testid="tab-cloud-relay"
              onClick={() => setSection("cloud")}
              className={`flex-1 py-1.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                section === "cloud" ? "bg-[#0D99FF] text-white" : "text-[#9CA3AF]"
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>오라클 · Google 계정 연동</span>
            </button>
            <button
              type="button"
              data-testid="tab-lan-direct"
              onClick={() => setSection("lan")}
              className={`flex-1 py-1.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                section === "lan" ? "bg-[#10B981] text-white" : "text-[#9CA3AF]"
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>로컬 Wi-Fi 직접 연결</span>
            </button>
          </div>

          {section === "cloud" ? (
            <div className="space-y-3" data-testid="cloud-google-connect-section">
              <div className="p-3 rounded-xl bg-[#1E1E1E] border border-[#3E3E3E] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#E4E4E7]">
                    PC 오라클 릴레이 상태
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      cloudRelayStatus?.connected
                        ? "bg-[#10B981]/20 text-[#6EE7B7] border border-[#10B981]/40"
                        : cloudRelayStatus?.status === "pending_auth"
                          ? "bg-[#F59E0B]/20 text-[#FCD34D] border border-[#F59E0B]/40"
                          : "bg-[#383838] text-[#9CA3AF]"
                    }`}
                  >
                    {cloudRelayStatus?.connected
                      ? "연결됨"
                      : cloudRelayStatus?.status === "pending_auth"
                        ? "Google 승인 대기"
                        : cloudRelayStatus?.status === "connecting"
                          ? "연결 중..."
                          : "미연동"}
                  </span>
                </div>

                <input
                  type="text"
                  value={relayInput}
                  onChange={(e) => setRelayInput(e.target.value)}
                  placeholder={DEFAULT_ORACLE_RELAY_URL}
                  className="w-full h-8 px-2.5 rounded-lg bg-[#252529] border border-[#3E3E3E] text-[11px] font-mono text-[#93C5FD] focus:outline-none focus:border-[#0D99FF]"
                />

                {cloudRelayStatus?.account ? (
                  <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#10B981]/10 border border-[#10B981]/30">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-white truncate">
                        {cloudRelayStatus.account.name}
                      </div>
                      <div className="text-[10px] font-mono text-[#6EE7B7] truncate">
                        {cloudRelayStatus.account.email}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={logoutPcCloudAuth}
                      className="px-2 py-1 rounded bg-[#2C2C2C] hover:bg-[#F43F5E]/25 text-[10px] text-[#FDA4AF] flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <LogOut className="w-3 h-3" />
                      <span>해제</span>
                    </button>
                  </div>
                ) : cloudRelayStatus?.status === "pending_auth" &&
                  cloudRelayStatus.verificationUrl ? (
                  <div className="space-y-2 p-2.5 rounded-lg bg-[#0D99FF]/10 border border-[#0D99FF]/40">
                    <div className="text-[11px] text-[#E4E4E7] flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#60A5FA] shrink-0" />
                      <span>Google 로그인 후 '이 기기 승인'을 완료하세요</span>
                    </div>
                    <a
                      href={cloudRelayStatus.verificationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full h-8 rounded-lg bg-[#0D99FF] hover:bg-[#0B87E3] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Google 계정 로그인 창 열기</span>
                    </a>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="pc-google-login-btn"
                    onClick={() => startPcCloudAuth(relayInput)}
                    className="w-full h-9 rounded-lg bg-[#0D99FF] hover:bg-[#0B87E3] text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Google 계정으로 PC 오라클 연동하기</span>
                  </button>
                )}
              </div>

              {/* 모바일 폰 접속 QR */}
              <div className="flex flex-col items-center gap-2 py-2.5 bg-[#1E1E1E] rounded-xl border border-[#3E3E3E]">
                {qrSvg ? (
                  <div
                    className="p-2 bg-white rounded-xl shadow-md"
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                  />
                ) : null}
                <div className="text-[10px] text-[#9CA3AF] text-center px-3">
                  {cloudRelayStatus?.status === "pending_auth"
                    ? "QR을 스캔해 모바일에서 Google 승인을 완료할 수도 있어요"
                    : "모바일에서 같은 Google 계정으로 로그인하면 LTE/5G에서도 즉시 연동됩니다"}
                </div>
                <div className="w-full px-3 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-[#93C5FD] truncate">
                    {cloudMobileWebUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText("cloud-web", cloudMobileWebUrl)}
                    className="px-2 py-0.5 rounded bg-[#2C2C2C] text-[10px] flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    {copiedKey === "cloud-web" ? (
                      <Check className="w-3 h-3 text-[#10B981]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>복사</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center bg-[#1E1E1E] p-0.5 rounded-lg border border-[#3E3E3E] flex-1">
                  <button
                    type="button"
                    onClick={() => setQrMode("browser")}
                    className={`flex-1 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                      qrMode === "browser" ? "bg-[#0D99FF] text-white" : "text-[#9CA3AF]"
                    }`}
                  >
                    QR · 폰 브라우저
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrMode("app")}
                    className={`flex-1 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                      qrMode === "app" ? "bg-[#A259FF] text-white" : "text-[#9CA3AF]"
                    }`}
                  >
                    APK · 로컬 WS 주소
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

              <div className="flex flex-col items-center gap-2 py-2 bg-[#1E1E1E] rounded-xl border border-[#3E3E3E]">
                {qrSvg ? (
                  <div
                    className="p-2 bg-white rounded-xl shadow-md"
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                  />
                ) : null}
                <div className="text-[10px] text-[#9CA3AF] flex items-center gap-1">
                  <Wifi className="w-3 h-3 text-[#10B981]" />
                  <span>
                    {pairing
                      ? `${pairing.hostName} · ${pairing.pageCount}개 화면`
                      : "로컬 PC 서버 주소 확인 중"}
                  </span>
                </div>
              </div>

              {pairing && pairing.hostIps.length > 0 && (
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
              )}

              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#1E1E1E] border border-[#3E3E3E]">
                <span className="text-[11px] font-mono text-[#6EE7B7] truncate">
                  {activeWsUrl}
                </span>
                <button
                  type="button"
                  onClick={() => copyText("ws", activeWsUrl)}
                  className="px-2 py-1 rounded bg-[#2C2C2C] text-[10px] flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedKey === "ws" ? (
                    <Check className="w-3 h-3 text-[#10B981]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>복사</span>
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            data-testid="switch-to-mobile-preview-btn"
            onClick={() => {
              setUiModeOverride("mobile");
              setOpen(false);
            }}
            className="w-full h-8 rounded-lg bg-[#383838] hover:bg-[#444444] border border-[#3E3E3E] text-[11px] font-medium text-white cursor-pointer"
          >
            현재 창에서 모바일 앱 UI 미리보기
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Copy,
  Download,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from "lucide-react";
import { getCookie, setCookie } from "@/lib/persistence";
import {
  isIOSDevice,
  isPushSupported,
  isStandalonePWA,
  subscribeToPushNotifications,
} from "@/lib/push";

const PWA_DISMISSED_KEY = "hatim_pwa_prompt_dismissed_v1";
const PWA_INSTALLED_KEY = "hatim_pwa_installed_v1";

function persistFlag(key: string) {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(key, "1");
    } catch {
      // ignore
    }
  }
  setCookie(key, "1", 365);
}

function readFlag(key: string): boolean {
  if (typeof window !== "undefined") {
    try {
      if (window.localStorage.getItem(key) === "1") return true;
    } catch {
      // ignore
    }
  }
  return getCookie(key) === "1";
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaInstallPromptProps {
  participantId: string | null;
  participantName: string | null;
  inRoom?: boolean;
}

export function PwaInstallPrompt({
  participantId,
  participantName,
  inRoom = false,
}: PwaInstallPromptProps) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [clientEnv, setClientEnv] = useState<{
    ready: boolean;
    standalone: boolean;
    previouslyInstalled: boolean;
    previouslyDismissed: boolean;
    iosDevice: boolean;
    isIosSafari: boolean;
    pushGranted: boolean;
  }>({
    ready: false,
    standalone: false,
    previouslyInstalled: false,
    previouslyDismissed: false,
    iosDevice: false,
    isIosSafari: true,
    pushGranted: false,
  });
  const [copied, setCopied] = useState(false);
  const [pushStatus, setPushStatus] = useState<string | null>(null);
  const [pushGrantedOverride, setPushGrantedOverride] = useState(false);

  const standalone = installed || clientEnv.standalone;
  const iosDevice = clientEnv.iosDevice;
  const isIosSafari = clientEnv.isIosSafari;
  const pushGranted = pushGrantedOverride || clientEnv.pushGranted;

  function handleDismiss() {
    persistFlag(PWA_DISMISSED_KEY);
    setDismissed(true);
  }

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      const ios = isIOSDevice();
      const nonSafari =
        ios && typeof navigator !== "undefined"
          ? /CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent)
          : false;
      let isStandalone = isStandalonePWA();

      // Kurulu ilgili uygulama varsa (Android/Desktop Chrome) otomatik algıla
      const navWithApps = navigator as Navigator & {
        getInstalledRelatedApps?: () => Promise<unknown[]>;
      };
      if (!isStandalone && navWithApps.getInstalledRelatedApps) {
        try {
          const apps = await navWithApps.getInstalledRelatedApps();
          if (Array.isArray(apps) && apps.length > 0) isStandalone = true;
        } catch {
          // ignore
        }
      }

      if (isStandalone) {
        persistFlag(PWA_INSTALLED_KEY);
      }

      setClientEnv({
        ready: true,
        standalone: isStandalone,
        previouslyInstalled: readFlag(PWA_INSTALLED_KEY),
        previouslyDismissed: readFlag(PWA_DISMISSED_KEY),
        iosDevice: ios,
        isIosSafari: !nonSafari,
        pushGranted:
          typeof Notification !== "undefined" &&
          Notification.permission === "granted",
      });
    }, 0);

    // Service Worker'ı Safari HTTP önbelleğini aşarak kaydet ve öne gelince otomatik güncelle
    let removeSwListeners = () => {};
    let refreshing = false;
    let lastVersionCheck = 0;

    const triggerReloadOnce = (reasonKey?: string) => {
      if (refreshing) return;
      if (reasonKey) {
        try {
          if (window.sessionStorage.getItem("hatim_reloaded_build") === reasonKey) {
            return;
          }
          window.sessionStorage.setItem("hatim_reloaded_build", reasonKey);
        } catch {
          // ignore
        }
      }
      refreshing = true;
      window.location.reload();
    };

    const checkServerBuildVersion = async (swReg?: ServiceWorkerRegistration) => {
      const clientBuildId = process.env.NEXT_PUBLIC_BUILD_ID;
      if (!clientBuildId) return;
      const now = Date.now();
      if (now - lastVersionCheck < 15_000) return;
      lastVersionCheck = now;

      try {
        const res = await fetch(`/api/version?t=${now}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { buildId?: string };
        if (data.buildId && data.buildId !== clientBuildId) {
          if (swReg) {
            await swReg.update().catch(() => undefined);
          }
          triggerReloadOnce(data.buildId);
        }
      } catch {
        // ağ yoksa sessiz geç
      }
    };

    if ("serviceWorker" in navigator) {
      const hadController = Boolean(navigator.serviceWorker.controller);

      const onControllerChange = () => {
        if (!hadController) return;
        triggerReloadOnce();
      };
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        onControllerChange
      );

      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((reg) => {
          void reg.update();
          void checkServerBuildVersion(reg);

          const checkUpdate = () => {
            if (document.visibilityState === "visible") {
              void reg.update();
              void checkServerBuildVersion(reg);
            }
          };
          document.addEventListener("visibilitychange", checkUpdate);
          window.addEventListener("focus", checkUpdate);
          window.addEventListener("pageshow", checkUpdate);

          removeSwListeners = () => {
            navigator.serviceWorker.removeEventListener(
              "controllerchange",
              onControllerChange
            );
            document.removeEventListener("visibilitychange", checkUpdate);
            window.removeEventListener("focus", checkUpdate);
            window.removeEventListener("pageshow", checkUpdate);
          };
        })
        .catch(() => undefined);
    } else {
      void checkServerBuildVersion();
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      persistFlag(PWA_INSTALLED_KEY);
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.clearTimeout(timer);
      removeSwListeners();
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (dismissed || !clientEnv.ready || clientEnv.previouslyDismissed) {
    return null;
  }

  async function handleAndroidInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      persistFlag(PWA_INSTALLED_KEY);
      setInstalled(true);
      setDeferredPrompt(null);
    }
  }

  async function handleCopyLink() {
    if (typeof window === "undefined") return;
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleEnableNotifications() {
    if (!participantId || !participantName) return;
    const res = await subscribeToPushNotifications(participantId, participantName);
    setPushStatus(res.message);
    if (res.ok) setPushGrantedOverride(true);
  }

  if (installed) {
    return (
      <div className="no-print mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[#1B7A3E]/35 bg-[#EAF7EE] px-4 py-3 text-xs text-[#1B7A3E]">
        <div className="flex items-center gap-2 font-semibold">
          <CheckCircle2 className="h-4 w-4" />
          Uygulama cihazınıza yüklendi! Artık ana ekranınızdan tek dokunuşla açabilirsiniz.
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Kapat"
          className="rounded-lg p-1 hover:bg-[#1B7A3E]/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  // Zaten kuruluysa (standalone veya daha önce kurulduysa) yükleme banner'ı ASLA gösterme
  if (standalone || clientEnv.previouslyInstalled) {
    if (pushGranted || !isPushSupported() || !participantId) return null;
    return (
      <div className="no-print mb-4 flex flex-col justify-between gap-3 rounded-2xl border border-[#C5A059]/45 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#113821]/10 p-2.5 text-[#113821]">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#113821]">
              Günlük Cüz Hatırlatmalarını Açın
            </div>
            <p className="text-xs text-[#14261C]/70">
              {pushStatus || "Her gün sıradaki cüzünüz ve bekleyen günler için cihazınıza bildirim gönderelim."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleEnableNotifications}
            className="rounded-xl bg-[#113821] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E20]"
          >
            Bildirimleri Aç
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-xl border border-[#113821]/15 px-3 py-2 text-xs text-[#14261C]/70"
          >
            Sonra
          </button>
        </div>
      </div>
    );
  }

  // Oda okuma ekranında veya Chrome/Desktop'ta yükleme penceresi mevcut değilken gereksiz yer kaplama
  if (inRoom) return null;

  // Apple iOS / iPadOS için akıllı 3 adımlı yönerge kartı
  if (iosDevice) {
    return (
      <div className="no-print mb-5 rounded-2xl border border-[#C5A059]/55 bg-gradient-to-r from-white to-[#FAF9F5] p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#113821] p-2.5 text-[#D4AF37]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#113821]">
                iPhone / iPad Uygulaması Olarak Yüklemek İster misiniz?
              </h2>
              <p className="mt-0.5 text-xs text-[#14261C]/70">
                Ana ekrana eklediğinizde tam ekran uygulama deneyimi ve iOS bildirimleri aktif olur; tüm işaretleriniz kalıcı saklanır.
              </p>

              {!isIosSafari ? (
                <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-950">
                  <span>
                    Apple cihazlarda uygulama kurulumu için bu adresi{" "}
                    <strong>Safari</strong> ile açmalısınız.
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-800 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    <Copy className="h-3 w-3" />
                    {copied ? "Kopyalandı ✓" : "Linki Kopyala"}
                  </button>
                </div>
              ) : (
                <div className="mt-2.5 grid gap-2 text-xs sm:grid-cols-3">
                  <div className="flex items-center gap-2 rounded-xl border border-[#113821]/10 bg-white px-3 py-2">
                    <Share className="h-4 w-4 shrink-0 text-[#113821]" />
                    <span>
                      1. Alt çubuktaki <strong>Paylaş</strong> simgesine dokunun
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-[#113821]/10 bg-white px-3 py-2">
                    <PlusSquare className="h-4 w-4 shrink-0 text-[#113821]" />
                    <span>
                      2. <strong>Ana Ekrana Ekle</strong> seçeneğine dokunun
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-[#113821]/10 bg-white px-3 py-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1B7A3E]" />
                    <span>
                      3. Sağ üstten <strong>Ekle</strong>&apos;ye basın
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Kapat"
            className="rounded-lg p-1 text-[#14261C]/50 hover:bg-[#113821]/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // Android / Masaüstü Chrome & Edge: Doğrudan yükleme istemi + yoksa tarayıcı menüsü ipucu
  return (
    <div className="no-print mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-[#C5A059]/55 bg-gradient-to-r from-white to-[#FAF9F5] p-4 shadow-sm sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-[#113821] p-2.5 text-[#D4AF37]">
          <Smartphone className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-[#113821]">
            HatimTakip&apos;i Cihazınıza Uygulama Olarak Yükleyin
          </h2>
          <p className="mt-0.5 text-xs text-[#14261C]/70">
            {deferredPrompt
              ? "Tek tıkla ana ekranınıza ekleyin; çevrimdışı açılır, günlük cüz bildirimi alır ve oturumunuzu asla unutmaz."
              : "Tarayıcı menüsünden (⋮) 'Uygulamayı Yükle' / 'Ana Ekrana Ekle' seçerek tam ekran uygulama gibi kullanabilirsiniz."}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleAndroidInstall}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#113821] px-4 py-2 text-xs font-bold text-white shadow transition hover:bg-[#1B5E20]"
          >
            <Download className="h-4 w-4 text-[#D4AF37]" />
            Uygulamayı Yükle
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          className="rounded-xl border border-[#113821]/15 bg-white px-3 py-2 text-xs font-medium text-[#14261C]/70 hover:bg-[#113821]/5"
        >
          Daha Sonra
        </button>
      </div>
    </div>
  );
}

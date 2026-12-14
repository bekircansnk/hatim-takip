export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function isIOSDevice(): boolean {
  if (typeof window === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

export function isStandalonePWA(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches ||
    window.matchMedia("(display-mode: window-controls-overlay)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true ||
    document.referrer.startsWith("android-app://")
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeToPushNotifications(
  participantId: string,
  participantName: string
): Promise<{ ok: boolean; message: string }> {
  if (!isPushSupported()) {
    if (isIOSDevice() && !isStandalonePWA()) {
      return {
        ok: false,
        message:
          "iPhone/iPad'de bildirim almak için önce Safari Paylaş menüsünden 'Ana Ekrana Ekle' yapıp uygulamayı oradan açmalısınız.",
      };
    }
    return {
      ok: false,
      message: "Bu tarayıcı Web Push bildirimlerini desteklemiyor.",
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return {
      ok: false,
      message: "Bildirim izni verilmedi. Tarayıcı ayarlarından izin verebilirsiniz.",
    };
  }

  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!publicKey) {
    // VAPID anahtarı yoksa yerel tarayıcı bildirim testi ile çalışır
    await registration.showNotification("HatimTakip Bildirimleri Açıldı", {
      body: `${participantName}, günlük cüz hatırlatmaları bu tarayıcıda aktif (VAPID anahtarı eklendiğinde sunucu push'u da devreye girer).`,
      icon: "/icon.svg",
    });
    return {
      ok: true,
      message:
        "Tarayıcı bildirim izni alındı! Sunucu push'u için .env dosyasına VAPID anahtarlarını ekleyin.",
    };
  }

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    const applicationServerKey = urlBase64ToUint8Array(publicKey);
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: applicationServerKey.buffer as ArrayBuffer,
    });
  }

  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      participantId,
      participantName,
      subscription: subscription.toJSON(),
      userAgent: navigator.userAgent,
    }),
  });

  if (!res.ok) {
    return { ok: false, message: "Abonelik sunucuya kaydedilemedi." };
  }

  return {
    ok: true,
    message: "Günlük cüz bildirimleri başarıyla aktifleştirildi!",
  };
}

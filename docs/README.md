# HatimTakip — Sistem Dokümantasyonu ve Teknik Referans (SSOT)

- **Canlı Adres:** https://hatim.pikselai.com/
- **Yedek Vercel Adresi:** https://hatim-takip-khaki.vercel.app/
- **Kısa Oda Bağlantı Formatı:** `https://hatim.pikselai.com/o/XXXX` (4 haneli sayısal oda kodu)
- **Proje Dizini:** `/Users/bekir/Uygulamalarim/HatimTakip`
- **Son Güncelleme:** 14.12.2026

---

## 1. Ürün Özeti ve 3 Hatim Modu

Uygulama, WhatsApp gruplarındaki dağınık cüz takibini ortadan kaldırmak için üyeliksiz, gerçek zamanlı ve her cihazda kalıcı çalışan 3 sade mod sunar:

| Mod | Kod (`mode`) | Nasıl Çalışır? | Bileşen |
| :--- | :--- | :--- | :--- |
| **Dönerli Hatim** | `donerli` | Oda sahibi sabit başlangıç tarihi belirler. Katılanlar yalnız adını ve 1–30 arası başlangıç cüzünü seçer. Her gün +1 cüz (30'dan 1'e döner) ilerler; geçmiş günler *"Okudunuz mu? / Bekliyor"* diye sorulur. 30 Cüz Panosu + Çizelge Modalı + Tebrik (Dua/Tebrik/Maşallah) içerir. | [PersonalCalendarTab.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/components/PersonalCalendarTab.tsx), [CuzBoardTab.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/components/CuzBoardTab.tsx) |
| **Cüz / Sayfa (Hibrit)** | `esnek` | Her cüz kendi içinde `1–5`, `6–10`, `11–15`, `16–20. Sayfa` olarak 4 parçaya bölünür. İsteyen tek tıkla **"Tüm Cüzü Al"** der, isteyen **"5'er Sayfa"** menüsünden parça seçer. | [FlexibleHatimView.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/components/FlexibleHatimView.tsx) |
| **Sure & Zikir** | `zikir` | Yâsîn-i Şerîf, Fetih, Salavat gibi toplu hedef adetli dağıtım ve okuma sayacı. | [ZikirHatimView.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/components/ZikirHatimView.tsx) |

---

## 2. Mimari ve Veri Akışı

### 2.1. Oda & Sabit Başlangıç Tarihi Sözleşmesi
- Oda oluşturulduğunda **4 haneli benzersiz sayısal kod** (`1000–9999`) üretilir ([persistence.ts](file:///Users/bekir/Uygulamalarim/HatimTakip/src/lib/persistence.ts)).
- Oda adı (ör. `Her Gün Bir Hatim`) ve sabit başlangıç tarihi Firestore'daki `hatim_rooms/{roomId}` dokümanında saklanır; 4 haneli kod yalnızca paylaşım ve `/o/XXXX` kısa linki içindir.
- Odaya katılan herkes tarih seçmez; tüm takvim hesaplamaları tek otorite olan `roomConfig.startDate` değerinden üretilir ([calendar.ts](file:///Users/bekir/Uygulamalarim/HatimTakip/src/lib/calendar.ts)).
- Linkle gelen kullanıcılar doğrudan **"Odaya Katıl (Yeni İsim)"** formunu görür; yazdığı isim odada zaten varsa sarı uyarı kartıyla **"Bundan Devam Et"** seçeneği sunulur ([OnboardingDialog.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/components/OnboardingDialog.tsx)).

### 2.2. Gerçek Zamanlı Bulut & 3-Katmanlı Yerel Kalıcılık
- **Birincil Veritabanı:** Firebase Firestore (`hatim-takip-69aed`, `eur3 Europe`).
  - `persistentLocalCache` + `persistentMultipleTabManager` aktif ([firebase.ts](file:///Users/bekir/Uygulamalarim/HatimTakip/src/lib/firebase.ts)) — her tıklama 0ms ekranda güncellenir ve `onSnapshot` ile tüm cihazlara anlık yansır.
  - Firestore `setDoc()` öncesinde `stripUndefined()` ile `undefined` alanlar temizlenir ([store.ts](file:///Users/bekir/Uygulamalarim/HatimTakip/src/lib/store.ts)).
  - Ana sayfa `subscribeCloudRooms()` ile buluttaki tüm odaları canlı çeker; Apple PWA (Safari tarayıcısından izole depolama) dahil hiçbir cihazda odalar kaybolmaz.
- **Yerel Kalıcılık (Asla Unutmayan Oturum):**
  - Aktif kullanıcı kimliği, kurucu yetkisi (`hatim_owner_rooms_v1`) ve ziyaret edilen/açılan tüm odalar (`hatim_recent_rooms_v1`, limitsiz) `localStorage` + `IndexedDB` + 1 yıllık `Cookie` üçlüsüne yazılır ve `navigator.storage.persist()` istenir.
- **Oda Yönetimi & Silme Yetkisi:**
  - Odayı kuran kişi kendi tarayıcısında PIN sormadan **Yönetici & Bildirim** sekmesini açar; başka cihazdan giren yönetici oda PIN'i (varsayılan `1453`) ile erişir ([AdminPanelTab.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/components/AdminPanelTab.tsx)).
  - Kurucu/yönetici oda adını, sabit başlangıç tarihini, PIN'i, katılımcıları düzenleyebilir veya **"Odayı Kalıcı Sil"** ile odayı ve alt koleksiyonlarını (`participants`, `segments`, `zikir`) tamamen silebilir.

---

## 3. PWA ve Safari Otomatik Güncelleme Standardı

1. **Akıllı Yükleme Banner'ı** ([PwaInstallPrompt.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/components/PwaInstallPrompt.tsx)):
   - Android/Chrome'da `beforeinstallprompt` ile doğrudan yükleme penceresi; iOS Safari'de 3 adımlı görsel yönerge.
   - Kurulu cihazlarda (`standalone`, `minimal-ui`, `window-controls-overlay`, `navigator.standalone`, `getInstalledRelatedApps()`) ve **"Daha Sonra"** diyenlerde kalıcı (`localStorage` + `Cookie`) gizlenir; oda içinde hiç gösterilmez.
2. **Safari PWA Otomatik Güncelleme** ([vercel.json](file:///Users/bekir/Uygulamalarim/HatimTakip/vercel.json), [sw.js](file:///Users/bekir/Uygulamalarim/HatimTakip/public/sw.js)):
   - `/sw.js` ve `/manifest.json` için `max-age=0, must-revalidate` + `Vercel-CDN-Cache-Control: no-cache` başlıkları uygulanır.
   - `sw.js` içinde HTML navigasyon istekleri (`req.mode === "navigate"`) `cache: "no-store"` ile daima ağdan alınır; her sürümde `CACHE_VERSION` artırılır ve eski önbellekler silinir.
   - İstemcide `register("/sw.js", { updateViaCache: "none" })` + `visibilitychange`/`focus`/`pageshow` olaylarında `reg.update()` + tek seferlik `controllerchange` yenilemesi çalışır.

---

## 4. Altyapı, Ortam Değişkenleri ve Yayın Akışı

### 4.1. Vercel & Firebase Ortamı (`bekircans-projects/hatim-takip`)
- **Custom Domain:** `https://hatim.pikselai.com/`
- **Firebase Projesi:** `hatim-takip-69aed` (Spark Ücretsiz Plan, Firestore `eur3`)
- **Firestore Kuralları:** [firestore.rules](file:///Users/bekir/Uygulamalarim/HatimTakip/firestore.rules) (`hatim_participants`, `hatim_rooms/{roomId}/{document=**}` okuma/yazma açık, `push_subscriptions` kapalı).
- **Tanımlı Vercel Production Değişkenleri:**
  - `NEXT_PUBLIC_FIREBASE_API_KEY` (`Config`)
  - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`
  - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:admin@pikselai.com`)
  - `NEXT_PUBLIC_ADMIN_PIN` (`1453`), `CRON_SECRET`
- **Günlük Bildirim Cron'u:** [vercel.json](file:///Users/bekir/Uygulamalarim/HatimTakip/vercel.json) (`0 6 * * *` -> TR 09:00) -> `/api/cron/daily-reminder` ([daily-reminder/route.ts](file:///Users/bekir/Uygulamalarim/HatimTakip/src/app/api/cron/daily-reminder/route.ts)).

### 4.2. Dağıtım (Canlı-First Kuralı)
Bu projede yerel sunucu (`localhost:3000`) açılmaz; her değişiklik derleme kontrolü sonrası doğrudan Vercel'e yayınlanır:

```bash
cd /Users/bekir/Uygulamalarim/HatimTakip
pnpm exec tsc --noEmit && pnpm lint && pnpm build
npx vercel --prod --yes
```

---

## 5. Dosya Kataloğu

| Dosya | Sorumluluk |
| :--- | :--- |
| [src/app/layout.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/app/layout.tsx) | Türkçe `lang="tr"`, OpenGraph (`hatim.pikselai.com`), PWA manifest ve ikon bağları |
| [src/app/o/[code]/page.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/app/o/[code]/page.tsx) | 4 haneli kısa oda URL rotası (`/o/XXXX`) |
| [src/types/hatim.ts](file:///Users/bekir/Uygulamalarim/HatimTakip/src/types/hatim.ts) | `Participant`, `RoomConfig`, `JuzSegmentClaim`, `ZikirEntry`, `ScheduleDay` tipleri |
| [src/lib/calendar.ts](file:///Users/bekir/Uygulamalarim/HatimTakip/src/lib/calendar.ts) | `Europe/Istanbul` tarih hesabı, dönüşümlü cüz motoru, sayfa aralıkları ve 30 cüz özetleri |
| [src/lib/firebase.ts](file:///Users/bekir/Uygulamalarim/HatimTakip/src/lib/firebase.ts) | `persistentLocalCache` destekli Firebase Firestore istemci bağlantısı |
| [src/lib/persistence.ts](file:///Users/bekir/Uygulamalarim/HatimTakip/src/lib/persistence.ts) | 3-katmanlı kalıcı hafıza (`localStorage` + `IndexedDB` + `Cookie`), 4 haneli oda kodu ve Türkçe isim normalizasyonu |
| [src/lib/store.ts](file:///Users/bekir/Uygulamalarim/HatimTakip/src/lib/store.ts) | Oda & katılımcı CRUD, `subscribeCloudRooms`, `deleteRoomCompletely`, `stripUndefined` |
| [src/lib/flexibleStore.ts](file:///Users/bekir/Uygulamalarim/HatimTakip/src/lib/flexibleStore.ts) | Hibrit cüz/sayfa (`segments`) ve sure/zikir (`zikir`) gerçek zamanlı Firestore deposu |
| [src/components/HatimApp.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/components/HatimApp.tsx) | Ana orkestratör, sekme yönetimi, paylaşım modalı ve yüzen paylaşım çubuğu |
| [src/components/LandingView.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/components/LandingView.tsx) | Odalarım paneli (Tümü/Açtıklarım/Katıldıklarım), 3-modlu oda kurma, katılım ve mini demo |
| [src/components/HatimDatePicker.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/components/HatimDatePicker.tsx) | Özel Türkçe ay takvimi seçici |
| [src/components/JuzGridPicker.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/components/JuzGridPicker.tsx) | Sade `1–30` numara ızgarası |
| [src/components/HatimIcons.tsx](file:///Users/bekir/Uygulamalarim/HatimTakip/src/components/HatimIcons.tsx) | Özel geometrik SVG ikonlar (`MushafMarkIcon`, `RubElHizbIcon`) |

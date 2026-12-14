# HatimTakip — Üyeliksiz Dönüşümlü Hatim, Cüz/Sayfa & Zikir PWA

> **Live / Canlı:** [https://hatim.pikselai.com/](https://hatim.pikselai.com/)  
> **License / Lisans:** [MIT](./LICENSE)

**HatimTakip**, aile, arkadaş ve topluluk gruplarının üyelik/şifre gerektirmeden kısa oda bağlantısı (`/o/XXXX`) ile bir araya gelip **Dönerli Hatim**, **Cüz / Sayfa Paylaşımı** ve **Sure & Zikir** takibi yapabildiği açık kaynaklı bir Next.js + Firebase PWA uygulamasıdır.

---

## Özellikler / Features

- **3 Hatim Modu:**
  - **Dönerli Hatim:** Oda kurucusunun belirlediği sabit başlangıç tarihinden itibaren 30 gün boyunca her gün `+1` cüz (`30 → 1` döngüsü) otomatik hesaplanır; geçmiş günler için **"Okudum / Bekliyor"** kontrolü sunulur.
  - **Cüz / Sayfa:** Her 20 sayfalık cüz `1, 2, 4, 5, 10` veya `20` sayfalık parçalara bölünerek paylaşılabilir.
  - **Sure & Zikir:** Aranabilir ve çoklu seçilebilir Sure, Salavat, Zikir ve Esmâü'l-Hüsnâ kataloğu ile hedef takibi.
- **Gizlilik İzolasyonu:** Açık oda dizini yoktur; kullanıcılar yalnızca kendi açtıkları veya linkiyle katıldıkları odaları görür (arşivleme destekli).
- **4 Katmanlı Kalıcı Kasa:** `localStorage`, `IndexedDB`, `CacheStorage` ve sıkıştırılmış ID çerezleri ile güncelleme ve cihaz yeniden başlatmalarında oda listesi korunur.
- **Otomatik Güncellenen PWA & Web Push:** Dinamik `/sw.js` ve `/api/version` ile Safari iOS/macOS ve Chrome PWA oturumları her dağıtımda otomatik güncellenir; `vercel.json` ile günlük TR `09:00` hatırlatma cron'u çalışır.

---

## Kurulum / Local Setup

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

### Ortam Değişkenleri (`.env.example`)
- `NEXT_PUBLIC_FIREBASE_*`: Firebase Console (Spark ücretsiz katman) Web App yapılandırması.
- `FIREBASE_SERVICE_ACCOUNT_KEY` (opsiyonel sunucu taraflı cron için).
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` & `VAPID_PRIVATE_KEY`: `npx web-push generate-vapid-keys` ile üretilir.
- `CRON_SECRET`: Vercel Cron endpoint doğrulama anahtarı.

> **Güvenlik Notu:** `.env.local` ve `.vercel` dizinleri `.gitignore` ile sürüm kontrolü dışında tutulur.

---

## Yol Haritası & Araştırma Dokümanları

- Fazlı geliştirme planı: [`docs/planlar/GOREV_HATIMTAKIP_V2_FAZLI_PLAN.md`](./docs/planlar/GOREV_HATIMTAKIP_V2_FAZLI_PLAN.md)
- Ürün ve PWA derin araştırma raporu: [`docs/arastirma/deep-research-1-urun-ve-pwa-stratejisi.md`](./docs/arastirma/deep-research-1-urun-ve-pwa-stratejisi.md)

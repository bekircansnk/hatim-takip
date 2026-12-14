# GOREV: HatimTakip V2 — Cihaz İzolasyonu, Sahiplik Zırhı, Esnek Sayfa/Zikir ve Araştırma Entegrasyonu (Fazlı Master Plan)

- **Tarih:** 14.12.2026
- **Proje Kökü:** `/Users/bekir/Uygulamalarim/25-HatimTakip`
- **Canlı Alan Adı:** `https://hatim.pikselai.com/`
- **İcra Stratejisi:** `TEK_AJAN` *(Çekirdek durum yönetimi ve bileşenler — `HatimApp.tsx`, `LandingView.tsx`, `FlexibleHatimView.tsx`, `ZikirHatimView.tsx`, `AdminPanelTab.tsx`, `persistence.ts`, `flexibleStore.ts`, `types/hatim.ts` — sıkı bağlı olduğu için tek ajan sıralı ve atomik ilerler.)*
- **Araştırma Referansı:** `docs/arastirma/deep-research-1-urun-ve-pwa-stratejisi.md` *(1. Derin Araştırma tamamlandı; 2. Derin Araştırma Büyük Cevşen & Nur Talebeleri eklendiğinde Faz 5b devreye alınır.)*

---

## Read-Set, Owned Files ve Shared Digest

| Bileşen / Katman | Rol & Sahiplik |
| :--- | :--- |
| `src/types/hatim.ts` | `RoomConfig`, `JuzSegmentClaim`, `ZikirEntry`, `ZikirReadingConfig` şema sözleşmeleri |
| `src/lib/persistence.ts` | 4 katmanlı kalıcı kasa (`localStorage`, `IndexedDB`, `CacheStorage`, sıkıştırılmış ID çerezi) + kalıcı `deviceId` |
| `src/lib/calendar.ts` | `buildJuzSegments()`, `getJuzRange()` (604 sayfa Diyanet/Medine Mushaf eşlemesi), `POPULAR_SURE_ZIKIR_PRESETS` |
| `src/lib/flexibleStore.ts` | Tahribatsız cüz/sayfa alımı, cihaz bazlı sahiplik doğrulaması, kalem bazlı zikir/tesbih toplu yazım |
| `src/components/HatimApp.tsx` | Oturum izolasyonu (`activeParticipant` fallback kaldırma), `roomConfigLoaded` kapısı, mod bazlı yönlendirme |
| `src/components/LandingView.tsx` | Oda oluşturma (`1/2/4/5/10/20` temiz sayfa kırılımı, çoklu sure/zikir kalem bazlı hedefler, `Oda Şifresi`) |
| `src/components/FlexibleHatimView.tsx` | İsme dayalı hızlı giriş, alım onay popup'ı, vazgeçme uyarı modalı, sahiplik kilidi, Mushaf derin linkleri |
| `src/components/ZikirHatimView.tsx` | Kalem bazlı ilerleme kartları, ayrı sure/zikir seçimi, hızlı adet çipleri (`1, 5, 10, 20, 50, 100`), onay/uyarı modalları, dijital tesbih |
| `src/components/AdminPanelTab.tsx` | Yönetici ayarlarında sayfa kırılımı değişikliği + uyarı onayı (tahribatsız kalan parça bölme), başkasının cüzüne müdahale kilidi |

---

## Faz 1 — Acil Hata Düzeltme: Cihaz İzolasyonu ve Mod Bazlı Giriş Ekranları

### Sorun Tanımı
1. Başka bir cihazdan paylaşılan `/o/XXXX` linkine girildiğinde `HatimApp.tsx` içindeki `activeParticipant` `activeId === null` iken `participants[0]` (oda kurucusu) üzerine düşüyor ve yeni kullanıcı oda sahibinin adıyla görünüyordu.
2. Firestore'dan `roomConfig` henüz gelmeden onboarding modalı açıldığı için `esnek` (Cüz/Sayfa) ve `zikir` (Sure & Zikir) odalarında bile Dönerli Hatim'in *"Başlangıç Cüzünüz"* ekranı çıkıyordu.

### Yapılacaklar
1. **Sıfır-Fallback Oturum İzolasyonu (`HatimApp.tsx`):**
   - `activeParticipant` hesaplamasından `?? participants[0]` geri dönüşü tamamen kaldırılır (`participants.find((p) => p.id === activeId) ?? null`).
   - Her cihaz/telefon için `persistence.ts` içinde `getOrCreateDeviceId()` eklenir ve 4 katmanlı kalıcı kasada (`localStorage`, `IndexedDB`, `CacheStorage`, çerez) saklanır.
2. **Firestore `roomConfigLoaded` Kapısı (`HatimApp.tsx`):**
   - `subscribeRoomConfig` ilk bulut veya yerel yanıtı vermeden hiçbir giriş modalı açılmaz.
3. **Mod Bazlı Sade Giriş Ekranları:**
   - **Dönerli Hatim (`donerli`):** Sabit oda başlangıç tarihi + Ad/Soyad + Başlangıç Cüzü.
   - **Cüz / Sayfa (`esnek`):** Yalnızca Ad/Soyad girişi (gereksiz cüz/tarih sorusu yok); kullanıcı adını yazar ve doğrudan cüz/sayfa seçmeye geçer.
   - **Sure & Zikir (`zikir`):** Yalnızca Ad/Soyad girişi; ardından sure/zikir seçip adet girer.

---

## Faz 2 — Sahiplik Zırhı, Alım Onay Popup'ı ve Vazgeçme Uyarısı (Dönerli Hariç)

### Kural
- **Dönerli Hatim hariç** (`esnek` ve `zikir` modlarında) hiçbir kullanıcı — **oda yöneticisi dâhil** — başka bir katılımcının aldığı cüz/sayfa veya sure/zikir payına müdahale edemez, "Okundu" durumunu değiştiremez veya silemez.

### Yapılacaklar
1. **Cihaz Kimliği Tabanlı Sahiplik (`ownerDeviceId`):**
   - `JuzSegmentClaim` ve `ZikirEntry` şemalarına `ownerDeviceId: string` alanı eklenir.
   - İşlem butonları (`Okudum` / `Bırak` / `Sil` / `+1`) yalnızca `claim.ownerDeviceId === myDeviceId` ise aktif olur (eski `ownerDeviceId` olmayan kayıtlarda geriye dönük isim eşleşmesi korunur).
2. **Alım Onay Popup'ı (Bottom Sheet / Modal):**
   - Cüz, sayfa parçası veya sure/zikir payı alınırken ekranda net bir onay penceresi açılır:
     - Seçilen bölüm (ör. `14. Cüz • Tamamı (1–20. Sayfa)`, `14. Cüz • 6–10. Sayfa`, veya `Yâsîn-i Şerîf • 100 Adet`)
     - Katılımcının adı (düzenlenebilir)
     - **"Onayla ve Al"** butonu (yanlış dokunuşları %100 engeller).
3. **Vazgeçme / Silme Uyarı Modalı:**
   - Alınmış bir cüzü/sayfayı veya zikri bırakırken/silerken tek tıkla silme yapılmaz; **"Bu okumadan vazgeçiyor musunuz?"** uyarı penceresi açılır ve onay istenir.

---

## Faz 3 — Cüz / Sayfa Bölme Temizliği, Yönetici Ayarları ve Tahribatsız Bölünme

### Yapılacaklar
1. **Özel Giriş Alanının Kaldırılması:**
   - `LandingView.tsx` içindeki `"Özel"` sayı girişi ve `FlexibleHatimView.tsx` içindeki sürekli açık sayfa bölme çubuğu kaldırılır.
   - Yalnızca net hazır kırılımlar bırakılır: **`1 Sayfa`**, **`2'şer`**, **`4'er`**, **`5'er (1 Hizb)`**, **`10 (Yarım Cüz)`**, **`20 (Tam Cüz)`**.
2. **Oda İçi Ayarı Yalnızca Yönetici Paneline Taşıma (`AdminPanelTab.tsx`):**
   - Sayfa kırılımı yalnızca oda açılırken ve sonradan **Ayarlar / Yönetici Paneli** içinde yöneticiler tarafından değiştirilebilir.
   - Değişiklik öncesinde yöneticiye onay uyarısı (*"Sayfa bölümü değiştirilsin mi? Daha önce alınan ve okunan parçalar korunur, yalnızca boş sayfalar yeniden bölünür."*) gösterilir.
3. **Tahribatsız Bölünme (Non-Destructive Re-Slicing):**
   - `JuzSegmentClaim` içine `startPage` ve `endPage` eklenir.
   - Yönetici sayfa bölümünü değiştirdiğinde daha önce alınmış veya okunmuş parçalar olduğu gibi korunur; yalnızca henüz alınmamış boş sayfalar yeni adıma göre dilimlenir.
4. **604 Sayfalık Mushaf Eşlemesi (1. Derin Araştırma Kazanımı):**
   - `getJuzRange()` ile Diyanet (`581–604` = 24 sayfa) / Medine (`582–604`) gerçek sayfa aralıkları gösterilir; kart detayına 1-tık `Quran.com` / `Diyanet Mushaf` harici okuma bağlantısı eklenir.

---

## Faz 4 — Çoklu Sure & Zikir: Kalem Bazlı Hedefler, Ayrı Seçim ve Hızlı Adet Çipleri

### Yapılacaklar
1. **Kalem Bazlı Hedef Yapısı (`ZikirReadingConfig`):**
   - `RoomConfig.readings?: { id: string; name: string; targetCount: number }[]` ve `ZikirEntry` için `readingId` / `readingName` eklenir.
   - `LandingView.tsx` içinde seçilen her Sure/Zikir **alt alta ayrı satır** olarak listelenir ve her biri için bağımsız hedef adet (`varsayılan: 20` + hızlı çipler `20, 41, 100, 313, 1000, 4444` + özel sayı girişi) belirlenir.
2. **Oda İçinde Ayrı Seçim & İlerleme Kartları (`ZikirHatimView.tsx`):**
   - Odadaki her sure/zikir için ayrı ilerleme kartı (`okunan / hedef`) gösterilir (ör. *Yâsîn-i Şerîf: 100*, *Fetih Suresi: 50*).
   - Katılımcılar hangi sure/zikirden pay almak istediğini ayrı ayrı seçer.
   - Adet seçimi için tıklanabilir hızlı çipler (`1, 5, 10, 20, 50, 100`) + manuel rakam girişi ve onay popup'ı sunulur.
3. **Dijital Tesbih & Toplu Yazım (1. Derin Araştırma Kazanımı):**
   - İsteğe bağlı dokunsal geri bildirimli tap-counter (`+1`, `-1 Geri Al`, yerel tamponlama ve toplu Firestore `increment(delta)` yazımı).

---

## Faz 5 — Araştırma Eklemeleri: Erişilebilirlik, Hatim Tamamlanma ve Büyük Cevşen / Nur Talebeleri

### Faz 5a — 1. Derin Araştırma Kazanımları
- **60+ Erişilebilirlik:** `>=48px` dokunma hedefleri, üst barda `Büyük Yazı (A+)` modu, `"Okudum"` sonrası 6 saniyelik Geri Al çubuğu.
- **WhatsApp Özet & Kurtarma Döngüsü:** Nazik eksik cüz özeti şablonu, `.ics` takvim hatırlatıcısı, `/kurtar` oda yedek linki.
- **Tamamlanma Ritüeli:** Çevrimdışı Hatim Duası modalı, Canvas durum paylaşım görseli, aynı `/o/XXXX` linkiyle 2. Hatim turuna geçiş, A4 yazdırma görünümü.

### Faz 5b — 2. Derin Araştırma (Büyük Cevşen & Nur Talebeleri — Rapor Sonrası)
- **Büyük Cevşen (Hizbü'l-Hakâik) Modülü:** Kur'an Sureleri, Cevşenü'l-Kebîr (`10/20/25/50/100` bab bölünmeli), Evrâd-ı Kudsiyye, Delâilü'n-Nûr, Sekîne (`19` defa), Tahmîdiye, Celcelûtiye ve Salavat bölümlerinin tekil/bölümlü paylaşımı.
- **Risale-i Nur Toplu Okuma Şablonları:** Günlük ders, Külliyat hatmi ve Üç Aylar / Kandil hazır şablon paketleri.

---

## Doğrulama Kapıları (Her Faz Sonrası)
- `cd /Users/bekir/Uygulamalarim/25-HatimTakip && pnpm exec tsc --noEmit && pnpm lint && pnpm build`
- `npx vercel --prod --yes` ile `https://hatim.pikselai.com/` canlı yayını ve `curl` HTTP 200 doğrulaması.

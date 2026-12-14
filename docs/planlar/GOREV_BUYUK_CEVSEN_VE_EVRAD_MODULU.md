# GOREV: Büyük Cevşen & Evrâd-Ezkâr Modülü (Çakışmasız Paralel Plan)

- **Tarih:** 14.12.2026
- **Proje Kökü:** `/Users/bekir/Uygulamalarim/25-HatimTakip`
- **Canlı Alan Adı:** `https://hatim.pikselai.com/`
- **İcra Stratejisi:** `TEK_AJAN` *(Bu görev, V2 Faz 1–4 planını yürüten 1. sohbet ile **%100 ayrık dosya sahipliği** sayesinde aynı anda paralel çalıştırılır; sıfır merge-conflict garantisi için yalnızca yeni bağımsız dosyalar üretir.)*
- **Araştırma Referansı:** `docs/arastirma/deep-research-2-buyuk-cevsen-ve-evrad.md`

---

## KESİN DOSYA KİLİDİ (Sıfır Çakışma Sözleşmesi)

### DOKUNULMAZ DOSYALAR (Sohbet 1'e Aittir — Kesinlikle Düzenlenmez)
Bu görev kapsamında aşağıdaki dosyalar yalnızca salt-okunur incelenebilir, **ASLA** değiştirilemez:
- `src/components/HatimApp.tsx`
- `src/components/LandingView.tsx`
- `src/components/FlexibleHatimView.tsx`
- `src/components/ZikirHatimView.tsx`
- `src/components/AdminPanelTab.tsx`
- `src/lib/persistence.ts`
- `src/lib/flexibleStore.ts`
- `src/lib/calendar.ts`
- `src/types/hatim.ts`

### SAHİPLENİLEN DOSYALAR (`Owned Files` — %100 Yeni Bağımsız Dosyalar)
| Dosya | Sorumluluk |
| :--- | :--- |
| `src/types/evrad.ts` | `BuyukCevsenSection`, `SplitMode`, `SplitPreset`, `DevotionalCatalogItem`, `ReadyMadeTemplate`, `EvradRoomConfig`, `EvradRoomItem`, `EvradClaim` tip sözleşmeleri |
| `src/lib/evradCatalog.ts` | `BUYUK_CEVSEN_SECTIONS`, `SURE_DUA_SALAVAT_ZIKIR_CATALOG`, `READY_MADE_TEMPLATES`, `RISALE_KULLIYAT_BOOKS` statik/katalog verileri |
| `src/lib/evradStore.ts` | Firestore (`hatim_evrad_rooms/{roomId}` + `claims` alt koleksiyonu) ve `localStorage`/`IndexedDB` yedeği, `getOrCreateEvradDeviceId()`, cihaz bazlı sahiplik kilidi, toplu increment yazımı |
| `src/components/evrad/EvradTemplateSelector.tsx` | Seçenek C (Hibrit): 8 hazır program vitrini + bölüm aç/kapa + bölüm içi akıllı kırılım seçici (`10/20/25/50/100` bab, `1/2/4` Delâilü'n-Nûr, özel hedefler) + oda oluşturma |
| `src/components/evrad/BuyukCevsenRoomView.tsx` | Akordeon kartlar + tek sabit sepet onay bandı + alım onay popup'ı + vazgeçme uyarı modalı + dinamik `[Kalan X'i Al]` çipi + `https://hatim.pikselai.com/evrad/XXXX` paylaşım |
| `src/app/evrad/page.tsx` | Bağımsız Büyük Cevşen & Evrâd giriş ve şablon seçici sayfası |
| `src/app/evrad/[code]/page.tsx` | Bağımsız oda sayfası (`/evrad/XXXX`) |

---

## Mimari & Özellik Gereksinimleri (2. Derin Araştırma Sentezi)

1. **Seçenek C — Hibrit (Akıllı Hazır Programlar + Esnek Bileşik Oda):**
   - **8 Hazır Şablon (`READY_MADE_TEMPLATES`):**
     1. *Büyük Cevşen Tam Hatmi* (Çekirdek 7 bölüm: 7 Kur'an Suresi, Cevşen `5 × 20` bab, Evrâd-ı Kudsiyye `2` yarım, Delâilü'n-Nûr `2` yarım, Sekîne `19`, 3 Kısa Münâcât, Münâcâtü'l-Kur'ân, Tahmîdiye, Hülâsatü'l-Hülâsa + Tazarru ve Niyâz; opsiyonel Celcelûtiye & Ashâb-ı Bedir/Uhud).
     2. *100 Bab Cevşen Paylaşımı* (`10, 20, 25, 50, 100` bab kırılımlı; son bab aralığına **101. Cevşen Duası** otomatik eklenir).
     3. *100 / 1000 Cevşen Şahs-ı Manevî Kampanyası* (Üç Aylar / umumi niyetler, çoklu tam Cevşen + opsiyonel `171` Sekîne).
     4. *Nur Talebeleri Haftalık Evradı* (Üstad'ın haftalık tertibi referanslı: Cevşen + Evrâd-ı Kudsiyye + Sekîne + Tahmîdiye + Veysel Karânî + Delâilü'n-Nûr + Münâcâtü'l-Kur'ân).
     5. *Şifa ve Sıkıntıdan Kurtuluş Paketi* (`41` Yâsîn + `4.444` Salât-ı Tefriciye + `19` Sekîne + Tahmîdiye + `450` Hasbünallah).
     6. *Merhum / Taziye Hatim Paketi* (`41` Yâsîn + `70.000` Kelime-i Tevhid + `1.000` İhlâs + `1.000` Salavât-ı Şerîfe + `1` Mülk Suresi).
     7. *Kandil ve Cuma Gecesi İhya Paketi* (`1.000` Salavât-ı Şerîfe + `100` Salât-ı Münciye + Yâsîn + Kehf + `1.000` Sübhânallâhi ve bihamdihî + `1.000` İstiğfar).
     8. *Risale-i Nur Günlük Okuma Grubu* (14 kitaplık Külliyat + yayınevi/sayfa standardı seçimi: `RNK`, `Envar`, `Serbest Sayfa`, günlük `5/10/15/20/30` sayfa).
2. **İtikadî & Usûlî Doğruluk Zırhı:**
   - Cevşen **100 bab** (`1001` isim/sıfat) + 101. Cevşen Duası olarak tanımlanır.
   - **Salât-ı Tefriciye = Salât-ı Nâriye** (`4.444`), **Salât-ı Münciye = Salâten Tüncînâ** (`1.000`) ayrımı net tutulur.
   - **Sekîne** (`19` tekrar / `171`), **Delâilü'n-Nûr** (`Tam` / `2 Yarım` / `4 Çeyrek` — 7 günlük Delâilü'l-Hayrât ile karıştırılmaz).
   - **Yâ Latîf** için `129` ve katları kullanılır (`1664` yazılmaz); **Şahmeran / Kadeh** gibi asılsız metinler kataloğa alınmaz; geleneksel sayılar için *"ümit ve tavsiye edilen gönüllü grup hedefi"* üslubu kullanılır.
3. **Sahiplik, Onay ve Tahribatsız UX:**
   - `ownerDeviceId` ile cihaz bazlı sahiplik kilidi (oda yöneticisi dâhil kimse başkasının aldığı parçayı/zikri değiştiremez veya silemez).
   - Alımda onay popup'ı (ve çoklu seçimde tek sabit alt sepet: *"Aldıklarım: ... — İsmini Yaz ve Onayla"*), bırakmada/silmede `"Bu okumadan vazgeçiyor musunuz?"` uyarısı.
   - Adetli kalemlerde hızlı çipler + dinamik `[Kalan X'i Al]` butonu.
   - Tüm paylaşım linkleri kanonik `https://hatim.pikselai.com/evrad/<kod>` üzerinden üretilir.

---

## Paralel Sonrası Birleştirme Adımı (Faz B — Her İki Sohbet Bittikten Sonra)
Sohbet 1 (`GOREV_HATIMTAKIP_V2_FAZLI_PLAN.md`) ve Sohbet 2 (bu plan) tamamlandıktan sonra yapılacak tek küçük bağlama:
- `LandingView.tsx` içine `/evrad` rotasına giden **"Büyük Cevşen & Evrâd"** 4. mod kartı/butonu eklenir (ve istenirse `HatimApp.tsx` içine bağlanır).

---

## Doğrulama Kapısı
- `cd /Users/bekir/Uygulamalarim/25-HatimTakip && pnpm exec tsc --noEmit && pnpm lint && pnpm build` hatasız geçmelidir.
- Yerel sunucu (`localhost:3000`) açılmaz; hazır olduğunda `npx vercel --prod --yes` ile canlıya alınıp `https://hatim.pikselai.com/evrad` HTTP `200` doğrulanır.

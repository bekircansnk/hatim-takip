# HatimTakip — Proje Kuralları (AGENTS.md)

1. **Canlı Domain & Yayın (Yerel Sunucu Açılmaz):**
   - Canlı adres: `https://hatim.pikselai.com/` (`bekircans-projects/hatim-takip`).
   - Bu projede test için yerel sunucu (`localhost:3000`) açılmaz; doğrulama `pnpm exec tsc --noEmit && pnpm lint && pnpm build` sonrası doğrudan `npx vercel --prod --yes` ile canlıda yapılır.
2. **Sıfır Sahte Veri & Teknik Dil Yasağı:**
   - Başlangıçta sahte katılımcı/oda (`seed`) eklenmez.
   - Arayüzde teknik durum rozetleri (`Tarayıcı Kaydı`, `Lokalden Buluta Aktar` vb.) gösterilmez; bulut senkronizasyonu arka planda tam otomatik çalışır.
3. **Oda & Tarih Tek Otorite Kuralı:**
   - Oda kodu 4 haneli sayısal koddur (`/o/XXXX`) ve yalnızca paylaşım içindir; ekranda kullanıcının yazdığı gerçek oda adı gösterilir.
   - Odanın başlangıç tarihi (`roomConfig.startDate`) oda kurucusu tarafından belirlenir ve odaya katılan herkes için sabittir; katılımcı yalnızca adını ve başlangıç cüzünü seçer.
4. **Kalıcı Hafıza & Yetki:**
   - Odalar sınırsızdır ve `localStorage` + `IndexedDB` + `Cookie` + Firestore `hatim_rooms` ile senkronize edilir.
   - Oda silme yetkisi yalnızca oda kurucusunda (`isRoomOwner`) veya oda PIN'ini bilen yöneticidedir.
5. **Safari PWA Güncelleme Kuralı:**
   - `public/sw.js` her değişiklikte `CACHE_VERSION` artırılır; `vercel.json` cache header'ları ve `updateViaCache: "none"` korunur.

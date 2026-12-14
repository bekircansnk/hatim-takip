import {
  JuzSegmentClaim,
  JuzSummary,
  Participant,
  ScheduleDay,
} from "@/types/hatim";

const MONTHS_TR = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
] as const;

const MONTHS_SHORT_TR = [
  "Oca",
  "Şub",
  "Mar",
  "Nis",
  "May",
  "Haz",
  "Tem",
  "Ağu",
  "Eyl",
  "Eki",
  "Kas",
  "Ara",
] as const;

const WEEKDAYS_TR = [
  "Pazar",
  "Pazartesi",
  "Salı",
  "Çarşamba",
  "Perşembe",
  "Cuma",
  "Cumartesi",
] as const;

/**
 * Europe/Istanbul saat diliminde bugünün YYYY-MM-DD değerini döndürür.
 */
export function getTodayIstanbulISO(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * YYYY-MM-DD tarihine gün ekler (UTC takvim aritmetiği ile DST/timezone kayması olmadan).
 */
export function addDaysISO(isoDate: string, daysToAdd: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + daysToAdd));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dt.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * YYYY-MM-DD tarihini Türkçe okunur formata çevirir.
 */
export function formatDateTR(isoDate: string): {
  formattedDate: string;
  shortDate: string;
  weekday: string;
} {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const monthIndex = dt.getUTCMonth();
  const dayNum = dt.getUTCDate();
  const weekday = WEEKDAYS_TR[dt.getUTCDay()];

  return {
    formattedDate: `${dayNum} ${MONTHS_TR[monthIndex]} ${dt.getUTCFullYear()}`,
    shortDate: `${dayNum} ${MONTHS_SHORT_TR[monthIndex]}`,
    weekday,
  };
}

/**
 * Kişinin kendi başlangıç tarihi ve başlangıç cüzüne göre 30 günlük dönüşümlü hatim takvimini üretir.
 * Örn: 2026-12-10 ve 27. cüz -> 27, 28, 29, 30, 1, 2, ..., 26 (8 Ocak 2027).
 */
export function generatePersonalSchedule(
  startDateISO: string,
  startJuz: number,
  todayISO: string = getTodayIstanbulISO()
): ScheduleDay[] {
  const safeStartJuz = Math.min(30, Math.max(1, Math.round(startJuz) || 1));
  const safeStartDate = /^\d{4}-\d{2}-\d{2}$/.test(startDateISO)
    ? startDateISO
    : todayISO;

  const days: ScheduleDay[] = [];
  for (let i = 0; i < 30; i++) {
    const dayNumber = i + 1;
    const isoDate = addDaysISO(safeStartDate, i);
    const juz = ((safeStartJuz - 1 + i) % 30) + 1;
    const { formattedDate, shortDate, weekday } = formatDateTR(isoDate);

    days.push({
      dayNumber,
      isoDate,
      formattedDate,
      shortDate,
      weekday,
      juz,
      isPast: isoDate < todayISO,
      isToday: isoDate === todayISO,
      isFuture: isoDate > todayISO,
    });
  }

  return days;
}

/**
 * Katılımcının bugünden önceki günlerde henüz okumadığı (readDays içinde olmayan) günleri döndürür.
 */
export function getOverduePendingDays(
  participant: Participant,
  todayISO: string = getTodayIstanbulISO()
): ScheduleDay[] {
  const schedule = generatePersonalSchedule(
    participant.startDate,
    participant.startJuz,
    todayISO
  );
  const readSet = new Set(participant.readDays);
  return schedule.filter((d) => d.isPast && !readSet.has(d.dayNumber));
}

/**
 * Katılımcının bugün okuması gereken cüzü döndürür (takvim dışındaysa null).
 */
export function getTodayScheduleDay(
  participant: Participant,
  todayISO: string = getTodayIstanbulISO()
): ScheduleDay | null {
  const schedule = generatePersonalSchedule(
    participant.startDate,
    participant.startJuz,
    todayISO
  );
  return schedule.find((d) => d.isToday) ?? null;
}

/**
 * Bitiş cüzünü hesaplar (örn: 27. cüzden başlayan 26. cüzde bitirir).
 */
export function getEndJuz(startJuz: number): number {
  const safe = Math.min(30, Math.max(1, Math.round(startJuz) || 1));
  return ((safe - 1 + 29) % 30) + 1;
}

export function getJuzRange(
  juz: number,
  edition: "diyanet" | "medine" = "diyanet"
): {
  startPage: number;
  endPage: number;
  pageCount: number;
  label: string;
  quranComUrl: string;
  diyanetUrl: string;
} {
  const safe = Math.min(30, Math.max(1, Math.round(juz) || 1));
  let startPage: number;
  let endPage: number;

  if (edition === "medine") {
    startPage = safe === 1 ? 1 : (safe - 1) * 20 + 2;
    endPage = safe === 30 ? 604 : safe * 20 + 1;
  } else {
    startPage = (safe - 1) * 20 + 1;
    endPage = safe === 30 ? 604 : safe * 20;
  }

  return {
    startPage,
    endPage,
    pageCount: endPage - startPage + 1,
    label: `${startPage}–${endPage}. sayfa`,
    quranComUrl: `https://quran.com/juz/${safe}`,
    diyanetUrl: "https://kuran.diyanet.gov.tr/mushaf",
  };
}

/**
 * Standart Mushaf'ta cüzün sayfa aralığını döndürür (örn: 2. Cüz -> "21–40. sayfalar", 30. Cüz -> "581–604. sayfalar").
 */
export function getJuzPageRange(juz: number): string {
  const { startPage, endPage } = getJuzRange(juz, "diyanet");
  return `${startPage}–${endPage}. sayfalar`;
}

export const ALLOWED_PAGE_STEPS = [1, 2, 4, 5, 10, 20] as const;

export interface JuzSegmentDef {
  segment: number;
  startPage: number;
  endPage: number;
  label: string;
  shortLabel: string;
}

/**
 * Her cüzdeki 20 sayfayı seçilen sayfa adımına (1..20) göre akıllıca böler.
 * 20'yi tam bölenlerde (1, 2, 4, 5, 10, 20) eşit parçalar, diğerlerinde (ör. 3) son parçada kalan sayfaları birleştirir.
 */
export function buildJuzSegments(pagesPerSegment = 5): JuzSegmentDef[] {
  const step = Math.max(1, Math.min(20, Math.round(pagesPerSegment || 5)));
  const result: JuzSegmentDef[] = [];
  let seg = 1;
  for (let start = 1; start <= 20; start += step) {
    const end = Math.min(20, start + step - 1);
    const shortLabel = start === end ? `${start}` : `${start}–${end}`;
    result.push({
      segment: seg,
      startPage: start,
      endPage: end,
      label: start === end ? `${start}. Sayfa` : `${start}–${end}. Sayfa`,
      shortLabel,
    });
    seg += 1;
  }
  return result;
}

export interface JuzSlot {
  key: string;
  startPage: number;
  endPage: number;
  label: string;
  shortLabel: string;
  claim: JuzSegmentClaim | null;
  segment: number;
}

export function resolveClaimPageRange(
  claim: JuzSegmentClaim,
  fallbackPagesPerSegment: number
): { startPage: number; endPage: number } {
  if (
    typeof claim.startPage === "number" &&
    typeof claim.endPage === "number" &&
    claim.startPage >= 1 &&
    claim.endPage <= 20 &&
    claim.startPage <= claim.endPage
  ) {
    return { startPage: claim.startPage, endPage: claim.endPage };
  }
  const segs = buildJuzSegments(fallbackPagesPerSegment);
  const found = segs.find((s) => s.segment === claim.segment);
  if (found) return { startPage: found.startPage, endPage: found.endPage };
  return { startPage: 1, endPage: 20 };
}

/**
 * Tahribatsız bölünme: Mevcut alınmış/okunmuş parçaları olduğu gibi korur,
 * yalnızca henüz alınmamış boş sayfa aralıklarını yeni `pagesPerSegment` adımına göre böler.
 */
export function computeJuzSlots(
  juzClaims: JuzSegmentClaim[],
  pagesPerSegment: number
): JuzSlot[] {
  const step = Math.max(1, Math.min(20, Math.round(pagesPerSegment || 5)));
  const occupied = new Array<boolean>(21).fill(false);
  const slots: JuzSlot[] = [];

  for (const claim of juzClaims) {
    const { startPage, endPage } = resolveClaimPageRange(claim, step);
    for (let p = startPage; p <= endPage; p += 1) {
      occupied[p] = true;
    }
    const shortLabel =
      startPage === endPage ? `${startPage}` : `${startPage}–${endPage}`;
    const label =
      startPage === endPage
        ? `${startPage}. Sayfa`
        : `${startPage}–${endPage}. Sayfa`;
    slots.push({
      key: `claim-${claim.id}`,
      startPage,
      endPage,
      label,
      shortLabel,
      claim,
      segment: claim.segment,
    });
  }

  let segCounter = 100;
  let page = 1;
  while (page <= 20) {
    if (occupied[page]) {
      page += 1;
      continue;
    }
    let gapEnd = page;
    while (gapEnd < 20 && !occupied[gapEnd + 1]) {
      gapEnd += 1;
    }
    for (let s = page; s <= gapEnd; s += step) {
      const e = Math.min(gapEnd, s + step - 1);
      const shortLabel = s === e ? `${s}` : `${s}–${e}`;
      const label = s === e ? `${s}. Sayfa` : `${s}–${e}. Sayfa`;
      segCounter += 1;
      slots.push({
        key: `empty-${s}-${e}`,
        startPage: s,
        endPage: e,
        label,
        shortLabel,
        claim: null,
        segment: segCounter,
      });
    }
    page = gapEnd + 1;
  }

  return slots.sort((a, b) => a.startPage - b.startPage);
}

/**
 * Geriye dönük uyumluluk için varsayılan 5'er sayfalık 4 parça tanımı.
 */
export const JUZ_SEGMENTS: JuzSegmentDef[] = buildJuzSegments(5);

export interface SureZikirPreset {
  id: string;
  name: string;
  category: "sure" | "salavat" | "zikir";
  note: string;
  suggestedTarget: number;
}

export const POPULAR_SURE_ZIKIR_PRESETS: SureZikirPreset[] = [
  { id: "yasin", name: "Yâsîn-i Şerîf", category: "sure", note: "Kur'an'ın kalbi • 41'li hatim", suggestedTarget: 41 },
  { id: "fetih", name: "Fetih Suresi", category: "sure", note: "Hayırlı kapılar & fetih niyeti", suggestedTarget: 41 },
  { id: "mulk", name: "Mülk (Tebâreke) Suresi", category: "sure", note: "Kabir nuru & muhafaza", suggestedTarget: 41 },
  { id: "vakia", name: "Vâkıa Suresi", category: "sure", note: "Rızık & bereket niyeti", suggestedTarget: 41 },
  { id: "nebe", name: "Nebe (Amme) Suresi", category: "sure", note: "İkindi & hatim grubu", suggestedTarget: 41 },
  { id: "rahman", name: "Rahmân Suresi", category: "sure", note: "Şükür & huzur niyeti", suggestedTarget: 41 },
  { id: "kehf", name: "Kehf Suresi", category: "sure", note: "Cuma günü sünneti", suggestedTarget: 20 },
  { id: "ihlas", name: "İhlâs-ı Şerîf", category: "sure", note: "3 İhlâs = 1 Hatim sevabı", suggestedTarget: 1000 },
  { id: "fatiha", name: "Fâtiha-i Şerîfe", category: "sure", note: "Şifa & ruhlara hediye", suggestedTarget: 100 },
  { id: "ayetel-kursi", name: "Ayetel Kürsî", category: "sure", note: "Muhafaza & emniyet", suggestedTarget: 313 },
  { id: "insirah", name: "İnşirâh Suresi", category: "sure", note: "Gönül ferahlığı & kolaylık", suggestedTarget: 41 },
  { id: "kadr", name: "Kadir Suresi", category: "sure", note: "Kandil & mübarek geceler", suggestedTarget: 100 },
  { id: "tefriciye", name: "Salât-ı Tefriciye", category: "salavat", note: "4444 adet hacet salavatı", suggestedTarget: 4444 },
  { id: "munciye", name: "Salât-ı Münciye (Tüncînâ)", category: "salavat", note: "Sıkıntıdan kurtuluş duası", suggestedTarget: 1000 },
  { id: "salavat", name: "Salavât-ı Şerîfe", category: "salavat", note: "Peygamber Efendimize salavat", suggestedTarget: 1000 },
  { id: "tevhid", name: "Kelime-i Tevhid", category: "zikir", note: "70.000 Tevhid hatmi", suggestedTarget: 70000 },
  { id: "estagfirullah", name: "Estağfirullah", category: "zikir", note: "Tövbe & istiğfar zikri", suggestedTarget: 1000 },
  { id: "subhanallah", name: "Sübhânallâhi ve bihamdihî", category: "zikir", note: "Günlük tesbihat", suggestedTarget: 1000 },
  { id: "ya-latif", name: "Yâ Latîf", category: "zikir", note: "Lütuf & kolaylık esması (129 ve katları)", suggestedTarget: 129 },
  { id: "ya-safi", name: "Yâ Şâfî", category: "zikir", note: "Hastalara şifa esması", suggestedTarget: 1000 },
];

export const JUZ_SUMMARIES: JuzSummary[] = [
  { juz: 1, title: "Fatiha & Bakara (1-141)", theme: "İman, hidayet rehberi ve insanlığın ilk sorumluluğu." },
  { juz: 2, title: "Bakara (142-252)", theme: "Kıble değişimi, sabır, infak ve toplumsal adalet." },
  { juz: 3, title: "Bakara (253) & Âl-i İmrân (1-92)", theme: "Ayetel Kürsî, tevhid ve samimiyetle infak bilinci." },
  { juz: 4, title: "Âl-i İmrân (93) & Nisâ (1-23)", theme: "Birlik olma çağrısı, istişare ve aile hukuku." },
  { juz: 5, title: "Nisâ (24-147)", theme: "Adaletle hükmetmek, emanete riayet ve gönül arınması." },
  { juz: 6, title: "Nisâ (148) & Mâide (1-81)", theme: "Sözleşmelere sadakat, iyilikte yardımlaşma." },
  { juz: 7, title: "Mâide (82) & En'âm (1-110)", theme: "Şükür, tefekkür ve yaradılış delilleri." },
  { juz: 8, title: "En'âm (111) & A'râf (1-87)", theme: "Peygamber kıssaları ve hakkı ayakta tutma." },
  { juz: 9, title: "A'râf (88) & Enfâl (1-40)", theme: "Sabır, sebat ve Allah'a tevekkül." },
  { juz: 10, title: "Enfâl (41) & Tevbe (1-92)", theme: "Samimiyet, kardeşlik ve tövbe kapısı." },
  { juz: 11, title: "Tevbe (93), Yûnus & Hûd (1-5)", theme: "Doğruluk, dua ve kalp huzuru." },
  { juz: 12, title: "Hûd (6) & Yûsuf (1-52)", theme: "Zorluklarda sabır ve güzel ahlak örneği." },
  { juz: 13, title: "Yûsuf (53), Ra'd & İbrâhîm", theme: "Kalplerin zikirle mutmain olması ve şükür." },
  { juz: 14, title: "Hicr & Nahl", theme: "Nimetlerin şükrü, hikmet ve güzel öğüt." },
  { juz: 15, title: "İsrâ & Kehf (1-74)", theme: "Anne-babaya iyilik, gençlik ve iman direnci." },
  { juz: 16, title: "Kehf (75), Meryem & Tâhâ", theme: "Rahmet, ilim arayışı ve dua adabı." },
  { juz: 17, title: "Enbiyâ & Hac", theme: "Âlemlere rahmet mesajı ve takva bilinci." },
  { juz: 18, title: "Mü'minûn, Nûr & Furkân (1-20)", theme: "Kurtuluşa eren mümin vasıfları ve edep." },
  { juz: 19, title: "Furkân (21), Şuarâ & Neml (1-55)", theme: "Rahmân'ın kulları: tevazu ve merhamet." },
  { juz: 20, title: "Neml (56), Kasas & Ankebût (1-45)", theme: "İman imtihanı ve sabırla direniş." },
  { juz: 21, title: "Ankebût (46) – Ahzâb (30)", theme: "Hikmetli tebliğ, Lokman'ın öğütleri." },
  { juz: 22, title: "Ahzâb (31) – Yâsîn (27)", theme: "Peygamber sevgisi, teslimiyet ve Yâsîn'in kalbi." },
  { juz: 23, title: "Yâsîn (28) – Zümer (31)", theme: "Diriliş şuuru, ihlas ve Allah'ın rahmeti." },
  { juz: 24, title: "Zümer (32) – Fussilet (46)", theme: "Ümitsizliğe yer yok: sonsuz mağfiret ve dua." },
  { juz: 25, title: "Fussilet (47) – Câsiye", theme: "İstişare, affedicilik ve tefekkür." },
  { juz: 26, title: "Ahkâf – Zâriyât (30)", theme: "Doğruluk, kardeşlik ve zikir." },
  { juz: 27, title: "Zâriyât (31) – Hadîd", theme: "Rahmân'ın nimetleri ve kalbin Allah'a yönelişi." },
  { juz: 28, title: "Mücâdele – Tahrîm", theme: "Aile içi adalet, samimi tövbe ve toplumsal sorumluluk." },
  { juz: 29, title: "Mülk – Mürselât", theme: "Kâinatın düzeni, sabır ve güzel ahlak." },
  { juz: 30, title: "Nebe' – Nâs (Amme Cüzü)", theme: "Kısa sureler: ihlas, şükür, sığınma ve hatim duası." },
];

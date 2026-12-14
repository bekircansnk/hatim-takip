export type DayStatus = "read" | "pending";
export type HatimMode = "donerli" | "esnek" | "zikir";

export interface ParticipantKudos {
  dua: number;
  tebrik: number;
  masallah: number;
}

export interface Participant {
  id: string;
  name: string;
  /** Hatim başlangıç tarihi (YYYY-MM-DD) */
  startDate: string;
  /** İlk gün okunacak cüz numarası (1..30) */
  startJuz: number;
  /** Okundu işaretlenen hatim gün numaraları (1..30) */
  readDays: number[];
  /** Geçmiş gün kontrolünde "Bekliyor" seçilen günler (1..30) */
  deferredDays?: number[];
  /** Tebrik / dua reaksiyon sayacı */
  kudos?: ParticipantKudos;
  /** Tarayıcı Web Push bildirim tercihi */
  pushEnabled?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleDay {
  /** Hatmin kaçıncı günü (1..30) */
  dayNumber: number;
  /** ISO tarih (YYYY-MM-DD) */
  isoDate: string;
  /** Örn: "10 Aralık 2026" */
  formattedDate: string;
  /** Örn: "10 Ara" */
  shortDate: string;
  /** Örn: "Perşembe" */
  weekday: string;
  /** O gün okunacak cüz numarası (1..30) */
  juz: number;
  /** Bugünden önceki bir gün mü */
  isPast: boolean;
  /** Bugün mü */
  isToday: boolean;
  /** Bugünden sonraki bir gün mü */
  isFuture: boolean;
}

export interface PushSubscriptionRecord {
  id: string;
  participantId: string;
  participantName: string;
  subscription: PushSubscriptionJSON;
  userAgent?: string;
  createdAt: string;
}

export interface JuzSummary {
  juz: number;
  title: string;
  theme: string;
}

export interface ZikirReadingConfig {
  id: string;
  name: string;
  targetCount: number;
}

export interface RoomConfig {
  id: string;
  title: string;
  /** Hatim türü: donerli (30 gün dönerli), esnek (hibrit cüz/sayfa), zikir (sure/vird) */
  mode?: HatimMode;
  /** Odaya katılan herkes için sabit başlangıç tarihi (YYYY-MM-DD) */
  startDate: string;
  /** İsteğe bağlı bitiş hedef tarihi (YYYY-MM-DD) */
  targetEndDate?: string;
  /** Cüz/Sayfa modunda her parçanın kaç sayfa olacağı (1..20, varsayılan 5) */
  pagesPerSegment?: number;
  /** Sure/Zikir modu için hedef adet (ör. 20, 41, 4444) */
  targetCount?: number;
  /** Sure/Zikir modu için birim adı (ör. "Yâsîn-i Şerîf", "Salavat") */
  unitLabel?: string;
  /** Sure/Zikir modunda birden fazla seçilen okuma başlıkları */
  selectedReadings?: string[];
  /** Sure/Zikir modunda kalem bazlı hedef yapılandırması */
  readings?: ZikirReadingConfig[];
  /** Oda yöneticisi şifresi */
  adminPin?: string;
  /** Odayı kuran kişinin adı */
  ownerName?: string;
  createdAt: string;
}

/** Esnek Hibrit Hatim: Her cüz seçilen sayfa adımına göre (1..20 sayfa) parçalara bölünür */
export interface JuzSegmentClaim {
  /** Benzersiz anahtar */
  id: string;
  juz: number;
  segment: number;
  startPage?: number;
  endPage?: number;
  ownerName: string;
  ownerDeviceId?: string;
  isRead: boolean;
  updatedAt: string;
}

/** Sure / Vird-Zikir paylaşım kaydı */
export interface ZikirEntry {
  id: string;
  participantName: string;
  ownerDeviceId?: string;
  readingId?: string;
  readingName?: string;
  count: number;
  readCount: number;
  updatedAt: string;
}

export interface HatimRoomBackup {
  version: 1;
  exportedAt: string;
  roomConfig: RoomConfig;
  participants: Participant[];
  segmentClaims: JuzSegmentClaim[];
  zikirEntries: ZikirEntry[];
}


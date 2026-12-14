export type EvidenceClass =
  | "BUYUK_CEVSEN_FIHRISTI"
  | "RISALE_MESREP_GELENEGI"
  | "DIYANET_MUTEBER_KAYNAK"
  | "TOPLULUK_SAHA_PRATIGI";

export type SourceTier =
  | "TIER_1_KURAN_SAHIH_SUNNET"
  | "TIER_2_MUTEBER_EVRAD"
  | "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI";

export type SplitMode =
  | "single"
  | "bab_100"
  | "subitems"
  | "halves_or_quarters"
  | "count_pool";

export interface SplitPreset {
  id: string;
  label: string;
  partCount: number;
  unitSize?: number;
  ranges?: string[];
  isDefault?: boolean;
}

export interface BuyukCevsenSubItem {
  id: string;
  name: string;
  isExtendedEditionOnly?: boolean;
  estimatedMinutes: number;
}

export interface BuyukCevsenSection {
  id: string;
  classicalOrder: number;
  extendedOrder?: number;
  name: string;
  shortName: string;
  isCoreSection: boolean;
  parentCoreSectionId?: string;
  shortDescription: string;
  editionVarianceNote?: string;
  splitMode: SplitMode;
  splitPresets: SplitPreset[];
  subItems?: BuyukCevsenSubItem[];
  estimatedMinutesFull: number;
  recommendedWeeklyDay?:
    | "her_sabah"
    | "pazartesi"
    | "sali"
    | "carsamba"
    | "persembe"
    | "cuma"
    | "bazen";
  searchKeywords: string[];
  evidenceClass: EvidenceClass[];
}

export type DevotionalCatalogCategory =
  | "sure_ayet"
  | "salavat"
  | "zikir"
  | "esma"
  | "ozel_dua"
  | "risale_i_nur";

export interface DevotionalCatalogItem {
  id: string;
  category: DevotionalCatalogCategory;
  name: string;
  shortName: string;
  arabicTransliterationHint?: string;
  intentSummary: string;
  intentTags: string[];
  sourceTier: SourceTier;
  usulNote?: string;
  defaultTargetCount: number;
  quickClaimPresets: number[];
  recommendedRoomTargets: number[];
  estimatedSecondsPerUnit: number;
  searchKeywords: string[];
  evidenceClass: EvidenceClass[];
}

export interface ReadyMadeTemplateItem {
  refType: "buyuk_cevsen" | "catalog" | "risale_kulliyat";
  refId: string;
  defaultSplitPresetId?: string;
  defaultTargetCount?: number;
  optionalByDefault?: boolean;
}

export interface ReadyMadeTemplate {
  id: string;
  name: string;
  badge: string;
  audience: "genel" | "nur_talebeleri" | "her_ikisi";
  description: string;
  occasionTags: string[];
  items: ReadyMadeTemplateItem[];
  estimatedParticipantCount: string;
}

export type RisaleEdition = "RNK" | "ENVAR" | "SERBEST";

export type RisaleReadingStyle = "daily_pages" | "section_split";

export interface RisaleBookChapter {
  id: string;
  label: string;
  estimatedMinutes?: number;
}

export interface RisaleBook {
  id: string;
  name: string;
  shortName: string;
  chapters?: RisaleBookChapter[];
}

export interface EvradRoomItemPart {
  id: string;
  label: string;
  estimatedMinutes?: number;
}

export interface EvradRoomItem {
  id: string;
  refType: "buyuk_cevsen" | "catalog" | "risale_kulliyat" | "custom";
  refId: string;
  title: string;
  shortTitle: string;
  description?: string;
  usulNote?: string;
  sourceTier?: SourceTier;
  editionVarianceNote?: string;
  kind: "parts" | "pool";
  splitPresetId?: string;
  parts?: EvradRoomItemPart[];
  targetCount?: number;
  quickClaimPresets?: number[];
  unitLabel?: string;
}

export interface EvradRoomConfig {
  roomId: string;
  roomName: string;
  templateId: string;
  intention?: string;
  creatorName?: string;
  creatorDeviceId: string;
  adminPin?: string;
  targetEndDate?: string;
  createdAt: string;
  updatedAt: string;
  risaleEdition?: RisaleEdition;
  risaleReadingStyle?: RisaleReadingStyle;
  risaleDailyPages?: number;
  risaleBookIds?: string[];
  items: EvradRoomItem[];
}

export interface EvradClaim {
  id: string;
  itemId: string;
  partId?: string;
  partLabel?: string;
  count: number;
  readCount: number;
  isCompleted: boolean;
  ownerName: string;
  ownerDeviceId: string;
  createdAt: string;
  updatedAt: string;
}

export interface EvradRoomSummary {
  roomId: string;
  roomName: string;
  templateId: string;
  intention?: string;
  creatorName?: string;
  isOwner?: boolean;
  itemCount?: number;
  updatedAt: string;
}

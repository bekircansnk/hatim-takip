import {
  BuyukCevsenSection,
  DevotionalCatalogItem,
  EvradClaim,
  EvradRoomConfig,
  EvradRoomItem,
  EvradRoomItemPart,
  ReadyMadeTemplate,
  RisaleBook,
  RisaleReadingStyle,
} from "@/types/evrad";

export const BUYUK_CEVSEN_SECTIONS: BuyukCevsenSection[] = [
  {
    id: "bc_kuran_sureleri",
    classicalOrder: 1,
    extendedOrder: 1,
    name: "Kur'an'dan Bazı Sureler ve Hatim Duası",
    shortName: "Kur'an Sureleri",
    isCoreSection: true,
    shortDescription:
      "Büyük Cevşen'in giriş bölümündeki faziletli sureler, son ayetler ve Kur'an Duası.",
    editionVarianceNote:
      "Çekirdek tertip 7 metinden oluşur. Hayrat, Ayfa ve İhvan baskılarında Fâtiha, Ayetel Kürsî, Vâkıa, Cum'a ve Kehf de eklenir.",
    splitMode: "subitems",
    splitPresets: [
      {
        id: "sure_cekirdek_7",
        label: "Çekirdek 7 Sure (Sure Başı 1 Parça)",
        partCount: 7,
        isDefault: true,
      },
      {
        id: "sure_genis_11",
        label: "Genişletilmiş 11 Parça",
        partCount: 11,
      },
      { id: "sure_tam_1", label: "Tam Bölüm (Tek Parça)", partCount: 1 },
    ],
    subItems: [
      { id: "bc_s_yasin", name: "Yâsîn Suresi", estimatedMinutes: 12 },
      { id: "bc_s_fetih", name: "Fetih Suresi", estimatedMinutes: 10 },
      { id: "bc_s_rahman", name: "Rahmân Suresi", estimatedMinutes: 8 },
      {
        id: "bc_s_hasir_son",
        name: "Haşir Suresi Son Ayetleri",
        estimatedMinutes: 2,
      },
      {
        id: "bc_s_mulk",
        name: "Mülk (Tebâreke) Suresi",
        estimatedMinutes: 6,
      },
      { id: "bc_s_nebe", name: "Nebe' (Amme) Suresi", estimatedMinutes: 4 },
      {
        id: "bc_s_amenerrasulu_dua",
        name: "Bakara Son 2 Ayet (Âmenerrasûlü) ve Kur'an Duası",
        estimatedMinutes: 4,
      },
      {
        id: "bc_s_fatiha_eliflam",
        name: "Fâtiha, Elif-Lâm-Mîm ve Ayetel Kürsî",
        isExtendedEditionOnly: true,
        estimatedMinutes: 3,
      },
      {
        id: "bc_s_vakia",
        name: "Vâkıa Suresi",
        isExtendedEditionOnly: true,
        estimatedMinutes: 8,
      },
      {
        id: "bc_s_cuma",
        name: "Cum'a Suresi",
        isExtendedEditionOnly: true,
        estimatedMinutes: 4,
      },
      {
        id: "bc_s_kehf",
        name: "Kehf Suresi",
        isExtendedEditionOnly: true,
        estimatedMinutes: 20,
      },
    ],
    estimatedMinutesFull: 45,
    recommendedWeeklyDay: "her_sabah",
    searchKeywords: [
      "kuran sureleri",
      "yasin",
      "fetih",
      "rahman",
      "mulk",
      "nebe",
      "hizbul hakaik",
    ],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI"],
  },
  {
    id: "bc_cevsenul_kebir",
    classicalOrder: 2,
    extendedOrder: 2,
    name: "Cevşenü'l-Kebîr (100 Bab)",
    shortName: "Cevşen (100 Bab)",
    isCoreSection: true,
    shortDescription:
      "Allah'ın 1001 isim ve sıfatını içeren 100 bablık kudsî münâcât ve 101. bölüm Cevşen Duası.",
    splitMode: "bab_100",
    splitPresets: [
      {
        id: "bab_10",
        label: "10'ar Bab (10 Parça)",
        partCount: 10,
        unitSize: 10,
        ranges: [
          "1–10. Bab",
          "11–20. Bab",
          "21–30. Bab",
          "31–40. Bab",
          "41–50. Bab",
          "51–60. Bab",
          "61–70. Bab",
          "71–80. Bab",
          "81–90. Bab",
          "91–100. Bab + Cevşen Duası",
        ],
      },
      {
        id: "bab_20",
        label: "20'şer Bab (5 Parça)",
        partCount: 5,
        unitSize: 20,
        isDefault: true,
        ranges: [
          "1–20. Bab",
          "21–40. Bab",
          "41–60. Bab",
          "61–80. Bab",
          "81–100. Bab + Cevşen Duası",
        ],
      },
      {
        id: "bab_25",
        label: "25'er Bab (4 Parça)",
        partCount: 4,
        unitSize: 25,
        ranges: [
          "1–25. Bab",
          "26–50. Bab",
          "51–75. Bab",
          "76–100. Bab + Cevşen Duası",
        ],
      },
      {
        id: "bab_50",
        label: "50'şer Bab (2 Parça)",
        partCount: 2,
        unitSize: 50,
        ranges: ["1–50. Bab", "51–100. Bab + Cevşen Duası"],
      },
      {
        id: "bab_100",
        label: "100 Bab Tam (1 Parça)",
        partCount: 1,
        unitSize: 100,
        ranges: ["1–100. Bab + Cevşen Duası"],
      },
    ],
    estimatedMinutesFull: 50,
    recommendedWeeklyDay: "pazartesi",
    searchKeywords: ["cevsen", "cevsenul kebir", "100 bab", "1001 isim", "zirh"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "DIYANET_MUTEBER_KAYNAK"],
  },
  {
    id: "bc_evradi_kudsiyye",
    classicalOrder: 3,
    extendedOrder: 3,
    name: "Evrâd-ı Kudsiyye (Evrâd-ı Bahâiyye)",
    shortName: "Evrâd-ı Kudsiyye",
    isCoreSection: true,
    shortDescription:
      "Şâh-ı Nakşibend (k.s.) tarafından tanzim edilen, ayet ve hadis dualarından müteşekkil kudsî evrad.",
    splitMode: "halves_or_quarters",
    splitPresets: [
      {
        id: "ek_tam",
        label: "Tam (1 Parça)",
        partCount: 1,
        isDefault: true,
        ranges: ["Evrâd-ı Kudsiyye (Tam)"],
      },
      {
        id: "ek_yarim",
        label: "2 Yarım (2 Parça)",
        partCount: 2,
        ranges: ["Evrâd-ı Kudsiyye (1. Yarı)", "Evrâd-ı Kudsiyye (2. Yarı)"],
      },
    ],
    estimatedMinutesFull: 30,
    recommendedWeeklyDay: "sali",
    searchKeywords: ["evrad-ı kudsiye", "evradi bahaiye", "sah-i naksibend"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "RISALE_MESREP_GELENEGI"],
  },
  {
    id: "bc_delailun_nur",
    classicalOrder: 4,
    extendedOrder: 4,
    name: "Delâilü'n-Nûr",
    shortName: "Delâilü'n-Nûr",
    isCoreSection: true,
    shortDescription:
      "Bediüzzaman Said Nursî'nin Delâilü'l-Hayrât ve Mecmuatü'l-Ahzâb'dan derleyip tertip ettiği câmî salavat mecmuası.",
    editionVarianceNote:
      "Delâilü'l-Hayrât'tan farklı olarak 7 günlük hizblere bölünmez; Bediüzzaman'ın usulüne uygun olarak tam veya 2 yarım okunması tavsiye edilir.",
    splitMode: "halves_or_quarters",
    splitPresets: [
      {
        id: "dn_yarim",
        label: "2 Yarım (Üstad Usulü)",
        partCount: 2,
        isDefault: true,
        ranges: ["Delâilü'n-Nûr (1. Yarı)", "Delâilü'n-Nûr (2. Yarı)"],
      },
      {
        id: "dn_tam",
        label: "Tam (1 Parça)",
        partCount: 1,
        ranges: ["Delâilü'n-Nûr (Tam)"],
      },
      {
        id: "dn_ceyrek",
        label: "4 Çeyrek (4 Parça)",
        partCount: 4,
        ranges: ["1. Çeyrek", "2. Çeyrek", "3. Çeyrek", "4. Çeyrek"],
      },
    ],
    estimatedMinutesFull: 35,
    recommendedWeeklyDay: "persembe",
    searchKeywords: ["delailun nur", "delailin nur", "salavat", "delail"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "RISALE_MESREP_GELENEGI"],
  },
  {
    id: "bc_sekine",
    classicalOrder: 4,
    extendedOrder: 5,
    name: "Sekîne Duası (6 İsm-i A’zam ve 19 Ayet)",
    shortName: "Sekîne (19)",
    isCoreSection: true,
    parentCoreSectionId: "bc_delailun_nur",
    shortDescription:
      "Ferd, Hayy, Kayyûm, Hakem, Adl, Kuddûs isimleri ve 19 harfli 19 Kur’an ayetinden oluşan vird; bir defada 19 kez okunur.",
    splitMode: "count_pool",
    splitPresets: [
      {
        id: "sekine_19",
        label: "19 Defa (Standart Vird)",
        partCount: 19,
        isDefault: true,
      },
      {
        id: "sekine_1_tam",
        label: "Tek Parça (19 Defa Tam)",
        partCount: 1,
      },
      { id: "sekine_171", label: "171 Defa (9 × 19 Kampanya)", partCount: 171 },
    ],
    estimatedMinutesFull: 18,
    recommendedWeeklyDay: "carsamba",
    searchKeywords: ["sekine", "ferdun hayyun kayyumun", "ism-i azam", "19"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "RISALE_MESREP_GELENEGI"],
  },
  {
    id: "bc_veysel_karani",
    classicalOrder: 4,
    extendedOrder: 6,
    name: "Münâcât-ı Veysel Karânî",
    shortName: "Veysel Karânî",
    isCoreSection: true,
    parentCoreSectionId: "bc_delailun_nur",
    shortDescription:
      "Veysel Karânî Hazretlerinin acz, fakr ve tefekkür eksenli münâcâtı.",
    splitMode: "single",
    splitPresets: [
      { id: "vk_tam", label: "Tam (1 Parça)", partCount: 1, isDefault: true },
    ],
    estimatedMinutesFull: 4,
    recommendedWeeklyDay: "carsamba",
    searchKeywords: ["veysel karani", "uveys el karani", "munacat"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "RISALE_MESREP_GELENEGI"],
  },
  {
    id: "bc_tercuman_ismi_azam",
    classicalOrder: 4,
    extendedOrder: 7,
    name: "Duâ-i Tercümân-ı İsm-i A'zam",
    shortName: "Tercümân-ı İsm-i A'zam",
    isCoreSection: true,
    parentCoreSectionId: "bc_delailun_nur",
    shortDescription:
      "Sabah ve ikindi tesbihatında da okunan, esma-i ilahiye ile ateşten sığınma duası.",
    splitMode: "single",
    splitPresets: [
      { id: "tia_tam", label: "Tam (1 Parça)", partCount: 1, isDefault: true },
    ],
    estimatedMinutesFull: 4,
    searchKeywords: ["tercumani ismi azam", "tesbihat", "sabah ikindi"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "RISALE_MESREP_GELENEGI"],
  },
  {
    id: "bc_duai_ismi_azam",
    classicalOrder: 4,
    extendedOrder: 8,
    name: "Duâ-i İsm-i A'zam",
    shortName: "Duâ-i İsm-i A'zam",
    isCoreSection: true,
    parentCoreSectionId: "bc_delailun_nur",
    shortDescription:
      "Öğle, akşam ve yatsı namaz tesbihatında da yer alan İsm-i A’zam münâcâtı.",
    splitMode: "single",
    splitPresets: [
      { id: "dia_tam", label: "Tam (1 Parça)", partCount: 1, isDefault: true },
    ],
    estimatedMinutesFull: 4,
    searchKeywords: ["duai ismi azam", "ism-i azam", "tesbihat"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "RISALE_MESREP_GELENEGI"],
  },
  {
    id: "bc_munacatul_kuran",
    classicalOrder: 5,
    extendedOrder: 9,
    name: "Münâcâtü'l-Kur'ân",
    shortName: "Münâcâtü'l-Kur'ân",
    isCoreSection: true,
    shortDescription:
      "Hz. Osman (r.a.) tarafından Kur'an surelerindeki doğrudan ayet ifadelerinden tertip edilen münâcât.",
    splitMode: "halves_or_quarters",
    splitPresets: [
      { id: "mk_tam", label: "Tam (1 Parça)", partCount: 1, isDefault: true },
      {
        id: "mk_yarim",
        label: "2 Yarım (2 Parça)",
        partCount: 2,
        ranges: [
          "Münâcâtü'l-Kur'ân (1. Yarı)",
          "Münâcâtü'l-Kur'ân (2. Yarı)",
        ],
      },
    ],
    estimatedMinutesFull: 25,
    recommendedWeeklyDay: "cuma",
    searchKeywords: ["munacatul kuran", "hz osman", "kuran munacati"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI"],
  },
  {
    id: "bc_tahmidiye",
    classicalOrder: 6,
    extendedOrder: 10,
    name: "Tahmîdiye",
    shortName: "Tahmîdiye",
    isCoreSection: true,
    shortDescription:
      "6 İsm-i A’zam esaslı küllî hamd duası; maddi ve manevi şifa niyetiyle okunur.",
    splitMode: "halves_or_quarters",
    splitPresets: [
      { id: "th_tam", label: "Tam (1 Parça)", partCount: 1, isDefault: true },
      {
        id: "th_yarim",
        label: "2 Yarım (2 Parça)",
        partCount: 2,
        ranges: ["Tahmîdiye (1. Yarı)", "Tahmîdiye (2. Yarı)"],
      },
    ],
    estimatedMinutesFull: 15,
    recommendedWeeklyDay: "carsamba",
    searchKeywords: ["tahmidiye", "hamd", "sifa duasi"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "RISALE_MESREP_GELENEGI"],
  },
  {
    id: "bc_hulasatul_hulasa",
    classicalOrder: 7,
    extendedOrder: 11,
    name: "Hülâsatü'l-Hülâsa",
    shortName: "Hülâsatü'l-Hülâsa",
    isCoreSection: true,
    shortDescription:
      "Âyetü’l-Kübra ve Hizb-i Ekber-i Nûrî’nin özeti olan 33 tevhid kelimeli tefekkür münâcâtı.",
    splitMode: "halves_or_quarters",
    splitPresets: [
      { id: "hh_tam", label: "Tam (1 Parça)", partCount: 1, isDefault: true },
      {
        id: "hh_yarim",
        label: "2 Yarım (2 Parça)",
        partCount: 2,
        ranges: [
          "Hülâsatü'l-Hülâsa (1. Yarı)",
          "Hülâsatü'l-Hülâsa (2. Yarı)",
        ],
      },
    ],
    estimatedMinutesFull: 18,
    recommendedWeeklyDay: "bazen",
    searchKeywords: [
      "hulasatul hulasa",
      "ayetul kubra",
      "tevhid",
      "tefekkur",
    ],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "RISALE_MESREP_GELENEGI"],
  },
  {
    id: "bc_tazarru_niyaz",
    classicalOrder: 7,
    extendedOrder: 12,
    name: "Tazarru ve Niyâz (1–2–3)",
    shortName: "Tazarru ve Niyâz",
    isCoreSection: true,
    parentCoreSectionId: "bc_hulasatul_hulasa",
    shortDescription:
      "Mesnevî-i Nûriye'den derlenen üç bölümlü dua ve niyaz metinleri.",
    splitMode: "subitems",
    splitPresets: [
      { id: "tn_tam", label: "Tam (1 Parça)", partCount: 1, isDefault: true },
      { id: "tn_3", label: "3 Bölüm (Tazarru 1, 2, 3)", partCount: 3 },
    ],
    subItems: [
      { id: "tn_1", name: "Tazarru ve Niyâz - 1", estimatedMinutes: 4 },
      { id: "tn_2", name: "Tazarru ve Niyâz - 2", estimatedMinutes: 4 },
      { id: "tn_3", name: "Tazarru ve Niyâz - 3", estimatedMinutes: 5 },
    ],
    estimatedMinutesFull: 13,
    recommendedWeeklyDay: "bazen",
    searchKeywords: ["tazarru ve niyaz", "mesnevi-i nuriye"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI"],
  },
  {
    id: "bc_opt_celcelutiye",
    classicalOrder: 8,
    extendedOrder: 13,
    name: "Celcelûtiye Kasidesi (İlave)",
    shortName: "Celcelûtiye",
    isCoreSection: false,
    shortDescription:
      "Hz. Ali’ye (r.a.) dayandırılan, bazı Büyük Cevşen neşriyatlarında ilave olarak yer alan kaside.",
    editionVarianceNote:
      "Nesil, Ayfa ve Sebat gibi ilaveli baskılarda yer alır; çekirdek 7 bölümde zorunlu değildir.",
    splitMode: "halves_or_quarters",
    splitPresets: [
      { id: "cel_tam", label: "Tam (1 Parça)", partCount: 1, isDefault: true },
      {
        id: "cel_yarim",
        label: "2 Yarım (2 Parça)",
        partCount: 2,
        ranges: ["Celcelûtiye (1. Yarı)", "Celcelûtiye (2. Yarı)"],
      },
    ],
    estimatedMinutesFull: 18,
    searchKeywords: ["celcelutiye", "hz ali", "kaside"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "RISALE_MESREP_GELENEGI"],
  },
  {
    id: "bc_opt_ashabi_bedir_uhud",
    classicalOrder: 9,
    extendedOrder: 14,
    name: "Ashâb-ı Bedir ve Şühedâ-i Uhud (İlave)",
    shortName: "Ashâb-ı Bedir & Uhud",
    isCoreSection: false,
    shortDescription:
      "Bedir ashabı ve Uhud şehitlerinin isimlerinin zikredildiği teberrük bölümü.",
    editionVarianceNote:
      "Ayfa, Sebat ve Salih Kitaplar gibi ilaveli baskılarda yer alır.",
    splitMode: "subitems",
    splitPresets: [
      {
        id: "bu_2",
        label: "2 Parça (Bedir + Uhud)",
        partCount: 2,
        isDefault: true,
      },
      { id: "bu_1", label: "Tam (1 Parça)", partCount: 1 },
    ],
    subItems: [
      {
        id: "bu_bedir",
        name: "Ashâb-ı Bedir İsimleri",
        estimatedMinutes: 12,
      },
      {
        id: "bu_uhud",
        name: "Şühedâ-i Uhud İsimleri",
        estimatedMinutes: 6,
      },
    ],
    estimatedMinutesFull: 18,
    searchKeywords: ["ashabi bedir", "suhedai uhud", "bedir ehli"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "bc_opt_gavsi_azam",
    classicalOrder: 10,
    extendedOrder: 15,
    name: "Gavs-ı A'zam (Abdülkadir Geylânî) Münâcâtı (İlave)",
    shortName: "Gavs-ı A'zam Münâcâtı",
    isCoreSection: false,
    shortDescription:
      "Hizbü'l-Hakâik'ın sonunda yer alan Şeyh Abdülkadir Geylânî Hazretlerinin münâcâtı.",
    splitMode: "single",
    splitPresets: [
      { id: "ga_tam", label: "Tam (1 Parça)", partCount: 1, isDefault: true },
    ],
    estimatedMinutesFull: 8,
    searchKeywords: ["gavs-i azam", "abdulkadir geylani", "munacat"],
    evidenceClass: ["RISALE_MESREP_GELENEGI"],
  },
];

export const SURE_DUA_SALAVAT_ZIKIR_CATALOG: DevotionalCatalogItem[] = [
  // SURELER VE AYETLER
  {
    id: "sure_yasin",
    category: "sure_ayet",
    name: "Yâsîn-i Şerîf Suresi",
    shortName: "Yâsîn",
    intentSummary:
      "Merhumlara hediye, şifa, bereket ve hayırlı hacetler için en çok paylaşılan sure.",
    intentTags: ["taziye", "sifa", "hacet", "bereket"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote:
      "41 sayısı dinen şart değil, ümit ve tavsiye edilen gönüllü topluluk hedefidir.",
    defaultTargetCount: 41,
    quickClaimPresets: [1, 3, 5, 7],
    recommendedRoomTargets: [1, 7, 41, 100],
    estimatedSecondsPerUnit: 720,
    searchKeywords: ["yasin", "yasin-i serif", "41 yasin", "taziye"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_fetih",
    category: "sure_ayet",
    name: "Fetih Suresi",
    shortName: "Fetih",
    intentSummary:
      "Hayırlı kapıların açılması, sınav, yeni başlangıçlar ve manevi selamet niyetiyle okunur.",
    intentTags: ["hacet", "sinav", "fetih", "selamet"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote: "41 veya 33 adedi gönüllü grup hedefidir.",
    defaultTargetCount: 41,
    quickClaimPresets: [1, 3, 5],
    recommendedRoomTargets: [1, 7, 33, 41],
    estimatedSecondsPerUnit: 600,
    searchKeywords: ["fetih", "41 fetih", "sinav", "kapi acilmasi"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_mulk",
    category: "sure_ayet",
    name: "Mülk (Tebâreke) Suresi",
    shortName: "Mülk / Tebâreke",
    intentSummary:
      "Kabir azabından korunma, taziye ve yatsı sonrası gece virdi niyetiyle okunur.",
    intentTags: ["taziye", "korunma", "gece"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 41,
    quickClaimPresets: [1, 3, 5],
    recommendedRoomTargets: [1, 7, 41],
    estimatedSecondsPerUnit: 360,
    searchKeywords: ["mulk", "tebareke", "kabir", "taziye"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_vakia",
    category: "sure_ayet",
    name: "Vâkıa Suresi",
    shortName: "Vâkıa",
    intentSummary:
      "Rızık bereketi ve geçim darlığından kurtuluş niyetiyle okunur.",
    intentTags: ["rizik", "bereket"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote: "41 sayısı gönüllü topluluk hedefidir.",
    defaultTargetCount: 41,
    quickClaimPresets: [1, 3, 5],
    recommendedRoomTargets: [1, 7, 41],
    estimatedSecondsPerUnit: 480,
    searchKeywords: ["vakia", "rizik", "bereket"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_rahman",
    category: "sure_ayet",
    name: "Rahmân Suresi",
    shortName: "Rahmân",
    intentSummary:
      "İlahi nimetlere şükür, gönül huzuru ve şifa niyetiyle okunur.",
    intentTags: ["sifa", "huzur", "sukur"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 41,
    quickClaimPresets: [1, 3, 5],
    recommendedRoomTargets: [1, 7, 41],
    estimatedSecondsPerUnit: 480,
    searchKeywords: ["rahman", "sifa", "huzur"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_nebe",
    category: "sure_ayet",
    name: "Nebe' (Amme) Suresi",
    shortName: "Nebe' / Amme",
    intentSummary: "Ahiret şuuru ve merhumlara hediye niyetiyle okunur.",
    intentTags: ["taziye", "tefekkur"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 41,
    quickClaimPresets: [1, 3, 5],
    recommendedRoomTargets: [1, 7, 41],
    estimatedSecondsPerUnit: 240,
    searchKeywords: ["nebe", "amme", "taziye"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_kehf",
    category: "sure_ayet",
    name: "Kehf Suresi",
    shortName: "Kehf",
    intentSummary:
      "Cuma günü okuması ve fitnelerden korunma niyetiyle okunur.",
    intentTags: ["cuma", "korunma", "kandil"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 7,
    quickClaimPresets: [1, 2],
    recommendedRoomTargets: [1, 7, 41],
    estimatedSecondsPerUnit: 1200,
    searchKeywords: ["kehf", "cuma", "fitne"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_ihlas",
    category: "sure_ayet",
    name: "İhlâs Suresi",
    shortName: "İhlâs",
    intentSummary:
      "Tevhid şuuru, Arefe günü duası ve merhumlara hediye niyetiyle yüksek adetlerde paylaşılır.",
    intentTags: ["taziye", "arefe", "tevhid", "kandil"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    usulNote:
      "Arefe günü 1000 İhlâs okumaya dair rivayet kaynaklarda yer alır.",
    defaultTargetCount: 1000,
    quickClaimPresets: [10, 50, 100, 250],
    recommendedRoomTargets: [100, 1000, 10000, 100000],
    estimatedSecondsPerUnit: 6,
    searchKeywords: ["ihlas", "kul huvallahu", "1000 ihlas", "arefe"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_fatiha",
    category: "sure_ayet",
    name: "Fâtiha Suresi",
    shortName: "Fâtiha",
    intentSummary:
      "Şifa, dua başlangıcı ve vefat edenlerin ruhuna hediye için okunur.",
    intentTags: ["sifa", "taziye", "hacet"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 100,
    quickClaimPresets: [7, 10, 25, 50],
    recommendedRoomTargets: [41, 100, 1000],
    estimatedSecondsPerUnit: 15,
    searchKeywords: ["fatiha", "elham", "sifa", "taziye"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "ayet_kursi",
    category: "sure_ayet",
    name: "Ayetel Kürsî",
    shortName: "Ayetel Kürsî",
    intentSummary:
      "Maddi-manevi korunma, yolculuk emniyeti ve hacet niyetiyle okunur.",
    intentTags: ["korunma", "hacet", "sinav", "yolculuk"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote:
      "Ayetel Kürsî en faziletli ayetlerdendir; 313 sayısı nas değil, ümit ve tavsiye edilen gönüllü grup hedefidir.",
    defaultTargetCount: 313,
    quickClaimPresets: [7, 11, 21, 50],
    recommendedRoomTargets: [41, 100, 313, 1000],
    estimatedSecondsPerUnit: 30,
    searchKeywords: ["ayetel kursi", "313", "korunma"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_insirah",
    category: "sure_ayet",
    name: "İnşirâh Suresi",
    shortName: "İnşirâh",
    intentSummary:
      "Gönül darlığının açılması, sınav başarısı ve işlerin kolaylaşması için okunur.",
    intentTags: ["sinav", "ferahlik", "hacet"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote: "41 veya 70 adedi gönüllü topluluk hedefidir.",
    defaultTargetCount: 41,
    quickClaimPresets: [5, 7, 10, 21],
    recommendedRoomTargets: [21, 41, 70, 100],
    estimatedSecondsPerUnit: 15,
    searchKeywords: ["insirah", "elem nesrah", "sinav", "ferahlik"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_kadir",
    category: "sure_ayet",
    name: "Kadir Suresi",
    shortName: "Kadir",
    intentSummary:
      "Kadir Gecesi, Ramazan ihyası ve bereket niyetiyle okunur.",
    intentTags: ["kandil", "ramazan", "bereket"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 41,
    quickClaimPresets: [7, 10, 21, 50],
    recommendedRoomTargets: [41, 100, 1000],
    estimatedSecondsPerUnit: 15,
    searchKeywords: ["kadir", "inna enzelna", "ramazan"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_kevser",
    category: "sure_ayet",
    name: "Kevser Suresi",
    shortName: "Kevser",
    intentSummary:
      "Bereket ve şükür niyetiyle toplu okumalarda sık tercih edilir.",
    intentTags: ["bereket", "rizik", "sukur"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 100,
    quickClaimPresets: [10, 25, 50, 100],
    recommendedRoomTargets: [41, 100, 1000],
    estimatedSecondsPerUnit: 8,
    searchKeywords: ["kevser", "inna atayna", "bereket"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "ayet_amenerrasulu",
    category: "sure_ayet",
    name: "Âmenerrasûlü (Bakara Son 2 Ayet)",
    shortName: "Âmenerrasûlü",
    intentSummary:
      "Gece korunması, iman selameti ve yatsı sonrası vird olarak okunur.",
    intentTags: ["korunma", "gece", "taziye"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 41,
    quickClaimPresets: [3, 5, 10],
    recommendedRoomTargets: [7, 41, 100],
    estimatedSecondsPerUnit: 60,
    searchKeywords: ["amenerrasulu", "bakara son", "korunma"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "ayet_hasir_son",
    category: "sure_ayet",
    name: "Hüvallâhüllezî (Haşir Suresi Son Ayetleri)",
    shortName: "Hüvallâhüllezî",
    intentSummary:
      "Sabah-akşam korunma ve Allah’ın güzel isimleriyle dua niyetiyle okunur.",
    intentTags: ["korunma", "esma", "taziye"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 41,
    quickClaimPresets: [3, 5, 10],
    recommendedRoomTargets: [7, 41, 100],
    estimatedSecondsPerUnit: 45,
    searchKeywords: ["huvallahullezi", "hasir", "esma"],
    evidenceClass: ["BUYUK_CEVSEN_FIHRISTI", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_felak_nas",
    category: "sure_ayet",
    name: "Felak ve Nâs Sureleri (Muavvizeteyn)",
    shortName: "Felak – Nâs",
    intentSummary:
      "Nazar, vesvese ve her türlü şerden Allah’a sığınma niyetiyle okunur.",
    intentTags: ["korunma", "sifa", "nazar"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 41,
    quickClaimPresets: [3, 7, 11, 21],
    recommendedRoomTargets: [21, 41, 100],
    estimatedSecondsPerUnit: 25,
    searchKeywords: ["felak", "nas", "muavvizeteyn", "nazar", "korunma"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "sure_uzun_secili",
    category: "sure_ayet",
    name: "Bakara / En’âm / Secde / Duhan Sureleri",
    shortName: "Uzun Sure Okuması",
    intentSummary:
      "Ev bereketi (Bakara), şifa ve kandil geceleri (Duhan, Secde, En’âm) için tekil veya grup okuması.",
    intentTags: ["bereket", "sifa", "kandil"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 1,
    quickClaimPresets: [1, 3],
    recommendedRoomTargets: [1, 7, 41],
    estimatedSecondsPerUnit: 900,
    searchKeywords: ["bakara", "enam", "secde", "duhan", "karia", "fil"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  // SALAVATLAR
  {
    id: "salavat_tefriciye",
    category: "salavat",
    name: "Salât-ı Tefriciye (Salât-ı Nâriye)",
    shortName: "Salât-ı Tefriciye",
    intentSummary:
      "Sıkıntıların açılması, şifa ve hacet için Delâilü’n-Nûr’da da yer alan meşhur salavat.",
    intentTags: ["sifa", "hacet", "sikinti", "musibet"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote:
      "Salât-ı Tefriciye ve Salât-ı Nâriye aynı salavattır. 4444 sayısı hadis şartı değil, İmam Kurtubî’ye nispet edilen ümit ve tavsiye edilen gönüllü grup hedefidir.",
    defaultTargetCount: 4444,
    quickClaimPresets: [50, 100, 200, 500],
    recommendedRoomTargets: [41, 313, 4444],
    estimatedSecondsPerUnit: 18,
    searchKeywords: [
      "tefriciye",
      "salati tefriciye",
      "nariye",
      "salati nariye",
      "4444",
    ],
    evidenceClass: [
      "BUYUK_CEVSEN_FIHRISTI",
      "DIYANET_MUTEBER_KAYNAK",
      "TOPLULUK_SAHA_PRATIGI",
    ],
  },
  {
    id: "salavat_munciye",
    category: "salavat",
    name: "Salât-ı Münciye (Salâten Tüncînâ)",
    shortName: "Salâten Tüncînâ",
    intentSummary:
      "Korku, afet ve musibetlerden kurtuluş ile hacetlerin giderilmesi için okunur; namaz tesbihatında yer alır.",
    intentTags: ["musibet", "sikinti", "korunma", "hacet"],
    sourceTier: "TIER_2_MUTEBER_EVRAD",
    usulNote:
      "Salât-ı Tefriciye’den tamamen farklı bir salavattır; 1000 adedi gönüllü grup hedefidir.",
    defaultTargetCount: 1000,
    quickClaimPresets: [10, 25, 50, 100],
    recommendedRoomTargets: [41, 100, 1000],
    estimatedSecondsPerUnit: 15,
    searchKeywords: ["munciye", "tuncina", "salaten tuncina", "tesbihat"],
    evidenceClass: ["RISALE_MESREP_GELENEGI", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "salavat_serife",
    category: "salavat",
    name: "Salavât-ı Şerîfe (Kısa Salavat)",
    shortName: "Salavât-ı Şerîfe",
    arabicTransliterationHint:
      "Allâhümme salli alâ Seyyidinâ Muhammedin ve alâ âli Seyyidinâ Muhammed",
    intentSummary:
      "Cuma, Kandil, Mevlid ve her türlü hayırlı niyette en yaygın çekilen salavat.",
    intentTags: ["cuma", "kandil", "taziye", "genel"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 1000,
    quickClaimPresets: [100, 250, 500, 1000],
    recommendedRoomTargets: [100, 1000, 10000, 100000],
    estimatedSecondsPerUnit: 4,
    searchKeywords: ["salavat", "salavati serife", "cuma", "kandil"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "salavat_fethiye",
    category: "salavat",
    name: "Salât-ı Fethiye",
    shortName: "Salât-ı Fethiye",
    intentSummary:
      "Hayırlı kapıların açılması ve manevi fetih niyetiyle okunan salavat.",
    intentTags: ["hacet", "fetih", "kandil"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    defaultTargetCount: 100,
    quickClaimPresets: [10, 25, 50],
    recommendedRoomTargets: [41, 100, 1000],
    estimatedSecondsPerUnit: 15,
    searchKeywords: ["fethiye", "salati fethiye", "salavat"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "salavat_ummiye",
    category: "salavat",
    name: "Salât-ı Ümmiye",
    shortName: "Salât-ı Ümmiye",
    intentSummary:
      "Cuma günleri ve kandil gecelerinde toplu çekilen kısa ve akıcı salavat.",
    intentTags: ["cuma", "kandil"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    defaultTargetCount: 100,
    quickClaimPresets: [20, 40, 80, 100],
    recommendedRoomTargets: [80, 100, 1000],
    estimatedSecondsPerUnit: 5,
    searchKeywords: ["ummiye", "salati ummiye", "cuma salavati"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "salavat_kubra",
    category: "salavat",
    name: "Salât-ı Kübrâ",
    shortName: "Salât-ı Kübrâ",
    intentSummary: "Geniş kapsamlı, uzun tefekkürlü salavat metni.",
    intentTags: ["kandil", "cuma", "genel"],
    sourceTier: "TIER_2_MUTEBER_EVRAD",
    defaultTargetCount: 1,
    quickClaimPresets: [1, 3],
    recommendedRoomTargets: [1, 3, 7],
    estimatedSecondsPerUnit: 600,
    searchKeywords: ["kubra", "salati kubra"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  // ZİKİRLER VE ESMALAR
  {
    id: "zikir_kelimei_tevhid",
    category: "zikir",
    name: "Kelime-i Tevhid",
    shortName: "Kelime-i Tevhid",
    arabicTransliterationHint: "Lâ ilâhe illallâh",
    intentSummary:
      "İman tazeleme, tövbe ve merhumlara hediye niyetiyle toplu çekilen en büyük zikir.",
    intentTags: ["taziye", "tevhid", "kandil"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote:
      "70.000 adedi tasavvuf geleneğinde ümit ve tavsiye edilen gönüllü grup hedefidir; ibadet ihlasla yapılır, farzların yerine geçmez.",
    defaultTargetCount: 70000,
    quickClaimPresets: [500, 1000, 2000, 5000],
    recommendedRoomTargets: [1000, 10000, 70000],
    estimatedSecondsPerUnit: 2,
    searchKeywords: ["kelime-i tevhid", "la ilahe illallah", "70000", "taziye"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "zikir_estagfirullah",
    category: "zikir",
    name: "Estağfirullah / Seyyidü’l-İstiğfar",
    shortName: "İstiğfar",
    arabicTransliterationHint: "Estağfirullâhe’l-azîm ve etûbü ileyh",
    intentSummary:
      "Günahlardan tövbe, manevi arınma ve duaların kabulüne vesile olması niyetiyle çekilir.",
    intentTags: ["tovbe", "kandil", "genel"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 1000,
    quickClaimPresets: [100, 250, 500, 1000],
    recommendedRoomTargets: [100, 1000, 10000],
    estimatedSecondsPerUnit: 3,
    searchKeywords: [
      "estagfirullah",
      "istigfar",
      "tovbe",
      "seyyidul istigfar",
    ],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK"],
  },
  {
    id: "zikir_subhanallahi_ve_bihamdihi",
    category: "zikir",
    name: "Sübhânallâhi ve bihamdihî",
    shortName: "Sübhânallâhi ve bihamdihî",
    intentSummary:
      "Sahih sünnette 100 tekrar ile fazileti bildirilen günlük tesbih zikri.",
    intentTags: ["gunluk", "tovbe", "kandil"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 1000,
    quickClaimPresets: [33, 100, 250, 500],
    recommendedRoomTargets: [100, 1000, 10000],
    estimatedSecondsPerUnit: 3,
    searchKeywords: ["subhanallahi ve bihamdihi", "100", "tesbih"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK"],
  },
  {
    id: "zikir_hasbunallah",
    category: "zikir",
    name: "Hasbünallâhu ve ni'mel vekîl",
    shortName: "Hasbünallah",
    intentSummary:
      "Kriz, korku ve çetin imtihanlarda Allah’a tam tevekkül niyetiyle okunur.",
    intentTags: ["sikinti", "musibet", "korunma"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote:
      "Ayet kaynaklıdır; 450 adedi dinen şart olmayan ümit ve tavsiye edilen gönüllü grup hedefidir.",
    defaultTargetCount: 450,
    quickClaimPresets: [25, 50, 100, 150],
    recommendedRoomTargets: [100, 450, 1000],
    estimatedSecondsPerUnit: 4,
    searchKeywords: ["hasbunallah", "450", "tevekkul", "sikinti"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "zikir_yunus_duasi",
    category: "zikir",
    name: "Hz. Yunus (a.s.) Duası",
    shortName: "Yunus Duası",
    arabicTransliterationHint:
      "Lâ ilâhe illâ ente sübhâneke innî küntü mine’z-zâlimîn",
    intentSummary:
      "Derin gam, keder ve darlıktan kurtuluş için okunan Kur’an kaynaklı dua.",
    intentTags: ["sikinti", "hacet", "tovbe"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote: "40, 100 veya 313 sayıları gönüllü grup hedefleridir.",
    defaultTargetCount: 313,
    quickClaimPresets: [10, 20, 40, 100],
    recommendedRoomTargets: [40, 100, 313, 1000],
    estimatedSecondsPerUnit: 6,
    searchKeywords: ["yunus duasi", "la ilahe illa ente", "sikinti"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "zikir_lahavle",
    category: "zikir",
    name: "Lâ havle ve lâ kuvvete illâ billâh",
    shortName: "Lâ Havle",
    intentSummary:
      "Sabır, güç ve manevi dayanak niyetiyle okunan zikir.",
    intentTags: ["sikinti", "sabir", "gunluk"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 500,
    quickClaimPresets: [25, 50, 100],
    recommendedRoomTargets: [100, 500, 1000],
    estimatedSecondsPerUnit: 4,
    searchKeywords: ["la havle", "havkale", "sabir"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK"],
  },
  {
    id: "esma_ya_latif",
    category: "esma",
    name: "Yâ Latîf",
    shortName: "Yâ Latîf",
    intentSummary:
      "Allah’ın ince lütfunu dilemek ve zorlukların yumuşaması niyetiyle zikredilir.",
    intentTags: ["sikinti", "hacet", "esma"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote:
      "129 ebced değeridir; dini şart değildir, 129 ve makul katları ümit ve tavsiye edilen gönüllü grup hedefidir.",
    defaultTargetCount: 129,
    quickClaimPresets: [129, 258, 387],
    recommendedRoomTargets: [129, 1290],
    estimatedSecondsPerUnit: 2,
    searchKeywords: ["ya latif", "129", "esma"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK", "TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "esma_ya_fettah",
    category: "esma",
    name: "Yâ Fettâh",
    shortName: "Yâ Fettâh",
    intentSummary:
      "Hayırlı kapıların açılması ve işlerin kolaylaşması niyetiyle zikredilir.",
    intentTags: ["hacet", "sinav", "rizik", "esma"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote: "489 gönüllü ebced hedefidir; dini zorunluluk değildir.",
    defaultTargetCount: 489,
    quickClaimPresets: [100, 489],
    recommendedRoomTargets: [100, 489, 1000],
    estimatedSecondsPerUnit: 2,
    searchKeywords: ["ya fettah", "489", "esma"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "esma_ya_safi",
    category: "esma",
    name: "Yâ Şâfî",
    shortName: "Yâ Şâfî",
    intentSummary: "Maddi ve manevi hastalıklara şifa niyetiyle zikredilir.",
    intentTags: ["sifa", "esma"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 1000,
    quickClaimPresets: [100, 250, 500],
    recommendedRoomTargets: [100, 500, 1000],
    estimatedSecondsPerUnit: 2,
    searchKeywords: ["ya safi", "sifa", "esma"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "esma_ya_rezzak",
    category: "esma",
    name: "Yâ Rezzâk",
    shortName: "Yâ Rezzâk",
    intentSummary: "Helal ve bereketli rızık niyetiyle zikredilir.",
    intentTags: ["rizik", "bereket", "esma"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote: "308 gönüllü ebced hedefidir; dini zorunluluk değildir.",
    defaultTargetCount: 308,
    quickClaimPresets: [100, 308],
    recommendedRoomTargets: [100, 308, 1000],
    estimatedSecondsPerUnit: 2,
    searchKeywords: ["ya rezzak", "308", "rizik", "esma"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "esma_ya_vedud",
    category: "esma",
    name: "Yâ Vedûd",
    shortName: "Yâ Vedûd",
    intentSummary:
      "Aile içi muhabbet, ülfet ve gönül birliği niyetiyle zikredilir.",
    intentTags: ["muhabbet", "aile", "esma"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 1000,
    quickClaimPresets: [100, 250, 500],
    recommendedRoomTargets: [100, 500, 1000],
    estimatedSecondsPerUnit: 2,
    searchKeywords: ["ya vedud", "muhabbet", "esma"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  {
    id: "esma_ya_kafi_ganiyy_mugni",
    category: "esma",
    name: "Yâ Kâfî, Yâ Ganiyy, Yâ Muğnî",
    shortName: "Yâ Kâfî / Ganiyy / Muğnî",
    intentSummary:
      "Borçtan kurtuluş, geçim genişliği ve Allah’tan başkasına muhtaç olmama niyetiyle zikredilir.",
    intentTags: ["rizik", "bereket", "esma"],
    sourceTier: "TIER_1_KURAN_SAHIH_SUNNET",
    defaultTargetCount: 1000,
    quickClaimPresets: [100, 250, 500],
    recommendedRoomTargets: [100, 500, 1000],
    estimatedSecondsPerUnit: 3,
    searchKeywords: ["ya kafi", "ya ganiyy", "ya mugni", "rizik", "borc"],
    evidenceClass: ["TOPLULUK_SAHA_PRATIGI"],
  },
  // ÖZEL DUALAR
  {
    id: "dua_hizbul_bahr",
    category: "ozel_dua",
    name: "Hizbü'l-Bahr (İmam Şâzelî)",
    shortName: "Hizbü'l-Bahr",
    intentSummary:
      "Yolculuk emniyeti, musibetlerden korunma ve iş kolaylığı için okunan muteber tasavvuf virdi.",
    intentTags: ["korunma", "yolculuk", "sikinti"],
    sourceTier: "TIER_2_MUTEBER_EVRAD",
    defaultTargetCount: 1,
    quickClaimPresets: [1, 3],
    recommendedRoomTargets: [1, 3, 7],
    estimatedSecondsPerUnit: 300,
    searchKeywords: ["hizbul bahr", "sazeli", "deniz hizbi"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK"],
  },
  {
    id: "dua_kenzul_ars",
    category: "ozel_dua",
    name: "Kenzü'l-Arş Duası",
    shortName: "Kenzü'l-Arş",
    intentSummary: "Ayet ve hadislerden derlenmiş edebi dua metni.",
    intentTags: ["genel", "hacet"],
    sourceTier: "TIER_3_ALIM_TAVSIYESI_GELENEKSEL_SAYI",
    usulNote:
      "Dua olarak okunmasında sakınca yoktur; ancak kaynaklarda geçmeyen özel fazilet ve kesin sonuç vaatlerine itibar edilmemelidir.",
    defaultTargetCount: 1,
    quickClaimPresets: [1],
    recommendedRoomTargets: [1, 3],
    estimatedSecondsPerUnit: 420,
    searchKeywords: ["kenzul ars", "kenzul arsh"],
    evidenceClass: ["DIYANET_MUTEBER_KAYNAK"],
  },
];

export const READY_MADE_TEMPLATES: ReadyMadeTemplate[] = [
  {
    id: "tpl_buyuk_cevsen_tam",
    name: "Büyük Cevşen Tam Hatmi",
    badge: "En Dengeli",
    audience: "her_ikisi",
    description:
      "Hizbü'l-Hakâik'ın 7 ana bölümünü 18–22 dengeli parçaya böler; 10–15 kişilik gruplar bir gecede tamamlayabilir.",
    occasionTags: ["kandil", "uc_aylar", "ramazan", "haftalik"],
    items: [
      {
        refType: "buyuk_cevsen",
        refId: "bc_kuran_sureleri",
        defaultSplitPresetId: "sure_cekirdek_7",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_cevsenul_kebir",
        defaultSplitPresetId: "bab_20",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_evradi_kudsiyye",
        defaultSplitPresetId: "ek_yarim",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_delailun_nur",
        defaultSplitPresetId: "dn_yarim",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_sekine",
        defaultSplitPresetId: "sekine_19",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_veysel_karani",
        defaultSplitPresetId: "vk_tam",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_tercuman_ismi_azam",
        defaultSplitPresetId: "tia_tam",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_duai_ismi_azam",
        defaultSplitPresetId: "dia_tam",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_munacatul_kuran",
        defaultSplitPresetId: "mk_tam",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_tahmidiye",
        defaultSplitPresetId: "th_tam",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_hulasatul_hulasa",
        defaultSplitPresetId: "hh_tam",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_tazarru_niyaz",
        defaultSplitPresetId: "tn_tam",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_opt_celcelutiye",
        defaultSplitPresetId: "cel_tam",
        optionalByDefault: true,
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_opt_ashabi_bedir_uhud",
        defaultSplitPresetId: "bu_2",
        optionalByDefault: true,
      },
    ],
    estimatedParticipantCount: "10–20 kişi",
  },
  {
    id: "tpl_100_bab_cevsen",
    name: "100 Bab Cevşen Paylaşımı",
    badge: "Hızlı Kurulum",
    audience: "her_ikisi",
    description:
      "Cevşenü'l-Kebîr'i 20'şer bab (5 parça) veya 10'ar bab (10 parça) halinde grup içinde paylaşın.",
    occasionTags: ["korunma", "sifa", "sikinti", "haftalik"],
    items: [
      {
        refType: "buyuk_cevsen",
        refId: "bc_cevsenul_kebir",
        defaultSplitPresetId: "bab_20",
      },
    ],
    estimatedParticipantCount: "4–10 kişi",
  },
  {
    id: "tpl_100_cevsen_kampanya",
    name: "100 / 1000 Cevşen Şahs-ı Manevî Kampanyası",
    badge: "Büyük Grup",
    audience: "nur_talebeleri",
    description:
      "Üç Aylar, Ramazan veya umumi sıkıntı dönemlerinde toplu 100 (veya 1000) tam Cevşen hedefi.",
    occasionTags: ["uc_aylar", "ramazan", "musibet"],
    items: [
      {
        refType: "buyuk_cevsen",
        refId: "bc_cevsenul_kebir",
        defaultSplitPresetId: "bab_100",
        defaultTargetCount: 100,
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_sekine",
        defaultSplitPresetId: "sekine_171",
        optionalByDefault: true,
      },
    ],
    estimatedParticipantCount: "25–100+ kişi",
  },
  {
    id: "tpl_nur_haftalik_evrad",
    name: "Nur Talebeleri Haftalık Evradı",
    badge: "Meşrep Usulü",
    audience: "nur_talebeleri",
    description:
      "Bediüzzaman'ın haftalık programına uygun olarak Cevşen, Evrâd-ı Kudsiyye, Sekîne, Tahmîdiye, Delâilü'n-Nûr ve Münâcâtü'l-Kur'ân.",
    occasionTags: ["haftalik", "dershane"],
    items: [
      {
        refType: "buyuk_cevsen",
        refId: "bc_cevsenul_kebir",
        defaultSplitPresetId: "bab_20",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_evradi_kudsiyye",
        defaultSplitPresetId: "ek_tam",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_sekine",
        defaultSplitPresetId: "sekine_19",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_tahmidiye",
        defaultSplitPresetId: "th_tam",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_veysel_karani",
        defaultSplitPresetId: "vk_tam",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_delailun_nur",
        defaultSplitPresetId: "dn_yarim",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_munacatul_kuran",
        defaultSplitPresetId: "mk_tam",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_hulasatul_hulasa",
        defaultSplitPresetId: "hh_tam",
        optionalByDefault: true,
      },
    ],
    estimatedParticipantCount: "6–15 kişi",
  },
  {
    id: "tpl_sifa_sikinti",
    name: "Şifa ve Sıkıntıdan Kurtuluş Paketi",
    badge: "Çok Kullanılan",
    audience: "her_ikisi",
    description:
      "Hastalar ve ağır imtihan yaşayan aileler için en çok okunan sure, salavat ve şifa duaları.",
    occasionTags: ["sifa", "sikinti", "musibet"],
    items: [
      { refType: "catalog", refId: "sure_yasin", defaultTargetCount: 41 },
      {
        refType: "catalog",
        refId: "salavat_tefriciye",
        defaultTargetCount: 4444,
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_sekine",
        defaultSplitPresetId: "sekine_19",
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_tahmidiye",
        defaultSplitPresetId: "th_tam",
      },
      {
        refType: "catalog",
        refId: "zikir_hasbunallah",
        defaultTargetCount: 450,
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_cevsenul_kebir",
        defaultSplitPresetId: "bab_20",
        optionalByDefault: true,
      },
    ],
    estimatedParticipantCount: "10–30 kişi",
  },
  {
    id: "tpl_taziye_merhum",
    name: "Merhum / Taziye Hatim Paketi",
    badge: "Aile & Mahalle",
    audience: "genel",
    description:
      "Vefat, yedisi, kırkı ve sene-i devriye için Yâsîn, 70.000 Kelime-i Tevhid, İhlâs ve Salavat paketi.",
    occasionTags: ["taziye", "mevlid"],
    items: [
      { refType: "catalog", refId: "sure_yasin", defaultTargetCount: 41 },
      {
        refType: "catalog",
        refId: "zikir_kelimei_tevhid",
        defaultTargetCount: 70000,
      },
      { refType: "catalog", refId: "sure_ihlas", defaultTargetCount: 1000 },
      { refType: "catalog", refId: "salavat_serife", defaultTargetCount: 1000 },
      { refType: "catalog", refId: "sure_mulk", defaultTargetCount: 1 },
    ],
    estimatedParticipantCount: "15–40 kişi",
  },
  {
    id: "tpl_kandil_cuma",
    name: "Kandil ve Cuma Gecesi İhya Paketi",
    badge: "Mübarek Gece",
    audience: "her_ikisi",
    description:
      "Perşembe akşamı, Cuma ve Kandil geceleri için hızlı tamamlanan salavat, sure ve zikir halkası.",
    occasionTags: ["kandil", "cuma", "ramazan"],
    items: [
      { refType: "catalog", refId: "salavat_serife", defaultTargetCount: 1000 },
      { refType: "catalog", refId: "salavat_munciye", defaultTargetCount: 100 },
      { refType: "catalog", refId: "sure_yasin", defaultTargetCount: 1 },
      { refType: "catalog", refId: "sure_kehf", defaultTargetCount: 1 },
      {
        refType: "catalog",
        refId: "zikir_subhanallahi_ve_bihamdihi",
        defaultTargetCount: 1000,
      },
      {
        refType: "catalog",
        refId: "zikir_estagfirullah",
        defaultTargetCount: 1000,
      },
      {
        refType: "buyuk_cevsen",
        refId: "bc_delailun_nur",
        defaultSplitPresetId: "dn_yarim",
        optionalByDefault: true,
      },
    ],
    estimatedParticipantCount: "5–20 kişi",
  },
  {
    id: "tpl_risale_gunluk_okuma",
    name: "Risale-i Nur Okuma & Külliyat Grubu",
    badge: "İstikrar Halkası",
    audience: "nur_talebeleri",
    description:
      "14 kitaplık Risale-i Nur Külliyatı veya seçili eserler için baskı farkı gözetmeden günlük sayfa hedefi ya da bölüm paylaşımı.",
    occasionTags: ["dershane", "gunluk", "ramazan"],
    items: [
      {
        refType: "risale_kulliyat",
        refId: "kulliyat_14_kitap",
        defaultTargetCount: 10,
      },
    ],
    estimatedParticipantCount: "5–30 kişi",
  },
];

export const RISALE_KULLIYAT_BOOKS: RisaleBook[] = [
  {
    id: "rn_sozler",
    name: "Sözler",
    shortName: "Sözler",
    chapters: [
      { id: "rn_sozler_1", label: "Sözler (1–10. Söz)", estimatedMinutes: 25 },
      { id: "rn_sozler_2", label: "Sözler (11–20. Söz)", estimatedMinutes: 30 },
      { id: "rn_sozler_3", label: "Sözler (21–25. Söz)", estimatedMinutes: 35 },
      { id: "rn_sozler_4", label: "Sözler (26–33. Söz + Lâhika)", estimatedMinutes: 40 },
    ],
  },
  {
    id: "rn_mektubat",
    name: "Mektubat",
    shortName: "Mektubat",
    chapters: [
      { id: "rn_mektubat_1", label: "Mektubat (1–15. Mektup)", estimatedMinutes: 25 },
      { id: "rn_mektubat_2", label: "Mektubat (16–22. Mektup • Uhuvvet)", estimatedMinutes: 30 },
      { id: "rn_mektubat_3", label: "Mektubat (23–28. Mektup)", estimatedMinutes: 25 },
      { id: "rn_mektubat_4", label: "Mektubat (29–33. Mektup + İşârât)", estimatedMinutes: 30 },
    ],
  },
  {
    id: "rn_lemalar",
    name: "Lem'alar",
    shortName: "Lem'alar",
    chapters: [
      { id: "rn_lemalar_1", label: "Lem'alar (1–15. Lem'a)", estimatedMinutes: 25 },
      { id: "rn_lemalar_2", label: "Lem'alar (16–24. Lem'a • İhlâs & İktisat)", estimatedMinutes: 30 },
      { id: "rn_lemalar_3", label: "Lem'alar (25. Lem'a • Hastalar Risalesi)", estimatedMinutes: 20 },
      { id: "rn_lemalar_4", label: "Lem'alar (26–33. Lem'a)", estimatedMinutes: 30 },
    ],
  },
  {
    id: "rn_sualar",
    name: "Şualar",
    shortName: "Şualar",
    chapters: [
      { id: "rn_sualar_1", label: "Şualar (1–6. Şua)", estimatedMinutes: 25 },
      { id: "rn_sualar_2", label: "Şualar (7. Şua • Âyetü'l-Kübra)", estimatedMinutes: 30 },
      { id: "rn_sualar_3", label: "Şualar (8–15. Şua • Meyve & Müdâfaalar)", estimatedMinutes: 40 },
    ],
  },
  {
    id: "rn_mesnevi",
    name: "Mesnevî-i Nûriye",
    shortName: "Mesnevî",
    chapters: [
      { id: "rn_mesnevi_1", label: "Mesnevî-i Nûriye (İlk Yarı)", estimatedMinutes: 30 },
      { id: "rn_mesnevi_2", label: "Mesnevî-i Nûriye (İkinci Yarı)", estimatedMinutes: 30 },
    ],
  },
  {
    id: "rn_isaratul_icaz",
    name: "İşârâtü'l-İ'câz",
    shortName: "İşârât",
    chapters: [
      { id: "rn_isarat_1", label: "İşârâtü'l-İ'câz (Fâtiha & Bakara Başı)", estimatedMinutes: 30 },
      { id: "rn_isarat_2", label: "İşârâtü'l-İ'câz (Devamı)", estimatedMinutes: 30 },
    ],
  },
  {
    id: "rn_asayi_musa",
    name: "Asâ-yı Mûsâ",
    shortName: "Asâ-yı Mûsâ",
    chapters: [
      { id: "rn_asayi_1", label: "Asâ-yı Mûsâ (1. Kısım • Meyve Risalesi)", estimatedMinutes: 25 },
      { id: "rn_asayi_2", label: "Asâ-yı Mûsâ (2. Kısım • Hüccetüllâhi'l-Bâliğa)", estimatedMinutes: 30 },
    ],
  },
  {
    id: "rn_barla_lahikasi",
    name: "Barla Lâhikası",
    shortName: "Barla Lâh.",
  },
  {
    id: "rn_kastamonu_lahikasi",
    name: "Kastamonu Lâhikası",
    shortName: "Kastamonu Lâh.",
  },
  {
    id: "rn_emirdag_lahikasi",
    name: "Emirdağ Lâhikası",
    shortName: "Emirdağ Lâh.",
  },
  {
    id: "rn_tarihce_i_hayat",
    name: "Tarihçe-i Hayat",
    shortName: "Tarihçe",
  },
  {
    id: "rn_sikke_i_tasdik",
    name: "Sikke-i Tasdîk-i Gaybî",
    shortName: "Sikke",
  },
  { id: "rn_muhakemat", name: "Muhakemat", shortName: "Muhakemat" },
  {
    id: "rn_iman_kufur",
    name: "İman ve Küfür Muvazeneleri",
    shortName: "İman & Küfür",
  },
];

export const RISALE_DAILY_PAGE_OPTIONS = [5, 10, 15, 20, 30] as const;

export const RISALE_READING_STYLES: {
  id: RisaleReadingStyle;
  label: string;
  hint: string;
}[] = [
  {
    id: "daily_pages",
    label: "Günlük Sayfa Hedefi",
    hint: "Herkes kendi baskısından günde belirlenen sayfa kadar okur",
  },
  {
    id: "section_split",
    label: "Bölüm / Risale Paylaşımı",
    hint: "Seçili eserler baskıdan bağımsız ortak bölümlere ayrılır",
  },
];

export const RISALE_BOOK_PRESETS: {
  id: string;
  label: string;
  bookIds: string[];
}[] = [
  {
    id: "all",
    label: "Tüm Külliyat (14)",
    bookIds: RISALE_KULLIYAT_BOOKS.map((b) => b.id),
  },
  {
    id: "four_major",
    label: "4 Ana Eser",
    bookIds: ["rn_sozler", "rn_mektubat", "rn_lemalar", "rn_sualar"],
  },
  {
    id: "sozler_only",
    label: "Sadece Sözler",
    bookIds: ["rn_sozler"],
  },
  {
    id: "sifa_uhuvvet",
    label: "Lem'alar & Şualar",
    bookIds: ["rn_lemalar", "rn_sualar"],
  },
];

export function buildEvradRoomItemFromSection(
  section: BuyukCevsenSection,
  splitPresetId?: string,
  customTargetCount?: number
): EvradRoomItem {
  const preset =
    section.splitPresets.find((p) => p.id === splitPresetId) ||
    section.splitPresets.find((p) => p.isDefault) ||
    section.splitPresets[0];

  const isMultipleCevsenCampaign =
    section.id === "bc_cevsenul_kebir" &&
    preset.id === "bab_100" &&
    (customTargetCount ?? 0) > 1;

  if (section.splitMode === "count_pool" && preset.id !== "sekine_1_tam") {
    const target = Math.max(1, customTargetCount ?? preset.partCount);
    return {
      id: section.id,
      refType: "buyuk_cevsen",
      refId: section.id,
      title: section.name,
      shortTitle: section.shortName,
      description: section.shortDescription,
      editionVarianceNote: section.editionVarianceNote,
      usulNote:
        "Sekîne Duası bir defada 19 kez okunur; grup hedeflerinde 19 ve 171 (9×19) tercih edilir.",
      kind: "pool",
      splitPresetId: preset.id,
      targetCount: target,
      quickClaimPresets: [1, 3, 5, 19],
      unitLabel: "defa",
    };
  }

  if (isMultipleCevsenCampaign) {
    const target = Math.max(1, customTargetCount ?? preset.partCount);
    return {
      id: section.id,
      refType: "buyuk_cevsen",
      refId: section.id,
      title: `${section.shortName} (Tam Hatim Kampanyası)`,
      shortTitle: "Tam Cevşen",
      description: `${section.shortDescription} Toplu şahs-ı manevî hedefi.`,
      editionVarianceNote: section.editionVarianceNote,
      kind: "pool",
      splitPresetId: preset.id,
      targetCount: target,
      quickClaimPresets: [1, 2, 5, 10],
      unitLabel: "Cevşen",
    };
  }

  let parts: EvradRoomItemPart[] = [];

  if (section.splitMode === "subitems" && section.subItems) {
    if (preset.partCount === 1) {
      parts = [
        {
          id: `${section.id}_tam`,
          label: `${section.shortName} (Tam Bölüm)`,
          estimatedMinutes: section.estimatedMinutesFull,
        },
      ];
    } else if (section.id === "bc_kuran_sureleri") {
      const includeExtended = preset.id === "sure_genis_11";
      const filtered = section.subItems.filter(
        (sub) => includeExtended || !sub.isExtendedEditionOnly
      );
      parts = filtered.map((sub) => ({
        id: sub.id,
        label: sub.name,
        estimatedMinutes: sub.estimatedMinutes,
      }));
    } else {
      parts = section.subItems.map((sub) => ({
        id: sub.id,
        label: sub.name,
        estimatedMinutes: sub.estimatedMinutes,
      }));
    }
  } else if (preset.ranges && preset.ranges.length > 0) {
    const perPartMin = Math.max(
      2,
      Math.round(section.estimatedMinutesFull / preset.ranges.length)
    );
    parts = preset.ranges.map((label, idx) => ({
      id: `${section.id}_${preset.id}_${idx + 1}`,
      label,
      estimatedMinutes: perPartMin,
    }));
  } else {
    parts = [
      {
        id: `${section.id}_tam`,
        label: `${section.shortName} (Tam)`,
        estimatedMinutes: section.estimatedMinutesFull,
      },
    ];
  }

  return {
    id: section.id,
    refType: "buyuk_cevsen",
    refId: section.id,
    title: section.name,
    shortTitle: section.shortName,
    description: section.shortDescription,
    editionVarianceNote: section.editionVarianceNote,
    kind: "parts",
    splitPresetId: preset.id,
    parts,
  };
}

export function buildEvradRoomItemFromCatalog(
  item: DevotionalCatalogItem,
  customTargetCount?: number
): EvradRoomItem {
  const target = Math.max(1, customTargetCount ?? item.defaultTargetCount);
  const presets = item.quickClaimPresets.filter((p) => p <= target);
  return {
    id: item.id,
    refType: "catalog",
    refId: item.id,
    title: item.name,
    shortTitle: item.shortName,
    description: item.intentSummary,
    usulNote: item.usulNote,
    sourceTier: item.sourceTier,
    kind: "pool",
    targetCount: target,
    quickClaimPresets: presets.length > 0 ? presets : [1],
    unitLabel: "adet",
  };
}

export function buildEvradRoomItemFromRisale(
  selectedBookIds: string[],
  readingStyle: RisaleReadingStyle,
  dailyPages: number
): EvradRoomItem {
  const chosenBooks =
    selectedBookIds.length > 0
      ? RISALE_KULLIYAT_BOOKS.filter((b) => selectedBookIds.includes(b.id))
      : RISALE_KULLIYAT_BOOKS;

  const safeDailyPages = Math.max(1, Math.round(dailyPages || 10));

  if (readingStyle === "section_split") {
    const parts: EvradRoomItemPart[] = chosenBooks.flatMap((book) =>
      book.chapters && book.chapters.length > 0
        ? book.chapters.map((ch) => ({
            id: ch.id,
            label: ch.label,
            estimatedMinutes: ch.estimatedMinutes ?? 25,
          }))
        : [
            {
              id: book.id,
              label: `${book.name} (Tam Kitap)`,
              estimatedMinutes: 35,
            },
          ]
    );

    return {
      id: "risale_kulliyat_okuma",
      refType: "risale_kulliyat",
      refId: "kulliyat_14_kitap",
      title: `Risale-i Nur Bölüm Paylaşımı (${chosenBooks.length} Kitap • ${parts.length} Bölüm)`,
      shortTitle: "Risale-i Nur",
      description:
        "Bölüm adları tüm yayınevlerinde aynıdır; herkes elindeki baskıdan kendi aldığı risaleyi okuyabilir.",
      usulNote:
        "Yayınevi baskısı fark etmeksizin Söz, Mektup, Lem'a ve Şua başlıkları ortaktır.",
      kind: "parts",
      parts,
    };
  }

  const parts: EvradRoomItemPart[] = chosenBooks.map((book) => ({
    id: book.id,
    label: `${book.name} (Günde ${safeDailyPages} Sayfa)`,
    estimatedMinutes: Math.max(8, Math.round(safeDailyPages * 1.5)),
  }));

  return {
    id: "risale_kulliyat_okuma",
    refType: "risale_kulliyat",
    refId: "kulliyat_14_kitap",
    title: `Risale-i Nur Günlük Okuma (Günde ${safeDailyPages} Sayfa)`,
    shortTitle: "Risale-i Nur",
    description:
      "Her katılımcı kendi elindeki baskıdan seçtiği eser için günde belirlenen sayfa hedefini takip eder.",
    usulNote:
      "Farklı yayınevlerinde sayfa numaraları değiştiği için yayınevi kısıtı yoktur; herkes kendi baskısından günde belirlenen sayfayı okur.",
    kind: "parts",
    parts,
  };
}

export function buildWhatsAppInviteMessage(room: EvradRoomConfig): string {
  const lines: string[] = [];
  lines.push(`📿 *${room.roomName}*`);
  if (room.intention) {
    lines.push(`🤲 Niyet: ${room.intention}`);
  }
  if (room.creatorName) {
    lines.push(`👤 Oda Sorumlusu: ${room.creatorName}`);
  }
  lines.push("");
  lines.push("📋 *Odadaki Okumalar:*");
  for (const item of room.items) {
    if (item.kind === "parts" && item.parts) {
      lines.push(`• ${item.title} (${item.parts.length} parça)`);
    } else if (item.kind === "pool") {
      lines.push(
        `• ${item.title} (${(item.targetCount ?? 0).toLocaleString("tr-TR")} ${item.unitLabel || "adet"})`
      );
    }
  }
  lines.push("");
  lines.push(`🔑 Oda Kodu: #${room.roomId}`);
  lines.push(
    `🔗 Katılım linki: https://hatim.pikselai.com/evrad/${room.roomId}`
  );
  return lines.join("\n");
}

export function buildWhatsAppRemainingSummary(
  room: EvradRoomConfig,
  claims: EvradClaim[]
): string {
  const lines: string[] = [];
  lines.push(`📿 *${room.roomName}*`);
  if (room.intention) {
    lines.push(`🤲 Niyet: ${room.intention}`);
  }

  let hasRemaining = false;
  for (const item of room.items) {
    const itemClaims = claims.filter((c) => c.itemId === item.id);
    if (item.kind === "parts" && item.parts) {
      const takenIds = new Set(
        itemClaims.map((c) => c.partId).filter(Boolean) as string[]
      );
      const remainingParts = item.parts.filter((p) => !takenIds.has(p.id));
      if (remainingParts.length > 0) {
        hasRemaining = true;
        const preview = remainingParts
          .slice(0, 4)
          .map((p) => p.label)
          .join(", ");
        const extra =
          remainingParts.length > 4
            ? ` (+${remainingParts.length - 4} parça)`
            : "";
        lines.push(`• ${item.shortTitle}: ${preview}${extra} kaldı`);
      }
    } else if (item.kind === "pool") {
      const target = item.targetCount ?? 0;
      const claimed = itemClaims.reduce((acc, c) => acc + c.count, 0);
      const remaining = Math.max(0, target - claimed);
      if (remaining > 0) {
        hasRemaining = true;
        lines.push(
          `• ${item.shortTitle}: ${remaining.toLocaleString("tr-TR")} ${item.unitLabel || "adet"} kaldı`
        );
      }
    }
  }

  if (!hasRemaining) {
    lines.push("Tüm parçalar ve adetler alındı. Allah kabul eylesin.");
  }

  lines.push(`🔗 Katılım linki: https://hatim.pikselai.com/evrad/${room.roomId}`);
  return lines.join("\n");
}

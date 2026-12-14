"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  DoorOpen,
  FolderOpen,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  BUYUK_CEVSEN_SECTIONS,
  READY_MADE_TEMPLATES,
  RISALE_BOOK_PRESETS,
  RISALE_DAILY_PAGE_OPTIONS,
  RISALE_KULLIYAT_BOOKS,
  RISALE_READING_STYLES,
  SURE_DUA_SALAVAT_ZIKIR_CATALOG,
  buildEvradRoomItemFromCatalog,
  buildEvradRoomItemFromRisale,
  buildEvradRoomItemFromSection,
} from "@/lib/evradCatalog";
import {
  createEvradRoom,
  formatEvradErrorMessage,
  generateEvradAdminPin,
  generateUniqueEvradRoomCode,
  getOrCreateEvradDeviceId,
  getSavedEvradParticipantName,
  listMyEvradRooms,
  normalizeEvradRoomId,
  removeEvradRoomFromMyList,
  saveEvradParticipantName,
} from "@/lib/evradStore";
import {
  EvradRoomConfig,
  EvradRoomItem,
  EvradRoomSummary,
  ReadyMadeTemplate,
  RisaleReadingStyle,
} from "@/types/evrad";
import { HatimDatePicker } from "@/components/HatimDatePicker";

interface DraftTemplateItem {
  key: string;
  refType: "buyuk_cevsen" | "catalog" | "risale_kulliyat" | "custom";
  refId: string;
  enabled: boolean;
  splitPresetId?: string;
  targetCount?: number;
  customTitle?: string;
  customKind?: "pool" | "parts";
  customUnitLabel?: string;
  customPartsText?: string;
}

type AudienceFilter = "all" | "genel" | "nur_talebeleri";

const EMPTY_ROOMS: EvradRoomSummary[] = [];

const CUSTOM_TEMPLATE: ReadyMadeTemplate = {
  id: "tpl_ozel_program",
  name: "Özel Evrâd & Zikir Odası",
  badge: "Sıfırdan Kur",
  audience: "her_ikisi",
  description:
    "İstediğiniz sure, salavat, zikir, Büyük Cevşen bölümü veya Risale-i Nur okumasını bir araya getirip özel oda açın.",
  occasionTags: ["ozel"],
  items: [],
  estimatedParticipantCount: "Esnek",
};

function formatShortDateTR(iso: string): string {
  try {
    return new Intl.DateTimeFormat("tr-TR", {
      timeZone: "Europe/Istanbul",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function subscribeNoop() {
  return () => {};
}

export function EvradTemplateSelector() {
  const router = useRouter();
  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  const [roomsRefreshTick, setRoomsRefreshTick] = useState(0);
  const recentRooms = useMemo<EvradRoomSummary[]>(() => {
    if (!isClient) return EMPTY_ROOMS;
    void roomsRefreshTick;
    return listMyEvradRooms();
  }, [isClient, roomsRefreshTick]);

  const [showAllRecent, setShowAllRecent] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [audienceFilter, setAudienceFilter] = useState<AudienceFilter>("all");
  const [selectedTemplate, setSelectedTemplate] =
    useState<ReadyMadeTemplate | null>(null);

  const [roomName, setRoomName] = useState("");
  const [intention, setIntention] = useState("");
  const [creatorName, setCreatorName] = useState(() =>
    typeof window !== "undefined" ? getSavedEvradParticipantName() : ""
  );
  const [adminPin, setAdminPin] = useState("1453");
  const [targetEndDate, setTargetEndDate] = useState("");
  const [draftItems, setDraftItems] = useState<DraftTemplateItem[]>([]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setAdminPin(generateEvradAdminPin());
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Risale-i Nur özelleştirme alanları (yayınevi bağımsız)
  const [risaleReadingStyle, setRisaleReadingStyle] =
    useState<RisaleReadingStyle>("daily_pages");
  const [risaleDailyPages, setRisaleDailyPages] = useState<number>(10);
  const [selectedRisaleBooks, setSelectedRisaleBooks] = useState<string[]>(() =>
    RISALE_KULLIYAT_BOOKS.map((b) => b.id)
  );

  // Bileşik odaya ekstra kalem veya özel zikir ekleme
  const [showAddCatalog, setShowAddCatalog] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customKind, setCustomKind] = useState<"pool" | "parts">("pool");
  const [customTarget, setCustomTarget] = useState(100);
  const [customUnit, setCustomUnit] = useState("adet");
  const [customPartsText, setCustomPartsText] = useState("");

  const [isCreating, setIsCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    roomName?: boolean;
    creatorName?: boolean;
  }>({});

  const roomNameInputRef = useRef<HTMLInputElement | null>(null);
  const creatorNameInputRef = useRef<HTMLInputElement | null>(null);

  const filteredTemplates = useMemo(() => {
    if (audienceFilter === "all") return READY_MADE_TEMPLATES;
    return READY_MADE_TEMPLATES.filter(
      (t) => t.audience === audienceFilter || t.audience === "her_ikisi"
    );
  }, [audienceFilter]);

  const handleSelectTemplate = (tpl: ReadyMadeTemplate) => {
    setSelectedTemplate(tpl);
    setRoomName(tpl.id === "tpl_ozel_program" ? "" : tpl.name);
    setIntention("");
    setTargetEndDate("");
    setErrorMsg(null);
    setFieldErrors({});
    setShowAddCatalog(tpl.id === "tpl_ozel_program");
    setShowCustomForm(false);
    setCatalogSearch("");

    const initialDrafts: DraftTemplateItem[] = tpl.items.map((item, idx) => ({
      key: `${item.refType}_${item.refId}_${idx}`,
      refType: item.refType,
      refId: item.refId,
      enabled: !item.optionalByDefault,
      splitPresetId: item.defaultSplitPresetId,
      targetCount: item.defaultTargetCount,
    }));
    setDraftItems(initialDrafts);
  };

  const handleJoinEvradByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = joinCodeInput.trim();
    if (!raw) return;
    if (raw.startsWith("http://") || raw.startsWith("https://")) {
      try {
        const parsed = new URL(raw);
        const match = parsed.pathname.match(/\/evrad\/([^/?#]+)/);
        if (match?.[1]) {
          router.push(`/evrad/${normalizeEvradRoomId(decodeURIComponent(match[1]))}`);
          return;
        }
      } catch {
        // kod olarak devam et
      }
    }
    router.push(`/evrad/${normalizeEvradRoomId(raw)}`);
  };

  const addRisaleToDraft = () => {
    const already = draftItems.some((d) => d.refType === "risale_kulliyat");
    if (already) {
      setDraftItems((prev) =>
        prev.map((d) =>
          d.refType === "risale_kulliyat" ? { ...d, enabled: true } : d
        )
      );
      setShowAddCatalog(false);
      return;
    }
    setDraftItems((prev) => [
      ...prev,
      {
        key: `custom_risale_${Date.now()}`,
        refType: "risale_kulliyat",
        refId: "kulliyat_14_kitap",
        enabled: true,
        targetCount: risaleDailyPages,
      },
    ]);
    setShowAddCatalog(false);
  };

  const handleAddCustomDraftItem = () => {
    const title = customTitle.trim();
    if (!title) return;

    if (customKind === "parts") {
      const partLines = customPartsText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const safeParts = partLines.length > 0 ? partLines.join(", ") : `${title} (Tam)`;
      setDraftItems((prev) => [
        ...prev,
        {
          key: `custom_user_${Date.now()}`,
          refType: "custom",
          refId: `custom_${Date.now()}`,
          enabled: true,
          customTitle: title,
          customKind: "parts",
          customPartsText: safeParts,
        },
      ]);
    } else {
      setDraftItems((prev) => [
        ...prev,
        {
          key: `custom_user_${Date.now()}`,
          refType: "custom",
          refId: `custom_${Date.now()}`,
          enabled: true,
          customTitle: title,
          customKind: "pool",
          targetCount: Math.max(1, customTarget || 1),
          customUnitLabel: customUnit.trim() || "adet",
        },
      ]);
    }
    setCustomTitle("");
    setCustomPartsText("");
    setShowCustomForm(false);
    setShowAddCatalog(false);
  };

  const toggleDraftItem = (key: string) => {
    setDraftItems((prev) =>
      prev.map((d) => (d.key === key ? { ...d, enabled: !d.enabled } : d))
    );
  };

  const updateDraftSplit = (key: string, splitPresetId: string) => {
    setDraftItems((prev) =>
      prev.map((d) => (d.key === key ? { ...d, splitPresetId } : d))
    );
  };

  const updateDraftTarget = (key: string, targetCount: number) => {
    setDraftItems((prev) =>
      prev.map((d) =>
        d.key === key
          ? { ...d, targetCount: Math.max(1, targetCount) }
          : d
      )
    );
  };

  const removeCustomDraftItem = (key: string) => {
    setDraftItems((prev) => prev.filter((d) => d.key !== key));
  };

  const addSectionToDraft = (sectionId: string) => {
    const already = draftItems.some(
      (d) => d.refType === "buyuk_cevsen" && d.refId === sectionId
    );
    if (already) {
      setDraftItems((prev) =>
        prev.map((d) =>
          d.refType === "buyuk_cevsen" && d.refId === sectionId
            ? { ...d, enabled: true }
            : d
        )
      );
      setShowAddCatalog(false);
      return;
    }
    const sec = BUYUK_CEVSEN_SECTIONS.find((s) => s.id === sectionId);
    if (!sec) return;
    const defPreset =
      sec.splitPresets.find((p) => p.isDefault) || sec.splitPresets[0];
    setDraftItems((prev) => [
      ...prev,
      {
        key: `custom_bc_${sec.id}_${Date.now()}`,
        refType: "buyuk_cevsen",
        refId: sec.id,
        enabled: true,
        splitPresetId: defPreset?.id,
      },
    ]);
    setShowAddCatalog(false);
  };

  const addCatalogItemToDraft = (catalogId: string) => {
    const already = draftItems.some(
      (d) => d.refType === "catalog" && d.refId === catalogId
    );
    if (already) {
      setDraftItems((prev) =>
        prev.map((d) =>
          d.refType === "catalog" && d.refId === catalogId
            ? { ...d, enabled: true }
            : d
        )
      );
      setShowAddCatalog(false);
      return;
    }
    const cat = SURE_DUA_SALAVAT_ZIKIR_CATALOG.find((c) => c.id === catalogId);
    if (!cat) return;
    setDraftItems((prev) => [
      ...prev,
      {
        key: `custom_cat_${cat.id}_${Date.now()}`,
        refType: "catalog",
        refId: cat.id,
        enabled: true,
        targetCount: cat.defaultTargetCount,
      },
    ]);
    setShowAddCatalog(false);
  };

  const catalogMatches = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    const sections = BUYUK_CEVSEN_SECTIONS.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.searchKeywords.some((k) => k.includes(q))
    );
    const items = SURE_DUA_SALAVAT_ZIKIR_CATALOG.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.intentSummary.toLowerCase().includes(q) ||
        c.searchKeywords.some((k) => k.includes(q))
    );
    return { sections, items };
  }, [catalogSearch]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate) return;

    const cleanName = roomName.trim();
    const cleanCreator = creatorName.trim();
    const nextFieldErrors: { roomName?: boolean; creatorName?: boolean } = {};

    if (!cleanName) {
      nextFieldErrors.roomName = true;
    }
    if (!cleanCreator) {
      nextFieldErrors.creatorName = true;
    }

    if (nextFieldErrors.roomName || nextFieldErrors.creatorName) {
      setFieldErrors(nextFieldErrors);
      if (nextFieldErrors.roomName && nextFieldErrors.creatorName) {
        setErrorMsg("Lütfen oda adını ve kurucu (kendi) adınızı yazın.");
        roomNameInputRef.current?.focus();
        roomNameInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else if (nextFieldErrors.roomName) {
        setErrorMsg("Lütfen oda için bir isim yazın.");
        roomNameInputRef.current?.focus();
        roomNameInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        setErrorMsg("Lütfen oda kurucusu olarak adınızı yazın.");
        creatorNameInputRef.current?.focus();
        creatorNameInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    setFieldErrors({});
    const activeDrafts = draftItems.filter((d) => d.enabled);
    if (activeDrafts.length === 0) {
      setErrorMsg("En az bir bölüm, zikir, sure veya Risale-i Nur seçili olmalıdır.");
      return;
    }

    setIsCreating(true);
    setErrorMsg(null);

    try {
      const builtItems: EvradRoomItem[] = [];
      for (const draft of activeDrafts) {
        if (draft.refType === "buyuk_cevsen") {
          const sec = BUYUK_CEVSEN_SECTIONS.find((s) => s.id === draft.refId);
          if (sec) {
            builtItems.push(
              buildEvradRoomItemFromSection(
                sec,
                draft.splitPresetId,
                draft.targetCount
              )
            );
          }
        } else if (draft.refType === "catalog") {
          const cat = SURE_DUA_SALAVAT_ZIKIR_CATALOG.find(
            (c) => c.id === draft.refId
          );
          if (cat) {
            builtItems.push(
              buildEvradRoomItemFromCatalog(cat, draft.targetCount)
            );
          }
        } else if (draft.refType === "risale_kulliyat") {
          builtItems.push(
            buildEvradRoomItemFromRisale(
              selectedRisaleBooks,
              risaleReadingStyle,
              risaleDailyPages
            )
          );
        } else if (draft.refType === "custom" && draft.customTitle) {
          if (draft.customKind === "parts") {
            const rawParts = (draft.customPartsText || draft.customTitle)
              .split(/[\n,]+/)
              .map((p) => p.trim())
              .filter(Boolean);
            const parts = rawParts.map((label, idx) => ({
              id: `${draft.refId}_p_${idx + 1}`,
              label,
            }));
            builtItems.push({
              id: draft.refId,
              refType: "custom",
              refId: draft.refId,
              title: draft.customTitle,
              shortTitle: draft.customTitle.slice(0, 28),
              description: "Kurucu tarafından eklenen özel bölümlü okuma.",
              kind: "parts",
              parts,
            });
          } else {
            const target = Math.max(1, draft.targetCount ?? 100);
            const presets = [1, 5, 10, 25, 50, 100].filter((p) => p <= target);
            builtItems.push({
              id: draft.refId,
              refType: "custom",
              refId: draft.refId,
              title: draft.customTitle,
              shortTitle: draft.customTitle.slice(0, 28),
              description: "Kurucu tarafından eklenen özel zikir/okuma hedefi.",
              kind: "pool",
              targetCount: target,
              quickClaimPresets: presets.length > 0 ? presets : [1],
              unitLabel: draft.customUnitLabel || "adet",
            });
          }
        }
      }

      const deviceId = getOrCreateEvradDeviceId();
      saveEvradParticipantName(cleanCreator);

      const roomId = await generateUniqueEvradRoomCode();
      const now = new Date().toISOString();
      const safePin = adminPin.trim() || generateEvradAdminPin();

      const config: EvradRoomConfig = {
        roomId,
        roomName: cleanName,
        templateId: selectedTemplate.id,
        intention: intention.trim() || undefined,
        creatorName: cleanCreator,
        creatorDeviceId: deviceId,
        adminPin: safePin,
        targetEndDate: targetEndDate || undefined,
        createdAt: now,
        updatedAt: now,
        ...(activeDrafts.some((d) => d.refType === "risale_kulliyat")
          ? {
              risaleReadingStyle,
              risaleDailyPages,
              risaleBookIds: selectedRisaleBooks,
            }
          : {}),
        items: builtItems,
      };

      await createEvradRoom(config);
      router.push(`/evrad/${roomId}`);
    } catch (err) {
      console.error("[EvradTemplateSelector] Oda oluşturma hatası:", err);
      setErrorMsg(formatEvradErrorMessage(err));
      setIsCreating(false);
    }
  };

  const draftPreviewStats = useMemo(() => {
    const active = draftItems.filter((d) => d.enabled);
    let partsCount = 0;
    let poolItemsCount = 0;
    for (const d of active) {
      if (d.refType === "buyuk_cevsen") {
        const sec = BUYUK_CEVSEN_SECTIONS.find((s) => s.id === d.refId);
        if (!sec) continue;
        const preset =
          sec.splitPresets.find((p) => p.id === d.splitPresetId) ||
          sec.splitPresets.find((p) => p.isDefault) ||
          sec.splitPresets[0];
        if (
          (sec.splitMode === "count_pool" && preset.id !== "sekine_1_tam") ||
          (sec.id === "bc_cevsenul_kebir" &&
            preset.id === "bab_100" &&
            (d.targetCount ?? 1) > 1)
        ) {
          poolItemsCount += 1;
        } else {
          partsCount += preset.partCount;
        }
      } else if (d.refType === "risale_kulliyat") {
        const chosen = RISALE_KULLIYAT_BOOKS.filter((b) =>
          selectedRisaleBooks.includes(b.id)
        );
        if (risaleReadingStyle === "section_split") {
          partsCount += chosen.reduce(
            (s, b) => s + (b.chapters ? b.chapters.length : 1),
            0
          );
        } else {
          partsCount += chosen.length;
        }
      } else if (d.refType === "custom") {
        if (d.customKind === "parts") {
          partsCount += Math.max(
            1,
            (d.customPartsText || "").split(/[\n,]+/).filter((s) => s.trim()).length
          );
        } else {
          poolItemsCount += 1;
        }
      } else {
        poolItemsCount += 1;
      }
    }
    return { activeCount: active.length, partsCount, poolItemsCount };
  }, [draftItems, risaleReadingStyle, selectedRisaleBooks]);

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#14261C]">
      {/* Üst Başlık */}
      <header className="border-b border-[#E5E0D5] bg-white/90 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#113821] hover:text-[#1B5E20] px-2.5 py-1.5 rounded-lg hover:bg-[#EAF7EE] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Ana Sayfa
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-[#EAF7EE] text-[#113821] border border-[#1B7A3E]/25">
              <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
              Büyük Cevşen & Evrâd
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 pb-16 space-y-6">
        {!selectedTemplate ? (
          <>
            {/* Giriş Tanıtımı */}
            <section className="rounded-2xl bg-gradient-to-br from-[#113821] to-[#1B4D2E] text-white p-6 shadow-md">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Büyük Cevşen & Evrâd-Ezkâr Paylaşımı
              </h1>
              <p className="mt-2 text-sm sm:text-base text-white/90 leading-relaxed max-w-2xl">
                Hazır programlardan birini seçerek tek dokunuşla grup odası
                açabilir, bölümleri ve bab/adet kırılımlarını grubunuza göre
                özelleştirip tek linkle paylaşabilirsiniz.
              </p>
            </section>

            {/* Kod ile Hızlı Evrâd Odasına Katıl */}
            <section className="rounded-2xl bg-white border border-[#E5E0D5] p-4 sm:p-5 shadow-sm">
              <form
                onSubmit={handleJoinEvradByCode}
                className="flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#113821] shrink-0">
                  <DoorOpen className="w-4 h-4 text-[#C5A059]" />
                  Evrâd Odasına Katıl:
                </div>
                <div className="flex flex-1 items-center gap-2">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value)}
                    placeholder="4 haneli oda kodu veya paylaşım linki..."
                    className="flex-1 min-w-0 rounded-xl border border-[#D5CFC2] bg-[#FAF9F5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#113821] focus:ring-2 focus:ring-[#113821]/15"
                  />
                  <button
                    type="submit"
                    disabled={!joinCodeInput.trim()}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#113821] hover:bg-[#1B5E20] disabled:opacity-45 text-white text-sm font-bold shrink-0 transition-colors"
                  >
                    Gir
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </section>

            {/* Daha Önce Açılan/Katılınan Odalar */}
            {recentRooms.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[#113821]/80 flex items-center gap-2">
                    <FolderOpen className="w-4 h-4 text-[#C5A059]" />
                    Son Evrâd Odalarım ({recentRooms.length})
                  </h2>
                  {recentRooms.length > 4 && (
                    <button
                      type="button"
                      onClick={() => setShowAllRecent((v) => !v)}
                      className="text-xs font-bold text-[#113821] hover:underline"
                    >
                      {showAllRecent ? "İlk 4'ü Göster" : "Tümünü Göster"}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(showAllRecent ? recentRooms : recentRooms.slice(0, 4)).map(
                    (room) => (
                      <div
                        key={room.roomId}
                        className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-white border border-[#E5E0D5] hover:border-[#1B7A3E] hover:shadow-sm transition-all"
                      >
                        <Link
                          href={`/evrad/${room.roomId}`}
                          className="min-w-0 flex-1"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#FAF9F5] border border-[#D5CFC2] text-[#113821]">
                              #{room.roomId}
                            </span>
                            {room.isOwner && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#D4AF37]/20 text-[#7A5912]">
                                Yönetici
                              </span>
                            )}
                            {room.updatedAt && (
                              <span className="text-[11px] text-[#14261C]/55">
                                {formatShortDateTR(room.updatedAt)}
                              </span>
                            )}
                          </div>
                          <div className="font-bold text-[#14261C] truncate mt-1">
                            {room.roomName}
                          </div>
                          {room.intention && (
                            <div className="text-xs text-[#14261C]/70 truncate mt-0.5">
                              Niyet: {room.intention}
                            </div>
                          )}
                        </Link>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              removeEvradRoomFromMyList(room.roomId);
                              setRoomsRefreshTick((t) => t + 1);
                            }}
                            title="Listeden kaldır"
                            aria-label="Listeden kaldır"
                            className="p-2 rounded-lg text-[#14261C]/45 hover:text-red-700 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <Link
                            href={`/evrad/${room.roomId}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#113821] bg-[#EAF7EE] px-3 py-2 rounded-lg hover:bg-[#D5EFE0]"
                          >
                            Aç
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </section>
            )}

            {/* Kitle Filtresi */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h2 className="text-lg font-bold text-[#113821]">
                  Hazır Program Seçin
                </h2>
                <div className="grid grid-cols-3 sm:inline-flex rounded-xl bg-white p-1 border border-[#E5E0D5]">
                  {(
                    [
                      { id: "all", label: `Tümü (${READY_MADE_TEMPLATES.length})` },
                      { id: "genel", label: "Genel & Aile" },
                      { id: "nur_talebeleri", label: "Nur Talebeleri" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAudienceFilter(tab.id)}
                      className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors text-center ${
                        audienceFilter === tab.id
                          ? "bg-[#113821] text-white"
                          : "text-[#14261C]/75 hover:bg-[#FAF9F5]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 8 Hazır Program Vitrini + Özel Oda Kartı */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl)}
                    className="text-left group rounded-2xl bg-white border-2 border-[#E5E0D5] hover:border-[#113821] p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-bold text-[#113821] group-hover:text-[#1B5E20]">
                          {tpl.name}
                        </h3>
                        <span className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#FAF9F5] border border-[#C5A059]/40 text-[#8A6B2E]">
                          {tpl.badge}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[#14261C]/80 leading-relaxed">
                        {tpl.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#F0ECE1] text-xs font-semibold text-[#113821]/80">
                      <span>İdeal Grup: {tpl.estimatedParticipantCount}</span>
                      <span className="inline-flex items-center gap-1 text-[#113821] group-hover:translate-x-0.5 transition-transform">
                        Programı Seç
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  </button>
                ))}

                {/* Sıfırdan Özel Program Kartı */}
                <button
                  type="button"
                  onClick={() => handleSelectTemplate(CUSTOM_TEMPLATE)}
                  className="text-left group rounded-2xl bg-gradient-to-br from-[#FAF6EA] to-white border-2 border-dashed border-[#C5A059]/70 hover:border-[#113821] p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-bold text-[#113821] flex items-center gap-2">
                        <Plus className="w-5 h-5 text-[#C5A059]" />
                        {CUSTOM_TEMPLATE.name}
                      </h3>
                      <span className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full bg-white border border-[#C5A059]/50 text-[#8A6B2E]">
                        {CUSTOM_TEMPLATE.badge}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[#14261C]/80 leading-relaxed">
                      {CUSTOM_TEMPLATE.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#E5DFCD] text-xs font-semibold text-[#113821]/80">
                    <span>İstediğiniz zikir, sure ve bölümü birleştirin</span>
                    <span className="inline-flex items-center gap-1 text-[#113821] group-hover:translate-x-0.5 transition-transform">
                      Özel Oda Kur
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              </div>
            </section>
          </>
        ) : (
          /* Seçilen Şablonu Özelleştirme Ekranı */
          <form onSubmit={handleCreateRoom} noValidate className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedTemplate(null)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#113821] bg-white border border-[#E5E0D5] px-3.5 py-2 rounded-xl hover:bg-[#EAF7EE]"
              >
                <ArrowLeft className="w-4 h-4" />
                Programlara Dön
              </button>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#EAF7EE] text-[#113821]">
                {selectedTemplate.badge}
              </span>
            </div>

            {/* Oda Bilgileri Kartı */}
            <section className="rounded-2xl bg-white border border-[#E5E0D5] p-5 sm:p-6 space-y-4 shadow-sm">
              <h1 className="text-xl font-bold text-[#113821]">
                {selectedTemplate.name}
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#14261C] mb-1.5">
                    Oda Adı <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <input
                      ref={roomNameInputRef}
                      type="text"
                      value={roomName}
                      onChange={(e) => {
                        setRoomName(e.target.value);
                        if (fieldErrors.roomName && e.target.value.trim()) {
                          setFieldErrors((f) => ({ ...f, roomName: false }));
                        }
                      }}
                      placeholder="Örn: Ailemiz Şifa Cevşeni"
                      className={`w-full rounded-xl border bg-[#FAF9F5] pl-3.5 pr-9 py-2.5 text-base focus:outline-none focus:ring-2 ${
                        fieldErrors.roomName
                          ? "border-red-500 focus:border-red-600 focus:ring-red-200"
                          : "border-[#D5CFC2] focus:border-[#113821] focus:ring-[#113821]/15"
                      }`}
                    />
                    {roomName && (
                      <button
                        type="button"
                        onClick={() => {
                          setRoomName("");
                          roomNameInputRef.current?.focus();
                        }}
                        aria-label="Oda adını temizle"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#14261C]/45 hover:text-[#113821] hover:bg-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {fieldErrors.roomName && (
                    <p className="mt-1 text-xs font-semibold text-red-600">
                      Lütfen oda için bir isim yazın.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#14261C] mb-1.5">
                    Adınız (Oda Kurucusu) <span className="text-red-600">*</span>
                  </label>
                  <input
                    ref={creatorNameInputRef}
                    type="text"
                    value={creatorName}
                    onChange={(e) => {
                      setCreatorName(e.target.value);
                      if (fieldErrors.creatorName && e.target.value.trim()) {
                        setFieldErrors((f) => ({ ...f, creatorName: false }));
                      }
                    }}
                    placeholder="Örn: Bekircan"
                    className={`w-full rounded-xl border bg-[#FAF9F5] px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 ${
                      fieldErrors.creatorName
                        ? "border-red-500 focus:border-red-600 focus:ring-red-200"
                        : "border-[#D5CFC2] focus:border-[#113821] focus:ring-[#113821]/15"
                    }`}
                  />
                  {fieldErrors.creatorName && (
                    <p className="mt-1 text-xs font-semibold text-red-600">
                      Lütfen kurucu olarak kendi adınızı yazın.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-[#14261C] mb-1.5">
                    Niyet / Hediye Notu (İsteğe Bağlı)
                  </label>
                  <input
                    type="text"
                    value={intention}
                    onChange={(e) => setIntention(e.target.value)}
                    placeholder="Örn: Hastamıza şifa / Merhum ruhuna"
                    className="w-full rounded-xl border border-[#D5CFC2] bg-[#FAF9F5] px-3.5 py-2.5 text-base focus:outline-none focus:border-[#113821] focus:ring-2 focus:ring-[#113821]/15"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-sm font-semibold text-[#14261C] mb-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[#C5A059]" />
                    Yönetici Şifresi
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={adminPin}
                      onChange={(e) => setAdminPin(e.target.value)}
                      placeholder="4 haneli"
                      className="w-full rounded-xl border border-[#D5CFC2] bg-[#FAF9F5] px-3.5 py-2.5 font-mono text-base focus:outline-none focus:border-[#113821]"
                    />
                    <button
                      type="button"
                      onClick={() => setAdminPin(generateEvradAdminPin())}
                      title="Yeni rastgele şifre üret"
                      aria-label="Yeni rastgele şifre üret"
                      className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#D5CFC2] bg-[#FAF9F5] text-[#113821] hover:border-[#113821] hover:bg-white"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-[#14261C]/60">
                    Başka telefondan oda ayarlarını açmak için
                  </p>
                </div>
              </div>

              <div className="max-w-xs">
                <HatimDatePicker
                  label="Hedef Bitiş Tarihi (İsteğe Bağlı)"
                  value={targetEndDate}
                  onChange={setTargetEndDate}
                />
              </div>
            </section>

            {/* Bölüm ve Kırılım Listesi */}
            <section className="rounded-2xl bg-white border border-[#E5E0D5] p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#113821]">
                    Odadaki Bölümler ve Kırılımlar
                  </h2>
                  <p className="text-xs text-[#14261C]/70 mt-0.5">
                    İstediğiniz bölümü açıp kapatabilir, bab veya adet
                    hedefini değiştirebilirsiniz.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddCatalog((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold px-3.5 py-2 rounded-xl bg-[#EAF7EE] text-[#113821] hover:bg-[#D5EFE0] border border-[#1B7A3E]/25"
                >
                  <Plus className="w-4 h-4" />
                  Yeni Bölüm / Zikir Ekle
                </button>
              </div>

              {/* Ekstra Kalem Ekleme Paneli */}
              {showAddCatalog && (
                <div className="rounded-xl border border-[#C5A059]/50 bg-[#FAF9F5] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#113821]">
                      Hazır Katalogdan Seçin veya Özel Zikir Yazın
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowCustomForm((v) => !v)}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#113821] text-white hover:bg-[#1B5E20]"
                    >
                      {showCustomForm
                        ? "Katalog Listesine Dön"
                        : "+ Kendi Özel Zikir / Bölümünü Yaz"}
                    </button>
                  </div>

                  {showCustomForm ? (
                    <div className="rounded-xl bg-white border border-[#E5E0D5] p-3.5 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#14261C] mb-1">
                            Zikir / Bölüm Adı
                          </label>
                          <input
                            type="text"
                            value={customTitle}
                            onChange={(e) => setCustomTitle(e.target.value)}
                            placeholder="Örn: Hastalar Risalesi veya İsm-i Celâl"
                            className="w-full rounded-lg border border-[#D5CFC2] bg-[#FAF9F5] px-3 py-2 text-sm focus:outline-none focus:border-[#113821]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#14261C] mb-1">
                            Paylaşım Şekli
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setCustomKind("pool")}
                              className={`px-3 py-2 rounded-lg border text-xs font-bold ${
                                customKind === "pool"
                                  ? "bg-[#113821] text-white border-[#113821]"
                                  : "bg-[#FAF9F5] text-[#14261C] border-[#D5CFC2]"
                              }`}
                            >
                              Adetli Havuz
                            </button>
                            <button
                              type="button"
                              onClick={() => setCustomKind("parts")}
                              className={`px-3 py-2 rounded-lg border text-xs font-bold ${
                                customKind === "parts"
                                  ? "bg-[#113821] text-white border-[#113821]"
                                  : "bg-[#FAF9F5] text-[#14261C] border-[#D5CFC2]"
                              }`}
                            >
                              Parçalı Bölüm
                            </button>
                          </div>
                        </div>
                      </div>

                      {customKind === "pool" ? (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-[#14261C] mb-1">
                              Hedef Adet
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={customTarget}
                              onChange={(e) =>
                                setCustomTarget(Math.max(1, Number(e.target.value) || 1))
                              }
                              className="w-full rounded-lg border border-[#D5CFC2] bg-[#FAF9F5] px-3 py-2 text-sm font-semibold"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#14261C] mb-1">
                              Birim
                            </label>
                            <input
                              type="text"
                              value={customUnit}
                              onChange={(e) => setCustomUnit(e.target.value)}
                              placeholder="adet / defa / sayfa"
                              className="w-full rounded-lg border border-[#D5CFC2] bg-[#FAF9F5] px-3 py-2 text-sm"
                            />
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs font-semibold text-[#14261C] mb-1">
                            Parça İsimleri (Virgülle veya alt alta yazın)
                          </label>
                          <textarea
                            rows={2}
                            value={customPartsText}
                            onChange={(e) => setCustomPartsText(e.target.value)}
                            placeholder="Örn: 1. Bölüm, 2. Bölüm, 3. Bölüm"
                            className="w-full rounded-lg border border-[#D5CFC2] bg-[#FAF9F5] px-3 py-2 text-sm"
                          />
                        </div>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={!customTitle.trim()}
                          onClick={handleAddCustomDraftItem}
                          className="px-4 py-2 rounded-lg bg-[#113821] text-white text-xs font-bold disabled:opacity-45"
                        >
                          Odaya Ekle
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="relative">
                        <Search className="w-4 h-4 text-[#14261C]/50 absolute left-3 top-3" />
                        <input
                          type="text"
                          value={catalogSearch}
                          onChange={(e) => setCatalogSearch(e.target.value)}
                          placeholder="Sure, salavat, zikir, Risale veya Cevşen ara..."
                          className="w-full rounded-xl border border-[#D5CFC2] bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#113821]"
                        />
                      </div>
                      <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                        {(!catalogSearch.trim() ||
                          "risale-i nur külliyat sözler mektubat lemalar şualar".includes(
                            catalogSearch.trim().toLowerCase()
                          )) && (
                          <button
                            type="button"
                            onClick={addRisaleToDraft}
                            className="w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#FAF6EA] border border-[#C5A059]/50 hover:border-[#113821] text-sm"
                          >
                            <div>
                              <div className="font-semibold text-[#113821]">
                                Risale-i Nur Külliyatı Okuması
                              </div>
                              <div className="text-xs text-[#14261C]/65">
                                Günlük sayfa hedefi veya baskı bağımsız bölüm paylaşımı
                              </div>
                            </div>
                            <span className="text-xs text-[#1B7A3E] font-semibold shrink-0">
                              + Ekle
                            </span>
                          </button>
                        )}
                        {catalogMatches.sections.map((sec) => (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => addSectionToDraft(sec.id)}
                            className="w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-[#E5E0D5] hover:border-[#113821] text-sm"
                          >
                            <span className="font-semibold text-[#113821]">
                              {sec.name}
                            </span>
                            <span className="text-xs text-[#1B7A3E] font-semibold shrink-0">
                              + Ekle
                            </span>
                          </button>
                        ))}
                        {catalogMatches.items.map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => addCatalogItemToDraft(cat.id)}
                            className="w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-[#E5E0D5] hover:border-[#113821] text-sm"
                          >
                            <div>
                              <div className="font-semibold text-[#14261C]">
                                {cat.name}
                              </div>
                              <div className="text-xs text-[#14261C]/65">
                                Varsayılan:{" "}
                                {cat.defaultTargetCount.toLocaleString("tr-TR")}{" "}
                                adet
                              </div>
                            </div>
                            <span className="text-xs text-[#1B7A3E] font-semibold shrink-0">
                              + Ekle
                            </span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Draft Kalemleri */}
              <div className="space-y-3">
                {draftItems.map((draft) => {
                  if (draft.refType === "buyuk_cevsen") {
                    const sec = BUYUK_CEVSEN_SECTIONS.find(
                      (s) => s.id === draft.refId
                    );
                    if (!sec) return null;
                    const showMultiCevsenTarget =
                      sec.id === "bc_cevsenul_kebir" &&
                      draft.splitPresetId === "bab_100" &&
                      selectedTemplate.id === "tpl_100_cevsen_kampanya";

                    return (
                      <div
                        key={draft.key}
                        className={`rounded-xl border p-4 transition-colors ${
                          draft.enabled
                            ? "border-[#1B7A3E]/35 bg-[#FAF9F5]"
                            : "border-[#E5E0D5] bg-white opacity-65"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-[200px]">
                            <input
                              type="checkbox"
                              checked={draft.enabled}
                              onChange={() => toggleDraftItem(draft.key)}
                              className="mt-1 w-5 h-5 accent-[#113821] rounded"
                            />
                            <div>
                              <div className="font-bold text-[#14261C]">
                                {sec.name}
                              </div>
                              <div className="text-xs text-[#14261C]/75 mt-0.5">
                                {sec.shortDescription}
                              </div>
                            </div>
                          </label>

                          {draft.key.startsWith("custom_") && (
                            <button
                              type="button"
                              onClick={() => removeCustomDraftItem(draft.key)}
                              className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg"
                              aria-label="Kaldır"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {draft.enabled && sec.splitPresets.length > 1 && (
                          <div className="mt-3 pl-8 flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[#113821]/80">
                              Kırılım:
                            </span>
                            {sec.splitPresets.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() =>
                                  updateDraftSplit(draft.key, preset.id)
                                }
                                className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-colors ${
                                  (draft.splitPresetId ||
                                    sec.splitPresets[0].id) === preset.id
                                    ? "bg-[#113821] text-white border-[#113821]"
                                    : "bg-white text-[#14261C] border-[#D5CFC2] hover:border-[#113821]"
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        )}

                        {draft.enabled && showMultiCevsenTarget && (
                          <div className="mt-3 pl-8 flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[#113821]/80">
                              Toplam Cevşen Hedefi:
                            </span>
                            {[100, 500, 1000].map((val) => (
                              <button
                                key={val}
                                type="button"
                                onClick={() =>
                                  updateDraftTarget(draft.key, val)
                                }
                                className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border ${
                                  draft.targetCount === val
                                    ? "bg-[#C5A059] text-white border-[#C5A059]"
                                    : "bg-white text-[#14261C] border-[#D5CFC2]"
                                }`}
                              >
                                {val} Cevşen
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  if (draft.refType === "catalog") {
                    const cat = SURE_DUA_SALAVAT_ZIKIR_CATALOG.find(
                      (c) => c.id === draft.refId
                    );
                    if (!cat) return null;
                    return (
                      <div
                        key={draft.key}
                        className={`rounded-xl border p-4 transition-colors ${
                          draft.enabled
                            ? "border-[#1B7A3E]/35 bg-[#FAF9F5]"
                            : "border-[#E5E0D5] bg-white opacity-65"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-[200px]">
                            <input
                              type="checkbox"
                              checked={draft.enabled}
                              onChange={() => toggleDraftItem(draft.key)}
                              className="mt-1 w-5 h-5 accent-[#113821] rounded"
                            />
                            <div>
                              <div className="font-bold text-[#14261C]">
                                {cat.name}
                              </div>
                              <div className="text-xs text-[#14261C]/75 mt-0.5">
                                {cat.intentSummary}
                              </div>
                            </div>
                          </label>

                          {draft.key.startsWith("custom_") && (
                            <button
                              type="button"
                              onClick={() => removeCustomDraftItem(draft.key)}
                              className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg"
                              aria-label="Kaldır"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {draft.enabled && (
                          <div className="mt-3 pl-8 flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[#113821]/80">
                              Hedef Adet:
                            </span>
                            {cat.recommendedRoomTargets.map((val) => (
                              <button
                                key={val}
                                type="button"
                                onClick={() =>
                                  updateDraftTarget(draft.key, val)
                                }
                                className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border ${
                                  (draft.targetCount ??
                                    cat.defaultTargetCount) === val
                                    ? "bg-[#113821] text-white border-[#113821]"
                                    : "bg-white text-[#14261C] border-[#D5CFC2]"
                                }`}
                              >
                                {val.toLocaleString("tr-TR")}
                              </button>
                            ))}
                            <input
                              type="number"
                              min={1}
                              value={
                                draft.targetCount ?? cat.defaultTargetCount
                              }
                              onChange={(e) =>
                                updateDraftTarget(
                                  draft.key,
                                  Number(e.target.value) || 1
                                )
                              }
                              className="w-24 rounded-lg border border-[#D5CFC2] bg-white px-2.5 py-1 text-xs font-semibold"
                            />
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Risale-i Nur Külliyatı ayarları
                  return (
                    <div
                      key={draft.key}
                      className="rounded-xl border border-[#1B7A3E]/35 bg-[#FAF9F5] p-4 space-y-4"
                    >
                      <div className="flex items-center gap-2 font-bold text-[#113821]">
                        <BookOpen className="w-5 h-5 text-[#C5A059]" />
                        Risale-i Nur Külliyatı Okuma Ayarları
                      </div>

                      <div>
                        <div className="text-xs font-semibold text-[#113821]/80 mb-2">
                          Günlük Okuma Hedefi
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {RISALE_DAILY_PAGE_OPTIONS.map((pg) => (
                            <button
                              key={pg}
                              type="button"
                              onClick={() => setRisaleDailyPages(pg)}
                              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                                risaleDailyPages === pg
                                  ? "bg-[#113821] text-white border-[#113821]"
                                  : "bg-white text-[#14261C] border-[#D5CFC2]"
                              }`}
                            >
                              Günde {pg} Sayfa
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-[#113821]/80">
                            Dahil Edilecek Kitaplar ({selectedRisaleBooks.length}
                            /{RISALE_KULLIYAT_BOOKS.length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedRisaleBooks(
                                selectedRisaleBooks.length ===
                                  RISALE_KULLIYAT_BOOKS.length
                                  ? ["rn_sozler"]
                                  : RISALE_KULLIYAT_BOOKS.map((b) => b.id)
                              )
                            }
                            className="text-xs font-semibold text-[#113821] underline"
                          >
                            {selectedRisaleBooks.length ===
                            RISALE_KULLIYAT_BOOKS.length
                              ? "Sadece Sözler"
                              : "Tümünü Seç"}
                          </button>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {RISALE_KULLIYAT_BOOKS.map((book) => {
                            const active = selectedRisaleBooks.includes(
                              book.id
                            );
                            return (
                              <button
                                key={book.id}
                                type="button"
                                onClick={() =>
                                  setSelectedRisaleBooks((prev) =>
                                    prev.includes(book.id)
                                      ? prev.filter((id) => id !== book.id)
                                      : [...prev, book.id]
                                  )
                                }
                                className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold text-left ${
                                  active
                                    ? "bg-[#EAF7EE] border-[#1B7A3E] text-[#113821]"
                                    : "bg-white border-[#E5E0D5] text-[#14261C]/70"
                                }`}
                              >
                                <Check
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    active ? "opacity-100" : "opacity-20"
                                  }`}
                                />
                                <span className="truncate">{book.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {errorMsg && (
              <div className="rounded-xl bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-sm font-semibold">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isCreating}
              className="w-full py-4 px-6 rounded-2xl bg-[#113821] hover:bg-[#1B5E20] disabled:opacity-60 text-white font-bold text-lg shadow-md transition-colors"
            >
              {isCreating ? "Oda Oluşturuluyor..." : "Odayı Oluştur ve Paylaş"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  FolderOpen,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  BUYUK_CEVSEN_SECTIONS,
  READY_MADE_TEMPLATES,
  RISALE_DAILY_PAGE_OPTIONS,
  RISALE_EDITIONS,
  RISALE_KULLIYAT_BOOKS,
  SURE_DUA_SALAVAT_ZIKIR_CATALOG,
  buildEvradRoomItemFromCatalog,
  buildEvradRoomItemFromRisale,
  buildEvradRoomItemFromSection,
} from "@/lib/evradCatalog";
import {
  createEvradRoom,
  generateEvradRoomCode,
  getOrCreateEvradDeviceId,
  getSavedEvradParticipantName,
  listMyEvradRooms,
  saveEvradParticipantName,
} from "@/lib/evradStore";
import {
  EvradRoomConfig,
  EvradRoomItem,
  EvradRoomSummary,
  ReadyMadeTemplate,
  RisaleEdition,
} from "@/types/evrad";

interface DraftTemplateItem {
  key: string;
  refType: "buyuk_cevsen" | "catalog" | "risale_kulliyat";
  refId: string;
  enabled: boolean;
  splitPresetId?: string;
  targetCount?: number;
}

type AudienceFilter = "all" | "genel" | "nur_talebeleri";

const EMPTY_ROOMS: EvradRoomSummary[] = [];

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

  const recentRooms = useMemo<EvradRoomSummary[]>(() => {
    if (!isClient) return EMPTY_ROOMS;
    return listMyEvradRooms();
  }, [isClient]);

  const [audienceFilter, setAudienceFilter] = useState<AudienceFilter>("all");
  const [selectedTemplate, setSelectedTemplate] =
    useState<ReadyMadeTemplate | null>(null);

  const [roomName, setRoomName] = useState("");
  const [intention, setIntention] = useState("");
  const [creatorName, setCreatorName] = useState(() =>
    typeof window !== "undefined" ? getSavedEvradParticipantName() : ""
  );
  const [draftItems, setDraftItems] = useState<DraftTemplateItem[]>([]);

  // Risale-i Nur özelleştirme alanları
  const [risaleEdition, setRisaleEdition] = useState<RisaleEdition>("RNK");
  const [risaleDailyPages, setRisaleDailyPages] = useState<number>(10);
  const [selectedRisaleBooks, setSelectedRisaleBooks] = useState<string[]>(() =>
    RISALE_KULLIYAT_BOOKS.map((b) => b.id)
  );

  // Bileşik odaya ekstra kalem ekleme
  const [showAddCatalog, setShowAddCatalog] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredTemplates = useMemo(() => {
    if (audienceFilter === "all") return READY_MADE_TEMPLATES;
    return READY_MADE_TEMPLATES.filter(
      (t) => t.audience === audienceFilter || t.audience === "her_ikisi"
    );
  }, [audienceFilter]);

  const handleSelectTemplate = (tpl: ReadyMadeTemplate) => {
    setSelectedTemplate(tpl);
    setRoomName(tpl.name);
    setIntention("");
    setErrorMsg(null);
    setShowAddCatalog(false);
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
    if (!cleanName) {
      setErrorMsg("Lütfen oda için bir isim yazın.");
      return;
    }

    const activeDrafts = draftItems.filter((d) => d.enabled);
    if (activeDrafts.length === 0) {
      setErrorMsg("En az bir bölüm veya zikir/sure seçili olmalıdır.");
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
              risaleEdition,
              risaleDailyPages
            )
          );
        }
      }

      const deviceId = getOrCreateEvradDeviceId();
      const cleanCreator = creatorName.trim();
      if (cleanCreator) {
        saveEvradParticipantName(cleanCreator);
      }

      const roomId = generateEvradRoomCode();
      const now = new Date().toISOString();

      const config: EvradRoomConfig = {
        roomId,
        roomName: cleanName,
        templateId: selectedTemplate.id,
        intention: intention.trim() || undefined,
        creatorName: cleanCreator || undefined,
        creatorDeviceId: deviceId,
        createdAt: now,
        updatedAt: now,
        ...(activeDrafts.some((d) => d.refType === "risale_kulliyat")
          ? { risaleEdition, risaleDailyPages }
          : {}),
        items: builtItems,
      };

      await createEvradRoom(config);
      router.push(`/evrad/${roomId}`);
    } catch {
      setErrorMsg("Oda oluşturulurken bir sorun oluştu. Tekrar deneyin.");
      setIsCreating(false);
    }
  };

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

            {/* Daha Önce Açılan/Katılınan Odalar */}
            {recentRooms.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#113821]/80 flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-[#C5A059]" />
                  Son Evrâd Odalarım
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {recentRooms.slice(0, 4).map((room) => (
                    <Link
                      key={room.roomId}
                      href={`/evrad/${room.roomId}`}
                      className="flex items-center justify-between gap-3 p-4 rounded-xl bg-white border border-[#E5E0D5] hover:border-[#1B7A3E] hover:shadow-sm transition-all"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#14261C] truncate">
                          {room.roomName}
                        </div>
                        {room.intention && (
                          <div className="text-xs text-[#14261C]/70 truncate mt-0.5">
                            Niyet: {room.intention}
                          </div>
                        )}
                      </div>
                      <span className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-[#113821] bg-[#EAF7EE] px-2.5 py-1.5 rounded-lg">
                        Aç
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Kitle Filtresi */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#113821]">
                  Hazır Program Seçin
                </h2>
                <div className="inline-flex rounded-xl bg-white p-1 border border-[#E5E0D5]">
                  {(
                    [
                      { id: "all", label: "Tümü (8)" },
                      { id: "genel", label: "Genel & Aile" },
                      { id: "nur_talebeleri", label: "Nur Talebeleri" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAudienceFilter(tab.id)}
                      className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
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

              {/* 8 Hazır Program Vitrini */}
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
              </div>
            </section>
          </>
        ) : (
          /* Seçilen Şablonu Özelleştirme Ekranı */
          <form onSubmit={handleCreateRoom} className="space-y-6">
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
                    Oda Adı
                  </label>
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="Örn: Ailemiz Şifa Cevşeni"
                    className="w-full rounded-xl border border-[#D5CFC2] bg-[#FAF9F5] px-3.5 py-2.5 text-base focus:outline-none focus:border-[#113821]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#14261C] mb-1.5">
                    Kurucu Adı (İsteğe Bağlı)
                  </label>
                  <input
                    type="text"
                    value={creatorName}
                    onChange={(e) => setCreatorName(e.target.value)}
                    placeholder="Adınız"
                    className="w-full rounded-xl border border-[#D5CFC2] bg-[#FAF9F5] px-3.5 py-2.5 text-base focus:outline-none focus:border-[#113821]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#14261C] mb-1.5">
                  Niyet / Hediye Notu (İsteğe Bağlı)
                </label>
                <input
                  type="text"
                  value={intention}
                  onChange={(e) => setIntention(e.target.value)}
                  placeholder="Örn: Merhum Ahmet Amca ruhuna / Hastamıza şifa niyetiyle"
                  className="w-full rounded-xl border border-[#D5CFC2] bg-[#FAF9F5] px-3.5 py-2.5 text-base focus:outline-none focus:border-[#113821]"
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
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#14261C]/50 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Sure, salavat, zikir, esma veya Büyük Cevşen bölümü ara..."
                      className="w-full rounded-xl border border-[#D5CFC2] bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#113821]"
                    />
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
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
                        <span className="text-xs text-[#1B7A3E] font-semibold">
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
                            {cat.defaultTargetCount.toLocaleString("tr-TR")} adet
                          </div>
                        </div>
                        <span className="text-xs text-[#1B7A3E] font-semibold shrink-0">
                          + Ekle
                        </span>
                      </button>
                    ))}
                  </div>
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
                          Yayınevi / Sayfa Standardı
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {RISALE_EDITIONS.map((ed) => (
                            <button
                              key={ed.id}
                              type="button"
                              onClick={() => setRisaleEdition(ed.id)}
                              className={`px-3 py-2 rounded-xl border text-left text-xs font-semibold ${
                                risaleEdition === ed.id
                                  ? "bg-[#113821] text-white border-[#113821]"
                                  : "bg-white text-[#14261C] border-[#D5CFC2]"
                              }`}
                            >
                              <div>{ed.label}</div>
                              <div
                                className={`text-[11px] font-normal ${
                                  risaleEdition === ed.id
                                    ? "text-white/80"
                                    : "text-[#14261C]/65"
                                }`}
                              >
                                {ed.hint}
                              </div>
                            </button>
                          ))}
                        </div>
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

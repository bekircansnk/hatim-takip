"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  DoorOpen,
  KeyRound,
  Layers,
  PlusCircle,
  RefreshCw,
  Repeat,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  POPULAR_SURE_ZIKIR_PRESETS,
  buildJuzSegments,
  formatDateTR,
  generatePersonalSchedule,
  getTodayIstanbulISO,
} from "@/lib/calendar";
import {
  RecentRoom,
  generateRandomPin,
  generateRoomCode,
  normalizeRoomId,
  normalizeTurkishName,
} from "@/lib/persistence";
import {
  HatimMode,
  HatimRoomBackup,
  Participant,
  RoomConfig,
  ZikirReadingConfig,
} from "@/types/hatim";
import { HatimDatePicker } from "./HatimDatePicker";
import { JuzGridPicker } from "./JuzGridPicker";

interface LandingViewProps {
  recentRooms: RecentRoom[];
  onCreateRoomAndStart: (
    room: RoomConfig,
    founder: Participant
  ) => Promise<void>;
  onJoinRoomByInput: (
    roomId: string,
    title?: string,
    startDate?: string
  ) => void;
  onToggleArchiveRoom: (roomId: string, archived: boolean) => void;
  onImportRoomBackup: (backup: HatimRoomBackup) => Promise<void>;
  onJoinRoomAsAdmin: (
    roomId: string,
    pin: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function LandingView({
  recentRooms,
  onCreateRoomAndStart,
  onJoinRoomByInput,
  onToggleArchiveRoom,
  onImportRoomBackup,
  onJoinRoomAsAdmin,
}: LandingViewProps) {
  const router = useRouter();
  const todayISO = useMemo(() => getTodayIstanbulISO(), []);

  // Yeni oda formu state'leri
  const [roomMode, setRoomMode] = useState<HatimMode>("donerli");
  const [roomTitle, setRoomTitle] = useState("");
  const [startDate, setStartDate] = useState(todayISO);
  const [targetEndDate, setTargetEndDate] = useState("");
  const [adminPin, setAdminPin] = useState("0000");

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setAdminPin(generateRandomPin());
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  // Yeni cihazdan yönetici girişi state'leri
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminRoomInput, setAdminRoomInput] = useState("");
  const [adminPinInput, setAdminPinInput] = useState("");
  const [adminLoginLoading, setAdminLoginLoading] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);
  const [pagesPerSegment, setPagesPerSegment] = useState(5);
  const [readings, setReadings] = useState<ZikirReadingConfig[]>([
    { id: "yasin", name: "Yâsîn-i Şerîf", targetCount: 20 },
  ]);
  const [customReadingName, setCustomReadingName] = useState("");
  const [presetSearch, setPresetSearch] = useState("");
  const [presetCategory, setPresetCategory] = useState<
    "all" | "sure" | "salavat" | "zikir"
  >("all");
  const [founderName, setFounderName] = useState("");
  const [founderJuz, setFounderJuz] = useState(1);
  const [markPastAsRead, setMarkPastAsRead] = useState(false);
  const [creating, setCreating] = useState(false);

  // Var olan odaya katılma
  const [joinInput, setJoinInput] = useState("");

  // Salt-okunur interaktif mini demo state'i (veritabanına yazılmaz)
  const [demoReadDays, setDemoReadDays] = useState<number[]>([1]);
  const [roomFilter, setRoomFilter] = useState<
    "active" | "owned" | "joined" | "archived"
  >("active");

  const previewSchedule = useMemo(
    () => generatePersonalSchedule(startDate, founderJuz, todayISO),
    [startDate, founderJuz, todayISO]
  );
  const pastDaysCount = previewSchedule.filter((d) => d.isPast).length;

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = roomTitle.trim();
    const cleanFounder = founderName.trim();
    if (!cleanTitle || !cleanFounder) return;

    setCreating(true);
    try {
      const now = new Date().toISOString();
      const roomId = generateRoomCode();

      const activeReadings: ZikirReadingConfig[] =
        readings.length > 0
          ? readings
          : customReadingName.trim()
          ? [
              {
                id: `custom-${Date.now().toString(36)}`,
                name: customReadingName.trim(),
                targetCount: 20,
              },
            ]
          : [];
      if (roomMode === "zikir" && activeReadings.length === 0) {
        return;
      }

      const totalZikirTarget = activeReadings.reduce(
        (sum, r) => sum + Math.max(1, r.targetCount),
        0
      );
      const combinedLabel = activeReadings.map((r) => r.name).join(" + ");

      const room: RoomConfig = {
        id: roomId,
        title: cleanTitle,
        mode: roomMode,
        startDate,
        ...(roomMode === "esnek"
          ? {
              pagesPerSegment: Math.max(
                1,
                Math.min(20, Math.round(pagesPerSegment || 5))
              ),
            }
          : {}),
        ...(roomMode === "zikir"
          ? {
              targetCount: totalZikirTarget,
              unitLabel: combinedLabel || "Adet",
              selectedReadings: activeReadings.map((r) => r.name),
              readings: activeReadings,
            }
          : {}),
        ...(targetEndDate ? { targetEndDate } : {}),
        adminPin: adminPin.trim() || generateRandomPin(),
        ownerName: cleanFounder,
        createdAt: now,
      };

      const pastDayNums = markPastAsRead
        ? previewSchedule.filter((d) => d.isPast).map((d) => d.dayNumber)
        : [];

      const founderSlug =
        cleanFounder
          .toLocaleLowerCase("tr-TR")
          .replace(/[^a-z0-9ğüşıöç]+/gi, "-")
          .replace(/^-|-$/g, "") || "kurucu";

      const founder: Participant = {
        id: `${founderSlug}-${Date.now().toString(36).slice(-4)}`,
        name: cleanFounder,
        startDate,
        startJuz: founderJuz,
        readDays: pastDayNums,
        deferredDays: [],
        createdAt: now,
        updatedAt: now,
      };

      await onCreateRoomAndStart(room, founder);
    } finally {
      setCreating(false);
    }
  }

  function handleJoinSubmit(e: React.FormEvent) {
    e.preventDefault();
    const raw = joinInput.trim();
    if (!raw) return;

    // Kısa oda linki (/o/4829, /evrad/4829) veya eski ?oda= linki yapıştırıldıysa kodu çıkar
    if (raw.startsWith("http://") || raw.startsWith("https://")) {
      try {
        const parsed = new URL(raw);
        const evradMatch = parsed.pathname.match(/\/evrad\/([^/?#]+)/);
        if (evradMatch?.[1]) {
          router.push(
            `/evrad/${encodeURIComponent(decodeURIComponent(evradMatch[1]))}`
          );
          return;
        }
        const pathMatch = parsed.pathname.match(/\/o\/([^/?#]+)/);
        if (pathMatch?.[1]) {
          onJoinRoomByInput(normalizeRoomId(decodeURIComponent(pathMatch[1])));
          return;
        }
        const oda = parsed.searchParams.get("oda");
        const ad = parsed.searchParams.get("ad") ?? undefined;
        const tarih = parsed.searchParams.get("tarih") ?? undefined;
        if (oda) {
          onJoinRoomByInput(normalizeRoomId(oda), ad, tarih);
          return;
        }
      } catch {
        // geçersiz URL ise oda kodu olarak dene
      }
    }

    onJoinRoomByInput(normalizeRoomId(raw));
  }

  async function handleImportFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImportError(null);
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as HatimRoomBackup;
      if (!parsed?.roomConfig?.id || !parsed?.roomConfig?.title) {
        setImportError(
          "Geçersiz yedek dosyası. Lütfen geçerli bir HatimTakip JSON yedeği seçin."
        );
        return;
      }
      await onImportRoomBackup(parsed);
    } catch {
      setImportError(
        "Yedek dosyası okunamadı. Dosyanın geçerli bir JSON yedeği olduğundan emin olun."
      );
    } finally {
      setImporting(false);
    }
  }

  async function handleAdminJoinSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanCode = adminRoomInput.trim();
    const cleanPin = adminPinInput.trim();
    if (!cleanCode || !cleanPin) return;

    setAdminLoginError(null);
    setAdminLoginLoading(true);
    try {
      const res = await onJoinRoomAsAdmin(cleanCode, cleanPin);
      if (!res.ok) {
        setAdminLoginError(
          res.error || "Oda kodu veya yönetici şifresi eşleşmedi."
        );
      }
    } catch {
      setAdminLoginError("Bağlantı hatası. Lütfen tekrar deneyin.");
    } finally {
      setAdminLoginLoading(false);
    }
  }

  const demoCards = [
    { day: 1, label: "1. Gün", juz: 27, statusLabel: "Örnek Okundu" },
    { day: 2, label: "2. Gün", juz: 28, statusLabel: "Örnek Bugün" },
    { day: 3, label: "3. Gün", juz: 29, statusLabel: "Örnek Planlı" },
  ];

  const activeRooms = useMemo(
    () => recentRooms.filter((r) => !r.archived),
    [recentRooms]
  );
  const archivedRooms = useMemo(
    () => recentRooms.filter((r) => r.archived),
    [recentRooms]
  );
  const latestRoom = activeRooms[0] ?? null;

  const filteredRooms = useMemo(() => {
    if (roomFilter === "archived") return archivedRooms;
    if (roomFilter === "owned") return activeRooms.filter((r) => r.isOwner);
    if (roomFilter === "joined") return activeRooms.filter((r) => !r.isOwner);
    return activeRooms;
  }, [activeRooms, archivedRooms, roomFilter]);

  function getRoomModeMeta(r: RecentRoom) {
    if (r.mode === "esnek") {
      return {
        label: "Cüz / Sayfa",
        structure: "30 Cüz Esnek Paylaşım",
        badgeClass: "bg-[#1B7A3E]/12 text-[#1B7A3E] border-[#1B7A3E]/25",
        Icon: Layers,
      };
    }
    if (r.mode === "zikir") {
      return {
        label: "Zikir / Sure",
        structure: r.targetCount
          ? `${r.targetCount} ${r.unitLabel || "Adet"} Hedefi`
          : r.unitLabel || "Zikir / Sure Takibi",
        badgeClass: "bg-[#C5A059]/18 text-[#7A5912] border-[#C5A059]/35",
        Icon: Sparkles,
      };
    }
    return {
      label: "Dönerli Hatim",
      structure: "30 Gün • Her Gün +1 Cüz",
      badgeClass: "bg-[#113821]/10 text-[#113821] border-[#113821]/20",
      Icon: Repeat,
    };
  }

  return (
    <div className="space-y-8">
      {/* Kalıcı Odalarım Paneli: Yalnızca Kullanıcının Kendi Açtığı / Katıldığı Odalar */}
      {recentRooms.length > 0 && (
        <div className="space-y-5">
          <section className="rounded-3xl border-2 border-[#C5A059]/65 bg-gradient-to-br from-[#113821] to-[#1B5E20] p-6 text-white shadow-lg sm:p-7">
            {latestRoom ? (
              (() => {
                const latestMeta = getRoomModeMeta(latestRoom);
                const LatestIcon = latestMeta.Icon;
                return (
                  <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#D4AF37]">
                        <DoorOpen className="h-4 w-4" />
                        <span>Son Girdiğiniz Oda</span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2 py-0.5 text-white">
                          <LatestIcon className="h-3 w-3 text-[#D4AF37]" />
                          {latestMeta.label}
                        </span>
                        <span className="rounded-md bg-black/25 px-2 py-0.5 font-mono text-white/90">
                          #{latestRoom.id.toUpperCase()}
                        </span>
                        {latestRoom.isOwner && (
                          <span className="rounded-md bg-[#D4AF37]/25 px-2 py-0.5 text-[#D4AF37]">
                            Kurucu / Yönetici
                          </span>
                        )}
                      </div>
                      <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                        {latestRoom.title}
                      </h2>
                      <p className="text-xs text-white/85">
                        {latestMeta.structure}
                        {latestRoom.startDate
                          ? ` • Başlangıç: ${
                              formatDateTR(latestRoom.startDate).formattedDate
                            }`
                          : ""}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onJoinRoomByInput(
                          latestRoom.id,
                          latestRoom.title,
                          latestRoom.startDate
                        )
                      }
                      className="inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2.5 rounded-2xl bg-[#D4AF37] px-7 py-4 text-base font-extrabold text-[#113821] shadow-md transition hover:bg-[#e1bf4d]"
                    >
                      Odaya Devam Et
                      <ArrowRight className="h-5 w-5" />
                    </button>
                  </div>
                );
              })()
            ) : (
              <div className="text-sm font-semibold text-white/85">
                Tüm odalarınız arşivde. Aşağıdan &quot;Arşiv&quot; sekmesine
                geçip istediğiniz odayı geri çıkarabilirsiniz.
              </div>
            )}
          </section>

          {/* Alt Odalar: Kalın, Net Kart Yapısı ve Oda Mimarisi */}
          <section className="rounded-3xl border border-[#113821]/12 bg-white/95 p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#113821]">
                  Katıldığınız ve Açtığınız Odalar
                </h3>
                <p className="text-xs font-medium text-[#14261C]/65">
                  {activeRooms.length} Aktif • {archivedRooms.length} Arşiv
                </p>
              </div>
              <div className="flex flex-wrap gap-1 rounded-xl border border-[#113821]/12 bg-[#FAF8F5] p-1 text-xs font-semibold">
                {(
                  [
                    { id: "active", label: "Aktifler" },
                    { id: "owned", label: "Açtıklarım" },
                    { id: "joined", label: "Katıldıklarım" },
                    { id: "archived", label: `Arşiv (${archivedRooms.length})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRoomFilter(f.id)}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      roomFilter === f.id
                        ? "bg-[#113821] text-white shadow-sm"
                        : "text-[#14261C]/70 hover:text-[#113821]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredRooms.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#113821]/20 bg-[#FAF8F5] p-6 text-center text-sm font-medium text-[#14261C]/65">
                Bu bölümde oda bulunmuyor.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredRooms.map((r) => {
                  const meta = getRoomModeMeta(r);
                  const ModeIcon = meta.Icon;
                  const isLatest = latestRoom?.id === r.id && !r.archived;
                  return (
                    <article
                      key={r.id}
                      className={`flex flex-col justify-between gap-4 rounded-2xl border-2 bg-white p-5 shadow-sm transition-[transform,box-shadow,border-color] duration-200 motion-safe:hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] ${
                        isLatest
                          ? "border-[#C5A059] ring-1 ring-[#C5A059]/30"
                          : "border-[#113821]/15 hover:border-[#1B7A3E]/45"
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${meta.badgeClass}`}
                          >
                            <ModeIcon className="h-3.5 w-3.5" />
                            {meta.label}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                                r.isOwner
                                  ? "bg-[#D4AF37]/20 text-[#7A5912]"
                                  : "bg-[#113821]/8 text-[#113821]/75"
                              }`}
                            >
                              {r.isOwner ? "Yönetici" : "Katılımcı"}
                            </span>
                            <span className="rounded-lg border border-[#113821]/12 bg-[#FAF8F5] px-2 py-1 font-mono text-[11px] font-bold text-[#113821]/80">
                              #{r.id.toUpperCase()}
                            </span>
                          </div>
                        </div>

                        <h4 className="text-lg font-extrabold leading-snug text-[#113821]">
                          {r.title}
                        </h4>

                        <div className="space-y-1.5 rounded-xl border border-[#113821]/10 bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#14261C]/80">
                          <div className="flex items-center gap-2 font-semibold text-[#113821]">
                            <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#1B7A3E]" />
                            <span>{meta.structure}</span>
                          </div>
                          {r.startDate && (
                            <div className="flex items-center gap-2">
                              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#C5A059]" />
                              <span>
                                Başlangıç:{" "}
                                <strong className="font-semibold text-[#113821]">
                                  {formatDateTR(r.startDate).formattedDate}
                                </strong>
                              </span>
                            </div>
                          )}
                          {r.ownerName && (
                            <div className="flex items-center gap-2">
                              <Users className="h-3.5 w-3.5 shrink-0 text-[#113821]/55" />
                              <span>Kurucu: {r.ownerName}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onJoinRoomByInput(r.id, r.title, r.startDate)
                          }
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#113821] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1B5E20]"
                        >
                          Odaya Gir
                          <ArrowRight className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleArchiveRoom(r.id, !r.archived)
                          }
                          title={r.archived ? "Arşivden Çıkar" : "Arşivle"}
                          aria-label={r.archived ? "Arşivden Çıkar" : "Arşivle"}
                          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border-2 border-[#113821]/15 bg-[#FAF8F5] text-[#113821]/75 transition hover:border-[#C5A059] hover:text-[#113821]"
                        >
                          {r.archived ? (
                            <ArchiveRestore className="h-4 w-4 text-[#C5A059]" />
                          ) : (
                            <Archive className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Ana Aksiyonlar: Yeni Oda Oluştur & Var Olan Odaya Katıl */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Yeni Oda Oluştur */}
        <section className="rounded-2xl border border-[#113821]/15 bg-white p-6 shadow-sm lg:col-span-3">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold text-[#113821]">
                <PlusCircle className="h-5 w-5 text-[#1B7A3E]" />
                Yeni Hatim Odası Oluştur
              </h3>
              <p className="text-xs text-[#14261C]/65">
                Odayı kurduğunuzda yönetici yetkisi tarayıcınızda otomatik açılır;
                tüm katılımcıları ve oda ayarlarını düzenleyebilirsiniz.
              </p>
            </div>
            <div className="shrink-0">
              <input
                ref={importInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={importing}
                onClick={() => importInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#C5A059]/60 bg-[#FAF8F5] px-3 py-2 text-xs font-bold text-[#113821] transition hover:border-[#113821] hover:bg-[#113821] hover:text-white disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {importing ? "Aktarılıyor..." : "İçeri Aktar"}
              </button>
            </div>
          </div>

          {importError && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {importError}
            </div>
          )}

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            {/* 4 Hatim & Evrâd Modu Seçici */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
                Hatim &amp; Evrâd Türü
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    {
                      id: "donerli",
                      title: "Dönerli Hatim",
                      desc: "30 gün, her gün +1 cüz",
                    },
                    {
                      id: "esnek",
                      title: "Cüz / Sayfa",
                      desc: "1–20 sayfa esnek bölüm",
                    },
                    {
                      id: "zikir",
                      title: "Sure & Zikir",
                      desc: "Yâsîn, Fetih, Salavat",
                    },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setRoomMode(m.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      roomMode === m.id
                        ? "border-[#113821] bg-[#113821] text-white"
                        : "border-[#113821]/15 bg-[#FAF9F5] text-[#113821] hover:border-[#C5A059]"
                    }`}
                  >
                    <div className="text-xs font-bold">{m.title}</div>
                    <div
                      className={`mt-0.5 text-[10px] ${
                        roomMode === m.id ? "text-white/75" : "text-[#14261C]/60"
                      }`}
                    >
                      {m.desc}
                    </div>
                  </button>
                ))}

                <Link
                  href="/evrad"
                  className="group flex flex-col justify-between rounded-xl border-2 border-[#C5A059]/70 bg-gradient-to-br from-[#FAF6EA] to-white p-2.5 text-left transition hover:border-[#113821] hover:shadow-sm"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-[#113821]">
                      Büyük Cevşen &amp; Evrâd
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#C5A059] transition-transform group-hover:translate-x-0.5 group-hover:text-[#113821]" />
                  </div>
                  <div className="mt-0.5 text-[10px] font-medium text-[#7A5912]">
                    100 Bab, 8 hazır şablon
                  </div>
                </Link>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
                  Oda Adı
                </label>
                <input
                  type="text"
                  required
                  value={roomTitle}
                  onChange={(e) => setRoomTitle(e.target.value)}
                  placeholder="Örn: Aile Hatmi / Ramazan Grubu"
                  className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#113821] focus:bg-white focus:ring-2 focus:ring-[#113821]/15"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
                  Oda Şifresi (Yönetici)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    required
                    value={adminPin}
                    onChange={(e) => setAdminPin(e.target.value)}
                    placeholder="4 haneli şifre"
                    className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#113821] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setAdminPin(generateRandomPin())}
                    title="Yeni rastgele 4 haneli şifre üret"
                    aria-label="Yeni rastgele 4 haneli şifre üret"
                    className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-[#113821]/20 bg-[#FAF9F5] text-[#113821] transition hover:border-[#C5A059] hover:bg-white"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
                <span className="mt-0.5 block text-[10px] text-[#14261C]/60">
                  Yeni telefonda yönetici olmak için bu 4 haneli şifreyi saklayın
                </span>
              </div>
            </div>

            {roomMode === "esnek" && (
              <div className="space-y-3 rounded-2xl border border-[#113821]/15 bg-[#FAF8F5] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#113821]">
                    Sayfa Bölümü (Her Cüz 20 Sayfa)
                  </span>
                  <span className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B7A3E] border border-[#1B7A3E]/25">
                    {(() => {
                      const segs = buildJuzSegments(pagesPerSegment);
                      return `Her cüz ${segs.length} parça • Toplam ${segs.length * 30} parça`;
                    })()}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { val: 1, label: "1 Sayfa" },
                    { val: 2, label: "2'şer" },
                    { val: 4, label: "4'er" },
                    { val: 5, label: "5'er (1 Hizb)" },
                    { val: 10, label: "10 (Yarım Cüz)" },
                    { val: 20, label: "20 (Tam Cüz)" },
                  ].map((p) => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setPagesPerSegment(p.val)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        pagesPerSegment === p.val
                          ? "border-[#113821] bg-[#113821] text-white"
                          : "border-[#113821]/15 bg-white text-[#113821] hover:border-[#C5A059]"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-[#14261C]/65">
                  Önizleme:{" "}
                  <span className="font-mono font-semibold text-[#113821]">
                    {buildJuzSegments(pagesPerSegment)
                      .slice(0, 6)
                      .map((s) => s.shortLabel)
                      .join(", ")}
                    {buildJuzSegments(pagesPerSegment).length > 6 ? " ..." : ""}
                  </span>{" "}
                  (Sonradan yalnızca Yönetici Ayarları&apos;ndan değiştirilebilir)
                </p>
              </div>
            )}

            {roomMode === "zikir" ? (
              <div className="space-y-4 rounded-2xl border border-[#113821]/15 bg-[#FAF8F5] p-4">
                {/* Seçilen Okumalar (Çoklu Seçim) */}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#113821]">
                      Hazır Sure, Salavat & Zikir Seç (Birden Fazla Seçilebilir)
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          { id: "all", label: "Tümü" },
                          { id: "sure", label: "Sureler" },
                          { id: "salavat", label: "Salavat" },
                          { id: "zikir", label: "Zikir & Esma" },
                        ] as const
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setPresetCategory(cat.id)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                            presetCategory === cat.id
                              ? "bg-[#113821] text-white"
                              : "bg-white text-[#14261C]/70 border border-[#113821]/12"
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Arama Kutusu */}
                  <div className="relative mb-2.5">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#113821]/50" />
                    <input
                      type="text"
                      value={presetSearch}
                      onChange={(e) => setPresetSearch(e.target.value)}
                      placeholder="Ara: Yâsîn, Fetih, Tefriciye, İhlâs, Tevhid..."
                      className="w-full rounded-xl border border-[#113821]/20 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#113821]"
                    />
                  </div>

                  {/* Aranabilir Preset Grid */}
                  <div className="grid max-h-44 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                    {POPULAR_SURE_ZIKIR_PRESETS.filter((p) => {
                      if (
                        presetCategory !== "all" &&
                        p.category !== presetCategory
                      ) {
                        return false;
                      }
                      const q = normalizeTurkishName(presetSearch);
                      if (!q) return true;
                      return (
                        normalizeTurkishName(p.name).includes(q) ||
                        normalizeTurkishName(p.note).includes(q)
                      );
                    }).map((preset) => {
                      const isSelected = readings.some(
                        (r) => r.id === preset.id || r.name === preset.name
                      );
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setReadings((prev) =>
                                prev.filter(
                                  (r) =>
                                    r.id !== preset.id && r.name !== preset.name
                                )
                              );
                            } else {
                              setReadings((prev) => [
                                ...prev,
                                {
                                  id: preset.id,
                                  name: preset.name,
                                  targetCount: 20,
                                },
                              ]);
                            }
                          }}
                          className={`flex items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition ${
                            isSelected
                              ? "border-[#1B7A3E] bg-[#EAF7EE]"
                              : "border-[#113821]/12 bg-white hover:border-[#C5A059]"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-[#113821]">
                              {preset.name}
                            </div>
                            <div className="truncate text-[10px] text-[#14261C]/65">
                              {preset.note}
                            </div>
                          </div>
                          {isSelected && (
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B7A3E]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Özel Sure / Zikir Ekleme */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customReadingName}
                    onChange={(e) => setCustomReadingName(e.target.value)}
                    placeholder="Özel sure veya zikir adı ekle..."
                    className="flex-1 rounded-xl border border-[#113821]/20 bg-white px-3 py-2 text-xs outline-none focus:border-[#113821]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = customReadingName.trim();
                      if (!clean) return;
                      if (
                        readings.some(
                          (r) =>
                            normalizeTurkishName(r.name) ===
                            normalizeTurkishName(clean)
                        )
                      ) {
                        setCustomReadingName("");
                        return;
                      }
                      setReadings((prev) => [
                        ...prev,
                        {
                          id: `custom-${Date.now().toString(36)}-${Math.random()
                            .toString(36)
                            .slice(2, 5)}`,
                          name: clean,
                          targetCount: 20,
                        },
                      ]);
                      setCustomReadingName("");
                    }}
                    className="rounded-xl border border-[#113821] bg-white px-3.5 py-2 text-xs font-bold text-[#113821] hover:bg-[#113821] hover:text-white"
                  >
                    + Ekle
                  </button>
                </div>

                {/* Kalem Bazlı Hedef Listesi */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#113821]">
                      Seçilen Sure & Zikir Hedefleri ({readings.length})
                    </span>
                    <span className="text-[11px] font-semibold text-[#14261C]/65">
                      Varsayılan hedef: 20 adet
                    </span>
                  </div>

                  {readings.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-amber-400 bg-amber-50 px-3 py-3 text-xs font-medium text-amber-900">
                      Lütfen en az bir sure veya zikir seçin ya da yukarıdan
                      ekleyin.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {readings.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[#113821]/15 bg-white p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-[#113821]">
                              {item.name}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setReadings((prev) =>
                                  prev.filter((r) => r.id !== item.id)
                                )
                              }
                              aria-label={`${item.name} kaldır`}
                              className="rounded-lg p-1 text-[#14261C]/50 hover:bg-red-50 hover:text-red-600"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-semibold text-[#14261C]/70">
                                Hedef:
                              </span>
                              <input
                                type="number"
                                min={1}
                                max={1000000}
                                value={item.targetCount}
                                onChange={(e) => {
                                  const nextVal = Math.max(
                                    1,
                                    Number(e.target.value) || 1
                                  );
                                  setReadings((prev) =>
                                    prev.map((r) =>
                                      r.id === item.id
                                        ? { ...r, targetCount: nextVal }
                                        : r
                                    )
                                  );
                                }}
                                aria-label={`${item.name} hedef adet`}
                                className="w-24 rounded-lg border border-[#113821]/20 bg-[#FAF9F5] px-2.5 py-1 font-mono text-xs font-bold text-[#113821] outline-none focus:border-[#113821] focus:bg-white"
                              />
                            </div>

                            <div className="flex flex-wrap gap-1">
                              {[20, 41, 100, 313, 1000, 4444].map((val) => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() =>
                                    setReadings((prev) =>
                                      prev.map((r) =>
                                        r.id === item.id
                                          ? { ...r, targetCount: val }
                                          : r
                                      )
                                    )
                                  }
                                  className={`rounded-lg px-2 py-1 font-mono text-[11px] font-bold transition ${
                                    item.targetCount === val
                                      ? "bg-[#113821] text-white"
                                      : "border border-[#113821]/15 bg-[#FAF9F5] text-[#113821] hover:border-[#C5A059]"
                                  }`}
                                >
                                  {val}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <HatimDatePicker
                label="Oda Başlangıç Tarihi (Katılan Herkes İçin Sabit)"
                value={startDate}
                onChange={setStartDate}
              />
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
                  Bitiş Hedef Tarihi (İsteğe Bağlı)
                </span>
                {targetEndDate && (
                  <button
                    type="button"
                    onClick={() => setTargetEndDate("")}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-[#14261C]/65 hover:bg-[#113821]/10 hover:text-[#113821]"
                  >
                    <X className="h-3 w-3" />
                    Temizle
                  </button>
                )}
              </div>
              <HatimDatePicker
                value={targetEndDate}
                onChange={setTargetEndDate}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
                Sizin Adınız Soyadınız (Oda Kurucusu)
              </label>
              <input
                type="text"
                required
                value={founderName}
                onChange={(e) => setFounderName(e.target.value)}
                placeholder="Adınız Soyadınız"
                className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#113821] focus:bg-white focus:ring-2 focus:ring-[#113821]/15"
              />
            </div>

            {roomMode === "donerli" && (
              <>
                <JuzGridPicker
                  label="Sizin Başlangıç Cüzünüz"
                  value={founderJuz}
                  onChange={setFounderJuz}
                />

                {pastDaysCount > 0 && (
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#113821]/15 bg-[#FAF9F5] p-3 text-xs">
                    <input
                      type="checkbox"
                      checked={markPastAsRead}
                      onChange={(e) => setMarkPastAsRead(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#113821]"
                    />
                    <span>
                      Bugüne kadar geçen <strong>{pastDaysCount} günü</strong>{" "}
                      şimdiden <strong>okundu</strong> olarak işaretle
                    </span>
                  </label>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={creating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#113821] px-5 py-3 text-sm font-bold text-white shadow transition hover:bg-[#1B5E20] disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4 text-[#D4AF37]" />
              {creating ? "Oda Oluşturuluyor..." : "Odayı Oluştur ve Başlat"}
            </button>
          </form>
        </section>

        {/* Sağ Sütun: Var Olan Odaya Katıl + İnteraktif Mini Demo */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-[#113821]/15 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#113821]">
              <Users className="h-5 w-5 text-[#C5A059]" />
              Var Olan Odaya Katıl
            </h3>
            <p className="mt-1 text-xs text-[#14261C]/65">
              Size gönderilen davet linkini veya oda kodunu yapıştırarak
              doğrudan grubunuza katılın.
            </p>

            <form onSubmit={handleJoinSubmit} className="mt-4 space-y-3">
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#14261C]/45" />
                <input
                  type="text"
                  required
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value)}
                  placeholder="4 haneli oda kodu (ör. 4829) veya kısa link..."
                  className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#113821] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#113821] bg-white px-4 py-2.5 text-sm font-bold text-[#113821] transition hover:bg-[#113821] hover:text-white"
              >
                Odaya Gir
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-4 border-t border-[#113821]/10 pt-3">
              <button
                type="button"
                onClick={() => {
                  setAdminLoginOpen((v) => !v);
                  setAdminLoginError(null);
                }}
                className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-[#113821]/80 transition hover:text-[#113821]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#C5A059]" />
                  Oda yöneticisi misiniz? Yeni cihazdan giriş yapın
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                    adminLoginOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {adminLoginOpen && (
                <form
                  onSubmit={handleAdminJoinSubmit}
                  className="mt-3 space-y-2.5 rounded-xl border border-[#C5A059]/35 bg-[#FAF8F5] p-3"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={adminRoomInput}
                      onChange={(e) => setAdminRoomInput(e.target.value)}
                      placeholder="4 haneli oda kodu"
                      className="w-full rounded-lg border border-[#113821]/20 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#113821]"
                    />
                    <input
                      type="password"
                      required
                      value={adminPinInput}
                      onChange={(e) => setAdminPinInput(e.target.value)}
                      placeholder="4 haneli şifre"
                      className="w-full rounded-lg border border-[#113821]/20 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#113821]"
                    />
                  </div>
                  {adminLoginError && (
                    <p className="text-[11px] font-semibold text-red-600">
                      {adminLoginError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={adminLoginLoading}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#113821] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1B5E20] disabled:opacity-50"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
                    {adminLoginLoading
                      ? "Doğrulanıyor..."
                      : "Yönetici Olarak Gir"}
                  </button>
                </form>
              )}
            </div>
          </section>

          {/* İnteraktif Mini Demo Önizleme */}
          <section className="rounded-2xl border border-[#C5A059]/45 bg-[#FAF9F5] p-5 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-[#113821]">
                Etkileşimli Örnek Önizleme
              </span>
              <span className="rounded-full bg-[#C5A059]/20 px-2 py-0.5 text-[10px] font-bold text-[#8a6823]">
                Demo • Kaydedilmez
              </span>
            </div>
            <p className="mb-3 text-xs text-[#14261C]/70">
              Kartlara dokunarak işaretlemenin nasıl çalıştığını deneyebilirsiniz:
            </p>

            <div className="grid grid-cols-3 gap-2">
              {demoCards.map((c) => {
                const isRead = demoReadDays.includes(c.day);
                return (
                  <button
                    key={c.day}
                    type="button"
                    onClick={() =>
                      setDemoReadDays((prev) =>
                        prev.includes(c.day)
                          ? prev.filter((x) => x !== c.day)
                          : [...prev, c.day]
                      )
                    }
                    className={`rounded-xl border p-2.5 text-left transition ${
                      isRead
                        ? "border-[#1B7A3E] bg-[#EAF7EE]"
                        : "border-[#113821]/15 bg-white hover:border-[#C5A059]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-semibold text-[#14261C]/60">
                      <span>{c.label}</span>
                      {isRead ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#1B7A3E]" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-amber-600" />
                      )}
                    </div>
                    <div className="mt-1 font-mono text-base font-extrabold text-[#113821]">
                      {c.juz}. Cüz
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-[#1B7A3E]">
                      {isRead ? (
                        <>
                          <Check className="h-3 w-3" /> Okundu
                        </>
                      ) : (
                        <span className="text-amber-800">Bekliyor</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Tanıtım & Nasıl Çalışır (En Altta, Sade) */}
      <section className="rounded-2xl border border-[#113821]/10 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-[#113821]">
          Grubunuzla Hatim Odanızı Kurun, Gün Gün Cüzleri Kolayca Takip Edin
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#113821]/10 bg-[#FAF9F5] p-4">
            <div className="mb-1 flex items-center gap-2 text-xs font-bold text-[#113821]">
              <PlusCircle className="h-4 w-4 text-[#1B7A3E]" />
              Oda Oluştur
            </div>
            <p className="text-xs text-[#14261C]/75">
              Oda adını ve başlangıç tarihini belirleyin; oda yöneticisi olarak
              tüm isimleri yönetin.
            </p>
          </div>
          <div className="rounded-xl border border-[#113821]/10 bg-[#FAF9F5] p-4">
            <div className="mb-1 flex items-center gap-2 text-xs font-bold text-[#113821]">
              <Share2 className="h-4 w-4 text-[#C5A059]" />
              4 Haneli Kod veya Kısa Link Paylaş
            </div>
            <p className="text-xs text-[#14261C]/75">
              Grubunuzla kısa oda linkini veya 4 haneli kodu paylaşın; herkes
              sadece adını ve başlangıç cüzünü seçsin.
            </p>
          </div>
          <div className="rounded-xl border border-[#113821]/10 bg-[#FAF9F5] p-4">
            <div className="mb-1 flex items-center gap-2 text-xs font-bold text-[#113821]">
              <BookOpen className="h-4 w-4 text-[#113821]" />
              Gün Gün Takip Et
            </div>
            <p className="text-xs text-[#14261C]/75">
              Her gün sıradaki cüz otomatik gelir, geçmiş günler hatırlatılır ve
              oturumunuz tarayıcıda kalıcı kalır.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

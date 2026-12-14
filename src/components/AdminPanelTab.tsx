"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Cloud,
  Copy,
  Download,
  Layers,
  Lock,
  MessageCircle,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  formatDateTR,
  generatePersonalSchedule,
  getOverduePendingDays,
  getTodayIstanbulISO,
  getTodayScheduleDay,
} from "@/lib/calendar";
import { generateRandomPin } from "@/lib/persistence";
import {
  HatimRoomBackup,
  JuzSegmentClaim,
  Participant,
  RoomConfig,
  ZikirEntry,
} from "@/types/hatim";
import { HatimDatePicker } from "./HatimDatePicker";

interface AdminPanelTabProps {
  roomConfig: RoomConfig;
  isOwner: boolean;
  participants: Participant[];
  segmentClaims: JuzSegmentClaim[];
  zikirEntries: ZikirEntry[];
  onUpdateRoomConfig: (
    next: RoomConfig,
    syncAllParticipantsDate: boolean
  ) => Promise<void>;
  onDeleteRoom: () => Promise<void>;
  onUpsert: (p: Participant) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  onBulkReplace?: (list: Participant[]) => Promise<void>;
  onEditParticipant: (p: Participant) => void;
}

export function AdminPanelTab({
  roomConfig,
  isOwner,
  participants,
  segmentClaims = [],
  zikirEntries = [],
  onUpdateRoomConfig,
  onDeleteRoom,
  onUpsert,
  onBulkReplace,
  onEditParticipant,
}: AdminPanelTabProps) {
  const currentPin = roomConfig.adminPin || "";
  const [pinInput, setPinInput] = useState("");
  const [unlocked, setUnlocked] = useState(isOwner);
  const [pinError, setPinError] = useState(false);
  const [confirmRoomDelete, setConfirmRoomDelete] = useState(false);

  const [roomTitleEdit, setRoomTitleEdit] = useState(roomConfig.title);
  const [roomDateEdit, setRoomDateEdit] = useState(roomConfig.startDate);
  const [roomEndDateEdit, setRoomEndDateEdit] = useState(
    roomConfig.targetEndDate || ""
  );
  const [roomPinEdit, setRoomPinEdit] = useState(currentPin);
  const [pendingPageStep, setPendingPageStep] = useState<number | null>(null);
  const roomMode = roomConfig.mode ?? "donerli";
  const currentPagesPerSegment = Math.max(
    1,
    Math.min(20, Math.round(roomConfig.pagesPerSegment || 5))
  );

  const [newName, setNewName] = useState("");
  const [newStartDate, setNewStartDate] = useState(roomConfig.startDate);
  const [newStartJuz, setNewStartJuz] = useState(1);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const todayISO = useMemo(() => getTodayIstanbulISO(), []);

  function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (currentPin !== "" && pinInput.trim() === currentPin) {
      setUnlocked(true);
      setPinError(false);
    } else {
      setPinError(true);
    }
  }

  async function handleAddParticipant(e: React.FormEvent) {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) return;
    const now = new Date().toISOString();
    await onUpsert({
      id: `${clean.toLocaleLowerCase("tr-TR").replace(/[^a-z0-9]+/gi, "-")}-${Date.now().toString(36).slice(-4)}`,
      name: clean,
      startDate: newStartDate,
      startJuz: newStartJuz,
      readDays: [],
      deferredDays: [],
      createdAt: now,
      updatedAt: now,
    });
    setNewName("");
    setStatusMsg(`${clean} eklendi.`);
  }

  async function handleMarkEveryonePastRead() {
    if (!onBulkReplace) return;
    const updated = participants.map((p) => {
      const schedule = generatePersonalSchedule(p.startDate, p.startJuz, todayISO);
      const pastOrToday = schedule
        .filter((d) => d.isPast || d.isToday)
        .map((d) => d.dayNumber);
      return {
        ...p,
        readDays: Array.from(new Set([...p.readDays, ...pastOrToday])).sort(
          (a, b) => a - b
        ),
        deferredDays: [],
        updatedAt: new Date().toISOString(),
      };
    });
    await onBulkReplace(updated);
    setStatusMsg("Tüm katılımcıların bugüne kadarki günleri okundu işaretlendi.");
  }

  function buildRoomBackup(): HatimRoomBackup {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      roomConfig,
      participants,
      segmentClaims,
      zikirEntries,
    };
  }

  function downloadBackupFile(backup: HatimRoomBackup, fileName: string) {
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportJSON() {
    const backup = buildRoomBackup();
    const fileName = `hatim-yedek-${roomConfig.id}-${todayISO}.json`;
    downloadBackupFile(backup, fileName);
    setStatusMsg(`Tam oda yedeği indirildi (${fileName}).`);
  }

  async function handleShareBackup() {
    const backup = buildRoomBackup();
    const fileName = `hatim-yedek-${roomConfig.id}-${todayISO}.json`;
    const jsonString = JSON.stringify(backup, null, 2);
    const file = new File([jsonString], fileName, { type: "application/json" });
    const shareTitle = `${roomConfig.title} — Oda Yedeği`;
    const shareText = `${roomConfig.title} tam oda yedeği (${todayISO})\nhttps://hatim.pikselai.com/o/${roomConfig.id}`;

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      (!navigator.canShare || navigator.canShare({ files: [file] }))
    ) {
      try {
        await navigator.share({
          files: [file],
          title: shareTitle,
          text: shareText,
        });
        setStatusMsg("Oda yedeği paylaşıldı.");
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    downloadBackupFile(backup, fileName);
    setStatusMsg(
      "Tarayıcı doğrudan dosya paylaşımını desteklemiyor; yedek dosyası indirildi. WhatsApp üzerinden dosyayı ekleyip gönderebilirsiniz."
    );
    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareText)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function handleImportJSON(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Participant[] | HatimRoomBackup;
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.participants)
          ? parsed.participants
          : null;
      if (!list) throw new Error("Geçersiz JSON");
      if (onBulkReplace) {
        await onBulkReplace(list);
      }
      setStatusMsg(`${list.length} katılımcı yedekten yüklendi.`);
    } catch {
      setStatusMsg("JSON dosyası okunamadı. Lütfen geçerli bir yedek seçin.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const whatsappSummary = useMemo(() => {
    const roomUrl = `https://hatim.pikselai.com/o/${roomConfig.id}`;
    const startDisplay = formatDateTR(roomConfig.startDate).formattedDate;
    const endDisplay = roomConfig.targetEndDate
      ? formatDateTR(roomConfig.targetEndDate).formattedDate
      : null;

    const lines: string[] = [];

    if (roomMode === "esnek") {
      const segmentsPerJuz = Math.ceil(20 / currentPagesPerSegment);
      const totalSegments = 30 * segmentsPerJuz;
      const readSegments = segmentClaims.filter((c) => c.isRead).length;
      const pendingClaimed = segmentClaims.filter((c) => !c.isRead).length;
      const unclaimed = Math.max(
        0,
        totalSegments - readSegments - pendingClaimed
      );
      const pct =
        totalSegments > 0
          ? Math.round((readSegments / totalSegments) * 100)
          : 0;

      lines.push(`*${roomConfig.title} — Cüz/Sayfa Hatim Özeti*`);
      lines.push(`Başlangıç: ${startDisplay}`);
      if (endDisplay) lines.push(`Bitiş Hedefi: ${endDisplay}`);
      lines.push(
        `İlerleme: *%${pct}* (${readSegments}/${totalSegments} parça okundu)`
      );
      lines.push("");
      lines.push(`• Okunan: ${readSegments} parça`);
      lines.push(`• Alınan (Bekleyen): ${pendingClaimed} parça`);
      lines.push(`• Boşta Kalan: ${unclaimed} parça`);
      lines.push(
        `• Bölüm: ${
          currentPagesPerSegment === 20
            ? "Tam Cüz (20 sayfa)"
            : `${currentPagesPerSegment} Sayfa`
        }`
      );
    } else if (roomMode === "zikir") {
      const readings = roomConfig.readings || [];
      const totalTarget =
        readings.length > 0
          ? readings.reduce((sum, r) => sum + (r.targetCount || 0), 0)
          : roomConfig.targetCount || 0;
      const totalRead = zikirEntries.reduce(
        (sum, e) => sum + (e.readCount || 0),
        0
      );
      const totalClaimed = zikirEntries.reduce(
        (sum, e) => sum + (e.count || 0),
        0
      );
      const remaining = Math.max(0, totalTarget - totalRead);
      const pct =
        totalTarget > 0
          ? Math.min(100, Math.round((totalRead / totalTarget) * 100))
          : 0;

      lines.push(`*${roomConfig.title} — Sure / Zikir Özeti*`);
      lines.push(`Başlangıç: ${startDisplay}`);
      if (endDisplay) lines.push(`Bitiş Hedefi: ${endDisplay}`);
      lines.push(
        `İlerleme: *%${pct}* (${totalRead.toLocaleString("tr-TR")}${
          totalTarget > 0 ? ` / ${totalTarget.toLocaleString("tr-TR")}` : ""
        } okundu${
          totalTarget > 0 ? `, ${remaining.toLocaleString("tr-TR")} kaldı` : ""
        })`
      );
      lines.push(`Üstlenilen Toplam: ${totalClaimed.toLocaleString("tr-TR")}`);
      if (readings.length > 0) {
        lines.push("");
        readings.forEach((r) => {
          const rRead = zikirEntries
            .filter((e) => e.readingId === r.id || e.readingName === r.name)
            .reduce((s, e) => s + (e.readCount || 0), 0);
          lines.push(
            `• *${r.name}*: ${rRead.toLocaleString("tr-TR")} / ${r.targetCount.toLocaleString("tr-TR")}`
          );
        });
      }
    } else {
      const totalPossible = participants.length * 30;
      const totalRead = participants.reduce(
        (sum, p) => sum + p.readDays.length,
        0
      );
      const remaining = Math.max(0, totalPossible - totalRead);
      const pct =
        totalPossible > 0 ? Math.round((totalRead / totalPossible) * 100) : 0;

      lines.push(`*${roomConfig.title} — Dönerli Hatim Özeti*`);
      lines.push(`Başlangıç: ${startDisplay}`);
      if (endDisplay) lines.push(`Bitiş Hedefi: ${endDisplay}`);
      lines.push(
        `İlerleme: *%${pct}* (${totalRead}/${totalPossible} gün okundu, ${remaining} gün kaldı)`
      );
      lines.push("");
      participants.forEach((p) => {
        const todayItem = getTodayScheduleDay(p, todayISO);
        const overdue = getOverduePendingDays(p, todayISO);
        const todayDone = todayItem
          ? p.readDays.includes(todayItem.dayNumber)
          : false;
        const status = todayItem
          ? todayDone
            ? `${todayItem.juz}. Cüz ✓`
            : `${todayItem.juz}. Cüz (Bekliyor)`
          : "Takvim dışı";
        const extra = overdue.length > 0 ? ` [+${overdue.length} eski gün]` : "";
        lines.push(`• *${p.name}*: ${status}${extra}`);
      });
    }

    lines.push("");
    lines.push(`Oda Linki: ${roomUrl}`);
    return lines.join("\n");
  }, [
    currentPagesPerSegment,
    participants,
    roomConfig,
    roomMode,
    segmentClaims,
    todayISO,
    zikirEntries,
  ]);

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#113821]/15 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#113821]/10 text-[#113821]">
          <Lock className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-bold text-[#113821]">Oda Yönetim Şifresi</h3>
        <p className="mt-1 text-xs text-[#14261C]/65">
          Katılımcı ekleme, düzenleme ve oda ayarları için oda şifresini girin.
        </p>
        <form onSubmit={handleUnlock} className="mt-4 space-y-3">
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Oda Şifresi"
            className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-4 py-2.5 text-center font-mono text-base outline-none focus:border-[#113821]"
          />
          {pinError && (
            <p className="text-xs font-semibold text-red-600">
              Oda şifresi hatalı. Tekrar deneyin.
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-xl bg-[#113821] py-2.5 text-sm font-semibold text-white hover:bg-[#1B5E20]"
          >
            Kilidi Aç
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="rounded-xl border border-[#1B7A3E]/40 bg-[#EAF7EE] px-4 py-3 text-xs font-semibold text-[#1B7A3E]">
          {statusMsg}
        </div>
      )}

      {/* Oda Ayarları (Kurucu / Yönetici) */}
      <div className="rounded-2xl border border-[#C5A059]/45 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-base font-bold text-[#113821]">
          Oda Ayarları ve Sabit Başlangıç Tarihi
        </h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const nextPin = roomPinEdit.trim();
            await onUpdateRoomConfig(
              {
                ...roomConfig,
                title: roomTitleEdit.trim() || roomConfig.title,
                startDate: roomDateEdit,
                targetEndDate: roomEndDateEdit || undefined,
                adminPin: nextPin || currentPin || undefined,
              },
              true
            );
            setStatusMsg(
              "Oda adı, tarih ayarları ve oda şifresi güncellendi."
            );
          }}
          className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
              Oda Adı
            </label>
            <input
              type="text"
              required
              value={roomTitleEdit}
              onChange={(e) => setRoomTitleEdit(e.target.value)}
              className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3 py-2.5 text-sm outline-none focus:border-[#113821]"
            />
          </div>
          <HatimDatePicker
            label="Oda Başlangıç Tarihi"
            value={roomDateEdit}
            onChange={setRoomDateEdit}
          />
          <div className="flex items-end gap-1.5">
            <div className="flex-1">
              <HatimDatePicker
                label="Bitiş Hedef Tarihi (İsteğe Bağlı)"
                value={roomEndDateEdit}
                onChange={setRoomEndDateEdit}
              />
            </div>
            {roomEndDateEdit && (
              <button
                type="button"
                onClick={() => setRoomEndDateEdit("")}
                className="h-[42px] rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-2.5 text-xs font-semibold text-[#113821] hover:bg-[#113821]/5"
              >
                Temizle
              </button>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
              Oda Şifresi (Yönetici)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={roomPinEdit}
                onChange={(e) => setRoomPinEdit(e.target.value)}
                placeholder="Şifre belirleyin"
                className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#113821]"
              />
              <button
                type="button"
                onClick={() => {
                  const pin = generateRandomPin();
                  setRoomPinEdit(pin);
                }}
                title="Yeni Şifre Üret"
                aria-label="Yeni Şifre Üret"
                className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-[#113821]/20 bg-[#FAF9F5] text-[#113821] hover:bg-[#113821]/5"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!roomPinEdit) return;
                  await navigator.clipboard?.writeText(roomPinEdit);
                  setStatusMsg("Oda şifresi panoya kopyalandı.");
                }}
                title="Şifreyi Kopyala"
                aria-label="Şifreyi Kopyala"
                className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-[#113821]/20 bg-[#FAF9F5] text-[#113821] hover:bg-[#113821]/5"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          </div>
          <button
            type="submit"
            className="h-[42px] rounded-xl bg-[#113821] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B5E20]"
          >
            Odayı Güncelle
          </button>
        </form>
      </div>

      {/* Esnek Mod: Sayfa Bölümü Ayarı (Yalnızca Yönetici) */}
      {roomMode === "esnek" && (
        <div className="rounded-2xl border border-[#C5A059]/45 bg-white p-5 shadow-sm">
          <h3 className="mb-1 flex items-center gap-2 text-base font-bold text-[#113821]">
            <Layers className="h-4 w-4 text-[#C5A059]" />
            Sayfa Bölümü Ayarı (Yönetici)
          </h3>
          <p className="mb-3 text-xs text-[#14261C]/70">
            Şu anki bölüm:{" "}
            <strong>
              {currentPagesPerSegment === 20
                ? "20 (Tam Cüz)"
                : `${currentPagesPerSegment} Sayfa`}
            </strong>
            . Değişiklik yalnızca henüz alınmamış boş sayfaları yeniden böler.
          </p>

          <div className="flex flex-wrap gap-1.5">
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
                onClick={() => {
                  if (p.val !== currentPagesPerSegment) {
                    setPendingPageStep(p.val);
                  }
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  currentPagesPerSegment === p.val
                    ? "border-[#113821] bg-[#113821] text-white"
                    : "border-[#113821]/15 bg-[#FAF9F5] text-[#113821] hover:border-[#C5A059]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {pendingPageStep !== null && (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <div className="font-bold text-amber-950">
                    Sayfa bölümü değiştirilsin mi?
                  </div>
                  <p className="mt-1 text-amber-900/85">
                    Daha önce alınan ve okunan parçalar korunur, yalnızca boş
                    sayfalar{" "}
                    <strong>
                      {pendingPageStep === 20
                        ? "Tam Cüz (20 sayfa)"
                        : `${pendingPageStep}'er sayfa`}
                    </strong>{" "}
                    olarak yeniden bölünür.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPendingPageStep(null)}
                      className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-950"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const nextStep = pendingPageStep;
                        setPendingPageStep(null);
                        await onUpdateRoomConfig(
                          { ...roomConfig, pagesPerSegment: nextStep },
                          false
                        );
                        setStatusMsg(
                          `Sayfa bölümü güncellendi: ${
                            nextStep === 20
                              ? "Tam Cüz"
                              : `${nextStep}'er sayfa`
                          }. Alınmış parçalar korundu.`
                        );
                      }}
                      className="rounded-lg bg-[#113821] px-3.5 py-1.5 font-bold text-white hover:bg-[#1B5E20]"
                    >
                      Onayla ve Değiştir
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Yeni Katılımcı Ekle (Yalnızca Dönerli Hatim) */}
      {roomMode === "donerli" && (
      <div className="rounded-2xl border border-[#113821]/15 bg-white p-5 shadow-sm">
        <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-[#113821]">
          <Plus className="h-4 w-4 text-[#C5A059]" />
          Yeni Katılımcı Ekle
        </h3>
        <form
          onSubmit={handleAddParticipant}
          className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
              Ad Soyad
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ad Soyad"
              className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3 py-2.5 text-sm outline-none focus:border-[#113821]"
            />
          </div>
          <HatimDatePicker
            label="Başlangıç Tarihi"
            value={newStartDate}
            onChange={setNewStartDate}
          />
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
              Başlangıç Cüzü
            </label>
            <select
              value={newStartJuz}
              onChange={(e) => setNewStartJuz(Number(e.target.value))}
              className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3 py-2.5 text-sm outline-none focus:border-[#113821]"
            >
              {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                <option key={j} value={j}>
                  {j}. Cüz
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="h-[42px] rounded-xl bg-[#113821] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B5E20]"
          >
            Ekle
          </button>
        </form>
      </div>
      )}

      {/* Katılımcı Listesi (Yalnızca Dönerli Hatim) */}
      {roomMode === "donerli" && (
      <div className="rounded-2xl border border-[#113821]/15 bg-white p-5 shadow-sm">
        <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-[#113821]">
          <Users className="h-4 w-4 text-[#C5A059]" />
          Katılımcılar ({participants.length})
        </h3>
        <div className="divide-y divide-[#113821]/10">
          {participants.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
            >
              <div>
                <span className="font-semibold text-[#113821]">{p.name}</span>
                <span className="ml-2 text-xs text-[#14261C]/65">
                  ({p.startDate} • {p.startJuz}. Cüz • {p.readDays.length}/30)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEditParticipant(p)}
                  className="rounded-lg border border-[#113821]/15 px-2.5 py-1 text-xs font-semibold text-[#113821] hover:bg-[#113821]/5"
                >
                  Düzenle
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* WhatsApp Paylaşımı ve Veri Yedekleme */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#113821]/15 bg-white p-5 shadow-sm">
          <h3 className="mb-2 flex items-center gap-2 text-base font-bold text-[#113821]">
            <MessageCircle className="h-4 w-4 text-[#C5A059]" />
            WhatsApp Paylaşımı
          </h3>
          <p className="mb-3 text-xs text-[#14261C]/65">
            Odanın güncel ilerleme durumunu ve katılım bağlantısını WhatsApp
            grubunuzda paylaşabilirsiniz.
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(whatsappSummary)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B7A3E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#156231]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp&apos;ta Günlük Durum Paylaş
            </a>
          </div>
        </div>

        <div className="rounded-2xl border border-[#113821]/15 bg-white p-5 shadow-sm">
          <h3 className="mb-2 flex items-center gap-2 text-base font-bold text-[#113821]">
            <Cloud className="h-4 w-4 text-[#C5A059]" />
            Veri Yönetimi ve Yedekleme
          </h3>
          <div className="flex flex-wrap gap-2">
            {roomMode === "donerli" && (
              <button
                type="button"
                onClick={handleMarkEveryonePastRead}
                className="rounded-xl border border-[#113821]/20 px-3 py-2 text-xs font-semibold text-[#113821] hover:bg-[#113821]/5"
              >
                Herkesin Bugüne Kadarkini Okundu Yap
              </button>
            )}
            <button
              type="button"
              onClick={handleExportJSON}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#113821]/20 px-3 py-2 text-xs font-semibold text-[#113821] hover:bg-[#113821]/5"
            >
              <Download className="h-3.5 w-3.5" />
              Tam Yedek İndir (.json)
            </button>
            <button
              type="button"
              onClick={handleShareBackup}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1B7A3E]/30 bg-[#EAF7EE] px-3 py-2 text-xs font-semibold text-[#113821] hover:bg-[#EAF7EE]/80"
            >
              <Share2 className="h-3.5 w-3.5" />
              Yedeği WhatsApp / Paylaş ile Gönder
            </button>
            {roomMode === "donerli" && (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#113821]/20 px-3 py-2 text-xs font-semibold text-[#113821] hover:bg-[#113821]/5"
                >
                  <Upload className="h-3.5 w-3.5" />
                  JSON Yükle
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportJSON}
                  className="hidden"
                />
              </>
            )}
            {!confirmRoomDelete ? (
              <button
                type="button"
                onClick={() => setConfirmRoomDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Odayı Kalıcı Sil
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-1.5 text-xs">
                <span className="font-semibold text-red-900">
                  Emin misiniz?
                </span>
                <button
                  type="button"
                  onClick={onDeleteRoom}
                  className="rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white"
                >
                  Evet, Sil
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRoomDelete(false)}
                  className="rounded-lg border border-red-200 bg-white px-2.5 py-1 font-semibold text-red-800"
                >
                  Vazgeç
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

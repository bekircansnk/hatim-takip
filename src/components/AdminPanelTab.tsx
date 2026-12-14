"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Cloud,
  Download,
  Layers,
  Lock,
  MessageCircle,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  generatePersonalSchedule,
  getOverduePendingDays,
  getTodayIstanbulISO,
  getTodayScheduleDay,
} from "@/lib/calendar";
import { Participant, RoomConfig } from "@/types/hatim";
import { HatimDatePicker } from "./HatimDatePicker";

interface AdminPanelTabProps {
  roomConfig: RoomConfig;
  isOwner: boolean;
  participants: Participant[];
  onUpdateRoomConfig: (
    next: RoomConfig,
    syncAllParticipantsDate: boolean
  ) => Promise<void>;
  onDeleteRoom: () => Promise<void>;
  onUpsert: (p: Participant) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onBulkReplace: (list: Participant[]) => Promise<void>;
  onEditParticipant: (p: Participant) => void;
}

export function AdminPanelTab({
  roomConfig,
  isOwner,
  participants,
  onUpdateRoomConfig,
  onDeleteRoom,
  onUpsert,
  onDelete,
  onBulkReplace,
  onEditParticipant,
}: AdminPanelTabProps) {
  const expectedPin =
    roomConfig.adminPin || process.env.NEXT_PUBLIC_ADMIN_PIN || "1453";
  const [pinInput, setPinInput] = useState("");
  const [unlocked, setUnlocked] = useState(isOwner);
  const [pinError, setPinError] = useState(false);
  const [confirmRoomDelete, setConfirmRoomDelete] = useState(false);

  const [roomTitleEdit, setRoomTitleEdit] = useState(roomConfig.title);
  const [roomDateEdit, setRoomDateEdit] = useState(roomConfig.startDate);
  const [roomPinEdit, setRoomPinEdit] = useState(expectedPin);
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
    if (pinInput.trim() === expectedPin) {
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

  function handleExportJSON() {
    const blob = new Blob([JSON.stringify(participants, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hatim-yedek-${todayISO}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportJSON(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Participant[];
      if (!Array.isArray(parsed)) throw new Error("Geçersiz JSON");
      await onBulkReplace(parsed);
      setStatusMsg(`${parsed.length} katılımcı yedekten yüklendi.`);
    } catch {
      setStatusMsg("JSON dosyası okunamadı. Lütfen geçerli bir yedek seçin.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSendTestPush() {
    const res = await fetch("/api/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pin: expectedPin,
        title: "Hatim Hatırlatması (Test)",
        body: "Bugünkü cüzünüzü okumayı ve işaretlemeyi unutmayın.",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setStatusMsg(`Bildirim gönderildi: ${data.sent} cihaza ulaştı.`);
    } else {
      setStatusMsg(data.error || "Bildirim gönderilemedi.");
    }
  }

  const whatsappSummary = useMemo(() => {
    const lines = ["*Hatim Okuma Hatırlatması*", ""];
    participants.forEach((p) => {
      const todayItem = getTodayScheduleDay(p, todayISO);
      const overdue = getOverduePendingDays(p, todayISO);
      const todayDone = todayItem ? p.readDays.includes(todayItem.dayNumber) : false;
      const status = todayItem
        ? todayDone
          ? `${todayItem.juz}. Cüz ✓`
          : `${todayItem.juz}. Cüz (Bekliyor)`
        : "Takvim dışı";
      const extra = overdue.length > 0 ? ` [+${overdue.length} eski gün]` : "";
      lines.push(`• *${p.name}*: ${status}${extra}`);
    });
    return lines.join("\n");
  }, [participants, todayISO]);

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#113821]/15 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#113821]/10 text-[#113821]">
          <Lock className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-bold text-[#113821]">Oda Yönetim Şifresi</h3>
        <p className="mt-1 text-xs text-[#14261C]/65">
          Katılımcı ekleme, düzenleme ve oda ayarları için oda şifresini girin
          (Varsayılan: <code className="font-mono font-bold">1453</code>).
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
            await onUpdateRoomConfig(
              {
                ...roomConfig,
                title: roomTitleEdit.trim() || roomConfig.title,
                startDate: roomDateEdit,
                adminPin: roomPinEdit.trim() || expectedPin,
              },
              true
            );
            setStatusMsg(
              "Oda adı, başlangıç tarihi ve oda şifresi güncellendi."
            );
          }}
          className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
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
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
              Oda Şifresi (Yönetici)
            </label>
            <input
              type="text"
              required
              value={roomPinEdit}
              onChange={(e) => setRoomPinEdit(e.target.value)}
              className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#113821]"
            />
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

      {/* Esnek & Zikir Modları: Sahiplik Zırhı Bilgilendirmesi */}
      {roomMode !== "donerli" && (
        <div className="rounded-2xl border border-[#1B7A3E]/30 bg-[#EAF7EE]/60 p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1B7A3E]" />
            <div>
              <h3 className="text-sm font-extrabold text-[#113821]">
                Cihaz Sahipliği Koruması Aktif
              </h3>
              <p className="mt-1 text-xs text-[#14261C]/75">
                Cüz/Sayfa ve Sure/Zikir odalarında katılımcıların aldığı
                bölümler kendi cihazlarına özel olarak korunur. Oda yöneticisi
                dâhil başka bir katılımcı başkasının okumasını değiştiremez veya
                silemez.
              </p>
            </div>
          </div>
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
                <button
                  type="button"
                  onClick={() => onDelete(p.id)}
                  aria-label={`${p.name} sil`}
                  className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Bildirim, WhatsApp ve Veri Yedekleme */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#113821]/15 bg-white p-5 shadow-sm">
          <h3 className="mb-2 flex items-center gap-2 text-base font-bold text-[#113821]">
            <Send className="h-4 w-4 text-[#C5A059]" />
            Bildirim ve WhatsApp Paylaşımı
          </h3>
          <p className="mb-3 text-xs text-[#14261C]/65">
            Tarayıcı bildirimi açan üyelere anlık hatırlatma gönderebilir veya
            WhatsApp grubuna günlük durum özeti paylaşabilirsiniz.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSendTestPush}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#113821] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1B5E20]"
            >
              <Send className="h-3.5 w-3.5" />
              Tüm Abonelere Test Push Gönder
            </button>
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
              JSON İndir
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
                <button
                  type="button"
                  onClick={async () => {
                    await onBulkReplace([]);
                    setStatusMsg("Odadaki tüm katılımcılar temizlendi.");
                  }}
                  className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  Odayı Temizle
                </button>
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

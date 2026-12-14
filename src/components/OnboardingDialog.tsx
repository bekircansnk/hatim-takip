"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Calendar,
  Check,
  Copy,
  DoorOpen,
  PlusCircle,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  formatDateTR,
  generatePersonalSchedule,
  getTodayIstanbulISO,
} from "@/lib/calendar";
import { findParticipantByName, generateRoomCode } from "@/lib/persistence";
import { Participant, RoomConfig } from "@/types/hatim";
import { HatimDatePicker } from "./HatimDatePicker";
import { RubElHizbIcon } from "./HatimIcons";
import { JuzGridPicker } from "./JuzGridPicker";

interface OnboardingDialogProps {
  open: boolean;
  initialTab?: "join" | "createRoom";
  roomConfig: RoomConfig;
  participants: Participant[];
  activeParticipantId: string | null;
  onClose: () => void;
  onCreateRoom: (room: RoomConfig) => Promise<void>;
  onSelectExisting: (id: string) => void;
  onCreateOrUpdate: (participant: Participant) => Promise<void>;
  editingParticipant?: Participant | null;
}

export function OnboardingDialog(props: OnboardingDialogProps) {
  if (!props.open) return null;
  const formKey =
    props.editingParticipant?.id ??
    `open-${props.roomConfig.id}-${props.initialTab ?? "join"}`;
  return <OnboardingDialogInner key={formKey} {...props} />;
}

function OnboardingDialogInner({
  initialTab = "join",
  roomConfig,
  participants,
  activeParticipantId,
  onClose,
  onCreateRoom,
  onSelectExisting,
  onCreateOrUpdate,
  editingParticipant,
}: OnboardingDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<"join" | "createRoom">(initialTab);
  // Linkle gelen herkes doğrudan yeni katılımcı formuyla başlar; isim zaten varsa uyarılır
  const [joinSubMode, setJoinSubMode] = useState<"find" | "new">("new");

  // Katılımcı alanları (tarih odadan sabit gelir)
  const [search, setSearch] = useState("");
  const [name, setName] = useState(editingParticipant?.name ?? "");
  const [startJuz, setStartJuz] = useState(editingParticipant?.startJuz ?? 1);
  const [markPastAsRead, setMarkPastAsRead] = useState(false);

  // Yeni Oda alanları
  const [newRoomTitle, setNewRoomTitle] = useState("");
  const [newRoomDate, setNewRoomDate] = useState(roomConfig.startDate);
  const [createdRoomLink, setCreatedRoomLink] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  const [saving, setSaving] = useState(false);
  const todayISO = useMemo(() => getTodayIstanbulISO(), []);
  const effectiveStartDate = editingParticipant?.startDate ?? roomConfig.startDate;
  const roomDateDisplay = formatDateTR(roomConfig.startDate);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) {
      dialog.showModal();
    }
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const exactMatchBySearch = useMemo(
    () => findParticipantByName(participants, search),
    [participants, search]
  );

  const exactMatchByNewName = useMemo(
    () =>
      !editingParticipant
        ? findParticipantByName(participants, name)
        : undefined,
    [participants, name, editingParticipant]
  );

  const filteredParticipants = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    if (!q) return participants;
    return participants.filter((p) =>
      p.name.toLocaleLowerCase("tr-TR").includes(q)
    );
  }, [participants, search]);

  const previewSchedule = useMemo(
    () => generatePersonalSchedule(effectiveStartDate, startJuz, todayISO),
    [effectiveStartDate, startJuz, todayISO]
  );
  const pastDaysCount = previewSchedule.filter((d) => d.isPast).length;

  async function handleParticipantSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const pastDayNums = markPastAsRead
        ? previewSchedule.filter((d) => d.isPast).map((d) => d.dayNumber)
        : [];

      if (editingParticipant) {
        await onCreateOrUpdate({
          ...editingParticipant,
          name: cleanName,
          startJuz,
          readDays: markPastAsRead
            ? Array.from(new Set([...editingParticipant.readDays, ...pastDayNums]))
            : editingParticipant.readDays,
          updatedAt: now,
        });
      } else {
        const slug =
          cleanName
            .toLocaleLowerCase("tr-TR")
            .replace(/[^a-z0-9ğüşıöç]+/gi, "-")
            .replace(/^-|-$/g, "") || "katilimci";
        const uniqueId = `${slug}-${Date.now().toString(36).slice(-4)}`;

        await onCreateOrUpdate({
          id: uniqueId,
          name: cleanName,
          startDate: roomConfig.startDate,
          startJuz,
          readDays: pastDayNums,
          deferredDays: [],
          createdAt: now,
          updatedAt: now,
        });
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateRoomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = newRoomTitle.trim();
    if (!cleanTitle) return;

    setSaving(true);
    try {
      const id = generateRoomCode();
      const room: RoomConfig = {
        id,
        title: cleanTitle,
        startDate: newRoomDate,
        adminPin: "1453",
        createdAt: new Date().toISOString(),
      };
      await onCreateRoom(room);
      if (typeof window !== "undefined") {
        setCreatedRoomLink(`${window.location.origin}/o/${room.id}`);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="onboarding-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const r = dialog.getBoundingClientRect();
        const outside =
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom;
        if (outside) onClose();
      }}
      className="w-full rounded-2xl border border-[#C5A059]/40 bg-[#FAF9F5] p-0 text-[#14261C] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-[#113821]/10 bg-white px-5 py-4">
        <div>
          <h2 id="onboarding-title" className="text-lg font-bold text-[#113821]">
            {editingParticipant
              ? "Kişisel Hatim Takvimini Düzenle"
              : "Hatim Profilini Seç veya Başlat"}
          </h2>
          <p className="text-xs text-[#14261C]/65">
            Seçiminiz bu tarayıcıda kalıcı olarak hatırlanır.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          className="rounded-lg p-1.5 text-[#14261C]/60 hover:bg-[#113821]/5 hover:text-[#113821]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {!editingParticipant && (
        <div className="grid grid-cols-2 gap-2 bg-white/70 px-5 pt-3">
          <button
            type="button"
            onClick={() => setTab("join")}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
              tab === "join"
                ? "border-[#113821] bg-[#113821] text-white"
                : "border-[#113821]/15 bg-white text-[#113821] hover:bg-[#113821]/5"
            }`}
          >
            <Users className="h-4 w-4" />
            Odaya Katıl / Giriş
          </button>
          <button
            type="button"
            onClick={() => setTab("createRoom")}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
              tab === "createRoom"
                ? "border-[#113821] bg-[#113821] text-white"
                : "border-[#113821]/15 bg-white text-[#113821] hover:bg-[#113821]/5"
            }`}
          >
            <PlusCircle className="h-4 w-4" />
            Yeni Oda Oluştur
          </button>
        </div>
      )}

      <div className="max-h-[72dvh] overflow-y-auto p-5">
        {!editingParticipant && tab === "createRoom" ? (
          <form onSubmit={handleCreateRoomSubmit} className="space-y-4">
            <div className="rounded-xl border border-[#C5A059]/40 bg-white p-3 text-xs text-[#14261C]/80">
              Kendi hatim odanızı oluşturun. Başlangıç tarihini bir kez siz belirlersiniz; davet linkiyle katılan herkes sadece ismini ve başlangıç cüzünü seçer.
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
                Oda Adı
              </label>
              <input
                type="text"
                required
                value={newRoomTitle}
                onChange={(e) => setNewRoomTitle(e.target.value)}
                placeholder="Örn: Sağnak Ailesi Hatmi"
                autoFocus
                className="w-full rounded-xl border border-[#113821]/20 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#113821] focus:ring-2 focus:ring-[#113821]/15"
              />
            </div>

            <HatimDatePicker
              label="Oda Başlangıç Tarihi (Herkes İçin Sabit)"
              value={newRoomDate}
              onChange={setNewRoomDate}
            />

            {createdRoomLink && (
              <div className="space-y-2 rounded-xl border border-[#1B7A3E] bg-[#EAF7EE] p-3.5 text-xs">
                <div className="font-bold text-[#1B7A3E]">
                  Oda oluşturuldu! Davet linkini grubunuzla paylaşın:
                </div>
                <div className="break-all rounded-lg bg-white p-2 font-mono text-[11px] text-[#113821]">
                  {createdRoomLink}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(createdRoomLink);
                      setLinkCopied(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B7A3E] px-3 py-1.5 font-semibold text-white"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {linkCopied ? "Kopyalandı" : "Linki Kopyala"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab("join");
                      setJoinSubMode("new");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#1B7A3E]/40 bg-white px-3 py-1.5 font-semibold text-[#1B7A3E]"
                  >
                    Odaya İsimle Katıl
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#113821]/20 bg-white px-4 py-2 text-sm font-medium text-[#14261C]"
              >
                Kapat
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#113821] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1B5E20] disabled:opacity-50"
              >
                {saving ? "Oluşturuluyor..." : "Odayı Oluştur"}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Sabit Oda Bilgisi */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C5A059]/45 bg-white px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2">
                <DoorOpen className="h-4 w-4 text-[#C5A059]" />
                <span className="font-bold text-[#113821]">{roomConfig.title}</span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#113821]/10 px-2.5 py-1 font-semibold text-[#113821]">
                <Calendar className="h-3.5 w-3.5" />
                Başlangıç: {roomDateDisplay.formattedDate}
              </div>
            </div>

            {!editingParticipant && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setJoinSubMode("new")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                    joinSubMode === "new"
                      ? "border-[#113821] bg-[#113821]/10 text-[#113821]"
                      : "border-[#113821]/15 bg-white text-[#14261C]/70"
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Odaya Katıl (Yeni İsim)
                </button>
                <button
                  type="button"
                  onClick={() => setJoinSubMode("find")}
                  className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition ${
                    joinSubMode === "find"
                      ? "border-[#113821] bg-[#113821]/10 text-[#113821]"
                      : "border-[#113821]/15 bg-white text-[#14261C]/70"
                  }`}
                >
                  Kayıtlı İsimler ({participants.length})
                </button>
              </div>
            )}

            {joinSubMode === "find" && !editingParticipant ? (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#14261C]/45" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Adınızı yazın..."
                    autoFocus
                    className="w-full rounded-xl border border-[#113821]/20 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#113821] focus:ring-2 focus:ring-[#113821]/15"
                  />
                </div>

                {exactMatchBySearch && (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#1B7A3E] bg-[#EAF7EE] p-3">
                    <div>
                      <div className="text-xs font-bold text-[#1B7A3E]">
                        {exactMatchBySearch.name} profili bulundu!
                      </div>
                      <div className="text-[11px] text-[#14261C]/75">
                        Kaldığınız yer: {exactMatchBySearch.readDays.length}/30 Cüz
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectExisting(exactMatchBySearch.id);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B7A3E] px-4 py-2 text-xs font-bold text-white hover:bg-[#156231]"
                    >
                      Penceremi Aç
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <div className="grid gap-2 sm:grid-cols-2">
                  {filteredParticipants.map((p) => {
                    const isActive = p.id === activeParticipantId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onSelectExisting(p.id);
                          onClose();
                        }}
                        className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                          isActive
                            ? "border-[#1B7A3E] bg-[#EAF7EE]"
                            : "border-[#113821]/15 bg-white hover:border-[#C5A059]"
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-[#113821]">
                            {p.name}
                          </div>
                          <div className="mt-0.5 text-xs text-[#14261C]/65">
                            {p.startJuz}. Cüz&apos;den başlar
                          </div>
                          <div className="mt-1 text-[11px] font-medium text-[#1B7A3E]">
                            {p.readDays.length}/30 Cüz Okundu
                          </div>
                        </div>
                        {isActive && <Check className="h-5 w-5 text-[#1B7A3E]" />}
                      </button>
                    );
                  })}
                </div>

                {filteredParticipants.length === 0 && (
                  <div className="rounded-xl border border-dashed border-[#113821]/20 bg-white p-5 text-center text-sm text-[#14261C]/70">
                    İsminiz bu odada henüz yok.{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setName(search);
                        setJoinSubMode("new");
                      }}
                      className="font-semibold text-[#113821] underline"
                    >
                      &quot;{search || "Yeni"}&quot; olarak hemen katılın
                    </button>
                    .
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleParticipantSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
                    Adınız Soyadınız
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Adınız Soyadınız"
                    autoFocus
                    className="w-full rounded-xl border border-[#113821]/20 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#113821] focus:ring-2 focus:ring-[#113821]/15"
                  />
                </div>

                {exactMatchByNewName && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400 bg-amber-50 p-3">
                    <div>
                      <div className="text-xs font-bold text-amber-950">
                        &quot;{exactMatchByNewName.name}&quot; ismi bu odada zaten var ({exactMatchByNewName.readDays.length}/30 Cüz)
                      </div>
                      <div className="text-[11px] text-amber-900/80">
                        Kaldığınız yerden devam edebilir veya soyad ekleyerek yeni kayıt açabilirsiniz.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectExisting(exactMatchByNewName.id);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B7A3E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#156231]"
                    >
                      Bundan Devam Et
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <JuzGridPicker value={startJuz} onChange={setStartJuz} />

                <div className="rounded-xl border border-[#C5A059]/45 bg-white p-3 text-xs text-[#14261C]/85">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#113821]">
                    <RubElHizbIcon className="h-3.5 w-3.5 text-[#C5A059]" />
                    Özet:
                  </span>{" "}
                  <strong>{previewSchedule[0]?.formattedDate}</strong> günü{" "}
                  <strong>{startJuz}. Cüz</strong> ile başlayıp her gün bir
                  sonraki cüzü okuyacaksınız.
                </div>

                {pastDaysCount > 0 && (
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#113821]/15 bg-white p-3 text-xs">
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

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-[#113821]/20 bg-white px-4 py-2 text-sm font-medium text-[#14261C] hover:bg-[#113821]/5"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#113821] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1B5E20] disabled:opacity-50"
                  >
                    {saving
                      ? "Kaydediliyor..."
                      : editingParticipant
                      ? "Güncelle"
                      : "Odaya Katıl ve Başla"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}

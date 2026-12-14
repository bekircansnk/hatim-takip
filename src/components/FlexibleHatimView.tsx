"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Lock,
  User,
  X,
} from "lucide-react";
import {
  JuzSlot,
  computeJuzSlots,
  formatDateTR,
} from "@/lib/calendar";
import {
  claimSingleSegment,
  claimWholeJuz,
  isOwnedByDevice,
  markWholeJuzRead,
  releaseSegment,
  toggleSegmentRead,
} from "@/lib/flexibleStore";
import { JuzSegmentClaim, RoomConfig } from "@/types/hatim";

interface FlexibleHatimViewProps {
  roomConfig: RoomConfig;
  claims: JuzSegmentClaim[];
  currentUserName: string;
  deviceId: string;
  onChangeUserName: (name: string) => void;
}

type PendingClaim =
  | {
      kind: "whole";
      juz: number;
      emptySlots: { startPage: number; endPage: number; segment: number }[];
      summaryLabel: string;
    }
  | {
      kind: "single";
      juz: number;
      slot: JuzSlot;
      summaryLabel: string;
    };

export function FlexibleHatimView({
  roomConfig,
  claims,
  currentUserName,
  deviceId,
  onChangeUserName,
}: FlexibleHatimViewProps) {
  const [nameInput, setNameInput] = useState(currentUserName);
  const [filterMode, setFilterMode] = useState<"all" | "mine" | "empty">("all");
  const [pendingClaim, setPendingClaim] = useState<PendingClaim | null>(null);
  const [confirmOwnerName, setConfirmOwnerName] = useState("");
  const [editingConfirmName, setEditingConfirmName] = useState(false);
  const [pendingRelease, setPendingRelease] = useState<{
    claim: JuzSegmentClaim;
    label: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeName = currentUserName.trim();
  const pagesPerSegment = Math.max(
    1,
    Math.min(20, Math.round(roomConfig.pagesPerSegment || 5))
  );

  const juzSlotsMap = useMemo(() => {
    const byJuz = new Map<number, JuzSegmentClaim[]>();
    for (const c of claims) {
      const list = byJuz.get(c.juz) ?? [];
      list.push(c);
      byJuz.set(c.juz, list);
    }
    const result = new Map<number, JuzSlot[]>();
    for (let juz = 1; juz <= 30; juz += 1) {
      result.set(juz, computeJuzSlots(byJuz.get(juz) ?? [], pagesPerSegment));
    }
    return result;
  }, [claims, pagesPerSegment]);

  const stats = useMemo(() => {
    let totalSegmentsCount = 0;
    let claimedSegmentsCount = 0;
    let readSegmentsCount = 0;
    let completedJuzCount = 0;
    let claimedJuzCount = 0;

    for (let juz = 1; juz <= 30; juz += 1) {
      const slots = juzSlotsMap.get(juz) ?? [];
      totalSegmentsCount += slots.length;
      const claimedInJuz = slots.filter((s) => s.claim !== null).length;
      const readInJuz = slots.filter((s) => s.claim?.isRead).length;
      claimedSegmentsCount += claimedInJuz;
      readSegmentsCount += readInJuz;
      if (claimedInJuz > 0) claimedJuzCount += 1;
      if (slots.length > 0 && readInJuz === slots.length) {
        completedJuzCount += 1;
      }
    }

    const safeTotal = Math.max(1, totalSegmentsCount);
    return {
      totalJuz: 30,
      completedJuzCount,
      claimedJuzCount,
      totalSegmentsCount,
      claimedSegmentsCount,
      readSegmentsCount,
      readPct: Math.min(100, Math.round((readSegmentsCount / safeTotal) * 100)),
      claimedPct: Math.min(100, Math.round((claimedSegmentsCount / safeTotal) * 100)),
    };
  }, [juzSlotsMap]);

  function openClaimModal(next: PendingClaim) {
    setConfirmOwnerName(nameInput.trim() || activeName);
    setEditingConfirmName(false);
    setPendingClaim(next);
  }

  async function handleConfirmClaim(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingClaim) return;
    const cleanName = confirmOwnerName.trim();
    if (!cleanName) return;

    setSubmitting(true);
    try {
      setNameInput(cleanName);
      onChangeUserName(cleanName);
      if (pendingClaim.kind === "whole") {
        await claimWholeJuz(
          roomConfig.id,
          pendingClaim.juz,
          cleanName,
          deviceId,
          pendingClaim.emptySlots
        );
      } else {
        await claimSingleSegment(
          roomConfig.id,
          pendingClaim.juz,
          pendingClaim.slot.segment,
          pendingClaim.slot.startPage,
          pendingClaim.slot.endPage,
          cleanName,
          deviceId
        );
      }
      setPendingClaim(null);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmRelease() {
    if (!pendingRelease) return;
    setSubmitting(true);
    try {
      await releaseSegment(roomConfig.id, pendingRelease.claim.id);
      setPendingRelease(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Mod 1 Sade İsim Girişi (Henüz isim girilmediyse) */}
      {!activeName && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = nameInput.trim();
            if (!clean) return;
            onChangeUserName(clean);
          }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#C5A059] bg-white p-4 shadow-sm"
        >
          <div className="min-w-0 flex-1">
            <div className="text-sm font-extrabold text-[#113821]">
              Cüz veya Sayfa Almak İçin Adınızı Yazın
            </div>
            <p className="text-xs text-[#14261C]/70">
              Aldığınız cüz ve sayfalar cihazınıza özel olarak korunur; başka
              biri değiştiremez.
            </p>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <input
              type="text"
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Adınız Soyadınız"
              className="flex-1 rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3.5 py-2 text-sm outline-none focus:border-[#113821] focus:bg-white sm:w-56"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#113821] px-4 py-2 text-xs font-bold text-white hover:bg-[#1B5E20]"
            >
              Devam Et
            </button>
          </div>
        </form>
      )}

      {/* Üst Özet & İsim/Filtre */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#C5A059]/45 bg-gradient-to-br from-[#113821] to-[#1B5E20] p-5 text-white shadow-md lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">{roomConfig.title}</h2>
              {roomConfig.targetEndDate && (
                <div className="mt-1.5 inline-flex items-center rounded-lg bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#D4AF37]">
                  Hedef Bitiş: {formatDateTR(roomConfig.targetEndDate).formattedDate}
                </div>
              )}
              <p className="mt-1 text-xs text-white/80">
                {pagesPerSegment === 20
                  ? "30 Cüz • Tam cüz olarak doğrudan karttan alınıp işaretlenir."
                  : `30 Cüz • Her cüz ${Math.ceil(20 / pagesPerSegment)} parçaya (${pagesPerSegment === 1 ? "1'er sayfa" : `${pagesPerSegment}'er sayfa`}) bölünmüştür.`}
              </p>
            </div>
            <div className="text-right">
              <div className="font-mono text-2xl font-extrabold text-[#D4AF37]">
                %{stats.readPct}
              </div>
              <div className="text-[11px] text-white/75">Tamamlandı</div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-white/10 px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-white/70">
                Okunan Cüz
              </div>
              <div className="mt-0.5 font-mono text-base font-extrabold text-white">
                {stats.completedJuzCount}{" "}
                <span className="text-xs font-semibold text-white/70">/ 30</span>
              </div>
            </div>
            <div className="rounded-xl bg-white/10 px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-white/70">
                {pagesPerSegment === 20 ? "Alınan Cüz" : "Alınan Parça"}
              </div>
              <div className="mt-0.5 font-mono text-base font-extrabold text-[#D4AF37]">
                {pagesPerSegment === 20
                  ? stats.claimedJuzCount
                  : stats.claimedSegmentsCount}{" "}
                <span className="text-xs font-semibold text-white/70">
                  / {pagesPerSegment === 20 ? 30 : stats.totalSegmentsCount}
                </span>
              </div>
            </div>
            <div className="rounded-xl bg-white/10 px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-white/70">
                {pagesPerSegment === 20 ? "Boş Cüz" : "Okunan Parça"}
              </div>
              <div className="mt-0.5 font-mono text-base font-extrabold text-[#A7F3D0]">
                {pagesPerSegment === 20
                  ? 30 - stats.claimedJuzCount
                  : stats.readSegmentsCount}{" "}
                <span className="text-xs font-semibold text-white/70">
                  {pagesPerSegment === 20
                    ? "Cüz"
                    : `/ ${stats.totalSegmentsCount}`}
                </span>
              </div>
            </div>
          </div>

          <div className="relative mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-white/30 transition-all"
              style={{ width: `${stats.claimedPct}%` }}
            />
            <div
              className="relative h-full rounded-full bg-[#D4AF37] transition-all"
              style={{ width: `${stats.readPct}%` }}
            />
          </div>
        </div>

        {/* İsim & Filtre */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#113821]/15 bg-white p-4 shadow-sm">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#113821]">
              <User className="h-3.5 w-3.5 text-[#C5A059]" />
              Adınız (Cüz/Sayfa Almak İçin)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onBlur={() => {
                  const clean = nameInput.trim();
                  if (clean !== currentUserName) onChangeUserName(clean);
                }}
                placeholder="Adınız Soyadınız"
                className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3 py-2 text-sm outline-none focus:border-[#113821] focus:bg-white"
              />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "all", label: "Tümü" },
                { id: "empty", label: "Boşlar" },
                { id: "mine", label: "Aldıklarım" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  filterMode === f.id
                    ? "bg-[#113821] text-white"
                    : "bg-[#FAF9F5] text-[#113821] hover:bg-[#113821]/10"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 1..30 Cüz Hibrit Izgarası */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
          const slots = juzSlotsMap.get(juz) ?? [];
          const emptySlots = slots.filter((s) => s.claim === null);
          const occupiedSlots = slots.filter((s) => s.claim !== null);
          const myClaims = occupiedSlots
            .map((s) => s.claim!)
            .filter((c) =>
              isOwnedByDevice(c.ownerDeviceId, c.ownerName, deviceId, activeName)
            );

          if (filterMode === "empty" && emptySlots.length === 0) return null;
          if (filterMode === "mine" && myClaims.length === 0) return null;

          const allClaimed = emptySlots.length === 0;
          const allRead =
            allClaimed &&
            occupiedSlots.length > 0 &&
            occupiedSlots.every((s) => s.claim?.isRead);
          const isPartiallyClaimed = occupiedSlots.length > 0 && !allClaimed;
          const uniqueOwners = Array.from(
            new Set(occupiedSlots.map((s) => s.claim!.ownerName))
          );

          const slotGridCols =
            slots.length === 1
              ? "grid-cols-1"
              : slots.length <= 4
              ? "grid-cols-2"
              : slots.length <= 5
              ? "grid-cols-3 sm:grid-cols-5"
              : "grid-cols-4 sm:grid-cols-5";

          return (
            <div
              key={juz}
              className={`rounded-2xl p-4 transition ${
                allRead
                  ? "border-2 border-[#1B7A3E] bg-[#EAF7EE] shadow-xs"
                  : allClaimed
                  ? "border-2 border-[#D49B27] bg-[#FEF3D6] shadow-xs"
                  : isPartiallyClaimed
                  ? "border-2 border-[#C5A059]/75 bg-[#FDF8EC] shadow-xs"
                  : "border border-[#113821]/15 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xl font-extrabold text-[#113821]">
                      {juz}. Cüz
                    </span>
                    <span className="rounded-full bg-[#113821]/10 px-2 py-0.5 text-[10px] font-bold text-[#113821]">
                      {occupiedSlots.length}/{slots.length} Parça
                    </span>
                    {allRead ? (
                      <span className="rounded-full bg-[#1B7A3E] px-2 py-0.5 text-[10px] font-bold text-white">
                        Tamamlandı
                      </span>
                    ) : allClaimed ? (
                      <span className="rounded-full bg-[#B87D14] px-2 py-0.5 text-[10px] font-bold text-white">
                        Okunuyor
                      </span>
                    ) : isPartiallyClaimed ? (
                      <span className="rounded-full bg-[#C5A059] px-2 py-0.5 text-[10px] font-bold text-white">
                        Kısmi Alındı
                      </span>
                    ) : null}
                  </div>
                  {uniqueOwners.length > 0 ? (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {uniqueOwners.map((owner) => (
                        <span
                          key={owner}
                          className={`inline-flex items-center rounded-xl px-3 py-1 text-base font-extrabold tracking-tight sm:text-lg ${
                            allRead
                              ? "bg-[#1B7A3E]/15 text-[#113821]"
                              : allClaimed
                              ? "bg-[#FDE4A6] text-[#5C3A06]"
                              : "bg-[#F5E6C4] text-[#5C410C]"
                          }`}
                        >
                          {owner}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-1 text-xs text-[#14261C]/70">
                      Tamamı boş (1–20. Sayfa)
                    </div>
                  )}
                </div>

                {allRead && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1B7A3E]" />
                )}
              </div>

              {/* Doğrudan Tıklanabilir Parça Kutucukları */}
              <div className={`mt-3 grid gap-1.5 ${slotGridCols}`}>
                {slots.map((slot) => {
                  const found = slot.claim;
                  if (!found) {
                    return (
                      <button
                        key={slot.key}
                        type="button"
                        onClick={() =>
                          openClaimModal({
                            kind: "single",
                            juz,
                            slot,
                            summaryLabel: `${juz}. Cüz • ${slot.label}`,
                          })
                        }
                        className="min-h-[64px] px-2.5 py-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-center transition border border-dashed border-[#113821]/25 bg-[#FAF9F5] text-[#113821] hover:border-[#113821] hover:bg-[#EAF7EE]/60"
                      >
                        <span className="font-mono text-xs font-extrabold">
                          {slot.shortLabel}
                        </span>
                        <span className="text-[11px] font-semibold text-[#14261C]/60">
                          Boş
                        </span>
                      </button>
                    );
                  }

                  const owned = isOwnedByDevice(
                    found.ownerDeviceId,
                    found.ownerName,
                    deviceId,
                    activeName
                  );

                  if (owned) {
                    return (
                      <div key={slot.key} className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            void toggleSegmentRead(roomConfig.id, found)
                          }
                          title={
                            found.isRead
                              ? "Okunmadı olarak işaretle"
                              : "Okundu olarak işaretle"
                          }
                          className={`w-full min-h-[64px] px-2.5 py-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-center transition border ${
                            found.isRead
                              ? "border-[#1B7A3E] bg-[#1B7A3E] text-white"
                              : "border-amber-500 bg-amber-100/90 text-amber-950 hover:bg-amber-200/80"
                          }`}
                        >
                          <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold">
                            {slot.shortLabel}
                            {found.isRead ? (
                              <Check className="h-3.5 w-3.5 shrink-0 text-white" />
                            ) : (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-amber-600" />
                            )}
                          </span>
                          <span className="truncate max-w-full text-sm sm:text-base font-extrabold leading-tight">
                            {found.ownerName}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingRelease({
                              claim: found,
                              label: `${juz}. Cüz • ${slot.label}`,
                            });
                          }}
                          aria-label="Bırak"
                          title="Bırak"
                          className={`absolute right-1 top-1 rounded-md p-0.5 transition ${
                            found.isRead
                              ? "text-white/75 hover:bg-white/20 hover:text-white"
                              : "text-amber-900/60 hover:bg-red-100 hover:text-red-700"
                          }`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={slot.key}
                      type="button"
                      disabled
                      title={`${slot.label} • ${found.ownerName}`}
                      className={`min-h-[64px] px-2.5 py-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-center transition border cursor-not-allowed ${
                        found.isRead
                          ? "border-[#1B7A3E]/50 bg-[#1B7A3E]/15 text-[#113821]"
                          : "border-amber-400/70 bg-amber-100/60 text-amber-950"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold">
                        {slot.shortLabel}
                        <Lock className="h-3 w-3 shrink-0" />
                      </span>
                      <span className="truncate max-w-full text-sm sm:text-base font-extrabold leading-tight">
                        {found.ownerName}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Tek Tık Aksiyonlar */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {emptySlots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const isWholeEmpty = occupiedSlots.length === 0;
                      const summaryLabel = isWholeEmpty
                        ? `${juz}. Cüz • Tamamı (1–20. Sayfa)`
                        : `${juz}. Cüz • Kalan ${emptySlots.length} Parça (${emptySlots
                            .map((s) => s.shortLabel)
                            .join(", ")}. Sayfa)`;
                      openClaimModal({
                        kind: "whole",
                        juz,
                        emptySlots: emptySlots.map((s) => ({
                          startPage: s.startPage,
                          endPage: s.endPage,
                          segment: s.segment,
                        })),
                        summaryLabel,
                      });
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#113821] px-2.5 py-2 text-xs font-bold text-white transition hover:bg-[#1B5E20]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {occupiedSlots.length === 0 ? "Tüm Cüzü Al" : "Kalanı Al"}
                  </button>
                )}

                {myClaims.length > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      const allMineRead = myClaims.every((c) => c.isRead);
                      await markWholeJuzRead(
                        roomConfig.id,
                        myClaims,
                        !allMineRead
                      );
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#1B7A3E] px-2.5 py-2 text-xs font-bold text-white hover:bg-[#156231]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {myClaims.every((c) => c.isRead)
                      ? "Okundu"
                      : "Okudum İşaretle"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Alım Onay Popup'ı */}
      {pendingClaim && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#113821]/45 p-4 backdrop-blur-xs"
          onClick={() => !submitting && setPendingClaim(null)}
        >
          <form
            onSubmit={handleConfirmClaim}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C5A059]/50 bg-[#FAF9F5] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#113821]/10 pb-3">
              <h3 className="text-base font-extrabold text-[#113821]">
                Okuma Payı Onayı
              </h3>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setPendingClaim(null)}
                aria-label="Kapat"
                className="rounded-lg p-1 text-[#14261C]/60 hover:bg-[#113821]/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-[#C5A059]/45 bg-white p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#14261C]/60">
                  Seçilen Bölüm
                </div>
                <div className="mt-1 text-sm font-extrabold text-[#113821]">
                  {pendingClaim.summaryLabel}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#113821]">
                  Katılımcı Adı
                </label>
                {Boolean(activeName) && !editingConfirmName ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#113821]/15 bg-white px-3.5 py-2.5 text-sm">
                    <span className="font-semibold text-[#113821]">
                      Katılımcı: {confirmOwnerName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingConfirmName(true)}
                      className="text-xs font-bold text-[#1B7A3E] hover:underline"
                    >
                      Değiştir
                    </button>
                  </div>
                ) : (
                  <input
                    type="text"
                    required
                    value={confirmOwnerName}
                    onChange={(e) => setConfirmOwnerName(e.target.value)}
                    placeholder="Adınız Soyadınız"
                    className="w-full rounded-xl border border-[#113821]/20 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#113821] focus:ring-2 focus:ring-[#113821]/15"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setPendingClaim(null)}
                  className="rounded-xl border border-[#113821]/20 bg-white px-4 py-2 text-xs font-bold text-[#113821]"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={submitting || !confirmOwnerName.trim()}
                  className="rounded-xl bg-[#113821] px-5 py-2 text-xs font-bold text-white hover:bg-[#1B5E20] disabled:opacity-50"
                >
                  {submitting ? "Kaydediliyor..." : "Onayla ve Al"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Vazgeçme / Silme Uyarı Modalı */}
      {pendingRelease && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#113821]/45 p-4 backdrop-blur-xs"
          onClick={() => !submitting && setPendingRelease(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-red-200 bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#113821]">
                  Bu okumadan vazgeçiyor musunuz?
                </h3>
                <p className="mt-1 text-xs text-[#14261C]/75">
                  <strong>{pendingRelease.label}</strong> bölümü bırakılacak ve
                  diğer katılımcıların alımına açılacaktır.
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setPendingRelease(null)}
                className="rounded-xl border border-[#113821]/20 bg-white px-4 py-2 text-xs font-bold text-[#113821]"
              >
                İptal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmRelease}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {submitting ? "Bırakılıyor..." : "Evet, Vazgeç"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

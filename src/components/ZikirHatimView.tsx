"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { formatDateTR } from "@/lib/calendar";
import {
  deleteZikirEntry,
  incrementZikirReadCount,
  isOwnedByDevice,
  upsertZikirEntry,
} from "@/lib/flexibleStore";
import { normalizeTurkishName } from "@/lib/persistence";
import { RoomConfig, ZikirEntry, ZikirReadingConfig } from "@/types/hatim";

interface ZikirHatimViewProps {
  roomConfig: RoomConfig;
  entries: ZikirEntry[];
  currentUserName: string;
  deviceId: string;
  onChangeUserName: (name: string) => void;
}

const QUICK_COUNT_CHIPS = [1, 5, 10, 20, 50, 100] as const;

export function ZikirHatimView({
  roomConfig,
  entries,
  currentUserName,
  deviceId,
  onChangeUserName,
}: ZikirHatimViewProps) {
  const readings = useMemo<ZikirReadingConfig[]>(() => {
    if (roomConfig.readings && roomConfig.readings.length > 0) {
      return roomConfig.readings;
    }
    if (
      roomConfig.selectedReadings &&
      roomConfig.selectedReadings.length > 0
    ) {
      const perTarget = Math.max(
        1,
        Math.round(
          (roomConfig.targetCount ?? 20 * roomConfig.selectedReadings.length) /
            roomConfig.selectedReadings.length
        )
      );
      return roomConfig.selectedReadings.map((name, idx) => ({
        id: `legacy-${idx}`,
        name,
        targetCount: perTarget,
      }));
    }
    return [
      {
        id: "default",
        name: roomConfig.unitLabel || "Adet",
        targetCount: roomConfig.targetCount ?? 20,
      },
    ];
  }, [
    roomConfig.readings,
    roomConfig.selectedReadings,
    roomConfig.targetCount,
    roomConfig.unitLabel,
  ]);

  const [nameInput, setNameInput] = useState(currentUserName);
  const [selectedReadingId, setSelectedReadingId] = useState<string>(
    readings[0]?.id ?? "default"
  );
  const [filterReadingId, setFilterReadingId] = useState<string>("all");
  const [countInput, setCountInput] = useState(1);

  const [pendingTake, setPendingTake] = useState<{
    reading: ZikirReadingConfig;
    count: number;
    ownerName: string;
  } | null>(null);
  const [editingConfirmName, setEditingConfirmName] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ZikirEntry | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Dijital Tesbih state'i
  const [tesbihEntryId, setTesbihEntryId] = useState<string | null>(null);
  const [localDelta, setLocalDelta] = useState(0);
  const localDeltaRef = useRef(0);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedReading = useMemo(
    () => readings.find((r) => r.id === selectedReadingId) ?? readings[0],
    [readings, selectedReadingId]
  );

  function resolveEntryReading(entry: ZikirEntry): ZikirReadingConfig {
    if (entry.readingId) {
      const byId = readings.find((r) => r.id === entry.readingId);
      if (byId) return byId;
    }
    if (entry.readingName) {
      const byName = readings.find(
        (r) =>
          normalizeTurkishName(r.name) ===
          normalizeTurkishName(entry.readingName!)
      );
      if (byName) return byName;
    }
    return readings[0];
  }

  const totalTarget = useMemo(
    () => readings.reduce((sum, r) => sum + r.targetCount, 0),
    [readings]
  );

  const totals = useMemo(() => {
    const claimed = entries.reduce((sum, e) => sum + e.count, 0);
    const read = entries.reduce((sum, e) => sum + e.readCount, 0);
    const remaining = totalTarget > 0 ? Math.max(0, totalTarget - claimed) : 0;
    const pct =
      totalTarget > 0 ? Math.min(100, Math.round((read / totalTarget) * 100)) : 0;
    return { claimed, read, remaining, pct };
  }, [entries, totalTarget]);

  const readingStats = useMemo(() => {
    return readings.map((r) => {
      const matched = entries.filter(
        (e) => resolveEntryReading(e).id === r.id
      );
      const claimed = matched.reduce((s, e) => s + e.count, 0);
      const read = matched.reduce((s, e) => s + e.readCount, 0);
      const remaining = Math.max(0, r.targetCount - claimed);
      const pct =
        r.targetCount > 0
          ? Math.min(100, Math.round((read / r.targetCount) * 100))
          : 0;
      return { reading: r, claimed, read, remaining, pct };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, readings]);

  const visibleEntries = useMemo(() => {
    if (filterReadingId === "all") return entries;
    return entries.filter((e) => resolveEntryReading(e).id === filterReadingId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, filterReadingId, readings]);

  const tesbihEntry = useMemo(
    () =>
      tesbihEntryId
        ? entries.find((e) => e.id === tesbihEntryId) ?? null
        : null,
    [entries, tesbihEntryId]
  );

  async function flushTesbihDelta(entry: ZikirEntry) {
    if (flushTimerRef.current) {
      clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    const delta = localDeltaRef.current;
    if (delta === 0) return;
    localDeltaRef.current = 0;
    setLocalDelta(0);
    await incrementZikirReadCount(
      roomConfig.id,
      entry.id,
      delta,
      entry.count
    );
  }

  function handleTesbihTap(entry: ZikirEntry, step: 1 | -1) {
    const currentEffective = entry.readCount + localDeltaRef.current;
    if (step === 1 && currentEffective >= entry.count) return;
    if (step === -1 && currentEffective <= 0) return;

    const nextDelta = localDeltaRef.current + step;
    localDeltaRef.current = nextDelta;
    setLocalDelta(nextDelta);

    if (step === 1 && typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(15);
    }

    if (flushTimerRef.current) clearTimeout(flushTimerRef.current);

    if (
      Math.abs(nextDelta) >= 10 ||
      entry.readCount + nextDelta >= entry.count
    ) {
      void flushTesbihDelta(entry);
    } else {
      flushTimerRef.current = setTimeout(() => {
        void flushTesbihDelta(entry);
      }, 1500);
    }
  }

  function handleTakeShareSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = nameInput.trim();
    if (!clean || countInput < 1 || !selectedReading) return;
    setEditingConfirmName(false);
    setPendingTake({
      reading: selectedReading,
      count: countInput,
      ownerName: clean,
    });
  }

  async function handleConfirmTake(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingTake) return;
    const clean = pendingTake.ownerName.trim();
    if (!clean) return;

    setSubmitting(true);
    try {
      setNameInput(clean);
      onChangeUserName(clean);
      await upsertZikirEntry(roomConfig.id, {
        id: `${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 6)}`,
        participantName: clean,
        ownerDeviceId: deviceId,
        readingId: pendingTake.reading.id,
        readingName: pendingTake.reading.name,
        count: pendingTake.count,
        readCount: 0,
        updatedAt: new Date().toISOString(),
      });
      setCountInput(1);
      setPendingTake(null);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setSubmitting(true);
    try {
      await deleteZikirEntry(roomConfig.id, pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Genel Hedef Özeti */}
      <div className="rounded-2xl border border-[#C5A059]/45 bg-gradient-to-br from-[#113821] to-[#1B5E20] p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold">{roomConfig.title}</h2>
            {roomConfig.targetEndDate && (
              <div className="mt-1.5 inline-flex items-center rounded-lg bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#D4AF37]">
                Hedef Bitiş: {formatDateTR(roomConfig.targetEndDate).formattedDate}
              </div>
            )}
            <p className="mt-1 text-xs text-white/80">
              Toplam Hedef: <strong>{totalTarget} Adet</strong> • Alınan:{" "}
              <strong>{totals.claimed}</strong> • Kalan:{" "}
              <strong>{totals.remaining}</strong>
            </p>
          </div>
          <div className="text-right">
            <div className="font-mono text-3xl font-extrabold text-[#D4AF37]">
              {totals.read} / {totalTarget}
            </div>
            <div className="text-xs text-white/75">%{totals.pct} Okundu</div>
          </div>
        </div>
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-[#D4AF37] transition-all"
            style={{ width: `${totals.pct}%` }}
          />
        </div>
      </div>

      {/* Kalem Bazlı İlerleme Kartları */}
      <div
        className={`grid gap-3 ${
          readings.length === 1
            ? "grid-cols-1"
            : readings.length === 2
            ? "sm:grid-cols-2"
            : "sm:grid-cols-2 lg:grid-cols-3"
        }`}
      >
        {readingStats.map(({ reading, claimed, read, remaining, pct }) => {
          const isActive = selectedReading?.id === reading.id;
          return (
            <button
              key={reading.id}
              type="button"
              onClick={() => setSelectedReadingId(reading.id)}
              className={`rounded-2xl border-2 p-4 text-left transition ${
                isActive
                  ? "border-[#113821] bg-white shadow-md ring-1 ring-[#113821]/15"
                  : "border-[#113821]/15 bg-white hover:border-[#C5A059]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-extrabold text-[#113821]">
                    {reading.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#14261C]/65">
                    Alınan: <strong>{claimed}</strong> • Kalan:{" "}
                    <strong>{remaining}</strong>
                  </div>
                </div>
                <div className="text-right font-mono text-sm font-extrabold text-[#1B7A3E]">
                  {read} / {reading.targetCount}
                </div>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#113821]/10">
                <div
                  className="h-full rounded-full bg-[#1B7A3E] transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Pay Alma Formu */}
      <form
        onSubmit={handleTakeShareSubmit}
        className="space-y-4 rounded-2xl border border-[#113821]/15 bg-white p-5 shadow-sm"
      >
        {readings.length > 1 && (
          <div>
            <span className="mb-1.5 block text-xs font-bold text-[#113821]">
              Okuyacağınız Sure / Zikri Seçin
            </span>
            <div className="flex flex-wrap gap-1.5">
              {readings.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedReadingId(r.id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    selectedReading?.id === r.id
                      ? "border-[#113821] bg-[#113821] text-white"
                      : "border-[#113821]/15 bg-[#FAF9F5] text-[#113821] hover:border-[#C5A059]"
                  }`}
                >
                  {r.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid items-end gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-[#113821]">
              Adınız Soyadınız
            </label>
            <input
              type="text"
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onBlur={() => {
                const clean = nameInput.trim();
                if (clean && clean !== currentUserName) onChangeUserName(clean);
              }}
              placeholder="Adınız Soyadınız"
              className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#113821] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#113821]">
              Adet ({selectedReading?.name})
            </label>
            <input
              type="number"
              min={1}
              max={100000}
              value={countInput}
              onChange={(e) =>
                setCountInput(Math.max(1, Number(e.target.value) || 1))
              }
              className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#113821] focus:bg-white"
            />
          </div>

          <button
            type="submit"
            className="h-[42px] rounded-xl bg-[#113821] px-4 text-sm font-bold text-white hover:bg-[#1B5E20]"
          >
            Pay Al
          </button>
        </div>

        {/* Hızlı Adet Çipleri */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#14261C]/65">
            Hızlı Adet:
          </span>
          {QUICK_COUNT_CHIPS.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setCountInput(val)}
              className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold transition ${
                countInput === val
                  ? "bg-[#113821] text-white"
                  : "border border-[#113821]/15 bg-[#FAF9F5] text-[#113821] hover:border-[#C5A059]"
              }`}
            >
              {val}
            </button>
          ))}
        </div>
      </form>

      {/* Katılımcı Payları Filtresi */}
      {readings.length > 1 && entries.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilterReadingId("all")}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              filterReadingId === "all"
                ? "bg-[#113821] text-white"
                : "border border-[#113821]/15 bg-white text-[#113821]"
            }`}
          >
            Tümü ({entries.length})
          </button>
          {readings.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setFilterReadingId(r.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                filterReadingId === r.id
                  ? "bg-[#113821] text-white"
                  : "border border-[#113821]/15 bg-white text-[#113821]"
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>
      )}

      {/* Katılımcı Payları */}
      <div className="space-y-2.5">
        {visibleEntries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#113821]/20 bg-white p-8 text-center text-sm text-[#14261C]/65">
            Henüz pay alınmadı. Yukarıdan adınızı ve adedi seçerek ilk payı
            alabilirsiniz.
          </div>
        ) : (
          visibleEntries.map((entry) => {
            const done = entry.readCount >= entry.count;
            const readingMeta = resolveEntryReading(entry);
            const owned = isOwnedByDevice(
              entry.ownerDeviceId,
              entry.participantName,
              deviceId,
              currentUserName
            );

            return (
              <div
                key={entry.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
                  done
                    ? "border-[#1B7A3E] bg-[#EAF7EE]"
                    : "border-[#113821]/15 bg-white"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#113821]">
                      {entry.participantName}
                    </span>
                    <span className="rounded-md bg-[#C5A059]/20 px-2 py-0.5 text-[11px] font-bold text-[#7A5912]">
                      {readingMeta.name}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-[#14261C]/65">
                    {entry.readCount} / {entry.count} okundu
                  </div>
                </div>

                {owned ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        upsertZikirEntry(roomConfig.id, {
                          ...entry,
                          readCount: Math.max(0, entry.readCount - 1),
                        })
                      }
                      aria-label="Azalt"
                      className="rounded-lg border border-[#113821]/20 bg-white p-1.5 text-[#113821]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        upsertZikirEntry(roomConfig.id, {
                          ...entry,
                          readCount: Math.min(entry.count, entry.readCount + 1),
                        })
                      }
                      aria-label="Artır"
                      className="rounded-lg border border-[#113821]/20 bg-white p-1.5 text-[#113821]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    {!done && (
                      <button
                        type="button"
                        onClick={() => {
                          localDeltaRef.current = 0;
                          setLocalDelta(0);
                          setTesbihEntryId(entry.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#C5A059]/60 bg-[#FAF9F5] px-2.5 py-1.5 text-xs font-bold text-[#113821] hover:bg-[#C5A059]/15"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#C5A059]" />
                        Tesbih
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        upsertZikirEntry(roomConfig.id, {
                          ...entry,
                          readCount: done ? 0 : entry.count,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
                        done
                          ? "bg-[#1B7A3E] text-white"
                          : "bg-[#113821] text-white hover:bg-[#1B5E20]"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {done ? "Tamamlandı" : "Okudum"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(entry)}
                      aria-label="Sil"
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                      done
                        ? "bg-[#1B7A3E]/15 text-[#1B7A3E]"
                        : "bg-[#113821]/10 text-[#113821]/70"
                    }`}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    {done ? "Tamamlandı" : "Devam Ediyor"}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Alım Onay Popup'ı */}
      {pendingTake && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#113821]/45 p-4 backdrop-blur-xs"
          onClick={() => !submitting && setPendingTake(null)}
        >
          <form
            onSubmit={handleConfirmTake}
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
                onClick={() => setPendingTake(null)}
                aria-label="Kapat"
                className="rounded-lg p-1 text-[#14261C]/60 hover:bg-[#113821]/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-[#C5A059]/45 bg-white p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#14261C]/60">
                  Seçilen Pay
                </div>
                <div className="mt-1 text-sm font-extrabold text-[#113821]">
                  {pendingTake.reading.name} • {pendingTake.count} Adet
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#113821]">
                  Katılımcı Adı
                </label>
                {Boolean(currentUserName.trim()) && !editingConfirmName ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#113821]/15 bg-white px-3.5 py-2.5 text-sm">
                    <span className="font-semibold text-[#113821]">
                      Katılımcı: {pendingTake.ownerName}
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
                    value={pendingTake.ownerName}
                    onChange={(e) =>
                      setPendingTake({ ...pendingTake, ownerName: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#113821]/20 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#113821] focus:ring-2 focus:ring-[#113821]/15"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setPendingTake(null)}
                  className="rounded-xl border border-[#113821]/20 bg-white px-4 py-2 text-xs font-bold text-[#113821]"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={submitting || !pendingTake.ownerName.trim()}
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
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#113821]/45 p-4 backdrop-blur-xs"
          onClick={() => !submitting && setPendingDelete(null)}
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
                  <strong>
                    {resolveEntryReading(pendingDelete).name} •{" "}
                    {pendingDelete.count} Adet
                  </strong>{" "}
                  payınız silinecektir.
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setPendingDelete(null)}
                className="rounded-xl border border-[#113821]/20 bg-white px-4 py-2 text-xs font-bold text-[#113821]"
              >
                İptal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {submitting ? "Siliniyor..." : "Evet, Vazgeç"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dijital Tesbih Modalı */}
      {tesbihEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#113821]/55 p-4 backdrop-blur-xs"
          onClick={async () => {
            await flushTesbihDelta(tesbihEntry);
            setTesbihEntryId(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-[#C5A059]/60 bg-[#FAF9F5] p-6 text-center shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-[#113821]/10 px-2.5 py-1 text-xs font-bold text-[#113821]">
                {resolveEntryReading(tesbihEntry).name}
              </span>
              <button
                type="button"
                onClick={async () => {
                  await flushTesbihDelta(tesbihEntry);
                  setTesbihEntryId(null);
                }}
                aria-label="Kapat"
                className="rounded-lg p-1 text-[#14261C]/60 hover:bg-[#113821]/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex flex-col items-center">
              <button
                type="button"
                onClick={() => handleTesbihTap(tesbihEntry, 1)}
                className="flex h-44 w-44 flex-col items-center justify-center rounded-full border-4 border-[#C5A059] bg-gradient-to-br from-[#113821] to-[#1B5E20] text-white shadow-xl transition active:scale-95"
              >
                <span className="font-mono text-4xl font-extrabold text-[#D4AF37]">
                  {Math.min(
                    tesbihEntry.count,
                    tesbihEntry.readCount + localDelta
                  )}
                </span>
                <span className="mt-1 text-xs font-semibold text-white/80">
                  / {tesbihEntry.count}
                </span>
                <span className="mt-2 text-[11px] font-bold uppercase tracking-wider text-white/70">
                  Dokun (+1)
                </span>
              </button>

              <div className="mt-5 flex w-full items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleTesbihTap(tesbihEntry, -1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#113821]/20 bg-white px-4 py-2 text-xs font-bold text-[#113821] hover:bg-[#113821]/5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  -1 Geri Al
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await flushTesbihDelta(tesbihEntry);
                    setTesbihEntryId(null);
                  }}
                  className="rounded-xl bg-[#113821] px-5 py-2 text-xs font-bold text-white hover:bg-[#1B5E20]"
                >
                  Kaydet ve Kapat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

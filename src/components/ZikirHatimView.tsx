"use client";

import { useMemo, useState } from "react";
import { Check, Minus, Plus, Trash2 } from "lucide-react";
import { deleteZikirEntry, upsertZikirEntry } from "@/lib/flexibleStore";
import { RoomConfig, ZikirEntry } from "@/types/hatim";

interface ZikirHatimViewProps {
  roomConfig: RoomConfig;
  entries: ZikirEntry[];
  currentUserName: string;
  onChangeUserName: (name: string) => void;
}

export function ZikirHatimView({
  roomConfig,
  entries,
  currentUserName,
  onChangeUserName,
}: ZikirHatimViewProps) {
  const target = roomConfig.targetCount ?? 0;
  const unit = roomConfig.unitLabel || "Adet";

  const [nameInput, setNameInput] = useState(currentUserName);
  const [countInput, setCountInput] = useState(1);

  const totals = useMemo(() => {
    const claimed = entries.reduce((sum, e) => sum + e.count, 0);
    const read = entries.reduce((sum, e) => sum + e.readCount, 0);
    const remaining = target > 0 ? Math.max(0, target - claimed) : 0;
    const pct =
      target > 0 ? Math.min(100, Math.round((read / target) * 100)) : 0;
    return { claimed, read, remaining, pct };
  }, [entries, target]);

  async function handleTakeShare(e: React.FormEvent) {
    e.preventDefault();
    const clean = nameInput.trim();
    if (!clean || countInput < 1) return;
    onChangeUserName(clean);
    await upsertZikirEntry(roomConfig.id, {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      participantName: clean,
      count: countInput,
      readCount: 0,
      updatedAt: new Date().toISOString(),
    });
    setCountInput(1);
  }

  return (
    <div className="space-y-6">
      {/* Hedef Özeti */}
      <div className="rounded-2xl border border-[#C5A059]/45 bg-gradient-to-br from-[#113821] to-[#1B5E20] p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold">{roomConfig.title}</h2>
            <p className="mt-1 text-xs text-white/80">
              Hedef: <strong>{target} {unit}</strong> • Alınan:{" "}
              <strong>{totals.claimed}</strong> • Kalan:{" "}
              <strong>{totals.remaining}</strong>
            </p>
            {roomConfig.selectedReadings &&
              roomConfig.selectedReadings.length > 1 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {roomConfig.selectedReadings.map((item) => (
                    <span
                      key={item}
                      className="rounded-lg bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}
          </div>
          <div className="text-right">
            <div className="font-mono text-3xl font-extrabold text-[#D4AF37]">
              {totals.read} / {target}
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

      {/* Pay Alma Formu */}
      <form
        onSubmit={handleTakeShare}
        className="grid items-end gap-3 rounded-2xl border border-[#113821]/15 bg-white p-5 shadow-sm sm:grid-cols-4"
      >
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold text-[#113821]">
            Adınız Soyadınız
          </label>
          <input
            type="text"
            required
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Adınız Soyadınız"
            className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#113821] focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#113821]">
            Alınacak Adet ({unit})
          </label>
          <input
            type="number"
            min={1}
            max={10000}
            value={countInput}
            onChange={(e) => setCountInput(Math.max(1, Number(e.target.value)))}
            className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#113821] focus:bg-white"
          />
        </div>

        <button
          type="submit"
          className="h-[42px] rounded-xl bg-[#113821] px-4 text-sm font-bold text-white hover:bg-[#1B5E20]"
        >
          Pay Al
        </button>
      </form>

      {/* Katılımcı Payları */}
      <div className="space-y-2.5">
        {entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#113821]/20 bg-white p-8 text-center text-sm text-[#14261C]/65">
            Henüz kimse pay almadı. Yukarıdan adınızı ve adedi yazarak ilk payı
            alabilirsiniz.
          </div>
        ) : (
          entries.map((entry) => {
            const done = entry.readCount >= entry.count;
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
                  <div className="font-bold text-[#113821]">
                    {entry.participantName}
                  </div>
                  <div className="text-xs text-[#14261C]/65">
                    {entry.readCount} / {entry.count} {unit} okundu
                  </div>
                </div>

                <div className="flex items-center gap-2">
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
                    onClick={() => deleteZikirEntry(roomConfig.id, entry.id)}
                    aria-label="Sil"
                    className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

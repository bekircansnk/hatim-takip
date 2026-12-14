"use client";

import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import {
  addDaysISO,
  formatDateTR,
  generatePersonalSchedule,
  getTodayIstanbulISO,
} from "@/lib/calendar";
import { Participant } from "@/types/hatim";

interface GroupMatrixTabProps {
  participants: Participant[];
  roomStartDate: string;
  onToggleParticipantDay: (
    participant: Participant,
    dayNumber: number
  ) => Promise<void>;
}

export function GroupMatrixTab({
  participants,
  roomStartDate,
  onToggleParticipantDay,
}: GroupMatrixTabProps) {
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"dayIndex" | "calendarWindow">(
    "dayIndex"
  );
  const [quickEdit, setQuickEdit] = useState(false);

  const todayISO = useMemo(() => getTodayIstanbulISO(), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    if (!q) return participants;
    return participants.filter((p) =>
      p.name.toLocaleLowerCase("tr-TR").includes(q)
    );
  }, [participants, search]);

  const calendarWindowDates = useMemo(() => {
    const dates: { iso: string; shortDate: string; isToday: boolean }[] = [];
    for (let offset = -5; offset <= 9; offset++) {
      const iso = addDaysISO(todayISO, offset);
      const { shortDate } = formatDateTR(iso);
      dates.push({ iso, shortDate, isToday: offset === 0 });
    }
    return dates;
  }, [todayISO]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#113821]/15 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#14261C]/45" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Katılımcı ara..."
            className="w-full rounded-xl border border-[#113821]/20 bg-[#FAF9F5] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#113821]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#113821]/15 bg-[#FAF9F5] p-1 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("dayIndex")}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                viewMode === "dayIndex"
                  ? "bg-[#113821] text-white"
                  : "text-[#14261C]/75"
              }`}
            >
              1–30. Gün Sırası
            </button>
            <button
              type="button"
              onClick={() => setViewMode("calendarWindow")}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                viewMode === "calendarWindow"
                  ? "bg-[#113821] text-white"
                  : "text-[#14261C]/75"
              }`}
            >
              Yakın Tarihler (±7 Gün)
            </button>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#113821]/15 bg-[#FAF9F5] px-3 py-2 text-xs font-semibold text-[#113821]">
            <input
              type="checkbox"
              checked={quickEdit}
              onChange={(e) => setQuickEdit(e.target.checked)}
              className="h-4 w-4 accent-[#113821]"
            />
            Hızlı İşaretleme
          </label>
        </div>
      </div>

      {/* Modern Web Guidance responsive-table yapısı: tabindex=0, role=region, sticky thead & tbody th */}
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="group-matrix-caption"
        className="max-h-[70vh] overflow-auto rounded-2xl border border-[#113821]/15 bg-white shadow-sm"
      >
        <table className="w-full border-separate border-spacing-0 text-xs">
          <caption id="group-matrix-caption" className="sr-only">
            Grup Hatim Takip Matrisi
          </caption>
          <thead className="sticky top-0 z-20 bg-[#113821] text-white">
            <tr>
              <th className="sticky left-0 z-30 min-w-[150px] border-b border-r border-white/15 bg-[#113821] px-3 py-3 text-left font-bold">
                Katılımcı
              </th>
              {viewMode === "dayIndex"
                ? Array.from({ length: 30 }, (_, i) => i + 1).map((dayNum) => (
                    <th
                      key={dayNum}
                      className="min-w-[44px] border-b border-r border-white/10 px-2 py-3 text-center font-mono font-semibold"
                    >
                      {dayNum}.G
                    </th>
                  ))
                : calendarWindowDates.map((d) => (
                    <th
                      key={d.iso}
                      className={`min-w-[68px] border-b border-r border-white/10 px-2 py-3 text-center font-semibold ${
                        d.isToday ? "bg-[#C5A059] text-[#113821]" : ""
                      }`}
                    >
                      {d.shortDate}
                    </th>
                  ))}
            </tr>
          </thead>

          <tbody>
            {filtered.map((p) => {
              const schedule = generatePersonalSchedule(
                roomStartDate || p.startDate,
                p.startJuz,
                todayISO
              );
              const readSet = new Set(p.readDays);

              return (
                <tr key={p.id} className="hover:bg-[#FAF9F5]">
                  <th className="sticky left-0 z-10 border-b border-r border-[#113821]/10 bg-white px-3 py-2.5 text-left font-semibold text-[#113821]">
                    <div>{p.name}</div>
                    <div className="text-[10px] font-normal text-[#14261C]/60">
                      {p.startJuz}. Cüz&apos;den • {p.readDays.length}/30
                    </div>
                  </th>

                  {viewMode === "dayIndex"
                    ? schedule.map((day) => {
                        const isRead = readSet.has(day.dayNumber);
                        return (
                          <td
                            key={day.dayNumber}
                            title={`${p.name} • ${day.formattedDate} (${day.juz}. Cüz)`}
                            className="border-b border-r border-[#113821]/10 p-1 text-center"
                          >
                            <button
                              type="button"
                              disabled={!quickEdit}
                              onClick={() =>
                                onToggleParticipantDay(p, day.dayNumber)
                              }
                              className={`mx-auto flex h-7 w-8 flex-col items-center justify-center rounded-md text-[10px] font-bold transition ${
                                isRead
                                  ? "bg-[#EAF7EE] text-[#1B7A3E] ring-1 ring-[#1B7A3E]/40"
                                  : day.isPast
                                  ? "bg-amber-50 text-amber-800"
                                  : "bg-[#FAF9F5] text-[#14261C]/50"
                              } ${quickEdit ? "cursor-pointer hover:scale-105" : "cursor-default"}`}
                            >
                              {isRead ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <span>{day.juz}</span>
                              )}
                            </button>
                          </td>
                        );
                      })
                    : calendarWindowDates.map((col) => {
                        const match = schedule.find(
                          (d) => d.isoDate === col.iso
                        );
                        if (!match) {
                          return (
                            <td
                              key={col.iso}
                              className="border-b border-r border-[#113821]/10 bg-neutral-50/70 p-1 text-center text-[10px] text-[#14261C]/30"
                            >
                              —
                            </td>
                          );
                        }
                        const isRead = readSet.has(match.dayNumber);
                        return (
                          <td
                            key={col.iso}
                            title={`${p.name} • ${match.formattedDate} (${match.juz}. Cüz)`}
                            className={`border-b border-r border-[#113821]/10 p-1 text-center ${
                              col.isToday ? "bg-[#C5A059]/10" : ""
                            }`}
                          >
                            <button
                              type="button"
                              disabled={!quickEdit}
                              onClick={() =>
                                onToggleParticipantDay(p, match.dayNumber)
                              }
                              className={`mx-auto flex h-7 w-12 items-center justify-center gap-1 rounded-md font-mono text-[11px] font-bold transition ${
                                isRead
                                  ? "bg-[#1B7A3E] text-white"
                                  : match.isPast
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-[#FAF9F5] text-[#113821]"
                              } ${quickEdit ? "cursor-pointer hover:opacity-85" : "cursor-default"}`}
                            >
                              {match.juz}.C
                              {isRead && <Check className="h-3 w-3" />}
                            </button>
                          </td>
                        );
                      })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

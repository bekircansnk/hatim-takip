"use client";

import { useMemo, useState } from "react";
import {
  Award,
  Calendar,
  Check,
  HeartHandshake,
  Sparkles as _unused,
  ThumbsUp,
  X,
} from "lucide-react";
import {
  generatePersonalSchedule,
  getJuzPageRange,
  getTodayIstanbulISO,
  getTodayScheduleDay,
} from "@/lib/calendar";
import { Participant, RoomConfig } from "@/types/hatim";
import { RubElHizbIcon } from "./HatimIcons";

// Keep lint clean if icon not needed
void _unused;

interface CuzBoardTabProps {
  roomConfig: RoomConfig;
  participants: Participant[];
  activeParticipantId: string | null;
  onToggleParticipantDay: (
    participant: Participant,
    dayNumber: number
  ) => Promise<void>;
  onSendKudos: (
    participant: Participant,
    kind: "dua" | "tebrik" | "masallah"
  ) => Promise<void>;
  onClaimEmptyJuz: (juz: number) => void;
}

export function CuzBoardTab({
  roomConfig,
  participants,
  activeParticipantId,
  onToggleParticipantDay,
  onSendKudos,
  onClaimEmptyJuz,
}: CuzBoardTabProps) {
  const todayISO = useMemo(() => getTodayIstanbulISO(), []);
  const [selectedParticipantId, setSelectedParticipantId] = useState<
    string | null
  >(null);

  const byStartJuz = useMemo(() => {
    const map = new Map<number, Participant[]>();
    participants.forEach((p) => {
      const list = map.get(p.startJuz) ?? [];
      list.push(p);
      map.set(p.startJuz, list);
    });
    return map;
  }, [participants]);

  const selectedParticipant = useMemo(
    () => participants.find((p) => p.id === selectedParticipantId) ?? null,
    [participants, selectedParticipantId]
  );

  const selectedSchedule = useMemo(() => {
    if (!selectedParticipant) return [];
    return generatePersonalSchedule(
      roomConfig.startDate || selectedParticipant.startDate,
      selectedParticipant.startJuz,
      todayISO
    );
  }, [selectedParticipant, roomConfig.startDate, todayISO]);

  const takenCount = useMemo(() => {
    let count = 0;
    for (let j = 1; j <= 30; j++) {
      if ((byStartJuz.get(j)?.length ?? 0) > 0) count++;
    }
    return count;
  }, [byStartJuz]);

  return (
    <div className="space-y-5">
      {/* Renk Anahtarı ve Özet */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#113821]/15 bg-white px-4 py-3.5 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-[#113821]">
            {roomConfig.title} — 30 Cüz Dağıtım Panosu
          </h2>
          <p className="text-xs text-[#14261C]/65">
            {takenCount} / 30 başlangıç cüzü alındı. Çizelgeyi görmek için
            kutuya dokunun.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#14261C]/75">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#113821]/25 bg-white" />
            Boş
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-[#EAF7EE] ring-1 ring-[#1B7A3E]" />
            Alındı
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-[#113821]" />
            Bugün Okundu
          </span>
        </div>
      </div>

      {/* 1..30 Cüz Kutuları */}
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-6">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
          const owners = byStartJuz.get(juz) ?? [];
          const primary = owners[0] ?? null;
          const isMine = primary?.id === activeParticipantId;
          const todayItem = primary
            ? getTodayScheduleDay(
                { ...primary, startDate: roomConfig.startDate || primary.startDate },
                todayISO
              )
            : null;
          const todayDone =
            primary && todayItem
              ? primary.readDays.includes(todayItem.dayNumber)
              : false;

          return (
            <div
              key={juz}
              className={`relative flex flex-col justify-between rounded-2xl border p-3 transition ${
                todayDone
                  ? "border-[#113821] bg-[#113821] text-white shadow-sm"
                  : primary
                  ? "border-[#1B7A3E]/55 bg-[#EAF7EE] text-[#113821]"
                  : "border-dashed border-[#113821]/20 bg-white text-[#113821] hover:border-[#C5A059]"
              }`}
            >
              {isMine && (
                <span className="absolute -top-2 right-2 rounded-full bg-[#D4AF37] px-2 py-0.5 text-[10px] font-extrabold text-[#113821]">
                  Sizin
                </span>
              )}

              <div className="text-center">
                <div className="font-mono text-2xl font-extrabold">{juz}</div>
                <div
                  className={`mt-0.5 truncate text-xs font-semibold ${
                    todayDone
                      ? "text-[#D4AF37]"
                      : primary
                      ? "text-[#1B7A3E]"
                      : "text-[#14261C]/45"
                  }`}
                >
                  {primary
                    ? owners.length > 1
                      ? `${primary.name} +${owners.length - 1}`
                      : primary.name
                    : "Boş"}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (primary) {
                    setSelectedParticipantId(primary.id);
                  } else {
                    onClaimEmptyJuz(juz);
                  }
                }}
                className={`mt-2.5 flex w-full items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-bold transition ${
                  todayDone
                    ? "bg-white/15 text-white hover:bg-white/25"
                    : primary
                    ? "bg-white/80 text-[#113821] hover:bg-white"
                    : "bg-[#FAF9F5] text-[#113821] hover:bg-[#113821] hover:text-white"
                }`}
              >
                <Calendar className="h-3 w-3" />
                {primary ? "Çizelge" : "Bu Cüzü Al"}
              </button>
            </div>
          );
        })}
      </div>

      {/* Dönerli Çizelge Modalı (Sayfa Aralığı + Tebrik Bırak + Canlı) */}
      {selectedParticipant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#113821]/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedParticipantId(null)}
        >
          <div
            className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#C5A059]/50 bg-[#FAF9F5] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Üst Başlık */}
            <div className="flex items-start justify-between border-b border-[#113821]/10 bg-white px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-extrabold text-[#113821]">
                    {selectedParticipant.startJuz}. Cüz —{" "}
                    {selectedParticipant.name}
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF7EE] px-2 py-0.5 text-[10px] font-bold text-[#1B7A3E]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#1B7A3E]" />
                    Canlı
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#14261C]/65">
                  {selectedParticipant.readDays.length} / 30 gün okundu
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipantId(null)}
                aria-label="Kapat"
                className="rounded-lg p-1.5 text-[#14261C]/60 hover:bg-[#113821]/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* İlerleme + Tebrik Bırak */}
            <div className="border-b border-[#113821]/10 bg-white/80 px-5 py-3">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#113821]/10">
                <div
                  className="h-full rounded-full bg-[#1B7A3E] transition-all"
                  style={{
                    width: `${Math.round(
                      (selectedParticipant.readDays.length / 30) * 100
                    )}%`,
                  }}
                />
              </div>

              <div className="mt-3 rounded-2xl border border-[#C5A059]/35 bg-[#FAF9F5] p-3">
                <div className="mb-2 text-center text-[11px] font-bold uppercase tracking-wide text-[#113821]/75">
                  Tebrik Bırak
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onSendKudos(selectedParticipant, "dua")}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[#113821]/15 bg-white py-2 text-xs font-bold text-[#113821] hover:border-[#C5A059]"
                  >
                    <HeartHandshake className="h-4 w-4 text-[#C5A059]" />
                    <span>Dua</span>
                    <span className="font-mono text-[11px] text-[#1B7A3E]">
                      {selectedParticipant.kudos?.dua ?? 0}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendKudos(selectedParticipant, "tebrik")}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[#113821]/15 bg-white py-2 text-xs font-bold text-[#113821] hover:border-[#C5A059]"
                  >
                    <ThumbsUp className="h-4 w-4 text-[#1B7A3E]" />
                    <span>Tebrik</span>
                    <span className="font-mono text-[11px] text-[#1B7A3E]">
                      {selectedParticipant.kudos?.tebrik ?? 0}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendKudos(selectedParticipant, "masallah")}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[#113821]/15 bg-white py-2 text-xs font-bold text-[#113821] hover:border-[#C5A059]"
                  >
                    <RubElHizbIcon className="h-4 w-4 text-[#C5A059]" />
                    <span>Maşallah</span>
                    <span className="font-mono text-[11px] text-[#1B7A3E]">
                      {selectedParticipant.kudos?.masallah ?? 0}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* 30 Günlük Çizelge Satırları (Sayfa Aralığı Dahil) */}
            <div className="flex-1 space-y-2 overflow-y-auto p-5">
              {selectedSchedule.map((day) => {
                const isRead = selectedParticipant.readDays.includes(
                  day.dayNumber
                );
                return (
                  <button
                    key={day.dayNumber}
                    type="button"
                    onClick={() =>
                      onToggleParticipantDay(selectedParticipant, day.dayNumber)
                    }
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                      isRead
                        ? "border-[#1B7A3E] bg-[#EAF7EE]"
                        : day.isToday
                        ? "border-[#C5A059] bg-white ring-1 ring-[#C5A059]/40"
                        : "border-[#113821]/15 bg-white hover:border-[#C5A059]"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                        isRead
                          ? "border-[#1B7A3E] bg-[#1B7A3E] text-white"
                          : "border-[#113821]/25 bg-white text-transparent"
                      }`}
                    >
                      <Check className="h-4 w-4" />
                    </span>

                    <div className="flex-1">
                      <div className="text-[11px] font-semibold text-[#14261C]/65">
                        {day.dayNumber}. gün • {day.shortDate} {day.weekday}
                      </div>
                      <div className="text-sm font-extrabold text-[#113821]">
                        {day.juz}. Cüz
                      </div>
                      <div className="text-[11px] text-[#14261C]/60">
                        {getJuzPageRange(day.juz)}
                      </div>
                    </div>

                    {day.isToday && !isRead && (
                      <span className="rounded-full bg-[#C5A059]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#8a6823]">
                        Bugün
                      </span>
                    )}
                    {isRead && (
                      <Award className="h-4 w-4 shrink-0 text-[#1B7A3E]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

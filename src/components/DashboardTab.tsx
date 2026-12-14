"use client";

import { useMemo } from "react";
import { Award, BookCheck, Calendar, TrendingUp, Users } from "lucide-react";
import {
  formatDateTR,
  getOverduePendingDays,
  getTodayIstanbulISO,
  getTodayScheduleDay,
} from "@/lib/calendar";
import { Participant } from "@/types/hatim";

interface DashboardTabProps {
  participants: Participant[];
  roomStartDate: string;
  activeParticipantId: string | null;
  onSelectParticipant: (id: string) => void;
}

export function DashboardTab({
  participants,
  roomStartDate,
  activeParticipantId,
  onSelectParticipant,
}: DashboardTabProps) {
  const todayISO = useMemo(() => getTodayIstanbulISO(), []);

  const stats = useMemo(() => {
    const totalPossible = participants.length * 30;
    const totalRead = participants.reduce((acc, p) => acc + p.readDays.length, 0);
    const percent =
      totalPossible > 0 ? Math.round((totalRead / totalPossible) * 100) : 0;

    let todayReadCount = 0;
    let todayScheduledCount = 0;
    let finishedCount = 0;

    participants.forEach((p) => {
      if (p.readDays.length >= 30) finishedCount++;
      const todayDay = getTodayScheduleDay(
        { ...p, startDate: roomStartDate || p.startDate },
        todayISO
      );
      if (todayDay) {
        todayScheduledCount++;
        if (p.readDays.includes(todayDay.dayNumber)) {
          todayReadCount++;
        }
      }
    });

    return {
      totalPossible,
      totalRead,
      percent,
      todayReadCount,
      todayScheduledCount,
      finishedCount,
    };
  }, [participants, todayISO, roomStartDate]);

  const sortedParticipants = useMemo(() => {
    return [...participants].sort(
      (a, b) => b.readDays.length - a.readDays.length
    );
  }, [participants]);

  const { formattedDate, weekday } = formatDateTR(todayISO);

  return (
    <div className="space-y-6">
      {/* Üst KPI Kartları */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#113821]/15 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#14261C]/65">
            <span>Toplam Grup İlerlemesi</span>
            <TrendingUp className="h-4 w-4 text-[#1B7A3E]" />
          </div>
          <div className="mt-2 font-mono text-3xl font-extrabold text-[#113821]">
            %{stats.percent}
          </div>
          <div className="mt-1 text-xs text-[#14261C]/70">
            {stats.totalRead} / {stats.totalPossible} Cüz Okundu
          </div>
        </div>

        <div className="rounded-2xl border border-[#113821]/15 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#14261C]/65">
            <span>Bugün ({formattedDate})</span>
            <Calendar className="h-4 w-4 text-[#C5A059]" />
          </div>
          <div className="mt-2 font-mono text-3xl font-extrabold text-[#113821]">
            {stats.todayReadCount} / {stats.todayScheduledCount}
          </div>
          <div className="mt-1 text-xs text-[#14261C]/70">
            {weekday} günü cüzünü tamamlayan
          </div>
        </div>

        <div className="rounded-2xl border border-[#113821]/15 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#14261C]/65">
            <span>Aktif Katılımcı</span>
            <Users className="h-4 w-4 text-[#113821]" />
          </div>
          <div className="mt-2 font-mono text-3xl font-extrabold text-[#113821]">
            {participants.length}
          </div>
          <div className="mt-1 text-xs text-[#14261C]/70">
            Herkes kendi tarih &amp; cüzünden ilerliyor
          </div>
        </div>

        <div className="rounded-2xl border border-[#C5A059]/40 bg-[#FAF9F5] p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#113821]/80">
            <span>Hatmi Tamamlayanlar</span>
            <Award className="h-4 w-4 text-[#C5A059]" />
          </div>
          <div className="mt-2 font-mono text-3xl font-extrabold text-[#1B7A3E]">
            {stats.finishedCount}
          </div>
          <div className="mt-1 text-xs text-[#14261C]/70">
            30 / 30 Cüzü bitiren katılımcı
          </div>
        </div>
      </div>

      {/* Katılımcı İlerleme Listesi */}
      <div className="rounded-2xl border border-[#113821]/15 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-[#113821]">
              <BookCheck className="h-4 w-4 text-[#C5A059]" />
              Katılımcı Durumları (Kişisel Takvime Gitmek İçin Tıklayın)
            </h3>
            <p className="text-xs text-[#14261C]/65">
              Her katılımcının başlangıç tarihi, bugünkü cüzü ve bekleyen geçmiş günleri canlı görünür.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {sortedParticipants.map((p) => {
            const effectiveDate = roomStartDate || p.startDate;
            const pct = Math.round((p.readDays.length / 30) * 100);
            const todayItem = getTodayScheduleDay(
              { ...p, startDate: effectiveDate },
              todayISO
            );
            const overdue = getOverduePendingDays(
              { ...p, startDate: effectiveDate },
              todayISO
            );
            const isSelected = p.id === activeParticipantId;
            const { formattedDate: startFormatted } =
              formatDateTR(effectiveDate);

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectParticipant(p.id)}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                  isSelected
                    ? "border-[#1B7A3E] bg-[#EAF7EE]/55"
                    : "border-[#113821]/15 bg-[#FAF9F5]/60 hover:border-[#C5A059] hover:bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#113821]">{p.name}</span>
                      {p.readDays.length >= 30 && (
                        <span className="rounded-full bg-[#D4AF37]/25 px-2 py-0.5 text-[10px] font-bold text-[#8a6823]">
                          30/30 TAMAMLANDI
                        </span>
                      )}
                      {isSelected && (
                        <span className="rounded-full bg-[#113821] px-2 py-0.5 text-[10px] font-semibold text-white">
                          SİZ
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-[#14261C]/65">
                      Başlangıç: {startFormatted} • {p.startJuz}. Cüz
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-mono text-sm font-bold text-[#1B7A3E]">
                      {p.readDays.length}/30
                    </span>
                    <div className="text-[11px] text-[#14261C]/60">%{pct}</div>
                  </div>
                </div>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#113821]/10">
                  <div
                    className="h-full rounded-full bg-[#1B7A3E] transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-medium text-[#113821]">
                    {todayItem
                      ? `Bugün: ${todayItem.juz}. Cüz ${
                          p.readDays.includes(todayItem.dayNumber)
                            ? "(Okundu)"
                            : "(Bekliyor)"
                        }`
                      : "Bugün takvim dışında"}
                  </span>
                  {overdue.length > 0 && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                      {overdue.length} geçmiş gün bekliyor
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import confetti from "canvas-confetti";
import {
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Printer,
  RotateCcw,
} from "lucide-react";
import {
  JUZ_SUMMARIES,
  generatePersonalSchedule,
  getOverduePendingDays,
  getTodayIstanbulISO,
  getTodayScheduleDay,
} from "@/lib/calendar";
import {
  isIOSDevice,
  isStandalonePWA,
  subscribeToPushNotifications,
} from "@/lib/push";
import { CANONICAL_APP_URL } from "@/lib/store";
import { Participant } from "@/types/hatim";
import { RubElHizbIcon } from "./HatimIcons";
import { PastDaysCatchupBanner } from "./PastDaysCatchupBanner";

interface PersonalCalendarTabProps {
  participant: Participant;
  roomId: string;
  roomStartDate: string;
  onToggleDay: (dayNumber: number, forceStatus?: "read" | "pending") => Promise<void>;
  onMarkDeferred: (dayNumber: number) => Promise<void>;
  onMarkAllRead: (dayNumbers: number[]) => Promise<void>;
  onResetAll: () => Promise<void>;
  onEditProfile: () => void;
}

export function PersonalCalendarTab({
  participant,
  roomId,
  roomStartDate,
  onToggleDay,
  onMarkDeferred,
  onMarkAllRead,
  onResetAll,
  onEditProfile,
}: PersonalCalendarTabProps) {
  const todayISO = useMemo(() => getTodayIstanbulISO(), []);
  const effectiveStartDate = roomStartDate || participant.startDate;
  const schedule = useMemo(
    () =>
      generatePersonalSchedule(
        effectiveStartDate,
        participant.startJuz,
        todayISO
      ),
    [effectiveStartDate, participant.startJuz, todayISO]
  );

  const readSet = useMemo(
    () => new Set(participant.readDays),
    [participant.readDays]
  );
  const deferredSet = useMemo(
    () => new Set(participant.deferredDays ?? []),
    [participant.deferredDays]
  );

  const overdueDays = useMemo(
    () =>
      getOverduePendingDays(
        { ...participant, startDate: effectiveStartDate },
        todayISO
      ),
    [participant, effectiveStartDate, todayISO]
  );
  const todayDay = useMemo(
    () =>
      getTodayScheduleDay(
        { ...participant, startDate: effectiveStartDate },
        todayISO
      ),
    [participant, effectiveStartDate, todayISO]
  );

  const completedCount = participant.readDays.length;
  const percent = Math.round((completedCount / 30) * 100);

  const [pushMessage, setPushMessage] = useState<string | null>(null);
  const [pushLoading, setPushLoading] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [aiInsightState, setAiInsightState] = useState<{
    juz: number;
    text: string;
  } | null>(null);

  const iosNeedsInstall = useMemo(
    () => isIOSDevice() && !isStandalonePWA(),
    []
  );

  useEffect(() => {
    if (!todayDay) return;
    let cancelled = false;
    fetch("/api/ai/juz-insight", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ juz: todayDay.juz }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.insight) {
          setAiInsightState({ juz: todayDay.juz, text: data.insight });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [todayDay]);

  const aiInsight = todayDay
    ? aiInsightState?.juz === todayDay.juz
      ? aiInsightState.text
      : JUZ_SUMMARIES[todayDay.juz - 1]?.theme ?? null
    : null;

  async function handleCopyPersonalLink() {
    if (typeof window === "undefined") return;
    const url = `${CANONICAL_APP_URL}/o/${encodeURIComponent(
      roomId
    )}?k=${encodeURIComponent(participant.id)}`;
    await navigator.clipboard.writeText(url);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2500);
  }

  async function handleCardToggle(dayNumber: number) {
    const wasRead = readSet.has(dayNumber);
    await onToggleDay(dayNumber);
    if (!wasRead && completedCount + 1 === 30) {
      confetti({
        particleCount: 110,
        spread: 75,
        origin: { y: 0.6 },
      });
    }
  }

  async function handleEnablePush() {
    setPushLoading(true);
    try {
      const res = await subscribeToPushNotifications(
        participant.id,
        participant.name
      );
      setPushMessage(res.message);
    } finally {
      setPushLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <PastDaysCatchupBanner
        participant={participant}
        overdueDays={overdueDays}
        onMarkRead={(dayNum) => onToggleDay(dayNum, "read")}
        onMarkDeferred={onMarkDeferred}
        onMarkAllRead={onMarkAllRead}
      />

      {/* Kişisel Özet ve Bugünün Cüzü */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#C5A059]/45 bg-gradient-to-br from-[#113821] to-[#1B5E20] p-5 text-white shadow-md lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-[#FAF9F5]">
                <CalendarDays className="h-3.5 w-3.5 text-[#D4AF37]" />
                {participant.name} • Kişisel Dönüşümlü Takvim
              </span>
              <h2 className="mt-2.5 text-xl font-bold sm:text-2xl">
                {todayDay
                  ? `Bugün: ${todayDay.juz}. Cüz (${todayDay.formattedDate})`
                  : `${participant.name} • Hatim Takvimi`}
              </h2>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyPersonalLink}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <Copy className="h-3.5 w-3.5" />
                {linkCopied ? "Link Kopyalandı" : "Kişisel Linkim"}
              </button>
              <button
                type="button"
                onClick={onEditProfile}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Cüzü Değiştir
              </button>
            </div>
          </div>

          {todayDay && (
            <div className="mt-4 rounded-xl border border-white/15 bg-black/15 p-3.5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37]">
                    <RubElHizbIcon className="h-3.5 w-3.5" />
                    {JUZ_SUMMARIES[todayDay.juz - 1]?.title}
                  </div>
                  <p className="text-xs leading-relaxed text-white/90">
                    {aiInsight}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCardToggle(todayDay.dayNumber)}
                  className={`no-print inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold shadow transition ${
                    readSet.has(todayDay.dayNumber)
                      ? "bg-[#EAF7EE] text-[#1B7A3E]"
                      : "bg-[#D4AF37] text-[#113821] hover:bg-[#e0be4e]"
                  }`}
                >
                  <Check className="h-4 w-4" />
                  {readSet.has(todayDay.dayNumber)
                    ? "Bugün Okundu"
                    : "Bugünü Okudum"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* İlerleme & Bildirim Kartı */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#113821]/15 bg-white p-5 shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#113821]/70">
                Hatim İlerlemeniz
              </span>
              <span className="font-mono text-sm font-bold text-[#1B7A3E]">
                %{percent}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-extrabold text-[#113821]">
                {completedCount}
              </span>
              <span className="text-sm text-[#14261C]/65">/ 30 Cüz Tamamlandı</span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#113821]/10">
              <div
                className="h-full rounded-full bg-[#1B7A3E] transition-all duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          <div className="no-print mt-4 space-y-2 border-t border-[#113821]/10 pt-3">
            <button
              type="button"
              onClick={handleEnablePush}
              disabled={pushLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#C5A059] bg-[#FAF9F5] px-3 py-2 text-xs font-semibold text-[#113821] transition hover:bg-[#C5A059]/15"
            >
              <Bell className="h-4 w-4 text-[#C5A059]" />
              {pushLoading ? "Ayarlanıyor..." : "Günlük Cüz Bildirimi Aç"}
            </button>

            {iosNeedsInstall && (
              <p className="rounded-lg bg-amber-50 p-2 text-[11px] leading-snug text-amber-900">
                iPhone&apos;da bildirim için Safari&apos;de <strong>Paylaş → Ana Ekrana Ekle</strong> yapıp oradan açın.
              </p>
            )}

            {pushMessage && (
              <p className="rounded-lg bg-[#EAF7EE] p-2 text-[11px] text-[#1B7A3E]">
                {pushMessage}
              </p>
            )}

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  onMarkAllRead(
                    schedule
                      .filter((d) => d.isPast || d.isToday)
                      .map((d) => d.dayNumber)
                  )
                }
                className="rounded-lg border border-[#113821]/15 px-2 py-1.5 text-[11px] font-semibold text-[#1B7A3E] hover:bg-[#EAF7EE]"
              >
                Bugüne Kadar Okundu
              </button>
              <button
                type="button"
                onClick={onResetAll}
                className="flex items-center justify-center gap-1 rounded-lg border border-[#113821]/15 px-2 py-1.5 text-[11px] font-semibold text-[#14261C]/75 hover:bg-red-50 hover:text-red-700"
              >
                <RotateCcw className="h-3 w-3" />
                Sıfırla
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center justify-center gap-1 rounded-lg border border-[#113821]/15 px-2 py-1.5 text-[11px] font-semibold text-[#113821] hover:bg-[#113821]/5"
              >
                <Printer className="h-3 w-3" />
                Yazdır
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 30 Günlük Kart Izgarası */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#113821]">
            <BookOpen className="h-4 w-4 text-[#C5A059]" />
            30 Günlük Kişisel Cüz Çizelgeniz
          </h3>
          <span className="text-xs text-[#14261C]/65">
            İşaretlemek için güne dokunun
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {schedule.map((day) => {
            const isRead = readSet.has(day.dayNumber);
            const isDeferred = !isRead && deferredSet.has(day.dayNumber);
            const isOverdue = !isRead && day.isPast;

            return (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => handleCardToggle(day.dayNumber)}
                className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                  isRead
                    ? "border-[#1B7A3E] bg-[#EAF7EE] shadow-sm"
                    : day.isToday
                    ? "border-[#C5A059] bg-white ring-2 ring-[#C5A059]/30 shadow-md"
                    : isOverdue
                    ? "border-amber-300 bg-amber-50/60 hover:border-amber-500"
                    : "border-[#113821]/15 bg-white hover:border-[#C5A059]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#14261C]/55">
                      {day.dayNumber}. Gün
                    </div>
                    <div className="text-xs font-bold text-[#113821]">
                      {day.formattedDate}
                    </div>
                    <div className="text-[11px] text-[#14261C]/60">
                      {day.weekday}
                    </div>
                  </div>

                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                      isRead
                        ? "border-[#1B7A3E] bg-[#1B7A3E] text-white"
                        : "border-[#113821]/25 bg-white text-transparent group-hover:border-[#113821]/50"
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </span>
                </div>

                <div className="mt-3 flex items-end justify-between border-t border-black/5 pt-2.5">
                  <div>
                    <div className="font-mono text-2xl font-extrabold text-[#113821]">
                      {day.juz}. Cüz
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isRead
                        ? "bg-[#1B7A3E]/15 text-[#1B7A3E]"
                        : day.isToday
                        ? "bg-[#C5A059]/20 text-[#8a6823]"
                        : isDeferred
                        ? "bg-amber-200/70 text-amber-900"
                        : isOverdue
                        ? "bg-amber-100 text-amber-800"
                        : "bg-[#113821]/5 text-[#14261C]/60"
                    }`}
                  >
                    {isRead ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> OKUNDU
                      </>
                    ) : day.isToday ? (
                      "BUGÜN"
                    ) : isOverdue ? (
                      <>
                        <Clock className="h-3 w-3" /> BEKLİYOR
                      </>
                    ) : (
                      "PLANLI"
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Clock, X } from "lucide-react";
import { Participant, ScheduleDay } from "@/types/hatim";

interface PastDaysCatchupBannerProps {
  participant: Participant;
  overdueDays: ScheduleDay[];
  onMarkRead: (dayNumber: number) => Promise<void>;
  onMarkDeferred: (dayNumber: number) => Promise<void>;
  onMarkAllRead: (dayNumbers: number[]) => Promise<void>;
}

export function PastDaysCatchupBanner({
  participant,
  overdueDays,
  onMarkRead,
  onMarkDeferred,
  onMarkAllRead,
}: PastDaysCatchupBannerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [busyDay, setBusyDay] = useState<number | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modalOpen && overdueDays.length > 0) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [modalOpen, overdueDays.length]);

  if (overdueDays.length === 0) return null;

  const deferredSet = new Set(participant.deferredDays ?? []);

  return (
    <>
      <div className="no-print mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-amber-100 p-2 text-amber-800">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-950">
              {participant.name}, önceki günlerden {overdueDays.length} cüz
              onayınızı bekliyor
            </p>
            <p className="text-xs text-amber-900/80">
              Örn: {overdueDays[0].formattedDate} ({overdueDays[0].juz}. Cüz).
              Okudunuz mu yoksa bekliyor mu?
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-800"
          >
            Gün Gün Kontrol Et
          </button>
          <button
            type="button"
            onClick={() => onMarkAllRead(overdueDays.map((d) => d.dayNumber))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-700/30 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100/60"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Bugüne Kadar Hepsini Okudum
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="catchup-title"
        onCancel={(e) => {
          e.preventDefault();
          setModalOpen(false);
        }}
        onClick={(e) => {
          const dialog = dialogRef.current;
          if (!dialog) return;
          const r = dialog.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          ) {
            setModalOpen(false);
          }
        }}
        className="w-full rounded-2xl border border-[#C5A059]/40 bg-[#FAF9F5] p-0 text-[#14261C] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#113821]/10 bg-white px-5 py-4">
          <div>
            <h2 id="catchup-title" className="text-base font-bold text-[#113821]">
              Geçmiş Günler Kontrolü ({overdueDays.length} Gün)
            </h2>
            <p className="text-xs text-[#14261C]/65">
              Her gün için &quot;Okudum&quot; veya &quot;Bekliyor&quot; durumunu
              seçebilirsiniz.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            aria-label="Kapat"
            className="rounded-lg p-1.5 text-[#14261C]/60 hover:bg-[#113821]/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60dvh] space-y-2.5 overflow-y-auto p-5">
          {overdueDays.map((day) => {
            const isDeferred = deferredSet.has(day.dayNumber);
            const isBusy = busyDay === day.dayNumber;
            return (
              <div
                key={day.dayNumber}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#113821]/15 bg-white p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#113821] px-2.5 py-0.5 text-xs font-bold text-white">
                      {day.juz}. Cüz
                    </span>
                    <span className="text-sm font-semibold text-[#113821]">
                      {day.formattedDate}
                    </span>
                    <span className="text-xs text-[#14261C]/60">
                      ({day.weekday})
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#14261C]/65">
                    {day.dayNumber}. Hatim Günü •{" "}
                    {isDeferred
                      ? "Şu an 'Bekliyor' olarak işaretli"
                      : "Henüz işaretlenmedi"}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      setBusyDay(day.dayNumber);
                      try {
                        await onMarkDeferred(day.dayNumber);
                      } finally {
                        setBusyDay(null);
                      }
                    }}
                    className={`flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      isDeferred
                        ? "border-amber-500 bg-amber-50 text-amber-800"
                        : "border-[#113821]/20 bg-white text-[#14261C]/80 hover:bg-amber-50"
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Bekliyor
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      setBusyDay(day.dayNumber);
                      try {
                        await onMarkRead(day.dayNumber);
                      } finally {
                        setBusyDay(null);
                      }
                    }}
                    className="flex items-center gap-1 rounded-xl bg-[#1B7A3E] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#156231]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Okudum
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#113821]/10 bg-white px-5 py-3">
          <button
            type="button"
            onClick={async () => {
              await onMarkAllRead(overdueDays.map((d) => d.dayNumber));
              setModalOpen(false);
            }}
            className="text-xs font-semibold text-[#1B7A3E] hover:underline"
          >
            Tüm Geçmiş Günleri Okundu Yap
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            className="rounded-xl bg-[#113821] px-4 py-2 text-xs font-semibold text-white"
          >
            Tamam
          </button>
        </div>
      </dialog>
    </>
  );
}

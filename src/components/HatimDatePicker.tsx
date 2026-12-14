"use client";

import { useMemo, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { addDaysISO, formatDateTR, getTodayIstanbulISO } from "@/lib/calendar";

interface HatimDatePickerProps {
  value: string;
  onChange: (isoDate: string) => void;
  label?: string;
}

const MONTHS_TR = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
] as const;

const DAYS_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"] as const;

function parseISO(iso: string, fallbackISO: string): {
  year: number;
  month: number;
  day: number;
} {
  const source = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : fallbackISO;
  const [y, m, d] = source.split("-").map(Number);
  return {
    year: y,
    month: m - 1,
    day: d,
  };
}

function toISODate(year: number, monthIndex: number, day: number): string {
  const dt = new Date(Date.UTC(year, monthIndex, day));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function HatimDatePicker({
  value,
  onChange,
  label = "Başlangıç Tarihi",
}: HatimDatePickerProps) {
  const todayISO = useMemo(() => getTodayIstanbulISO(), []);
  const parsed = parseISO(value, todayISO);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(parsed.year);
  const [viewMonth, setViewMonth] = useState(parsed.month);

  const display = formatDateTR(value || todayISO);
  const numericDDMMYYYY = `${String(parsed.day).padStart(2, "0")}.${String(
    parsed.month + 1
  ).padStart(2, "0")}.${parsed.year}`;

  const gridCells = useMemo(() => {
    const firstOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1));
    const startOffset = (firstOfMonth.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();

    const cells: { iso: string; day: number; inMonth: boolean }[] = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const dt = new Date(Date.UTC(viewYear, viewMonth, -i));
      cells.push({
        iso: toISODate(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()),
        day: dt.getUTCDate(),
        inMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: toISODate(viewYear, viewMonth, d),
        day: d,
        inMonth: true,
      });
    }
    while (cells.length % 7 !== 0) {
      const nextDay = cells.length - startOffset - daysInMonth + 1;
      const dt = new Date(Date.UTC(viewYear, viewMonth + 1, nextDay));
      cells.push({
        iso: toISODate(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()),
        day: dt.getUTCDate(),
        inMonth: false,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function selectDate(iso: string) {
    onChange(iso);
    const p = parseISO(iso, todayISO);
    setViewYear(p.year);
    setViewMonth(p.month);
    setOpen(false);
  }

  return (
    <div className="relative">
      {label && (
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
          {label}
        </span>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-[#113821]/20 bg-white px-3 py-2.5 text-left text-sm transition hover:border-[#C5A059] focus:border-[#113821] focus:outline-none focus:ring-2 focus:ring-[#113821]/15"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded-lg bg-[#113821]/10 px-2 py-1 font-mono text-xs font-bold text-[#113821]">
            {numericDDMMYYYY}
          </span>
          <span className="truncate font-medium text-[#14261C]">
            {display.formattedDate} ({display.weekday})
          </span>
        </div>
        <CalendarIcon className="h-4 w-4 shrink-0 text-[#C5A059]" />
      </button>

      {open && (
        <div className="mt-2 rounded-2xl border border-[#C5A059]/50 bg-white p-3.5 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Önceki Ay"
              className="rounded-lg p-1.5 text-[#113821] hover:bg-[#113821]/10"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="text-sm font-bold text-[#113821]">
              {MONTHS_TR[viewMonth]} {viewYear}
            </div>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Sonraki Ay"
              className="rounded-lg p-1.5 text-[#113821] hover:bg-[#113821]/10"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1.5 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#14261C]/55">
            {DAYS_SHORT.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {gridCells.map((cell) => {
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayISO;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => selectDate(cell.iso)}
                  className={`flex h-9 items-center justify-center rounded-xl text-xs font-semibold transition ${
                    isSelected
                      ? "bg-[#113821] text-white shadow-sm"
                      : isToday
                      ? "border border-[#C5A059] bg-[#FAF9F5] text-[#113821]"
                      : cell.inMonth
                      ? "text-[#14261C] hover:bg-[#EAF7EE]"
                      : "text-[#14261C]/30 hover:bg-neutral-100"
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-[#113821]/10 pt-2.5 text-[11px]">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => selectDate(todayISO)}
                className="rounded-lg bg-[#FAF9F5] px-2.5 py-1 font-semibold text-[#113821] ring-1 ring-[#113821]/15 hover:bg-[#EAF7EE]"
              >
                Bugün
              </button>
              <button
                type="button"
                onClick={() => selectDate(addDaysISO(todayISO, 1))}
                className="rounded-lg bg-[#FAF9F5] px-2.5 py-1 font-semibold text-[#113821] ring-1 ring-[#113821]/15 hover:bg-[#EAF7EE]"
              >
                Yarın
              </button>
              <button
                type="button"
                onClick={() => selectDate("2026-12-10")}
                className="rounded-lg bg-[#FAF9F5] px-2.5 py-1 font-semibold text-[#113821] ring-1 ring-[#113821]/15 hover:bg-[#EAF7EE]"
              >
                10 Ara 2026
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-2 py-1 font-semibold text-[#14261C]/60 hover:text-[#113821]"
            >
              Kapat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

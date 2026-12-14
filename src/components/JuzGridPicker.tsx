"use client";

interface JuzGridPickerProps {
  value: number;
  onChange: (juz: number) => void;
  label?: string;
}

export function JuzGridPicker({
  value,
  onChange,
  label = "Başlangıç Günü Cüzünüzü Seçin",
}: JuzGridPickerProps) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-[#113821]/80">
          {label}
        </span>
        <span className="rounded-full bg-[#113821] px-2.5 py-0.5 font-mono text-xs font-bold text-[#D4AF37]">
          {value}. Cüz
        </span>
      </div>

      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-6">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
          const selected = juz === value;
          return (
            <button
              key={juz}
              type="button"
              onClick={() => onChange(juz)}
              aria-pressed={selected}
              className={`flex h-10 items-center justify-center rounded-xl border font-mono text-sm font-bold transition ${
                selected
                  ? "border-[#C5A059] bg-[#113821] text-white shadow-sm ring-2 ring-[#C5A059]/40"
                  : "border-[#113821]/15 bg-white text-[#113821] hover:border-[#C5A059] hover:bg-[#FAF9F5]"
              }`}
            >
              {juz}
            </button>
          );
        })}
      </div>
    </div>
  );
}

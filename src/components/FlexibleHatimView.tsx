"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  Trash2,
  User,
} from "lucide-react";
import { buildJuzSegments } from "@/lib/calendar";
import { saveRoomConfig } from "@/lib/store";
import {
  claimSingleSegment,
  claimWholeJuz,
  markWholeJuzRead,
  releaseSegment,
  toggleSegmentRead,
} from "@/lib/flexibleStore";
import { JuzSegmentClaim, RoomConfig } from "@/types/hatim";

interface FlexibleHatimViewProps {
  roomConfig: RoomConfig;
  claims: JuzSegmentClaim[];
  currentUserName: string;
  onChangeUserName: (name: string) => void;
}

export function FlexibleHatimView({
  roomConfig,
  claims,
  currentUserName,
  onChangeUserName,
}: FlexibleHatimViewProps) {
  const [nameInput, setNameInput] = useState(currentUserName);
  const [expandedJuz, setExpandedJuz] = useState<number | null>(null);
  const [filterMode, setFilterMode] = useState<"all" | "mine" | "empty">("all");
  const [customPageInput, setCustomPageInput] = useState(
    String(roomConfig.pagesPerSegment || 5)
  );

  const activeName = currentUserName.trim();
  const pagesPerSegment = Math.max(
    1,
    Math.min(20, Math.round(roomConfig.pagesPerSegment || 5))
  );
  const segments = useMemo(
    () => buildJuzSegments(pagesPerSegment),
    [pagesPerSegment]
  );
  const segmentNumbers = useMemo(
    () => segments.map((s) => s.segment),
    [segments]
  );

  async function handleChangePageStep(nextStep: number) {
    const clamped = Math.max(1, Math.min(20, Math.round(nextStep || 5)));
    setCustomPageInput(String(clamped));
    await saveRoomConfig({ ...roomConfig, pagesPerSegment: clamped });
  }

  const stats = useMemo(() => {
    const totalSegments = 30 * segments.length;
    const validSegSet = new Set(segmentNumbers);
    const activeClaims = claims.filter((c) => validSegSet.has(c.segment));
    const claimed = activeClaims.length;
    const read = activeClaims.filter((c) => c.isRead).length;
    return {
      totalSegments,
      claimed,
      read,
      readPct: totalSegments > 0 ? Math.round((read / totalSegments) * 100) : 0,
      claimedPct:
        totalSegments > 0 ? Math.round((claimed / totalSegments) * 100) : 0,
    };
  }, [claims, segments.length, segmentNumbers]);

  function ensureUserName(): string | null {
    const clean = (nameInput || currentUserName).trim();
    if (!clean) return null;
    if (clean !== currentUserName) onChangeUserName(clean);
    return clean;
  }

  return (
    <div className="space-y-5">
      {/* Üst Özet & İsim Girişi */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#C5A059]/45 bg-gradient-to-br from-[#113821] to-[#1B5E20] p-5 text-white shadow-md lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold">{roomConfig.title}</h2>
              <p className="mt-1 text-xs text-white/80">
                Her cüz (20 sayfa) şu an{" "}
                <strong>
                  {pagesPerSegment === 20
                    ? "tam cüz (1–20)"
                    : pagesPerSegment === 1
                    ? "tek tek 20 sayfa"
                    : `${pagesPerSegment}'er sayfalık ${segments.length} parça`}
                </strong>{" "}
                halinde paylaştırılıyor. İstediğiniz zaman sayfa bölümünü
                değiştirebilirsiniz.
              </p>
            </div>
            <div className="text-right">
              <div className="font-mono text-2xl font-extrabold text-[#D4AF37]">
                %{stats.readPct}
              </div>
              <div className="text-[11px] text-white/75">
                {stats.read} / {stats.totalSegments} parça okundu
              </div>
            </div>
          </div>

          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#D4AF37] transition-all"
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
                  if (nameInput.trim()) onChangeUserName(nameInput.trim());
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

      {/* Sayfa Bölümü Ayarı (Oda İçinden Her Zaman Değiştirilebilir) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#113821]/15 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold text-[#113821]">
          <Layers className="h-4 w-4 text-[#C5A059]" />
          <span>Sayfa Bölümü (20 Sayfalık Cüz):</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { val: 1, label: "1 Sayfa" },
            { val: 2, label: "2'şer" },
            { val: 4, label: "4'er" },
            { val: 5, label: "5'er" },
            { val: 10, label: "10 (Yarım)" },
            { val: 20, label: "20 (Tam)" },
          ].map((preset) => (
            <button
              key={preset.val}
              type="button"
              onClick={() => handleChangePageStep(preset.val)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                pagesPerSegment === preset.val
                  ? "bg-[#113821] text-white"
                  : "bg-[#FAF9F5] text-[#113821] hover:bg-[#113821]/10"
              }`}
            >
              {preset.label}
            </button>
          ))}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleChangePageStep(Number(customPageInput));
            }}
            className="flex items-center gap-1"
          >
            <input
              type="number"
              min={1}
              max={20}
              value={customPageInput}
              onChange={(e) => setCustomPageInput(e.target.value)}
              aria-label="Özel sayfa sayısı"
              className="w-14 rounded-lg border border-[#113821]/20 bg-[#FAF9F5] px-2 py-1 text-center font-mono text-xs font-bold text-[#113821] outline-none focus:border-[#113821] focus:bg-white"
            />
            <button
              type="submit"
              className="rounded-lg border border-[#113821]/20 bg-[#FAF9F5] px-2.5 py-1 text-xs font-bold text-[#113821] hover:bg-[#113821] hover:text-white"
            >
              Uygula
            </button>
          </form>
        </div>
      </div>

      {/* 1..30 Cüz Hibrit Izgarası */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
          const validSegSet = new Set(segmentNumbers);
          const juzClaims = claims.filter(
            (c) => c.juz === juz && validSegSet.has(c.segment)
          );
          const takenSegments = juzClaims.length;
          const readSegments = juzClaims.filter((c) => c.isRead).length;
          const myClaims = juzClaims.filter(
            (c) =>
              activeName &&
              c.ownerName.toLocaleLowerCase("tr-TR") ===
                activeName.toLocaleLowerCase("tr-TR")
          );

          if (filterMode === "empty" && takenSegments === segments.length)
            return null;
          if (filterMode === "mine" && myClaims.length === 0) return null;

          const allRead = readSegments === segments.length;
          const isExpanded = expandedJuz === juz;
          const uniqueOwners = Array.from(
            new Set(juzClaims.map((c) => c.ownerName))
          );

          const miniGridCols =
            segments.length === 1
              ? "grid-cols-1"
              : segments.length === 2
              ? "grid-cols-2"
              : segments.length <= 4
              ? "grid-cols-4"
              : segments.length === 5
              ? "grid-cols-5"
              : "grid-cols-5 sm:grid-cols-10";

          return (
            <div
              key={juz}
              className={`rounded-2xl border p-4 transition ${
                allRead
                  ? "border-[#1B7A3E] bg-[#EAF7EE]"
                  : takenSegments === segments.length
                  ? "border-[#C5A059]/60 bg-white"
                  : "border-[#113821]/15 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xl font-extrabold text-[#113821]">
                      {juz}. Cüz
                    </span>
                    <span className="rounded-full bg-[#113821]/10 px-2 py-0.5 text-[10px] font-bold text-[#113821]">
                      {takenSegments}/{segments.length} Parça
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#14261C]/65">
                    {uniqueOwners.length > 0
                      ? uniqueOwners.join(", ")
                      : "Tamamı boş (1–20. Sayfa)"}
                  </div>
                </div>

                {allRead && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1B7A3E]" />
                )}
              </div>

              {/* Dinamik Parça Durum Çubuğu */}
              <div className={`mt-3 grid gap-1 ${miniGridCols}`}>
                {segments.map((seg) => {
                  const found = juzClaims.find(
                    (c) => c.segment === seg.segment
                  );
                  return (
                    <div
                      key={seg.segment}
                      title={
                        found
                          ? `${seg.label} • ${found.ownerName} (${
                              found.isRead ? "Okundu" : "Alındı"
                            })`
                          : `${seg.label} • Boş`
                      }
                      className={`rounded-md py-1 text-center font-mono text-[10px] font-bold ${
                        found?.isRead
                          ? "bg-[#1B7A3E] text-white"
                          : found
                          ? "bg-[#C5A059]/30 text-[#113821]"
                          : "bg-[#FAF9F5] text-[#14261C]/45 ring-1 ring-[#113821]/10"
                      }`}
                    >
                      {seg.shortLabel}
                    </div>
                  );
                })}
              </div>

              {/* Tek Tık Aksiyonlar */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {takenSegments < segments.length && (
                  <button
                    type="button"
                    onClick={async () => {
                      const u = ensureUserName();
                      if (!u) return;
                      await claimWholeJuz(
                        roomConfig.id,
                        juz,
                        u,
                        claims,
                        segmentNumbers
                      );
                    }}
                    disabled={!nameInput.trim() && !activeName}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#113821] px-2.5 py-2 text-xs font-bold text-white transition hover:bg-[#1B5E20] disabled:opacity-45"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {takenSegments === 0
                      ? "Tüm Cüzü Al"
                      : "Kalanı Al"}
                  </button>
                )}

                {myClaims.length > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      const allMineRead = myClaims.every((c) => c.isRead);
                      await markWholeJuzRead(
                        roomConfig.id,
                        juz,
                        myClaims[0].ownerName,
                        claims,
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

                <button
                  type="button"
                  onClick={() => setExpandedJuz(isExpanded ? null : juz)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#113821]/20 bg-[#FAF9F5] px-2.5 py-2 text-xs font-semibold text-[#113821] hover:bg-[#113821]/10"
                >
                  <Layers className="h-3.5 w-3.5" />
                  {pagesPerSegment === 1
                    ? "Sayfalar"
                    : pagesPerSegment === 20
                    ? "Detay"
                    : `${pagesPerSegment}'er Sayfa`}
                  {isExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {/* Açılır Sayfa Detayı (Her Cüz Kendi İçinde 1–20. Sayfa!) */}
              {isExpanded && (
                <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto border-t border-[#113821]/10 pt-3 pr-1">
                  {segments.map((seg) => {
                    const claim = juzClaims.find(
                      (c) => c.segment === seg.segment
                    );
                    return (
                      <div
                        key={seg.segment}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#113821]/10 bg-[#FAF9F5] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-bold text-[#113821]">
                            {juz}. Cüz • {seg.label}
                          </span>
                          <div className="text-[11px] text-[#14261C]/65">
                            {claim ? claim.ownerName : "Boş"}
                          </div>
                        </div>

                        {!claim ? (
                          <button
                            type="button"
                            disabled={!nameInput.trim() && !activeName}
                            onClick={async () => {
                              const u = ensureUserName();
                              if (!u) return;
                              await claimSingleSegment(
                                roomConfig.id,
                                juz,
                                seg.segment,
                                u
                              );
                            }}
                            className="rounded-lg bg-[#113821] px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-45"
                          >
                            Al
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                toggleSegmentRead(roomConfig.id, claim)
                              }
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                                claim.isRead
                                  ? "bg-[#1B7A3E] text-white"
                                  : "border border-[#1B7A3E]/40 bg-white text-[#1B7A3E]"
                              }`}
                            >
                              {claim.isRead ? "Okundu" : "Okudum"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                releaseSegment(roomConfig.id, claim.id)
                              }
                              aria-label="Bırak"
                              className="rounded-lg p-1 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import React, {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Info,
  Lock,
  MessageCircle,
  Plus,
  Share2,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { buildWhatsAppRemainingSummary } from "@/lib/evradCatalog";
import {
  PendingEvradClaimInput,
  deleteEvradClaim,
  getOrCreateEvradDeviceId,
  getSavedEvradParticipantName,
  incrementEvradClaimReadCount,
  isEvradClaimOwnedByDevice,
  normalizeEvradRoomId,
  saveEvradParticipantName,
  submitEvradClaimsBatch,
  subscribeEvradClaims,
  subscribeEvradRoom,
  toggleEvradPartCompleted,
} from "@/lib/evradStore";
import { EvradClaim, EvradRoomConfig, EvradRoomItem } from "@/types/evrad";

interface CartPartSelection {
  kind: "part";
  itemId: string;
  itemTitle: string;
  partId: string;
  partLabel: string;
}

interface CartPoolSelection {
  kind: "pool";
  itemId: string;
  itemTitle: string;
  unitLabel: string;
  count: number;
}

type CartSelection = CartPartSelection | CartPoolSelection;

function subscribeNoop() {
  return () => {};
}

export function BuyukCevsenRoomView({ roomCode }: { roomCode: string }) {
  const normalizedRoomId = useMemo(
    () => normalizeEvradRoomId(roomCode),
    [roomCode]
  );

  const myDeviceId = useSyncExternalStore(
    subscribeNoop,
    () => getOrCreateEvradDeviceId(),
    () => "server"
  );

  const [room, setRoom] = useState<EvradRoomConfig | null>(null);
  const [roomLoaded, setRoomLoaded] = useState(false);
  const [claims, setClaims] = useState<EvradClaim[]>([]);

  // Akordeon açık/kapalı durumu
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [openInfoIds, setOpenInfoIds] = useState<Record<string, boolean>>({});

  // Alt sepet seçimleri
  const [cart, setCart] = useState<CartSelection[]>([]);

  // Onay ve vazgeçme modalları
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [editingParticipantName, setEditingParticipantName] = useState(false);
  const [participantName, setParticipantName] = useState(() =>
    typeof window !== "undefined" ? getSavedEvradParticipantName() : ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [claimToDelete, setClaimToDelete] = useState<EvradClaim | null>(null);

  // Kopyalama geri bildirimi
  const [copiedType, setCopiedType] = useState<"link" | "wa" | null>(null);

  useEffect(() => {
    const unsubRoom = subscribeEvradRoom(normalizedRoomId, (cfg) => {
      setRoom(cfg);
      setRoomLoaded(true);
    });
    const unsubClaims = subscribeEvradClaims(normalizedRoomId, (rows) => {
      setClaims(rows);
    });
    return () => {
      unsubRoom();
      unsubClaims();
    };
  }, [normalizedRoomId]);

  const shareUrl = `https://hatim.pikselai.com/evrad/${normalizedRoomId}`;

  const copyText = async (text: string, type: "link" | "wa") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2200);
    } catch {
      // ignore
    }
  };

  // Genel ilerleme hesaplama
  const progressStats = useMemo(() => {
    if (!room) return { takenPercent: 0, completedPercent: 0, totalUnits: 0 };
    let totalWeight = 0;
    let takenWeight = 0;
    let completedWeight = 0;

    for (const item of room.items) {
      const itemClaims = claims.filter((c) => c.itemId === item.id);
      if (item.kind === "parts" && item.parts) {
        const count = item.parts.length;
        totalWeight += count;
        const takenPartIds = new Set(
          itemClaims.map((c) => c.partId).filter(Boolean) as string[]
        );
        takenWeight += Math.min(count, takenPartIds.size);
        const completedPartIds = new Set(
          itemClaims
            .filter((c) => c.isCompleted)
            .map((c) => c.partId)
            .filter(Boolean) as string[]
        );
        completedWeight += Math.min(count, completedPartIds.size);
      } else if (item.kind === "pool") {
        const target = Math.max(1, item.targetCount ?? 1);
        totalWeight += 1;
        const claimed = Math.min(
          target,
          itemClaims.reduce((s, c) => s + c.count, 0)
        );
        const read = Math.min(
          target,
          itemClaims.reduce((s, c) => s + c.readCount, 0)
        );
        takenWeight += claimed / target;
        completedWeight += read / target;
      }
    }

    if (totalWeight === 0) {
      return { takenPercent: 0, completedPercent: 0, totalUnits: 0 };
    }
    return {
      takenPercent: Math.round((takenWeight / totalWeight) * 100),
      completedPercent: Math.round((completedWeight / totalWeight) * 100),
      totalUnits: room.items.length,
    };
  }, [room, claims]);

  const togglePartSelection = (
    item: EvradRoomItem,
    partId: string,
    partLabel: string
  ) => {
    setCart((prev) => {
      const exists = prev.some(
        (c) =>
          c.kind === "part" && c.itemId === item.id && c.partId === partId
      );
      if (exists) {
        return prev.filter(
          (c) =>
            !(c.kind === "part" && c.itemId === item.id && c.partId === partId)
        );
      }
      return [
        ...prev,
        {
          kind: "part",
          itemId: item.id,
          itemTitle: item.shortTitle,
          partId,
          partLabel,
        },
      ];
    });
  };

  const addPoolToCart = (
    item: EvradRoomItem,
    amount: number,
    remaining: number
  ) => {
    if (remaining <= 0 || amount <= 0) return;
    setCart((prev) => {
      const existing = prev.find(
        (c) => c.kind === "pool" && c.itemId === item.id
      ) as CartPoolSelection | undefined;
      const currentInCart = existing ? existing.count : 0;
      const nextCount = Math.min(remaining, currentInCart + amount);
      if (nextCount <= 0) return prev;
      if (existing) {
        return prev.map((c) =>
          c.kind === "pool" && c.itemId === item.id
            ? { ...c, count: nextCount }
            : c
        );
      }
      return [
        ...prev,
        {
          kind: "pool",
          itemId: item.id,
          itemTitle: item.shortTitle,
          unitLabel: item.unitLabel || "adet",
          count: nextCount,
        },
      ];
    });
  };

  const removePoolFromCart = (itemId: string) => {
    setCart((prev) =>
      prev.filter((c) => !(c.kind === "pool" && c.itemId === itemId))
    );
  };

  const cartSummaryText = useMemo(() => {
    return cart
      .map((c) =>
        c.kind === "part"
          ? `${c.itemTitle} (${c.partLabel})`
          : `${c.count.toLocaleString("tr-TR")} ${c.itemTitle}`
      )
      .join(", ");
  }, [cart]);

  const handleConfirmCart = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = participantName.trim();
    if (!cleanName || cart.length === 0) return;

    setIsSubmitting(true);
    try {
      saveEvradParticipantName(cleanName);
      const inputs: PendingEvradClaimInput[] = cart.map((c) =>
        c.kind === "part"
          ? {
              itemId: c.itemId,
              partId: c.partId,
              partLabel: c.partLabel,
              count: 1,
            }
          : {
              itemId: c.itemId,
              count: c.count,
            }
      );

      await submitEvradClaimsBatch(
        normalizedRoomId,
        inputs,
        cleanName,
        myDeviceId
      );
      setCart([]);
      setShowConfirmModal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeleteClaim = async () => {
    if (!claimToDelete) return;
    await deleteEvradClaim(normalizedRoomId, claimToDelete, myDeviceId);
    setClaimToDelete(null);
  };

  if (!roomLoaded) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-4 border-[#113821]/25 border-t-[#113821] rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-[#113821]">
            Evrâd odası yükleniyor...
          </p>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-[#E5E0D5] p-6 text-center space-y-4 shadow-sm">
          <h1 className="text-xl font-bold text-[#113821]">Oda Bulunamadı</h1>
          <p className="text-sm text-[#14261C]/75">
            <span className="font-semibold">{normalizedRoomId}</span> kodlu
            Evrâd odası henüz oluşturulmamış veya silinmiş olabilir.
          </p>
          <Link
            href="/evrad"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-[#113821] text-white font-semibold"
          >
            Yeni Evrâd Odası Kur
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#14261C] pb-32">
      {/* Üst Bar */}
      <header className="border-b border-[#E5E0D5] bg-white/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <Link
            href="/evrad"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#113821] hover:bg-[#EAF7EE] px-2.5 py-1.5 rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            Programlar
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(shareUrl, "link")}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-lg bg-[#EAF7EE] text-[#113821] border border-[#1B7A3E]/25 hover:bg-[#D5EFE0]"
            >
              {copiedType === "link" ? (
                <>
                  <Check className="w-4 h-4 text-[#1B7A3E]" />
                  Kopyalandı
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  Linki Kopyala
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-5 space-y-5">
        {/* Oda Özet & İlerleme Kartı */}
        <section className="rounded-2xl bg-gradient-to-br from-[#113821] to-[#1B4D2E] text-white p-5 sm:p-6 shadow-md space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {room.roomName}
              </h1>
              {room.intention && (
                <p className="mt-1.5 text-sm sm:text-base text-[#F3E5AB] font-medium">
                  Niyet: {room.intention}
                </p>
              )}
              {room.creatorName && (
                <p className="mt-1 text-xs text-white/75">
                  Oda Sorumlusu: {room.creatorName}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                copyText(buildWhatsAppRemainingSummary(room, claims), "wa")
              }
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20"
            >
              {copiedType === "wa" ? (
                <>
                  <Check className="w-4 h-4" />
                  Kalan Özeti Kopyalandı
                </>
              ) : (
                <>
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Kalan Özeti
                </>
              )}
            </button>
          </div>

          {/* İlerleme Çubuğu */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs sm:text-sm font-semibold">
              <span>Paylaşılan: %{progressStats.takenPercent}</span>
              <span>Okunan: %{progressStats.completedPercent}</span>
            </div>
            <div className="h-3 rounded-full bg-white/20 overflow-hidden relative">
              <div
                className="h-full bg-[#C5A059] transition-all duration-300"
                style={{ width: `${progressStats.takenPercent}%` }}
              />
              <div
                className="h-full bg-[#4ADE80] absolute inset-y-0 left-0 transition-all duration-300"
                style={{ width: `${progressStats.completedPercent}%` }}
              />
            </div>
          </div>

          {/* Paylaşım Adresi */}
          <div className="flex items-center justify-between gap-2 rounded-xl bg-black/20 px-3 py-2 text-xs">
            <span className="truncate font-mono text-white/90">{shareUrl}</span>
            <button
              type="button"
              onClick={() => copyText(shareUrl, "link")}
              className="shrink-0 inline-flex items-center gap-1 font-semibold text-[#F3E5AB] hover:underline"
            >
              <Copy className="w-3.5 h-3.5" />
              Kopyala
            </button>
          </div>
        </section>

        {/* Akordeon Kartlar */}
        <section className="space-y-4">
          {room.items.map((item) => {
            const isCollapsed = Boolean(collapsedIds[item.id]);
            const isInfoOpen = Boolean(openInfoIds[item.id]);
            const itemClaims = claims.filter((c) => c.itemId === item.id);

            if (item.kind === "parts" && item.parts) {
              const totalParts = item.parts.length;
              const takenCount = item.parts.filter((p) =>
                itemClaims.some((c) => c.partId === p.id)
              ).length;
              const completedCount = item.parts.filter((p) =>
                itemClaims.some((c) => c.partId === p.id && c.isCompleted)
              ).length;

              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white border border-[#E5E0D5] shadow-sm overflow-hidden"
                >
                  {/* Akordeon Başlığı */}
                  <div className="p-4 sm:p-5 flex items-center justify-between gap-3 bg-white">
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedIds((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }))
                      }
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-bold text-[#113821]">
                          {item.title}
                        </h2>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EAF7EE] text-[#113821]">
                          {takenCount}/{totalParts} alındı • {completedCount}{" "}
                          okundu
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-xs text-[#14261C]/70 mt-1">
                          {item.description}
                        </p>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {(item.usulNote || item.editionVarianceNote) && (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenInfoIds((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="p-2 rounded-lg text-[#113821]/70 hover:bg-[#FAF9F5]"
                          aria-label="Usul bilgisi"
                        >
                          <Info className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedIds((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        className="p-2 rounded-lg text-[#113821] hover:bg-[#FAF9F5]"
                        aria-label="Aç/Kapat"
                      >
                        {isCollapsed ? (
                          <ChevronDown className="w-5 h-5" />
                        ) : (
                          <ChevronUp className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isInfoOpen && (item.usulNote || item.editionVarianceNote) && (
                    <div className="mx-4 mb-3 rounded-xl bg-[#FAF9F5] border border-[#C5A059]/40 p-3 text-xs text-[#14261C]/85">
                      {item.usulNote || item.editionVarianceNote}
                    </div>
                  )}

                  {!isCollapsed && (
                    <div className="px-4 sm:px-5 pb-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {item.parts.map((part) => {
                        const existingClaim = itemClaims.find(
                          (c) => c.partId === part.id
                        );
                        const isMine = existingClaim
                          ? isEvradClaimOwnedByDevice(existingClaim, myDeviceId)
                          : false;
                        const inCart = cart.some(
                          (c) =>
                            c.kind === "part" &&
                            c.itemId === item.id &&
                            c.partId === part.id
                        );

                        if (!existingClaim) {
                          return (
                            <button
                              key={part.id}
                              type="button"
                              onClick={() =>
                                togglePartSelection(item, part.id, part.label)
                              }
                              className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border-2 text-left transition-all ${
                                inCart
                                  ? "border-[#113821] bg-[#EAF7EE]"
                                  : "border-[#E5E0D5] bg-[#FAF9F5] hover:border-[#1B7A3E]"
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-sm text-[#14261C]">
                                  {part.label}
                                </div>
                                {part.estimatedMinutes && (
                                  <div className="text-xs text-[#14261C]/65 mt-0.5">
                                    ~{part.estimatedMinutes} dk
                                  </div>
                                )}
                              </div>
                              <span
                                className={`shrink-0 text-xs font-bold px-2.5 py-1 rounded-lg ${
                                  inCart
                                    ? "bg-[#113821] text-white"
                                    : "bg-white text-[#113821] border border-[#D5CFC2]"
                                }`}
                              >
                                {inCart ? "Seçildi ✓" : "Al"}
                              </span>
                            </button>
                          );
                        }

                        return (
                          <div
                            key={part.id}
                            className={`flex items-center justify-between gap-2 p-3.5 rounded-xl border ${
                              existingClaim.isCompleted
                                ? "border-[#1B7A3E]/40 bg-[#EAF7EE]"
                                : "border-[#D5CFC2] bg-white"
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-[#14261C]">
                                {part.label}
                              </div>
                              <div className="text-xs font-semibold text-[#113821]/80 mt-0.5 flex items-center gap-1.5">
                                {!isMine && (
                                  <Lock className="w-3 h-3 text-[#14261C]/45" />
                                )}
                                <span>{existingClaim.ownerName}</span>
                                {existingClaim.isCompleted && (
                                  <span className="text-[#1B7A3E]">
                                    • Okundu
                                  </span>
                                )}
                              </div>
                            </div>

                            {isMine && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void toggleEvradPartCompleted(
                                      normalizedRoomId,
                                      existingClaim,
                                      myDeviceId
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg border ${
                                    existingClaim.isCompleted
                                      ? "bg-[#1B7A3E] text-white border-[#1B7A3E]"
                                      : "bg-white text-[#113821] border-[#113821] hover:bg-[#EAF7EE]"
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  {existingClaim.isCompleted
                                    ? "Okundu"
                                    : "Okudum"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setClaimToDelete(existingClaim)
                                  }
                                  className="p-1.5 rounded-lg text-red-700 hover:bg-red-50"
                                  aria-label="Okumadan vazgeç"
                                >
                                  <Trash2 className="w-4 h-4" />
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
            }

            // Adetli (Havuz) Kalem
            const target = item.targetCount ?? 0;
            const claimedTotal = itemClaims.reduce((s, c) => s + c.count, 0);
            const readTotal = itemClaims.reduce((s, c) => s + c.readCount, 0);
            const remaining = Math.max(0, target - claimedTotal);
            const inCartPool = cart.find(
              (c) => c.kind === "pool" && c.itemId === item.id
            ) as CartPoolSelection | undefined;
            const remainingAfterCart = Math.max(
              0,
              remaining - (inCartPool?.count ?? 0)
            );
            const smallestPreset = Math.min(
              ...(item.quickClaimPresets && item.quickClaimPresets.length > 0
                ? item.quickClaimPresets
                : [1])
            );

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-[#E5E0D5] shadow-sm overflow-hidden"
              >
                <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedIds((prev) => ({
                        ...prev,
                        [item.id]: !prev[item.id],
                      }))
                    }
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-[#113821]">
                        {item.title}
                      </h2>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EAF7EE] text-[#113821]">
                        Kalan: {remaining.toLocaleString("tr-TR")}{" "}
                        {item.unitLabel || "adet"}
                      </span>
                    </div>
                    <div className="text-xs text-[#14261C]/70 mt-1">
                      Hedef: {target.toLocaleString("tr-TR")} • Alınan:{" "}
                      {claimedTotal.toLocaleString("tr-TR")} • Okunan:{" "}
                      {readTotal.toLocaleString("tr-TR")}
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.usulNote && (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenInfoIds((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        className="p-2 rounded-lg text-[#113821]/70 hover:bg-[#FAF9F5]"
                        aria-label="Usul bilgisi"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedIds((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }))
                      }
                      className="p-2 rounded-lg text-[#113821] hover:bg-[#FAF9F5]"
                      aria-label="Aç/Kapat"
                    >
                      {isCollapsed ? (
                        <ChevronDown className="w-5 h-5" />
                      ) : (
                        <ChevronUp className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                {isInfoOpen && item.usulNote && (
                  <div className="mx-4 mb-3 rounded-xl bg-[#FAF9F5] border border-[#C5A059]/40 p-3 text-xs text-[#14261C]/85">
                    {item.usulNote}
                  </div>
                )}

                {!isCollapsed && (
                  <div className="px-4 sm:px-5 pb-5 space-y-4">
                    {/* Hızlı Pay Çipleri */}
                    {remaining > 0 ? (
                      <div className="rounded-xl bg-[#FAF9F5] border border-[#E5E0D5] p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#113821]">
                            Pay Almak İçin Dokunun:
                          </span>
                          {inCartPool && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B7A3E] bg-[#EAF7EE] px-2.5 py-1 rounded-lg">
                              Sepette:{" "}
                              {inCartPool.count.toLocaleString("tr-TR")}{" "}
                              {item.unitLabel || "adet"}
                              <button
                                type="button"
                                onClick={() => removePoolFromCart(item.id)}
                                className="text-red-700 hover:underline ml-1"
                              >
                                Çıkar
                              </button>
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {(item.quickClaimPresets || [1]).map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              disabled={remainingAfterCart <= 0}
                              onClick={() =>
                                addPoolToCart(item, preset, remaining)
                              }
                              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white border-2 border-[#D5CFC2] hover:border-[#113821] disabled:opacity-40 text-sm font-bold text-[#113821]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              {preset.toLocaleString("tr-TR")}
                            </button>
                          ))}

                          {remainingAfterCart > 0 &&
                            (remainingAfterCart < smallestPreset ||
                              remainingAfterCart <= 50) && (
                              <button
                                type="button"
                                onClick={() =>
                                  addPoolToCart(
                                    item,
                                    remainingAfterCart,
                                    remaining
                                  )
                                }
                                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#113821] text-white text-sm font-bold shadow-sm"
                              >
                                Kalan {remainingAfterCart.toLocaleString("tr-TR")}
                                &apos;i Al
                              </button>
                            )}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-[#EAF7EE] border border-[#1B7A3E]/30 px-4 py-2.5 text-xs font-bold text-[#1B7A3E]">
                        Hedeflenen tüm adetler paylaşıldı.
                      </div>
                    )}

                    {/* Alımlar Listesi */}
                    {itemClaims.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-bold text-[#14261C]/70">
                          Katılımcı Payları
                        </div>
                        {itemClaims.map((claim) => {
                          const isMine = isEvradClaimOwnedByDevice(
                            claim,
                            myDeviceId
                          );
                          const remRead = Math.max(
                            0,
                            claim.count - claim.readCount
                          );

                          return (
                            <div
                              key={claim.id}
                              className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border ${
                                claim.isCompleted
                                  ? "bg-[#EAF7EE] border-[#1B7A3E]/35"
                                  : "bg-white border-[#E5E0D5]"
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-sm text-[#14261C] flex items-center gap-1.5">
                                  {!isMine && (
                                    <Lock className="w-3 h-3 text-[#14261C]/45" />
                                  )}
                                  <span>{claim.ownerName}</span>
                                  <span className="text-[#113821]">
                                    • {claim.count.toLocaleString("tr-TR")}{" "}
                                    {item.unitLabel || "adet"}
                                  </span>
                                </div>
                                <div className="text-xs text-[#14261C]/70 mt-0.5">
                                  Okunan:{" "}
                                  {claim.readCount.toLocaleString("tr-TR")} /{" "}
                                  {claim.count.toLocaleString("tr-TR")}
                                </div>
                              </div>

                              {isMine && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {remRead > 0 && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void incrementEvradClaimReadCount(
                                            normalizedRoomId,
                                            claim,
                                            Math.min(10, remRead),
                                            myDeviceId
                                          )
                                        }
                                        className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-[#FAF9F5] border border-[#D5CFC2] hover:border-[#113821] text-[#113821]"
                                      >
                                        +{Math.min(10, remRead)} Okudum
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void incrementEvradClaimReadCount(
                                            normalizedRoomId,
                                            claim,
                                            remRead,
                                            myDeviceId
                                          )
                                        }
                                        className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-[#113821] text-white"
                                      >
                                        Tamamladım
                                      </button>
                                    </>
                                  )}
                                  {claim.isCompleted && (
                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1B7A3E] px-2 py-1">
                                      <CheckCircle2 className="w-4 h-4" />
                                      Tamamlandı
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setClaimToDelete(claim)}
                                    className="p-1.5 rounded-lg text-red-700 hover:bg-red-50"
                                    aria-label="Vazgeç"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      </main>

      {/* Sabit Alt Sepet Onay Bandı */}
      {cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-[#113821] bg-white shadow-2xl">
          <div className="max-w-4xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-xl bg-[#EAF7EE] text-[#113821] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#113821]">
                  Aldıklarım ({cart.length} kalem)
                </div>
                <div className="text-sm font-semibold text-[#14261C] truncate">
                  {cartSummaryText}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCart([])}
                className="px-3 py-2.5 rounded-xl border border-[#D5CFC2] text-xs sm:text-sm font-semibold text-[#14261C] hover:bg-[#FAF9F5]"
              >
                Temizle
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingParticipantName(false);
                  setShowConfirmModal(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#113821] hover:bg-[#1B5E20] text-white text-xs sm:text-sm font-bold shadow-sm"
              >
                İsmini Yaz ve Onayla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Alım Onay Modalı */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmCart}
            className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#113821]">
                Okuma Payını Onayla
              </h3>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="p-1.5 rounded-lg hover:bg-[#FAF9F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-[#FAF9F5] border border-[#E5E0D5] p-3.5 text-sm space-y-1 max-h-44 overflow-y-auto">
              {cart.map((c, idx) => (
                <div key={idx} className="font-semibold text-[#14261C]">
                  •{" "}
                  {c.kind === "part"
                    ? `${c.itemTitle} — ${c.partLabel}`
                    : `${c.count.toLocaleString("tr-TR")} ${c.unitLabel} ${c.itemTitle}`}
                </div>
              ))}
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#14261C] mb-1.5">
                Adınız / Soyadınız
              </label>
              {Boolean(participantName.trim()) && !editingParticipantName ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D5CFC2] bg-[#FAF9F5] px-3.5 py-2.5 text-sm">
                  <span className="font-semibold text-[#113821]">
                    Katılımcı: {participantName}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingParticipantName(true)}
                    className="text-xs font-bold text-[#1B7A3E] hover:underline"
                  >
                    Değiştir
                  </button>
                </div>
              ) : (
                <input
                  type="text"
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  placeholder="Örn: Ayşe Hanım"
                  className="w-full rounded-xl border border-[#D5CFC2] bg-[#FAF9F5] px-3.5 py-2.5 text-base focus:outline-none focus:border-[#113821]"
                  required
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2.5 rounded-xl border border-[#D5CFC2] text-sm font-semibold"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !participantName.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#113821] text-white text-sm font-bold disabled:opacity-50"
              >
                {isSubmitting ? "Kaydediliyor..." : "Onayla ve Al"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Vazgeçme Uyarı Modalı */}
      {claimToDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-3 text-amber-700">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-bold text-[#14261C]">
                Bu okumadan vazgeçiyor musunuz?
              </h3>
            </div>
            <p className="text-sm text-[#14261C]/80">
              Aldığınız{" "}
              <span className="font-bold">
                {claimToDelete.partLabel ||
                  `${claimToDelete.count.toLocaleString("tr-TR")} adet`}
              </span>{" "}
              payı bıraktığınızda diğer katılımcılar tarafından alınabilir hale
              gelecektir.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setClaimToDelete(null)}
                className="px-4 py-2.5 rounded-xl border border-[#D5CFC2] text-sm font-semibold"
              >
                Hayır, Kalsın
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteClaim()}
                className="px-4 py-2.5 rounded-xl bg-red-700 text-white text-sm font-bold"
              >
                Evet, Vazgeç
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

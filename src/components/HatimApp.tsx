"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Check,
  Copy,
  Grid3X3,
  Home,
  LayoutGrid,
  MessageCircle,
  PlusCircle,
  Settings,
  Share2,
  UserCheck,
  X,
} from "lucide-react";
import { subscribeSegments, subscribeZikir } from "@/lib/flexibleStore";
import {
  RecentRoom,
  hydrateRecentRoomsFromCloud,
  isRoomOwner,
  loadRecentRooms,
  loadSessionIdentity,
  markRoomOwner,
  migrateLegacyRoomsToFourDigit,
  normalizeRoomId,
  removeRecentRoom,
  requestPersistentStorage,
  restoreOwnerRooms,
  restoreRecentRooms,
  saveRecentRoom,
  saveSessionIdentity,
  toFourDigitCode,
  toggleArchiveRoom,
} from "@/lib/persistence";
import {
  buildRoomInviteUrl,
  bulkReplaceParticipants,
  deleteParticipant,
  deleteRoomCompletely,
  fetchKnownRoomsFromCloud,
  incrementParticipantKudos,
  loadRoomConfig,
  markDaysAsDeferred,
  markMultipleDaysRead,
  saveRoomConfig,
  subscribeParticipants,
  subscribeRoomConfig,
  toggleParticipantDay,
  upsertParticipant,
} from "@/lib/store";
import {
  JuzSegmentClaim,
  Participant,
  RoomConfig,
  ZikirEntry,
} from "@/types/hatim";
import { AdminPanelTab } from "./AdminPanelTab";
import { CuzBoardTab } from "./CuzBoardTab";
import { DashboardTab } from "./DashboardTab";
import { FlexibleHatimView } from "./FlexibleHatimView";
import { GroupMatrixTab } from "./GroupMatrixTab";
import { MushafMarkIcon } from "./HatimIcons";
import { LandingView } from "./LandingView";
import { OnboardingDialog } from "./OnboardingDialog";
import { PersonalCalendarTab } from "./PersonalCalendarTab";
import { PwaInstallPrompt } from "./PwaInstallPrompt";
import { ZikirHatimView } from "./ZikirHatimView";

type TabId = "personal" | "board" | "dashboard" | "matrix" | "admin";

interface HatimAppProps {
  initialRoomCode?: string;
}

export function HatimApp({ initialRoomCode }: HatimAppProps = {}) {
  const [roomId, setRoomId] = useState<string | null>(null);
  const [roomConfig, setRoomConfig] = useState<RoomConfig>(() =>
    loadRoomConfig("genel")
  );
  const [recentRooms, setRecentRooms] = useState<RecentRoom[]>([]);
  const [cloudRooms, setCloudRooms] = useState<RoomConfig[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [segmentClaims, setSegmentClaims] = useState<JuzSegmentClaim[]>([]);
  const [zikirEntries, setZikirEntries] = useState<ZikirEntry[]>([]);
  const [flexibleUserName, setFlexibleUserName] = useState<string>("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const roomModeRef = useRef<string>("donerli");
  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);
  useEffect(() => {
    roomModeRef.current = roomConfig.mode ?? "donerli";
  }, [roomConfig.mode]);
  const [activeTab, setActiveTab] = useState<TabId>("personal");
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingTab, setOnboardingTab] = useState<"join" | "createRoom">(
    "join"
  );
  const [editingParticipant, setEditingParticipant] =
    useState<Participant | null>(null);
  const [ready, setReady] = useState(false);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  useEffect(() => {
    void requestPersistentStorage();

    async function initSession() {
      await restoreOwnerRooms();
      await restoreRecentRooms();
      migrateLegacyRoomsToFourDigit();
      const restored = loadRecentRooms();
      setRecentRooms(restored);
      const params =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search)
          : null;
      const rawUrlRoom = initialRoomCode || params?.get("oda");
      const urlTitle = params?.get("ad") ?? undefined;
      const urlDate = params?.get("tarih") ?? undefined;
      const urlKisi = params?.get("k") || params?.get("kisi");

      const saved = await loadSessionIdentity();

      if (rawUrlRoom) {
        const targetRoom = toFourDigitCode(rawUrlRoom);
        const cfg = loadRoomConfig(targetRoom, urlTitle, urlDate);
        const merged: RoomConfig = {
          ...cfg,
          title: urlTitle || cfg.title,
          startDate:
            urlDate && /^\d{4}-\d{2}-\d{2}$/.test(urlDate)
              ? urlDate
              : cfg.startDate,
        };
        // Yalnızca URL'de açıkça başlık/tarih varsa kaydet; aksi halde Firestore'daki gerçek oda adını ezme
        if (urlTitle || urlDate) {
          await saveRoomConfig(merged);
        }
        setRoomConfig(merged);
        setRoomId(targetRoom);

        const matchedUser =
          urlKisi ||
          (saved?.roomId === targetRoom ? saved.participantId : null);
        if (matchedUser) {
          setActiveId(matchedUser);
          await saveSessionIdentity(targetRoom, matchedUser);
        }
      }
      setSessionLoaded(true);
    }

    void initSession();
  }, [initialRoomCode]);

  useEffect(() => {
    if (!sessionLoaded || recentRooms.length === 0) return;
    let cancelled = false;
    void fetchKnownRoomsFromCloud(recentRooms.map((r) => r.id)).then(
      (rooms) => {
        if (!cancelled && rooms.length > 0) {
          setCloudRooms(rooms);
          const hydrated = hydrateRecentRoomsFromCloud(rooms);
          if (hydrated.length > 0) {
            setRecentRooms(hydrated);
          }
        }
      }
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionLoaded, recentRooms.length]);

  const mergedRecentRooms = useMemo(() => {
    const map = new Map<string, RecentRoom>();
    recentRooms.forEach((r) => map.set(r.id, r));
    cloudRooms.forEach((c) => {
      const existing = map.get(c.id);
      if (!existing) return; // Yalnızca kullanıcının bildiği odaları güncelle
      map.set(c.id, {
        id: c.id,
        title: c.title || existing.title || "Hatim Odası",
        startDate: c.startDate || existing.startDate || "",
        lastVisitedAt: existing.lastVisitedAt || c.createdAt,
        mode: c.mode ?? existing.mode,
        ownerName: c.ownerName || existing.ownerName,
        targetCount: c.targetCount ?? existing.targetCount,
        unitLabel: c.unitLabel || existing.unitLabel,
        isOwner: existing.isOwner || isRoomOwner(c.id),
        archived: existing.archived ?? false,
      });
    });
    return Array.from(map.values()).sort((a, b) =>
      (b.lastVisitedAt || "").localeCompare(a.lastVisitedAt || "")
    );
  }, [recentRooms, cloudRooms]);

  useEffect(() => {
    if (!sessionLoaded || !roomId) return;

    const unsubRoom = subscribeRoomConfig(roomId, (cfg) => {
      setRoomConfig(cfg);
      saveRecentRoom({
        id: cfg.id,
        title: cfg.title,
        startDate: cfg.startDate,
        lastVisitedAt: new Date().toISOString(),
        mode: cfg.mode,
        ownerName: cfg.ownerName,
        targetCount: cfg.targetCount,
        unitLabel: cfg.unitLabel,
        isOwner: isRoomOwner(cfg.id),
      });
      setRecentRooms(loadRecentRooms());
    });

    const unsub = subscribeParticipants((list) => {
      setParticipants(list);
      setReady(true);

      if (!activeIdRef.current && roomModeRef.current === "donerli") {
        setOnboardingTab("join");
        setOnboardingOpen(true);
      }
    }, roomId);

    const unsubSeg = subscribeSegments(roomId, setSegmentClaims);
    const unsubZikir = subscribeZikir(roomId, setZikirEntries);

    return () => {
      unsubRoom();
      unsub();
      unsubSeg();
      unsubZikir();
    };
  }, [roomId, sessionLoaded]);

  const activeParticipant = useMemo(() => {
    if (!participants.length) return null;
    return (
      participants.find((p) => p.id === activeId) ?? participants[0] ?? null
    );
  }, [participants, activeId]);

  function handleSelectParticipant(id: string) {
    if (!roomId) return;
    setActiveId(id);
    void saveSessionIdentity(roomId, id);
  }

  async function handleCreateRoomAndStart(
    room: RoomConfig,
    founder: Participant
  ) {
    markRoomOwner(room.id);
    await saveRoomConfig(room);
    await upsertParticipant(founder, room.id);
    await saveSessionIdentity(room.id, founder.id);
    saveRecentRoom({
      id: room.id,
      title: room.title,
      startDate: room.startDate,
      lastVisitedAt: new Date().toISOString(),
      mode: room.mode,
      ownerName: room.ownerName,
      targetCount: room.targetCount,
      unitLabel: room.unitLabel,
      isOwner: true,
    });
    setRecentRooms(loadRecentRooms());
    setRoomConfig(room);
    setRoomId(room.id);
    setActiveId(founder.id);
    setFlexibleUserName(founder.name);
    setActiveTab("personal");
    setOnboardingOpen(false);
    if (typeof window !== "undefined") {
      const invite = buildRoomInviteUrl(room);
      window.history.replaceState(null, "", invite);
    }
  }

  async function handleJoinRoomByInput(
    targetRoomId: string,
    title?: string,
    startDate?: string
  ) {
    const clean = toFourDigitCode(normalizeRoomId(targetRoomId));
    const cfg = loadRoomConfig(clean, title, startDate);
    if (title || startDate) {
      await saveRoomConfig(cfg);
    }
    setRoomConfig(cfg);
    setReady(false);
    const saved = await loadSessionIdentity();
    const matched = saved?.roomId === clean ? saved.participantId : null;
    setActiveId(matched);
    setRoomId(clean);
    setActiveTab("personal");
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", buildRoomInviteUrl(cfg));
    }
  }

  async function handleCreateRoom(room: RoomConfig) {
    markRoomOwner(room.id);
    await saveRoomConfig(room);
    saveRecentRoom({
      id: room.id,
      title: room.title,
      startDate: room.startDate,
      lastVisitedAt: new Date().toISOString(),
      mode: room.mode,
      ownerName: room.ownerName,
      targetCount: room.targetCount,
      unitLabel: room.unitLabel,
      isOwner: true,
    });
    setRecentRooms(loadRecentRooms());
    setRoomId(room.id);
    setRoomConfig(room);
    setActiveId(null);
    setReady(false);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", buildRoomInviteUrl(room));
    }
  }

  function handleGoHome() {
    setRoomId(null);
    setOnboardingOpen(false);
    setRecentRooms(loadRecentRooms());
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/");
    }
  }

  async function handleCopyRoomInvite() {
    if (typeof window === "undefined") return;
    const url = buildRoomInviteUrl(roomConfig);
    await navigator.clipboard.writeText(url);
    setInviteCopied(true);
    setTimeout(() => setInviteCopied(false), 2500);
  }

  async function handleCopyRoomCode() {
    if (typeof window === "undefined") return;
    await navigator.clipboard.writeText(roomConfig.id);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2500);
  }

  const roomMode = roomConfig.mode ?? "donerli";

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] =
    roomMode === "donerli"
      ? [
          {
            id: "personal",
            label: "Kişisel Takvimim",
            icon: <BookOpen className="h-4 w-4" />,
          },
          {
            id: "board",
            label: "30 Cüz Panosu",
            icon: <LayoutGrid className="h-4 w-4" />,
          },
          {
            id: "dashboard",
            label: "Genel Bakış",
            icon: <BarChart3 className="h-4 w-4" />,
          },
          {
            id: "matrix",
            label: "Grup Matrisi",
            icon: <Grid3X3 className="h-4 w-4" />,
          },
          {
            id: "admin",
            label: "Yönetici & Bildirim",
            icon: <Settings className="h-4 w-4" />,
          },
        ]
      : [
          {
            id: "personal",
            label:
              roomMode === "esnek" ? "Cüz & Sayfa Dağıtımı" : "Sure & Zikir",
            icon: <BookOpen className="h-4 w-4" />,
          },
          {
            id: "admin",
            label: "Yönetici & Ayarlar",
            icon: <Settings className="h-4 w-4" />,
          },
        ];

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F5] text-[#14261C]">
      {/* Üst Başlık */}
      <header className="no-print border-b border-[#C5A059]/35 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#113821] text-[#D4AF37]">
                <MushafMarkIcon className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-[#113821] sm:text-xl">
                  Hatim Okuma Takvimi
                </h1>
                {roomId && (
                  <p className="mt-0.5 text-xs font-semibold text-[#14261C]/70">
                    {roomConfig.title}
                  </p>
                )}
              </div>
            </div>
          </div>

          {roomId && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleGoHome}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#113821]/20 bg-white px-3 py-2 text-xs font-semibold text-[#113821] transition hover:bg-[#113821]/5"
              >
                <Home className="h-3.5 w-3.5 text-[#113821]" />
                Ana Sayfa
              </button>

              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#113821]/20 bg-white px-3 py-2 text-xs font-semibold text-[#113821] transition hover:bg-[#113821]/5"
              >
                <Share2 className="h-3.5 w-3.5 text-[#C5A059]" />
                Odayı Paylaş
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingParticipant(null);
                  setOnboardingTab("createRoom");
                  setOnboardingOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#113821]/20 bg-white px-3 py-2 text-xs font-semibold text-[#113821] transition hover:bg-[#113821]/5"
              >
                <PlusCircle className="h-3.5 w-3.5 text-[#1B7A3E]" />
                Yeni Oda
              </button>

              {activeParticipant && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingParticipant(null);
                    setOnboardingTab("join");
                    setOnboardingOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#C5A059]/60 bg-[#FAF9F5] px-3.5 py-2 text-xs font-semibold text-[#113821] transition hover:bg-[#C5A059]/15"
                >
                  <UserCheck className="h-4 w-4 text-[#1B7A3E]" />
                  <span>{activeParticipant.name}</span>
                  <span className="rounded-md bg-[#113821]/10 px-1.5 py-0.5 text-[10px]">
                    Değiştir / Katıl
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sekme Çubuğu (Yalnızca oda içindeyken) */}
        {roomId && (
          <div className="mx-auto max-w-6xl px-4">
            <div
              role="tablist"
              aria-label="Hatim Takip Sekmeleri"
              className="flex gap-1 overflow-x-auto"
            >
              {tabs.map((t) => {
                const selected = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    id={`tab-${t.id}`}
                    aria-selected={selected}
                    onClick={() => setActiveTab(t.id)}
                    className={`flex shrink-0 items-center gap-2 px-4 py-3 text-xs font-bold transition sm:text-sm ${
                      selected
                        ? "text-[#113821]"
                        : "text-[#14261C]/60 hover:text-[#113821]"
                    }`}
                  >
                    {t.icon}
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Ana İçerik */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6">
        <PwaInstallPrompt
          participantId={activeParticipant?.id ?? null}
          participantName={activeParticipant?.name ?? null}
          inRoom={Boolean(roomId)}
        />

        {!sessionLoaded ? (
          <div className="rounded-2xl border border-[#113821]/10 bg-white p-10 text-center text-sm text-[#14261C]/65">
            Yükleniyor...
          </div>
        ) : !roomId ? (
          <LandingView
            recentRooms={mergedRecentRooms}
            onCreateRoomAndStart={handleCreateRoomAndStart}
            onJoinRoomByInput={handleJoinRoomByInput}
            onToggleArchiveRoom={(id, archived) => {
              const updated = toggleArchiveRoom(id, archived);
              setRecentRooms(updated);
            }}
          />
        ) : !ready ? (
          <div className="rounded-2xl border border-[#113821]/10 bg-white p-10 text-center text-sm text-[#14261C]/65">
            Oda yükleniyor...
          </div>
        ) : (
          <>
            {activeTab === "personal" && roomMode === "esnek" && (
              <FlexibleHatimView
                roomConfig={roomConfig}
                claims={segmentClaims}
                currentUserName={
                  flexibleUserName || activeParticipant?.name || ""
                }
                onChangeUserName={setFlexibleUserName}
              />
            )}

            {activeTab === "personal" && roomMode === "zikir" && (
              <ZikirHatimView
                roomConfig={roomConfig}
                entries={zikirEntries}
                currentUserName={
                  flexibleUserName || activeParticipant?.name || ""
                }
                onChangeUserName={setFlexibleUserName}
              />
            )}

            {activeTab === "personal" &&
              roomMode === "donerli" &&
              activeParticipant && (
                <div role="tabpanel" aria-labelledby="tab-personal">
                  <PersonalCalendarTab
                    participant={activeParticipant}
                    roomId={roomId}
                    roomStartDate={roomConfig.startDate}
                    onToggleDay={async (dayNumber, forceStatus) => {
                      await toggleParticipantDay(
                        activeParticipant,
                        dayNumber,
                        forceStatus,
                        roomId
                      );
                    }}
                    onMarkDeferred={async (dayNumber) => {
                      await markDaysAsDeferred(
                        activeParticipant,
                        [dayNumber],
                        roomId
                      );
                    }}
                    onMarkAllRead={async (dayNumbers) => {
                      await markMultipleDaysRead(
                        activeParticipant,
                        dayNumbers,
                        roomId
                      );
                    }}
                    onResetAll={async () => {
                      await upsertParticipant(
                        {
                          ...activeParticipant,
                          readDays: [],
                          deferredDays: [],
                        },
                        roomId
                      );
                    }}
                    onEditProfile={() => {
                      setEditingParticipant(activeParticipant);
                      setOnboardingOpen(true);
                    }}
                  />
                </div>
              )}

            {activeTab === "board" && roomMode === "donerli" && (
              <div role="tabpanel" aria-labelledby="tab-board">
                <CuzBoardTab
                  roomConfig={roomConfig}
                  participants={participants}
                  activeParticipantId={activeParticipant?.id ?? null}
                  onToggleParticipantDay={async (p, dayNumber) => {
                    await toggleParticipantDay(p, dayNumber, undefined, roomId);
                  }}
                  onSendKudos={async (p, kind) => {
                    await incrementParticipantKudos(p, kind, roomId);
                  }}
                  onClaimEmptyJuz={() => {
                    setEditingParticipant(null);
                    setOnboardingTab("join");
                    setOnboardingOpen(true);
                  }}
                />
              </div>
            )}

            {activeTab === "dashboard" && (
              <div role="tabpanel" aria-labelledby="tab-dashboard">
                <DashboardTab
                  participants={participants}
                  roomStartDate={roomConfig.startDate}
                  activeParticipantId={activeParticipant?.id ?? null}
                  onSelectParticipant={(id) => {
                    handleSelectParticipant(id);
                    setActiveTab("personal");
                  }}
                />
              </div>
            )}

            {activeTab === "matrix" && (
              <div role="tabpanel" aria-labelledby="tab-matrix">
                <GroupMatrixTab
                  participants={participants}
                  roomStartDate={roomConfig.startDate}
                  onToggleParticipantDay={async (p, dayNumber) => {
                    await toggleParticipantDay(p, dayNumber, undefined, roomId);
                  }}
                />
              </div>
            )}

            {activeTab === "admin" && (
              <div role="tabpanel" aria-labelledby="tab-admin">
                <AdminPanelTab
                  roomConfig={roomConfig}
                  isOwner={isRoomOwner(roomId)}
                  participants={participants}
                  onUpdateRoomConfig={async (nextCfg, syncAllDate) => {
                    await saveRoomConfig(nextCfg);
                    setRoomConfig(nextCfg);
                    if (syncAllDate) {
                      await bulkReplaceParticipants(
                        participants.map((p) => ({
                          ...p,
                          startDate: nextCfg.startDate,
                        })),
                        roomId
                      );
                    }
                    if (typeof window !== "undefined") {
                      window.history.replaceState(
                        null,
                        "",
                        buildRoomInviteUrl(nextCfg)
                      );
                    }
                  }}
                  onDeleteRoom={async () => {
                    await deleteRoomCompletely(roomId);
                    removeRecentRoom(roomId);
                    handleGoHome();
                  }}
                  onUpsert={(p) => upsertParticipant(p, roomId)}
                  onDelete={(id) => deleteParticipant(id, roomId)}
                  onBulkReplace={(list) => bulkReplaceParticipants(list, roomId)}
                  onEditParticipant={(p) => {
                    setEditingParticipant(p);
                    setOnboardingOpen(true);
                  }}
                />
              </div>
            )}
          </>
        )}
      </main>

      <footer className="no-print border-t border-[#C5A059]/30 bg-white/70 pb-20 pt-5 text-center text-xs text-[#14261C]/70 sm:pb-5">
        {roomId ? (
          <>
            <strong className="text-[#113821]">{roomConfig.title}</strong> —{" "}
          </>
        ) : null}
        Allah okumalarınızı kabul etsin, hatim yolculuğunuz mübarek ve bereketli
        olsun. Amin.
      </footer>

      {/* Oda İçi Yüzen Paylaşım Çubuğu */}
      {roomId && (
        <div className="no-print fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#C5A059]/60 bg-white/95 p-1.5 shadow-xl backdrop-blur">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#113821] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1B5E20]"
          >
            <Share2 className="h-3.5 w-3.5 text-[#D4AF37]" />
            Paylaş
          </button>
          <button
            type="button"
            onClick={handleCopyRoomInvite}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#113821]/20 bg-[#FAF9F5] px-4 py-2 text-xs font-bold text-[#113821] transition hover:bg-[#EAF7EE]"
          >
            {inviteCopied ? (
              <Check className="h-3.5 w-3.5 text-[#1B7A3E]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#113821]" />
            )}
            {inviteCopied ? "Kopyalandı" : "Linki Kopyala"}
          </button>
        </div>
      )}

      {roomId && shareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#113821]/45 p-4 backdrop-blur-xs"
          onClick={() => setShareOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#C5A059]/50 bg-[#FAF9F5] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#113821]/10 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#113821]">
                  {roomConfig.title} — Davet Et
                </h2>
                <p className="text-xs text-[#14261C]/65">
                  Kısa linki veya 4 haneli oda kodunu grubunuzla paylaşın.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="Kapat"
                className="rounded-lg p-1.5 text-[#14261C]/60 hover:bg-[#113821]/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-[#113821]/15 bg-white p-3.5">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#14261C]/60">
                    4 Haneli Oda Kodu
                  </div>
                  <div className="mt-0.5 font-mono text-2xl font-extrabold tracking-widest text-[#113821]">
                    {roomConfig.id}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyRoomCode}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#113821]/20 px-3 py-2 text-xs font-semibold text-[#113821] hover:bg-[#113821]/5"
                >
                  {codeCopied ? (
                    <Check className="h-3.5 w-3.5 text-[#1B7A3E]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {codeCopied ? "Kopyalandı" : "Kodu Kopyala"}
                </button>
              </div>

              <div className="rounded-xl border border-[#113821]/15 bg-white p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#14261C]/60">
                  Kısa Oda Linki
                </div>
                <div className="mt-1 break-all font-mono text-xs text-[#113821]">
                  {buildRoomInviteUrl(roomConfig)}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyRoomInvite}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#113821] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1B5E20]"
                  >
                    {inviteCopied ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {inviteCopied ? "Link Kopyalandı" : "Linki Kopyala"}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `${roomConfig.title} hatim odasına katılmak için tıklayın:\n${buildRoomInviteUrl(
                        roomConfig
                      )}\n\n4 Haneli Oda Kodu: ${roomConfig.id}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1B7A3E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#156231]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {roomId && (
        <OnboardingDialog
          open={onboardingOpen}
          initialTab={onboardingTab}
          roomConfig={roomConfig}
          participants={participants}
          activeParticipantId={activeParticipant?.id ?? null}
          editingParticipant={editingParticipant}
          onClose={() => {
            setOnboardingOpen(false);
            setEditingParticipant(null);
          }}
          onCreateRoom={handleCreateRoom}
          onSelectExisting={handleSelectParticipant}
          onCreateOrUpdate={async (p) => {
            await upsertParticipant(p, roomId);
            handleSelectParticipant(p.id);
          }}
        />
      )}
    </div>
  );
}

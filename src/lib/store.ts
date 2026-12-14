import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase";
import {
  bulkReplaceSegments,
  bulkReplaceZikirEntries,
} from "@/lib/flexibleStore";
import {
  generateRoomCode,
  idbGet,
  idbSet,
  normalizeRoomId,
} from "@/lib/persistence";
import { HatimRoomBackup, Participant, RoomConfig } from "@/types/hatim";

function roomMetaKey(roomId: string): string {
  return `hatim_room_meta_${normalizeRoomId(roomId)}_v1`;
}

export function loadRoomConfig(
  roomId: string,
  fallbackTitle?: string,
  fallbackStartDate?: string
): RoomConfig {
  const safeRoom = normalizeRoomId(roomId);
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(roomMetaKey(safeRoom));
      if (raw) {
        const parsed = JSON.parse(raw) as RoomConfig;
        if (parsed?.id && parsed?.startDate) return parsed;
      }
    } catch {
      // ignore
    }
  }

  const todayFallback = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  return {
    id: safeRoom,
    title: fallbackTitle || "Hatim Odası",
    startDate:
      fallbackStartDate && /^\d{4}-\d{2}-\d{2}$/.test(fallbackStartDate)
        ? fallbackStartDate
        : todayFallback,
    adminPin: undefined,
    createdAt: new Date().toISOString(),
  };
}

function stripUndefined<T extends object>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined)
  ) as T;
}

export async function saveRoomConfig(room: RoomConfig): Promise<void> {
  const safeRoom = normalizeRoomId(room.id);
  const clean: RoomConfig = stripUndefined({ ...room, id: safeRoom });
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(roomMetaKey(safeRoom), JSON.stringify(clean));
    } catch {
      // ignore
    }
  }
  void idbSet(roomMetaKey(safeRoom), clean);

  const db = getFirebaseDb();
  if (db) {
    await setDoc(doc(db, "hatim_rooms", safeRoom), clean, { merge: true });
  }
}

export function subscribeRoomConfig(
  roomId: string,
  onUpdate: (room: RoomConfig) => void,
  fallbackTitle?: string,
  fallbackStartDate?: string,
  onLoaded?: () => void
): () => void {
  const safeRoom = normalizeRoomId(roomId);
  const hasCachedMeta =
    typeof window !== "undefined" &&
    Boolean(window.localStorage.getItem(roomMetaKey(safeRoom)));
  const initial = loadRoomConfig(safeRoom, fallbackTitle, fallbackStartDate);

  const db = getFirebaseDb();
  if (!db) {
    onUpdate(initial);
    onLoaded?.();
    return () => {};
  }

  if (hasCachedMeta) {
    onUpdate(initial);
  }

  let notifiedLoaded = false;
  const markLoaded = () => {
    if (!notifiedLoaded) {
      notifiedLoaded = true;
      onLoaded?.();
    }
  };

  return onSnapshot(
    doc(db, "hatim_rooms", safeRoom),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as RoomConfig;
        if (typeof window !== "undefined") {
          try {
            window.localStorage.setItem(
              roomMetaKey(safeRoom),
              JSON.stringify(data)
            );
          } catch {
            // ignore
          }
        }
        onUpdate(data);
      } else if (!hasCachedMeta) {
        onUpdate(initial);
      }
      markLoaded();
    },
    () => {
      if (!hasCachedMeta) {
        onUpdate(initial);
      }
      markLoaded();
    }
  );
}

/**
 * Yalnızca kullanıcının bildiği (açtığı veya linkle katıldığı) odaların güncel bilgisini Firestore'dan çeker.
 * Başka kullanıcıların özel odalarını asla listelemez.
 */
export async function fetchKnownRoomsFromCloud(
  roomIds: string[]
): Promise<RoomConfig[]> {
  const db = getFirebaseDb();
  if (!db || roomIds.length === 0) return [];

  const unique = Array.from(new Set(roomIds.map((id) => normalizeRoomId(id))));
  const results = await Promise.all(
    unique.map(async (id) => {
      try {
        const snap = await getDoc(doc(db, "hatim_rooms", id));
        return snap.exists() ? (snap.data() as RoomConfig) : null;
      } catch {
        return null;
      }
    })
  );
  return results.filter((r): r is RoomConfig => r !== null);
}

export const CANONICAL_APP_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://hatim.pikselai.com"
).replace(/\/+$/, "");

export function buildRoomPath(roomId: string): string {
  return `/o/${encodeURIComponent(roomId)}`;
}

export function buildRoomInviteUrl(room: RoomConfig | string): string {
  const id = typeof room === "string" ? room : room.id;
  return `${CANONICAL_APP_URL}${buildRoomPath(id)}`;
}

const ACTIVE_USER_KEY = "hatim_takip_active_user_v1";
const COLLECTION_NAME = "hatim_participants";

type Listener = (participants: Participant[]) => void;

const roomListeners = new Map<string, Set<Listener>>();

function roomStorageKey(roomId: string): string {
  return `hatim_takip_room_${normalizeRoomId(roomId)}_v2`;
}

function emitLocal(roomId: string, data: Participant[]) {
  roomListeners.get(normalizeRoomId(roomId))?.forEach((cb) => cb(data));
}

export function loadLocalParticipants(roomId = "genel"): Participant[] {
  const safeRoom = normalizeRoomId(roomId);
  if (typeof window === "undefined") {
    return [];
  }
  const key = roomStorageKey(safeRoom);
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Participant[];
      if (Array.isArray(parsed)) return parsed;
    }
    return [];
  } catch {
    return [];
  }
}

export function saveLocalParticipants(list: Participant[], roomId = "genel"): void {
  const safeRoom = normalizeRoomId(roomId);
  if (typeof window === "undefined") return;
  const key = roomStorageKey(safeRoom);
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore quota
  }
  void idbSet(key, list);
  emitLocal(safeRoom, list);
}

export function getActiveParticipantId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACTIVE_USER_KEY);
}

export function setActiveParticipantId(id: string | null): void {
  if (typeof window === "undefined") return;
  if (id) {
    window.localStorage.setItem(ACTIVE_USER_KEY, id);
  } else {
    window.localStorage.removeItem(ACTIVE_USER_KEY);
  }
}

export function getStorageMode(): "cloud" | "local" {
  return isFirebaseConfigured() ? "cloud" : "local";
}

function getRoomCollection(
  db: NonNullable<ReturnType<typeof getFirebaseDb>>,
  roomId: string
) {
  const safeRoom = normalizeRoomId(roomId);
  if (safeRoom === "genel") {
    return collection(db, COLLECTION_NAME);
  }
  return collection(db, "hatim_rooms", safeRoom, "participants");
}

/**
 * Katılımcı listesini oda bazlı canlı dinler.
 * Firebase Firestore yapılandırılmışsa gerçek zamanlı snapshot; değilse LocalStorage + IndexedDB + storage eventi.
 */
export function subscribeParticipants(
  onUpdate: Listener,
  roomId = "genel"
): () => void {
  const safeRoom = normalizeRoomId(roomId);
  const db = getFirebaseDb();

  if (db) {
    const colRef = getRoomCollection(db, safeRoom);
    const q = query(colRef, orderBy("createdAt", "asc"));
    let autoSynced = false;

    const cached = loadLocalParticipants(safeRoom);
    if (cached.length > 0) {
      onUpdate(cached);
    }

    const unsub = onSnapshot(
      q,
      async (snapshot) => {
        if (snapshot.empty && !autoSynced) {
          autoSynced = true;
          const localList = loadLocalParticipants(safeRoom);
          if (localList.length > 0) {
            const batch = writeBatch(db);
            localList.forEach((p) => {
              batch.set(doc(colRef, p.id), p, { merge: true });
            });
            await batch.commit();
            return;
          }
        }
        const rows = snapshot.docs.map((d) => d.data() as Participant);
        saveLocalParticipants(rows, safeRoom);
        onUpdate(rows);
      },
      (err) => {
        console.error("[Firestore] Dinleme hatası, lokal önbelleğe düşülüyor:", err);
        onUpdate(loadLocalParticipants(safeRoom));
      }
    );

    return unsub;
  }

  let set = roomListeners.get(safeRoom);
  if (!set) {
    set = new Set();
    roomListeners.set(safeRoom, set);
  }
  set.add(onUpdate);
  const initial = loadLocalParticipants(safeRoom);
  onUpdate(initial);

  if (initial.length === 0) {
    void idbGet<Participant[]>(roomStorageKey(safeRoom)).then((idbList) => {
      if (idbList && idbList.length > 0) {
        saveLocalParticipants(idbList, safeRoom);
      }
    });
  }

  const targetKey = roomStorageKey(safeRoom);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === targetKey) {
      onUpdate(loadLocalParticipants(safeRoom));
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    set?.delete(onUpdate);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export async function upsertParticipant(
  participant: Participant,
  roomId = "genel"
): Promise<void> {
  const safeRoom = normalizeRoomId(roomId);
  const now = new Date().toISOString();
  const clean: Participant = stripUndefined({
    ...participant,
    readDays: Array.from(new Set(participant.readDays)).sort((a, b) => a - b),
    deferredDays: Array.from(new Set(participant.deferredDays ?? [])).sort(
      (a, b) => a - b
    ),
    updatedAt: now,
    createdAt: participant.createdAt || now,
  });

  const list = loadLocalParticipants(safeRoom);
  const idx = list.findIndex((p) => p.id === clean.id);
  const next =
    idx >= 0
      ? list.map((p) => (p.id === clean.id ? clean : p))
      : [...list, clean];
  saveLocalParticipants(next, safeRoom);

  const db = getFirebaseDb();
  if (db) {
    await setDoc(doc(getRoomCollection(db, safeRoom), clean.id), clean, {
      merge: true,
    });
  }
}

export async function toggleParticipantDay(
  participant: Participant,
  dayNumber: number,
  forceStatus?: "read" | "pending",
  roomId = "genel"
): Promise<Participant> {
  const readSet = new Set(participant.readDays);
  const deferredSet = new Set(participant.deferredDays ?? []);

  const currentlyRead = readSet.has(dayNumber);
  const shouldBeRead =
    forceStatus !== undefined ? forceStatus === "read" : !currentlyRead;

  if (shouldBeRead) {
    readSet.add(dayNumber);
    deferredSet.delete(dayNumber);
  } else {
    readSet.delete(dayNumber);
  }

  const updated: Participant = {
    ...participant,
    readDays: Array.from(readSet).sort((a, b) => a - b),
    deferredDays: Array.from(deferredSet).sort((a, b) => a - b),
    updatedAt: new Date().toISOString(),
  };

  await upsertParticipant(updated, roomId);
  return updated;
}

export async function markDaysAsDeferred(
  participant: Participant,
  dayNumbers: number[],
  roomId = "genel"
): Promise<void> {
  const deferredSet = new Set(participant.deferredDays ?? []);
  const readSet = new Set(participant.readDays);
  dayNumbers.forEach((d) => {
    if (!readSet.has(d)) deferredSet.add(d);
  });

  await upsertParticipant(
    {
      ...participant,
      deferredDays: Array.from(deferredSet).sort((a, b) => a - b),
    },
    roomId
  );
}

export async function markMultipleDaysRead(
  participant: Participant,
  dayNumbers: number[],
  roomId = "genel"
): Promise<void> {
  const readSet = new Set(participant.readDays);
  const deferredSet = new Set(participant.deferredDays ?? []);
  dayNumbers.forEach((d) => {
    readSet.add(d);
    deferredSet.delete(d);
  });

  await upsertParticipant(
    {
      ...participant,
      readDays: Array.from(readSet).sort((a, b) => a - b),
      deferredDays: Array.from(deferredSet).sort((a, b) => a - b),
    },
    roomId
  );
}

export async function deleteParticipant(
  id: string,
  roomId = "genel"
): Promise<void> {
  const safeRoom = normalizeRoomId(roomId);
  const db = getFirebaseDb();
  if (db) {
    await deleteDoc(doc(getRoomCollection(db, safeRoom), id));
    return;
  }

  const list = loadLocalParticipants(safeRoom).filter((p) => p.id !== id);
  saveLocalParticipants(list, safeRoom);
}

export async function bulkReplaceParticipants(
  participants: Participant[],
  roomId = "genel"
): Promise<void> {
  const safeRoom = normalizeRoomId(roomId);
  const db = getFirebaseDb();
  if (db) {
    const colRef = getRoomCollection(db, safeRoom);
    const existing = await getDocs(colRef);
    const batch = writeBatch(db);
    existing.docs.forEach((d) => batch.delete(d.ref));
    participants.forEach((p) => {
      batch.set(doc(colRef, p.id), p);
    });
    await batch.commit();
    return;
  }

  saveLocalParticipants(participants, safeRoom);
}

export async function deleteRoomCompletely(roomId: string): Promise<void> {
  const safeRoom = normalizeRoomId(roomId);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(roomStorageKey(safeRoom));
      window.localStorage.removeItem(roomMetaKey(safeRoom));
      window.localStorage.removeItem(`hatim_segments_${safeRoom}_v1`);
      window.localStorage.removeItem(`hatim_zikir_${safeRoom}_v1`);
    } catch {
      // ignore
    }
  }

  const db = getFirebaseDb();
  if (db) {
    const subCols = ["participants", "segments", "zikir"] as const;
    for (const sub of subCols) {
      const snap = await getDocs(collection(db, "hatim_rooms", safeRoom, sub));
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    }
    await deleteDoc(doc(db, "hatim_rooms", safeRoom));
  }
}

export async function migrateLocalToCloud(roomId = "genel"): Promise<number> {
  const safeRoom = normalizeRoomId(roomId);
  const db = getFirebaseDb();
  if (!db) return 0;
  const colRef = getRoomCollection(db, safeRoom);
  const localList = loadLocalParticipants(safeRoom);
  const batch = writeBatch(db);
  localList.forEach((p) => {
    batch.set(doc(colRef, p.id), p, { merge: true });
  });
  await batch.commit();
  return localList.length;
}

export async function incrementParticipantKudos(
  participant: Participant,
  kind: "dua" | "tebrik" | "masallah",
  roomId = "genel"
): Promise<void> {
  const current = participant.kudos ?? { dua: 0, tebrik: 0, masallah: 0 };
  await upsertParticipant(
    {
      ...participant,
      kudos: {
        ...current,
        [kind]: (current[kind] || 0) + 1,
      },
    },
    roomId
  );
}

export async function importFullRoomBackup(
  backup: HatimRoomBackup
): Promise<RoomConfig> {
  const rawConfig = backup?.roomConfig;
  if (!rawConfig || typeof rawConfig !== "object") {
    throw new Error("Geçersiz yedek dosyası: oda yapılandırması eksik.");
  }

  const resolvedId = rawConfig.id?.trim()
    ? normalizeRoomId(rawConfig.id)
    : normalizeRoomId(generateRoomCode());

  const resolvedTitle =
    typeof rawConfig.title === "string" && rawConfig.title.trim()
      ? rawConfig.title.trim()
      : "Hatim Odası";

  const todayFallback = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const resolvedStartDate =
    typeof rawConfig.startDate === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(rawConfig.startDate)
      ? rawConfig.startDate
      : todayFallback;

  const cleanRoom: RoomConfig = stripUndefined({
    ...rawConfig,
    id: resolvedId,
    title: resolvedTitle,
    startDate: resolvedStartDate,
    createdAt: rawConfig.createdAt || new Date().toISOString(),
  });

  await saveRoomConfig(cleanRoom);
  await bulkReplaceParticipants(
    Array.isArray(backup.participants) ? backup.participants : [],
    cleanRoom.id
  );
  await bulkReplaceSegments(
    cleanRoom.id,
    Array.isArray(backup.segmentClaims) ? backup.segmentClaims : []
  );
  await bulkReplaceZikirEntries(
    cleanRoom.id,
    Array.isArray(backup.zikirEntries) ? backup.zikirEntries : []
  );

  return cleanRoom;
}

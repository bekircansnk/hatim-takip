import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import {
  EvradClaim,
  EvradRoomConfig,
  EvradRoomSummary,
} from "@/types/evrad";

const EVRAD_IDB_NAME = "hatim_evrad_idb_v1";
const EVRAD_IDB_STORE = "kv";
const EVRAD_DEVICE_KEY = "hatim_evrad_device_id_v1";
const EVRAD_NAME_KEY = "hatim_evrad_user_name_v1";
const EVRAD_ROOMS_INDEX_KEY = "hatim_evrad_my_rooms_v1";
const EVRAD_WRITE_TIMEOUT_MS = 12000;

function evradRoomDocId(roomId: string): string {
  return `evrad_${normalizeEvradRoomId(roomId)}`;
}

function getEvradRoomDocRef(
  db: NonNullable<ReturnType<typeof getFirebaseDb>>,
  roomId: string
) {
  return doc(db, "hatim_rooms", evradRoomDocId(roomId));
}

function getEvradClaimsColRef(
  db: NonNullable<ReturnType<typeof getFirebaseDb>>,
  roomId: string
) {
  return collection(db, "hatim_rooms", evradRoomDocId(roomId), "zikir");
}

function getEvradClaimDocRef(
  db: NonNullable<ReturnType<typeof getFirebaseDb>>,
  roomId: string,
  claimId: string
) {
  return doc(db, "hatim_rooms", evradRoomDocId(roomId), "zikir", claimId);
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  timeoutMsg: string
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(timeoutMsg));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function formatEvradErrorMessage(err: unknown): string {
  if (!err) return "Bilinmeyen bir hata oluştu. Lütfen tekrar deneyin.";
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code || "")
      : "";
  const message =
    err instanceof Error
      ? err.message
      : typeof err === "string"
        ? err
        : "";

  if (code === "permission-denied" || message.includes("permission-denied")) {
    return "Bulut veritabanı yazma izni reddedildi (permission-denied). Lütfen sayfayı yenileyip tekrar deneyin.";
  }
  if (code === "unavailable" || message.includes("offline")) {
    return "İnternet bağlantısı veya bulut sunucusu şu an erişilemiyor. Bağlantınızı kontrol edip tekrar deneyin.";
  }
  if (message.includes("ZAMAN_ASIMI")) {
    return "Sunucu 12 saniye içinde yanıt vermedi. İnternet bağlantınızı kontrol edip tekrar deneyin.";
  }
  if (code) {
    return `Oda işlemi tamamlanamadı (${code}). Tekrar deneyin.`;
  }
  return "Oda oluşturulurken bir sorun oluştu. Tekrar deneyin.";
}

function openEvradIdb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(EVRAD_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(EVRAD_IDB_STORE)) {
          db.createObjectStore(EVRAD_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openEvradIdb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(EVRAD_IDB_STORE, "readwrite");
      tx.objectStore(EVRAD_IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

async function idbDelete(key: string): Promise<void> {
  const db = await openEvradIdb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(EVRAD_IDB_STORE, "readwrite");
      tx.objectStore(EVRAD_IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

function setCookie(name: string, value: string, days = 365) {
  if (typeof document === "undefined") return;
  try {
    const expires = new Date(Date.now() + days * 86400 * 1000).toUTCString();
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
  } catch {
    // ignore
  }
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  try {
    const prefix = `${encodeURIComponent(name)}=`;
    const parts = document.cookie.split(";");
    for (const raw of parts) {
      const item = raw.trim();
      if (item.startsWith(prefix)) {
        return decodeURIComponent(item.slice(prefix.length));
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function normalizeEvradRoomId(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length === 4) return digits;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 24);
  return cleaned || "0001";
}

export function generateEvradRoomCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return String(num);
}

export function generateEvradAdminPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export async function generateUniqueEvradRoomCode(): Promise<string> {
  const db = getFirebaseDb();
  if (!db) return generateEvradRoomCode();

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateEvradRoomCode();
    try {
      const snap = await withTimeout(
        getDoc(getEvradRoomDocRef(db, candidate)),
        2500,
        "CHECK_TIMEOUT"
      );
      if (!snap.exists()) return candidate;
    } catch {
      return candidate;
    }
  }
  return generateEvradRoomCode();
}

export function getOrCreateEvradDeviceId(): string {
  if (typeof window === "undefined") return "server";
  try {
    const lsVal = window.localStorage.getItem(EVRAD_DEVICE_KEY);
    if (lsVal && lsVal.length >= 6) {
      setCookie(EVRAD_DEVICE_KEY, lsVal);
      return lsVal;
    }
    const ckVal = getCookie(EVRAD_DEVICE_KEY);
    if (ckVal && ckVal.length >= 6) {
      window.localStorage.setItem(EVRAD_DEVICE_KEY, ckVal);
      return ckVal;
    }
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `evd_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(EVRAD_DEVICE_KEY, generated);
    setCookie(EVRAD_DEVICE_KEY, generated);
    void idbSet(EVRAD_DEVICE_KEY, generated);
    return generated;
  } catch {
    return "fallback-device";
  }
}

export function getSavedEvradParticipantName(): string {
  if (typeof window === "undefined") return "";
  try {
    return (
      window.localStorage.getItem(EVRAD_NAME_KEY) ||
      getCookie(EVRAD_NAME_KEY) ||
      ""
    );
  } catch {
    return "";
  }
}

export function saveEvradParticipantName(name: string): void {
  const clean = name.trim();
  if (!clean || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EVRAD_NAME_KEY, clean);
    setCookie(EVRAD_NAME_KEY, clean);
    void idbSet(EVRAD_NAME_KEY, clean);
  } catch {
    // ignore
  }
}

/**
 * Cihaz bazlı kesin sahiplik kilidi:
 * Oda kurucusu/yöneticisi dâhil kimse başka cihazın aldığı parça veya zikri değiştiremez/silemez.
 */
export function isEvradClaimOwnedByDevice(
  claim: Pick<EvradClaim, "ownerDeviceId">,
  myDeviceId: string
): boolean {
  if (!claim.ownerDeviceId || !myDeviceId || myDeviceId === "server") {
    return false;
  }
  return claim.ownerDeviceId === myDeviceId;
}

type RoomListener = (room: EvradRoomConfig | null) => void;
type ClaimsListener = (claims: EvradClaim[]) => void;

const roomListeners = new Map<string, Set<RoomListener>>();
const claimsListeners = new Map<string, Set<ClaimsListener>>();

function roomKey(roomId: string) {
  return `hatim_evrad_room_${normalizeEvradRoomId(roomId)}_v1`;
}

function claimsKey(roomId: string) {
  return `hatim_evrad_claims_${normalizeEvradRoomId(roomId)}_v1`;
}

function loadLocalRoom(roomId: string): EvradRoomConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(roomKey(roomId));
    return raw ? (JSON.parse(raw) as EvradRoomConfig) : null;
  } catch {
    return null;
  }
}

function saveLocalRoom(room: EvradRoomConfig): void {
  const safe = normalizeEvradRoomId(room.roomId);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(roomKey(safe), JSON.stringify(room));
  } catch {
    // ignore
  }
  void idbSet(roomKey(safe), room);
  const myDeviceId = getOrCreateEvradDeviceId();
  rememberEvradRoom({
    roomId: safe,
    roomName: room.roomName,
    templateId: room.templateId,
    intention: room.intention,
    creatorName: room.creatorName,
    isOwner: room.creatorDeviceId === myDeviceId,
    itemCount: room.items.length,
    updatedAt: room.updatedAt,
  });
  roomListeners.get(safe)?.forEach((cb) => cb(room));
}

function clearLocalRoom(roomId: string): void {
  const safe = normalizeEvradRoomId(roomId);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(roomKey(safe));
    window.localStorage.removeItem(claimsKey(safe));
  } catch {
    // ignore
  }
  void idbDelete(roomKey(safe));
  void idbDelete(claimsKey(safe));
  removeEvradRoomFromMyList(safe);
}

function loadLocalClaims(roomId: string): EvradClaim[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(claimsKey(roomId));
    const parsed = raw ? (JSON.parse(raw) as EvradClaim[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalClaims(roomId: string, list: EvradClaim[]): void {
  const safe = normalizeEvradRoomId(roomId);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(claimsKey(safe), JSON.stringify(list));
  } catch {
    // ignore
  }
  void idbSet(claimsKey(safe), list);
  claimsListeners.get(safe)?.forEach((cb) => cb(list));
}

export function listMyEvradRooms(): EvradRoomSummary[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(EVRAD_ROOMS_INDEX_KEY);
    const parsed = raw ? (JSON.parse(raw) as EvradRoomSummary[]) : [];
    return Array.isArray(parsed)
      ? parsed.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      : [];
  } catch {
    return [];
  }
}

export function rememberEvradRoom(summary: EvradRoomSummary): void {
  if (typeof window === "undefined") return;
  try {
    const existing = listMyEvradRooms().filter(
      (r) => r.roomId !== summary.roomId
    );
    const next = [summary, ...existing].slice(0, 50);
    window.localStorage.setItem(EVRAD_ROOMS_INDEX_KEY, JSON.stringify(next));
    void idbSet(EVRAD_ROOMS_INDEX_KEY, next);
  } catch {
    // ignore
  }
}

export function removeEvradRoomFromMyList(roomId: string): void {
  if (typeof window === "undefined") return;
  const safe = normalizeEvradRoomId(roomId);
  try {
    const next = listMyEvradRooms().filter((r) => r.roomId !== safe);
    window.localStorage.setItem(EVRAD_ROOMS_INDEX_KEY, JSON.stringify(next));
    void idbSet(EVRAD_ROOMS_INDEX_KEY, next);
  } catch {
    // ignore
  }
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val !== null && typeof val === "object") {
    const copy: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        copy[k] = stripUndefinedDeep(v);
      }
    }
    return copy as T;
  }
  return val;
}

export async function createEvradRoom(
  config: EvradRoomConfig
): Promise<EvradRoomConfig> {
  const safeId = normalizeEvradRoomId(config.roomId);
  const clean = stripUndefinedDeep<EvradRoomConfig>({
    ...config,
    roomId: safeId,
    updatedAt: new Date().toISOString(),
  });

  const db = getFirebaseDb();
  if (db) {
    await withTimeout(
      setDoc(getEvradRoomDocRef(db, safeId), clean, { merge: true }),
      EVRAD_WRITE_TIMEOUT_MS,
      "ZAMAN_ASIMI"
    );
  }

  saveLocalRoom(clean);
  return clean;
}

export async function updateEvradRoomConfig(
  room: EvradRoomConfig
): Promise<EvradRoomConfig> {
  const safeId = normalizeEvradRoomId(room.roomId);
  const clean = stripUndefinedDeep<EvradRoomConfig>({
    ...room,
    roomId: safeId,
    updatedAt: new Date().toISOString(),
  });

  saveLocalRoom(clean);

  const db = getFirebaseDb();
  if (db) {
    await withTimeout(
      setDoc(getEvradRoomDocRef(db, safeId), clean, { merge: true }),
      EVRAD_WRITE_TIMEOUT_MS,
      "ZAMAN_ASIMI"
    );
  }

  return clean;
}

export async function deleteEvradRoomCompletely(
  roomId: string
): Promise<void> {
  const safeId = normalizeEvradRoomId(roomId);
  const db = getFirebaseDb();
  if (db) {
    const colSnap = await getDocs(getEvradClaimsColRef(db, safeId));
    if (!colSnap.empty) {
      const batch = writeBatch(db);
      colSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(getEvradRoomDocRef(db, safeId));
  }
  clearLocalRoom(safeId);
}

export function subscribeEvradRoom(
  roomId: string,
  onUpdate: RoomListener
): () => void {
  const safe = normalizeEvradRoomId(roomId);
  const db = getFirebaseDb();

  if (db) {
    const ref = getEvradRoomDocRef(db, safe);
    const cached = loadLocalRoom(safe);
    if (cached) {
      onUpdate(cached);
    }
    return onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as EvradRoomConfig;
          saveLocalRoom(data);
          onUpdate(data);
        } else {
          onUpdate(loadLocalRoom(safe));
        }
      },
      (err) => {
        console.error("[EvradStore] Oda dinleme hatası:", err);
        onUpdate(loadLocalRoom(safe));
      }
    );
  }

  let set = roomListeners.get(safe);
  if (!set) {
    set = new Set();
    roomListeners.set(safe, set);
  }
  set.add(onUpdate);
  onUpdate(loadLocalRoom(safe));

  const target = roomKey(safe);
  const onStorage = (e: StorageEvent) => {
    if (e.key === target) onUpdate(loadLocalRoom(safe));
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    set?.delete(onUpdate);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function subscribeEvradClaims(
  roomId: string,
  onUpdate: ClaimsListener
): () => void {
  const safe = normalizeEvradRoomId(roomId);
  const db = getFirebaseDb();

  if (db) {
    const colRef = getEvradClaimsColRef(db, safe);
    const cached = loadLocalClaims(safe);
    if (cached.length > 0) {
      onUpdate(cached);
    }
    return onSnapshot(
      colRef,
      (snap) => {
        const rows = snap.docs.map((d) => d.data() as EvradClaim);
        saveLocalClaims(safe, rows);
        onUpdate(rows);
      },
      (err) => {
        console.error("[EvradStore] Pay dinleme hatası:", err);
        onUpdate(loadLocalClaims(safe));
      }
    );
  }

  let set = claimsListeners.get(safe);
  if (!set) {
    set = new Set();
    claimsListeners.set(safe, set);
  }
  set.add(onUpdate);
  onUpdate(loadLocalClaims(safe));

  const target = claimsKey(safe);
  const onStorage = (e: StorageEvent) => {
    if (e.key === target) onUpdate(loadLocalClaims(safe));
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    set?.delete(onUpdate);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export interface PendingEvradClaimInput {
  itemId: string;
  partId?: string;
  partLabel?: string;
  count: number;
}

export async function submitEvradClaimsBatch(
  roomId: string,
  entries: PendingEvradClaimInput[],
  ownerName: string,
  ownerDeviceId: string
): Promise<void> {
  if (entries.length === 0) return;
  const safe = normalizeEvradRoomId(roomId);
  const now = new Date().toISOString();

  const claimsToWrite: EvradClaim[] = entries.map((entry, idx) => {
    const uniqueSuffix = `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
    const id = entry.partId
      ? `part_${entry.itemId}__${entry.partId}`
      : `pool_${entry.itemId}__${uniqueSuffix}`;
    return stripUndefinedDeep<EvradClaim>({
      id,
      itemId: entry.itemId,
      ...(entry.partId ? { partId: entry.partId } : {}),
      ...(entry.partLabel ? { partLabel: entry.partLabel } : {}),
      count: entry.count,
      readCount: 0,
      isCompleted: false,
      ownerName: ownerName.trim(),
      ownerDeviceId,
      createdAt: now,
      updatedAt: now,
    });
  });

  const db = getFirebaseDb();
  if (db) {
    const batch = writeBatch(db);
    claimsToWrite.forEach((claim) => {
      batch.set(getEvradClaimDocRef(db, safe, claim.id), claim);
    });
    await withTimeout(
      batch.commit(),
      EVRAD_WRITE_TIMEOUT_MS,
      "ZAMAN_ASIMI"
    );
    return;
  }

  const existing = loadLocalClaims(safe);
  const newIds = new Set(claimsToWrite.map((c) => c.id));
  const filtered = existing.filter((c) => !newIds.has(c.id));
  saveLocalClaims(safe, [...filtered, ...claimsToWrite]);
}

export async function toggleEvradPartCompleted(
  roomId: string,
  claim: EvradClaim,
  myDeviceId: string,
  bypassLock = false
): Promise<void> {
  if (!bypassLock && !isEvradClaimOwnedByDevice(claim, myDeviceId)) return;
  const safe = normalizeEvradRoomId(roomId);
  const nextCompleted = !claim.isCompleted;
  const now = new Date().toISOString();
  const updated: EvradClaim = {
    ...claim,
    isCompleted: nextCompleted,
    readCount: nextCompleted ? claim.count : 0,
    updatedAt: now,
  };

  const db = getFirebaseDb();
  if (db) {
    await setDoc(
      getEvradClaimDocRef(db, safe, claim.id),
      {
        isCompleted: updated.isCompleted,
        readCount: updated.readCount,
        updatedAt: now,
      },
      { merge: true }
    );
    return;
  }

  const next = loadLocalClaims(safe).map((c) =>
    c.id === claim.id ? updated : c
  );
  saveLocalClaims(safe, next);
}

export async function incrementEvradClaimReadCount(
  roomId: string,
  claim: EvradClaim,
  delta: number,
  myDeviceId: string,
  bypassLock = false
): Promise<void> {
  if (!bypassLock && !isEvradClaimOwnedByDevice(claim, myDeviceId)) return;
  const clampedNext = Math.max(0, Math.min(claim.count, claim.readCount + delta));
  const actualDelta = clampedNext - claim.readCount;
  if (actualDelta === 0) return;

  const safe = normalizeEvradRoomId(roomId);
  const now = new Date().toISOString();
  const nextCompleted = clampedNext >= claim.count;

  const db = getFirebaseDb();
  if (db) {
    await setDoc(
      getEvradClaimDocRef(db, safe, claim.id),
      {
        readCount: increment(actualDelta),
        isCompleted: nextCompleted,
        updatedAt: now,
      },
      { merge: true }
    );
    return;
  }

  const next = loadLocalClaims(safe).map((c) =>
    c.id === claim.id
      ? {
          ...c,
          readCount: clampedNext,
          isCompleted: nextCompleted,
          updatedAt: now,
        }
      : c
  );
  saveLocalClaims(safe, next);
}

export async function updateEvradClaimReadExact(
  roomId: string,
  claim: EvradClaim,
  nextReadCount: number,
  myDeviceId: string,
  bypassLock = false
): Promise<void> {
  if (!bypassLock && !isEvradClaimOwnedByDevice(claim, myDeviceId)) return;
  const clamped = Math.max(0, Math.min(claim.count, Math.round(nextReadCount)));
  const safe = normalizeEvradRoomId(roomId);
  const now = new Date().toISOString();
  const nextCompleted = clamped >= claim.count;

  const db = getFirebaseDb();
  if (db) {
    await setDoc(
      getEvradClaimDocRef(db, safe, claim.id),
      {
        readCount: clamped,
        isCompleted: nextCompleted,
        updatedAt: now,
      },
      { merge: true }
    );
    return;
  }

  const next = loadLocalClaims(safe).map((c) =>
    c.id === claim.id
      ? {
          ...c,
          readCount: clamped,
          isCompleted: nextCompleted,
          updatedAt: now,
        }
      : c
  );
  saveLocalClaims(safe, next);
}

export async function deleteEvradClaim(
  roomId: string,
  claim: EvradClaim,
  myDeviceId: string,
  bypassLock = false
): Promise<void> {
  if (!bypassLock && !isEvradClaimOwnedByDevice(claim, myDeviceId)) return;
  const safe = normalizeEvradRoomId(roomId);
  const db = getFirebaseDb();
  if (db) {
    await deleteDoc(getEvradClaimDocRef(db, safe, claim.id));
    return;
  }

  const next = loadLocalClaims(safe).filter((c) => c.id !== claim.id);
  saveLocalClaims(safe, next);
}

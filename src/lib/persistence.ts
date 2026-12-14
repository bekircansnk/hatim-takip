import { HatimMode, Participant, RoomConfig } from "@/types/hatim";

const IDB_NAME = "hatim_takip_idb_v1";
const IDB_STORE = "kv";
const USER_VAULT_CACHE = "hatim-user-vault-v1";
const SESSION_KEY = "hatim_session_identity_v1";
const COOKIE_KEY = "hatim_session_v1";

export interface SessionIdentity {
  roomId: string;
  participantId: string;
  updatedAt: string;
}

/**
 * Türkçe karakter ve büyük/küçük harf duyarsız isim eşleştirme için normalize eder.
 * Örn: "Ayşe", "ayşe", "AYŞE " -> "ayse"; "İbrahim" -> "ibrahim"
 */
export function normalizeTurkishName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("tr-TR")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c");
}

export function generateRoomCode(): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = new Uint8Array(4);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 4; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export function generateRandomPin(): string {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return String(1000 + (arr[0] % 9000));
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

/** Eski uzun slug'lı odalar için deterministik 4 haneli kod; mevcut 4 haneli kodlara (sayısal veya alfanümerik) dokunmaz */
export function toFourDigitCode(rawId: string): string {
  const clean = normalizeRoomId(rawId);
  if (/^[a-z0-9]{4}$/.test(clean)) return clean;
  let hash = 0;
  for (let i = 0; i < rawId.length; i++) {
    hash = (hash * 31 + rawId.charCodeAt(i)) % 9000;
  }
  return String(1000 + Math.abs(hash));
}

export function migrateLegacyRoomsToFourDigit(): void {
  if (typeof window === "undefined") return;
  try {
    const recents = loadRecentRooms();
    let changed = false;
    const migratedRecents: RecentRoom[] = [];
    const seen = new Set<string>();

    for (const r of recents) {
      const code = toFourDigitCode(r.id);
      if (code !== r.id) {
        changed = true;
        // Katılımcı ve oda metadata verisini yeni 4 haneli koda taşı
        const oldDataKey = `hatim_takip_room_${normalizeRoomId(r.id)}_v2`;
        const newDataKey = `hatim_takip_room_${code}_v2`;
        const oldData = window.localStorage.getItem(oldDataKey);
        if (oldData && !window.localStorage.getItem(newDataKey)) {
          window.localStorage.setItem(newDataKey, oldData);
        }
        const oldMetaKey = `hatim_room_meta_${normalizeRoomId(r.id)}_v1`;
        const newMetaKey = `hatim_room_meta_${code}_v1`;
        const oldMeta = window.localStorage.getItem(oldMetaKey);
        if (oldMeta && !window.localStorage.getItem(newMetaKey)) {
          try {
            const parsed = JSON.parse(oldMeta);
            window.localStorage.setItem(
              newMetaKey,
              JSON.stringify({ ...parsed, id: code })
            );
          } catch {
            // ignore
          }
        }
        if (isRoomOwner(r.id)) {
          markRoomOwner(code);
        }
      }
      if (!seen.has(code)) {
        seen.add(code);
        migratedRecents.push({ ...r, id: code });
      }
    }

    if (changed) {
      window.localStorage.setItem(
        RECENT_ROOMS_KEY,
        JSON.stringify(migratedRecents)
      );
    }
  } catch {
    // ignore
  }
}

export function normalizeRoomId(raw: string | null | undefined): string {
  const cleaned = (raw || "genel")
    .trim()
    .toLocaleLowerCase("tr-TR")
    .replace(/[^a-z0-9-_]+/gi, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "genel";
}

export function findParticipantByName(
  participants: Participant[],
  rawName: string
): Participant | undefined {
  const target = normalizeTurkishName(rawName);
  if (!target) return undefined;
  return participants.find((p) => normalizeTurkishName(p.name) === target);
}

/**
 * Tarayıcıdan kalıcı depolama (Storage Persistence) ister; Safari/Chrome temizliğinde silinmeyi önler.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) {
    return false;
  }
  try {
    const already = await navigator.storage.persisted?.();
    if (already) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export function setCookie(name: string, value: string, days = 365): void {
  if (typeof document === "undefined") return;
  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
    value
  )}; max-age=${maxAge}; path=/; SameSite=Lax`;
}

export function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split("; ");
  for (const part of parts) {
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length));
    }
  }
  return null;
}

function openIDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openIDB();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openIDB();
  if (!db) return null;
  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveSessionIdentity(
  roomId: string,
  participantId: string
): Promise<void> {
  const payload: SessionIdentity = {
    roomId: normalizeRoomId(roomId),
    participantId,
    updatedAt: new Date().toISOString(),
  };
  const serialized = JSON.stringify(payload);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SESSION_KEY, serialized);
    } catch {
      // ignore quota errors
    }
  }
  setCookie(COOKIE_KEY, serialized, 365);
  await idbSet(SESSION_KEY, payload);
}

const RECENT_ROOMS_KEY = "hatim_recent_rooms_v1";
const OWNER_ROOMS_KEY = "hatim_owner_rooms_v1";
const RECENT_IDS_COOKIE = "hatim_room_ids_v1";
const OWNER_IDS_COOKIE = "hatim_owner_ids_v1";

export interface RecentRoom {
  id: string;
  title: string;
  startDate: string;
  lastVisitedAt: string;
  mode?: HatimMode;
  ownerName?: string;
  targetCount?: number;
  unitLabel?: string;
  isOwner?: boolean;
  archived?: boolean;
}

async function vaultSet<T>(key: string, value: T): Promise<void> {
  if (typeof caches === "undefined") return;
  try {
    const cache = await caches.open(USER_VAULT_CACHE);
    const req = new Request(`https://hatim.vault/${encodeURIComponent(key)}`);
    await cache.put(
      req,
      new Response(JSON.stringify(value), {
        headers: { "Content-Type": "application/json" },
      })
    );
  } catch {
    // ignore CacheStorage errors (private browsing, etc.)
  }
}

async function vaultGet<T>(key: string): Promise<T | null> {
  if (typeof caches === "undefined") return null;
  try {
    const cache = await caches.open(USER_VAULT_CACHE);
    const req = new Request(`https://hatim.vault/${encodeURIComponent(key)}`);
    const res = await cache.match(req);
    if (!res) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function writeCompactIdsCookie(cookieName: string, ids: string[]): void {
  const unique = Array.from(
    new Set(ids.map((id) => normalizeRoomId(id)).filter(Boolean))
  );
  setCookie(cookieName, unique.join(","), 365);
}

function readCompactIdsCookie(cookieName: string): string[] {
  const raw = getCookie(cookieName);
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => normalizeRoomId(s))
    .filter(Boolean);
}

function persistRecentRoomsEverywhere(list: RecentRoom[]): void {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(list);
  try {
    window.localStorage.setItem(RECENT_ROOMS_KEY, serialized);
  } catch {
    // ignore
  }
  // 4 KB çerez sınırını aşmamak için tam liste yanında sıkıştırılmış ID çerezi de tutulur
  writeCompactIdsCookie(
    RECENT_IDS_COOKIE,
    list.map((r) => r.id)
  );
  if (serialized.length < 3600) {
    setCookie(RECENT_ROOMS_KEY, serialized, 365);
  }
  void idbSet(RECENT_ROOMS_KEY, list);
  void vaultSet(RECENT_ROOMS_KEY, list);
}

function mergeRecentRoomLists(lists: RecentRoom[][]): RecentRoom[] {
  const map = new Map<string, RecentRoom>();
  for (const list of lists) {
    for (const raw of list) {
      if (!raw?.id) continue;
      const safeId = normalizeRoomId(raw.id);
      const prev = map.get(safeId);
      if (!prev) {
        map.set(safeId, { ...raw, id: safeId });
        continue;
      }
      const prevTitle =
        prev.title && prev.title !== "Hatim Odası" ? prev.title : "";
      const nextTitle =
        raw.title && raw.title !== "Hatim Odası" ? raw.title : "";
      const newerVisit =
        (raw.lastVisitedAt || "") > (prev.lastVisitedAt || "")
          ? raw.lastVisitedAt
          : prev.lastVisitedAt;

      map.set(safeId, {
        id: safeId,
        title: nextTitle || prevTitle || raw.title || prev.title || "Hatim Odası",
        startDate: raw.startDate || prev.startDate || "",
        lastVisitedAt: newerVisit || new Date().toISOString(),
        mode: raw.mode ?? prev.mode,
        ownerName: raw.ownerName || prev.ownerName,
        targetCount: raw.targetCount ?? prev.targetCount,
        unitLabel: raw.unitLabel || prev.unitLabel,
        isOwner: Boolean(prev.isOwner || raw.isOwner),
        archived:
          raw.archived !== undefined ? raw.archived : prev.archived ?? false,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) =>
    (b.lastVisitedAt || "").localeCompare(a.lastVisitedAt || "")
  );
}

export function loadRecentRooms(): RecentRoom[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_ROOMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentRoom[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecentRoom(room: RecentRoom): void {
  if (typeof window === "undefined") return;
  const safeId = normalizeRoomId(room.id);
  const current = loadRecentRooms();
  const existing = current.find((r) => normalizeRoomId(r.id) === safeId);
  const merged: RecentRoom = {
    ...existing,
    ...room,
    id: safeId,
    title:
      room.title && room.title !== "Hatim Odası"
        ? room.title
        : existing?.title || room.title || "Hatim Odası",
    startDate: room.startDate || existing?.startDate || "",
    mode: room.mode ?? existing?.mode,
    ownerName: room.ownerName || existing?.ownerName,
    targetCount: room.targetCount ?? existing?.targetCount,
    unitLabel: room.unitLabel || existing?.unitLabel,
    archived: room.archived ?? existing?.archived ?? false,
    isOwner: Boolean(room.isOwner || existing?.isOwner),
  };
  const list = current.filter((r) => normalizeRoomId(r.id) !== safeId);
  const next = [merged, ...list];
  persistRecentRoomsEverywhere(next);
}

export function hydrateRecentRoomsFromCloud(
  cloudRooms: RoomConfig[]
): RecentRoom[] {
  if (typeof window === "undefined" || cloudRooms.length === 0) {
    return loadRecentRooms();
  }
  const current = loadRecentRooms();
  const cloudMap = new Map<string, RoomConfig>();
  cloudRooms.forEach((c) => cloudMap.set(normalizeRoomId(c.id), c));

  let changed = false;
  const next = current.map((r) => {
    const c = cloudMap.get(normalizeRoomId(r.id));
    if (!c) return r;
    const updated: RecentRoom = {
      ...r,
      title: c.title || r.title,
      startDate: c.startDate || r.startDate,
      mode: c.mode ?? r.mode,
      ownerName: c.ownerName || r.ownerName,
      targetCount: c.targetCount ?? r.targetCount,
      unitLabel: c.unitLabel || r.unitLabel,
      isOwner: Boolean(r.isOwner || isRoomOwner(c.id)),
    };
    if (
      updated.title !== r.title ||
      updated.startDate !== r.startDate ||
      updated.mode !== r.mode ||
      updated.ownerName !== r.ownerName ||
      updated.isOwner !== r.isOwner
    ) {
      changed = true;
    }
    return updated;
  });

  if (changed) {
    persistRecentRoomsEverywhere(next);
  }
  return next;
}

export function toggleArchiveRoom(roomId: string, archived: boolean): RecentRoom[] {
  if (typeof window === "undefined") return [];
  const safe = normalizeRoomId(roomId);
  const next = loadRecentRooms().map((r) =>
    normalizeRoomId(r.id) === safe ? { ...r, archived } : r
  );
  persistRecentRoomsEverywhere(next);
  return next;
}

export async function restoreRecentRooms(): Promise<RecentRoom[]> {
  const local = loadRecentRooms();

  let cookieRooms: RecentRoom[] = [];
  const fromCookie = getCookie(RECENT_ROOMS_KEY);
  if (fromCookie) {
    try {
      const parsed = JSON.parse(fromCookie) as RecentRoom[];
      if (Array.isArray(parsed)) cookieRooms = parsed;
    } catch {
      // ignore
    }
  }

  const compactIds = readCompactIdsCookie(RECENT_IDS_COOKIE);
  const compactRooms: RecentRoom[] = compactIds.map((id) => ({
    id,
    title: "Hatim Odası",
    startDate: "",
    lastVisitedAt: "",
    isOwner: isRoomOwner(id),
  }));

  const [fromIdb, fromVault] = await Promise.all([
    idbGet<RecentRoom[]>(RECENT_ROOMS_KEY),
    vaultGet<RecentRoom[]>(RECENT_ROOMS_KEY),
  ]);

  const merged = mergeRecentRoomLists([
    local,
    Array.isArray(fromIdb) ? fromIdb : [],
    Array.isArray(fromVault) ? fromVault : [],
    cookieRooms,
    compactRooms,
  ]);

  if (merged.length > 0) {
    persistRecentRoomsEverywhere(merged);
  }
  return merged;
}

export function removeRecentRoom(roomId: string): void {
  if (typeof window === "undefined") return;
  const safe = normalizeRoomId(roomId);
  const next = loadRecentRooms().filter((r) => normalizeRoomId(r.id) !== safe);
  persistRecentRoomsEverywhere(next);
}

function persistOwnerRoomsEverywhere(list: string[]): void {
  if (typeof window === "undefined") return;
  const unique = Array.from(
    new Set(list.map((id) => normalizeRoomId(id)).filter(Boolean))
  );
  const serialized = JSON.stringify(unique);
  try {
    window.localStorage.setItem(OWNER_ROOMS_KEY, serialized);
  } catch {
    // ignore
  }
  writeCompactIdsCookie(OWNER_IDS_COOKIE, unique);
  if (serialized.length < 3600) {
    setCookie(OWNER_ROOMS_KEY, serialized, 365);
  }
  void idbSet(OWNER_ROOMS_KEY, unique);
  void vaultSet(OWNER_ROOMS_KEY, unique);
}

export function markRoomOwner(roomId: string): void {
  if (typeof window === "undefined") return;
  const safe = normalizeRoomId(roomId);
  try {
    const raw = window.localStorage.getItem(OWNER_ROOMS_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(safe)) {
      persistOwnerRoomsEverywhere([...list, safe]);
    }
  } catch {
    // ignore
  }
}

export async function restoreOwnerRooms(): Promise<void> {
  if (typeof window === "undefined") return;
  let localList: string[] = [];
  try {
    const raw = window.localStorage.getItem(OWNER_ROOMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) localList = parsed;
    }
  } catch {
    // ignore
  }

  let cookieList: string[] = [];
  const fromCookie = getCookie(OWNER_ROOMS_KEY);
  if (fromCookie) {
    try {
      const parsed = JSON.parse(fromCookie);
      if (Array.isArray(parsed)) cookieList = parsed;
    } catch {
      // ignore
    }
  }

  const compactOwnerIds = readCompactIdsCookie(OWNER_IDS_COOKIE);
  const [fromIdb, fromVault] = await Promise.all([
    idbGet<string[]>(OWNER_ROOMS_KEY),
    vaultGet<string[]>(OWNER_ROOMS_KEY),
  ]);

  const merged = Array.from(
    new Set(
      [
        ...localList,
        ...(Array.isArray(fromIdb) ? fromIdb : []),
        ...(Array.isArray(fromVault) ? fromVault : []),
        ...cookieList,
        ...compactOwnerIds,
      ]
        .map((id) => normalizeRoomId(id))
        .filter(Boolean)
    )
  );

  if (merged.length > 0) {
    persistOwnerRoomsEverywhere(merged);
  }
}

export function isRoomOwner(roomId: string): boolean {
  if (typeof window === "undefined") return false;
  const safe = normalizeRoomId(roomId);
  try {
    const raw = window.localStorage.getItem(OWNER_ROOMS_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (Array.isArray(list) && list.includes(safe)) return true;
    return readCompactIdsCookie(OWNER_IDS_COOKIE).includes(safe);
  } catch {
    return false;
  }
}

export async function loadSessionIdentity(): Promise<SessionIdentity | null> {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SessionIdentity;
        if (parsed?.participantId) return parsed;
      }
    } catch {
      // ignore parse errors
    }
  }

  const cookieRaw = getCookie(COOKIE_KEY);
  if (cookieRaw) {
    try {
      const parsed = JSON.parse(cookieRaw) as SessionIdentity;
      if (parsed?.participantId) return parsed;
    } catch {
      // ignore
    }
  }

  const fromIdb = await idbGet<SessionIdentity>(SESSION_KEY);
  if (fromIdb?.participantId) {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(SESSION_KEY, JSON.stringify(fromIdb));
      } catch {
        // ignore
      }
    }
    return fromIdb;
  }

  return null;
}

const DEVICE_ID_KEY = "hatim_device_id_v1";
const DEVICE_ID_COOKIE = "hatim_did_v1";

function generateDeviceId(): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `dev-${rand}`;
}

function persistDeviceIdEverywhere(deviceId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEVICE_ID_KEY, deviceId);
  } catch {
    // ignore
  }
  setCookie(DEVICE_ID_COOKIE, deviceId, 365);
  void idbSet(DEVICE_ID_KEY, deviceId);
  void vaultSet(DEVICE_ID_KEY, deviceId);
}

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "";
  try {
    const local = window.localStorage.getItem(DEVICE_ID_KEY);
    if (local && local.trim()) return local.trim();
  } catch {
    // ignore
  }
  const fromCookie = getCookie(DEVICE_ID_COOKIE);
  if (fromCookie && fromCookie.trim()) {
    persistDeviceIdEverywhere(fromCookie.trim());
    return fromCookie.trim();
  }
  const fresh = generateDeviceId();
  persistDeviceIdEverywhere(fresh);
  return fresh;
}

export async function restoreDeviceId(): Promise<string> {
  if (typeof window === "undefined") return "";
  let local: string | null = null;
  try {
    local = window.localStorage.getItem(DEVICE_ID_KEY);
  } catch {
    // ignore
  }
  const fromCookie = getCookie(DEVICE_ID_COOKIE);
  const [fromIdb, fromVault] = await Promise.all([
    idbGet<string>(DEVICE_ID_KEY),
    vaultGet<string>(DEVICE_ID_KEY),
  ]);

  const resolved =
    [local, fromCookie, fromIdb, fromVault].find(
      (v) => typeof v === "string" && v.trim().length > 0
    )?.trim() || getOrCreateDeviceId();

  persistDeviceIdEverywhere(resolved);
  return resolved;
}

function roomUserNameKey(roomId: string): string {
  return `hatim_flex_user_${normalizeRoomId(roomId)}_v1`;
}

export function loadRoomUserName(roomId: string): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(roomUserNameKey(roomId)) || "";
  } catch {
    return "";
  }
}

export function saveRoomUserName(roomId: string, name: string): void {
  if (typeof window === "undefined") return;
  const clean = name.trim();
  const key = roomUserNameKey(roomId);
  try {
    if (clean) {
      window.localStorage.setItem(key, clean);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
  void idbSet(key, clean);
}

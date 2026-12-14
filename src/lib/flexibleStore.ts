import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import { idbSet, normalizeRoomId } from "@/lib/persistence";
import { JuzSegmentClaim, ZikirEntry } from "@/types/hatim";

type SegmentListener = (claims: JuzSegmentClaim[]) => void;
type ZikirListener = (entries: ZikirEntry[]) => void;

const segListeners = new Map<string, Set<SegmentListener>>();
const zikirListeners = new Map<string, Set<ZikirListener>>();

function segKey(roomId: string) {
  return `hatim_segments_${normalizeRoomId(roomId)}_v1`;
}

function zikirKey(roomId: string) {
  return `hatim_zikir_${normalizeRoomId(roomId)}_v1`;
}

function loadLocalSegments(roomId: string): JuzSegmentClaim[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(segKey(roomId));
    const parsed = raw ? (JSON.parse(raw) as JuzSegmentClaim[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalSegments(roomId: string, list: JuzSegmentClaim[]) {
  const safe = normalizeRoomId(roomId);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(segKey(safe), JSON.stringify(list));
  } catch {
    // ignore
  }
  void idbSet(segKey(safe), list);
  segListeners.get(safe)?.forEach((cb) => cb(list));
}

export function subscribeSegments(
  roomId: string,
  onUpdate: SegmentListener
): () => void {
  const safe = normalizeRoomId(roomId);
  const db = getFirebaseDb();

  if (db) {
    const colRef = collection(db, "hatim_rooms", safe, "segments");
    return onSnapshot(colRef, (snap) => {
      const rows = snap.docs.map((d) => d.data() as JuzSegmentClaim);
      saveLocalSegments(safe, rows);
      onUpdate(rows);
    });
  }

  let set = segListeners.get(safe);
  if (!set) {
    set = new Set();
    segListeners.set(safe, set);
  }
  set.add(onUpdate);
  onUpdate(loadLocalSegments(safe));

  const target = segKey(safe);
  const onStorage = (e: StorageEvent) => {
    if (e.key === target) onUpdate(loadLocalSegments(safe));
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

/**
 * Cüzün tamamını (aktif sayfa bölümüne göre tüm parçaları) tek tıkla alır (yalnızca boş parçaları doldurur).
 */
export async function claimWholeJuz(
  roomId: string,
  juz: number,
  ownerName: string,
  existingClaims: JuzSegmentClaim[],
  segmentNumbers: number[] = [1, 2, 3, 4]
): Promise<void> {
  const safe = normalizeRoomId(roomId);
  const now = new Date().toISOString();
  const occupied = new Set(
    existingClaims.filter((c) => c.juz === juz).map((c) => c.segment)
  );
  const toCreate: JuzSegmentClaim[] = segmentNumbers
    .filter((seg) => !occupied.has(seg))
    .map((seg) => ({
      id: `${juz}-${seg}`,
      juz,
      segment: seg,
      ownerName,
      isRead: false,
      updatedAt: now,
    }));

  if (toCreate.length === 0) return;

  const db = getFirebaseDb();
  if (db) {
    const batch = writeBatch(db);
    toCreate.forEach((item) => {
      batch.set(doc(db, "hatim_rooms", safe, "segments", item.id), item);
    });
    await batch.commit();
    return;
  }

  const next = [...loadLocalSegments(safe), ...toCreate];
  saveLocalSegments(safe, next);
}

export async function claimSingleSegment(
  roomId: string,
  juz: number,
  segment: number,
  ownerName: string
): Promise<void> {
  const safe = normalizeRoomId(roomId);
  const item: JuzSegmentClaim = {
    id: `${juz}-${segment}`,
    juz,
    segment,
    ownerName,
    isRead: false,
    updatedAt: new Date().toISOString(),
  };

  const db = getFirebaseDb();
  if (db) {
    await setDoc(doc(db, "hatim_rooms", safe, "segments", item.id), item, {
      merge: true,
    });
    return;
  }

  const list = loadLocalSegments(safe).filter((c) => c.id !== item.id);
  saveLocalSegments(safe, [...list, item]);
}

export async function toggleSegmentRead(
  roomId: string,
  claim: JuzSegmentClaim
): Promise<void> {
  const safe = normalizeRoomId(roomId);
  const updated: JuzSegmentClaim = {
    ...claim,
    isRead: !claim.isRead,
    updatedAt: new Date().toISOString(),
  };

  const db = getFirebaseDb();
  if (db) {
    await setDoc(doc(db, "hatim_rooms", safe, "segments", claim.id), updated, {
      merge: true,
    });
    return;
  }

  const list = loadLocalSegments(safe).map((c) =>
    c.id === claim.id ? updated : c
  );
  saveLocalSegments(safe, list);
}

export async function markWholeJuzRead(
  roomId: string,
  juz: number,
  ownerName: string,
  claims: JuzSegmentClaim[],
  isRead: boolean
): Promise<void> {
  const safe = normalizeRoomId(roomId);
  const targets = claims.filter(
    (c) => c.juz === juz && c.ownerName === ownerName
  );
  if (targets.length === 0) return;
  const now = new Date().toISOString();

  const db = getFirebaseDb();
  if (db) {
    const batch = writeBatch(db);
    targets.forEach((c) => {
      batch.set(
        doc(db, "hatim_rooms", safe, "segments", c.id),
        { ...c, isRead, updatedAt: now },
        { merge: true }
      );
    });
    await batch.commit();
    return;
  }

  const targetIds = new Set(targets.map((t) => t.id));
  const list = loadLocalSegments(safe).map((c) =>
    targetIds.has(c.id) ? { ...c, isRead, updatedAt: now } : c
  );
  saveLocalSegments(safe, list);
}

export async function releaseSegment(
  roomId: string,
  claimId: string
): Promise<void> {
  const safe = normalizeRoomId(roomId);
  const db = getFirebaseDb();
  if (db) {
    await deleteDoc(doc(db, "hatim_rooms", safe, "segments", claimId));
    return;
  }

  const list = loadLocalSegments(safe).filter((c) => c.id !== claimId);
  saveLocalSegments(safe, list);
}

/* ==================== SURE / VİRD-ZİKİR ==================== */

function loadLocalZikir(roomId: string): ZikirEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(zikirKey(roomId));
    const parsed = raw ? (JSON.parse(raw) as ZikirEntry[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalZikir(roomId: string, list: ZikirEntry[]) {
  const safe = normalizeRoomId(roomId);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(zikirKey(safe), JSON.stringify(list));
  } catch {
    // ignore
  }
  void idbSet(zikirKey(safe), list);
  zikirListeners.get(safe)?.forEach((cb) => cb(list));
}

export function subscribeZikir(
  roomId: string,
  onUpdate: ZikirListener
): () => void {
  const safe = normalizeRoomId(roomId);
  const db = getFirebaseDb();

  if (db) {
    const colRef = collection(db, "hatim_rooms", safe, "zikir");
    return onSnapshot(colRef, (snap) => {
      const rows = snap.docs.map((d) => d.data() as ZikirEntry);
      saveLocalZikir(safe, rows);
      onUpdate(rows);
    });
  }

  let set = zikirListeners.get(safe);
  if (!set) {
    set = new Set();
    zikirListeners.set(safe, set);
  }
  set.add(onUpdate);
  onUpdate(loadLocalZikir(safe));

  const target = zikirKey(safe);
  const onStorage = (e: StorageEvent) => {
    if (e.key === target) onUpdate(loadLocalZikir(safe));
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

export async function upsertZikirEntry(
  roomId: string,
  entry: ZikirEntry
): Promise<void> {
  const safe = normalizeRoomId(roomId);
  const clean: ZikirEntry = {
    ...entry,
    updatedAt: new Date().toISOString(),
  };

  const db = getFirebaseDb();
  if (db) {
    await setDoc(doc(db, "hatim_rooms", safe, "zikir", clean.id), clean, {
      merge: true,
    });
    return;
  }

  const list = loadLocalZikir(safe);
  const exists = list.some((e) => e.id === clean.id);
  const next = exists
    ? list.map((e) => (e.id === clean.id ? clean : e))
    : [...list, clean];
  saveLocalZikir(safe, next);
}

export async function deleteZikirEntry(
  roomId: string,
  entryId: string
): Promise<void> {
  const safe = normalizeRoomId(roomId);
  const db = getFirebaseDb();
  if (db) {
    await deleteDoc(doc(db, "hatim_rooms", safe, "zikir", entryId));
    return;
  }

  const list = loadLocalZikir(safe).filter((e) => e.id !== entryId);
  saveLocalZikir(safe, list);
}

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { Firestore, getFirestore } from "firebase-admin/firestore";

let adminDb: Firestore | null = null;

export function getAdminFirestore(): Firestore | null {
  if (adminDb) return adminDb;

  try {
    if (getApps().length > 0) {
      adminDb = getFirestore(getApps()[0]);
      return adminDb;
    }

    const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (rawJson) {
      const parsed = JSON.parse(rawJson);
      const app = initializeApp({ credential: cert(parsed) });
      adminDb = getFirestore(app);
      return adminDb;
    }

    const projectId =
      process.env.FIREBASE_PROJECT_ID ||
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

    if (projectId && clientEmail && privateKey) {
      const app = initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
      });
      adminDb = getFirestore(app);
      return adminDb;
    }
  } catch (err) {
    console.error("[firebaseAdmin] Init error:", err);
  }

  return null;
}

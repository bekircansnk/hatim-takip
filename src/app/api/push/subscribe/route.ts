import { NextRequest, NextResponse } from "next/server";
import { getAdminFirestore } from "@/lib/firebaseAdmin";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { participantId, participantName, subscription, userAgent } = body;

    if (!participantId || !subscription?.endpoint) {
      return NextResponse.json(
        { error: "Eksik katılımcı veya abonelik bilgisi." },
        { status: 400 }
      );
    }

    const db = getAdminFirestore();
    if (!db) {
      return NextResponse.json({
        ok: true,
        mode: "local-only",
        message: "Firebase Admin yapılandırılmadığı için yalnızca tarayıcı izni kaydedildi.",
      });
    }

    const docId = Buffer.from(subscription.endpoint)
      .toString("base64url")
      .slice(0, 64);

    await db.collection("push_subscriptions").doc(docId).set(
      {
        id: docId,
        participantId,
        participantName: participantName || "Katılımcı",
        subscription,
        userAgent: userAgent || "",
        createdAt: new Date().toISOString(),
      },
      { merge: true }
    );

    return NextResponse.json({ ok: true, id: docId });
  } catch (err) {
    console.error("[api/push/subscribe]", err);
    return NextResponse.json(
      { error: "Push aboneliği kaydedilemedi." },
      { status: 500 }
    );
  }
}

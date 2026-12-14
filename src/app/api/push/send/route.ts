import { NextRequest, NextResponse } from "next/server";
import webpush from "web-push";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import { PushSubscriptionRecord } from "@/types/hatim";

function configureVapid(): boolean {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@pikselai.com";
  if (!pub || !priv) return false;
  webpush.setVapidDetails(subject, pub, priv);
  return true;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const expectedPin = process.env.NEXT_PUBLIC_ADMIN_PIN || "1453";
    if (body.pin !== expectedPin) {
      return NextResponse.json({ error: "Geçersiz yönetici PIN." }, { status: 401 });
    }

    if (!configureVapid()) {
      return NextResponse.json(
        { error: "VAPID anahtarları (.env) tanımlanmamış." },
        { status: 400 }
      );
    }

    const db = getAdminFirestore();
    if (!db) {
      return NextResponse.json(
        { error: "Firebase Admin yapılandırılmamış." },
        { status: 400 }
      );
    }

    const snap = await db.collection("push_subscriptions").get();
    if (snap.empty) {
      return NextResponse.json({ ok: true, sent: 0, message: "Kayıtlı bildirim abonesi yok." });
    }

    const title = body.title || "Hatim Hatırlatması";
    const messageBody =
      body.body || "Bugünkü cüzünüz sizi bekliyor. Okuduktan sonra işaretlemeyi unutmayın.";

    let sent = 0;
    let removed = 0;

    await Promise.all(
      snap.docs.map(async (d) => {
        const rec = d.data() as PushSubscriptionRecord;
        if (body.participantId && rec.participantId !== body.participantId) return;

        try {
          await webpush.sendNotification(
            rec.subscription as webpush.PushSubscription,
            JSON.stringify({ title, body: messageBody, url: "/" })
          );
          sent++;
        } catch (err: unknown) {
          const status = (err as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) {
            await d.ref.delete();
            removed++;
          }
        }
      })
    );

    return NextResponse.json({ ok: true, sent, removed });
  } catch (err) {
    console.error("[api/push/send]", err);
    return NextResponse.json({ error: "Bildirim gönderilemedi." }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import webpush from "web-push";
import { getAdminFirestore } from "@/lib/firebaseAdmin";
import {
  getOverduePendingDays,
  getTodayIstanbulISO,
  getTodayScheduleDay,
} from "@/lib/calendar";
import { Participant, PushSubscriptionRecord } from "@/types/hatim";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@pikselai.com";
  const db = getAdminFirestore();

  if (!pub || !priv || !db) {
    return NextResponse.json({
      ok: false,
      skipped: true,
      reason: "VAPID veya Firebase Admin yapılandırılmamış.",
    });
  }

  webpush.setVapidDetails(subject, pub, priv);
  const todayISO = getTodayIstanbulISO();

  const [participantsSnap, subsSnap] = await Promise.all([
    db.collection("hatim_participants").get(),
    db.collection("push_subscriptions").get(),
  ]);

  const participantsMap = new Map<string, Participant>();
  participantsSnap.docs.forEach((d) => {
    const p = d.data() as Participant;
    participantsMap.set(p.id, p);
  });

  let sent = 0;
  let cleaned = 0;

  await Promise.all(
    subsSnap.docs.map(async (d) => {
      const sub = d.data() as PushSubscriptionRecord;
      const participant = participantsMap.get(sub.participantId);
      if (!participant) return;

      const todayItem = getTodayScheduleDay(participant, todayISO);
      const overdue = getOverduePendingDays(participant, todayISO);

      const parts: string[] = [];
      if (todayItem && !participant.readDays.includes(todayItem.dayNumber)) {
        parts.push(`Bugün (${todayItem.formattedDate}) ${todayItem.juz}. Cüz gününüz.`);
      }
      if (overdue.length > 0) {
        parts.push(`Önceki günlerden ${overdue.length} cüz onayınızı bekliyor.`);
      }

      if (parts.length === 0) return;

      try {
        await webpush.sendNotification(
          sub.subscription as webpush.PushSubscription,
          JSON.stringify({
            title: `Selamün Aleyküm ${participant.name}`,
            body: parts.join(" "),
            url: "/",
          })
        );
        sent++;
      } catch (err: unknown) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await d.ref.delete();
          cleaned++;
        }
      }
    })
  );

  return NextResponse.json({ ok: true, todayISO, sent, cleaned });
}

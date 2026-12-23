import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { pushSubscriptions } from "@/db/schema";

const publicKey = process.env.VAPID_PUBLIC_KEY ?? "";
const privateKey = process.env.VAPID_PRIVATE_KEY ?? "";
const subject = process.env.VAPID_SUBJECT ?? "mailto:hello@olyssgadget.com";

export const pushConfigured = Boolean(publicKey && privateKey);
export const vapidPublicKey =
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? publicKey;

if (pushConfigured) {
  setVapidDetails(subject, publicKey, privateKey);
}

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  /** Set to receive pushes for a specific customer only. */
  userId?: string | null;
};

type StoredSubscription = {
  id: string;
  endpoint: string;
  keys: unknown;
};

async function sendToSubscriptions(
  subs: StoredSubscription[],
  payload: Omit<PushPayload, "userId">
): Promise<number> {
  if (!pushConfigured || subs.length === 0) return 0;

  const db = await getDb();
  let sent = 0;
  const body = JSON.stringify(payload);

  await Promise.all(
    subs.map(async (sub) => {
      try {
        const keys = sub.keys as { p256dh?: string; auth?: string };
        if (!keys?.p256dh || !keys?.auth) return;
        await sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } },
          body
        );
        sent += 1;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        // Gone / not found — clean up stale subscriptions.
        if (status === 404 || status === 410) {
          await db
            .delete(pushSubscriptions)
            .where(eq(pushSubscriptions.id, sub.id))
            .catch(() => null);
        } else {
          console.error("[push] send failed:", (error as Error).message);
        }
      }
    })
  );

  return sent;
}

/** Broadcast a push (flash sales, new drops, back in stock). */
export async function notifyAllSubscribers(
  payload: Omit<PushPayload, "userId">
): Promise<number> {
  if (!pushConfigured) return 0;
  const db = await getDb();
  const subs = await db.select().from(pushSubscriptions);
  return sendToSubscriptions(subs, payload);
}

/** Push to one signed-in customer (order updates, price drops). */
export async function notifyUser(
  userId: string | null | undefined,
  payload: Omit<PushPayload, "userId">
): Promise<number> {
  if (!pushConfigured || !userId) return 0;
  const db = await getDb();
  const subs = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId));
  return sendToSubscriptions(subs, payload);
}

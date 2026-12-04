import * as webpush from "web-push";
import { getSupabase } from "@/lib/supabase";
import { generateId, readLocalDb, writeLocalDb } from "@/lib/korta-store";
import type {
  AdminPushSubscriptionRecord,
  Barber,
  Client,
  PushSubscriptionRecord,
} from "@/types/korta";

let vapidInitialized = false;

export function ensureVapidConfigured(): {
  ready: boolean;
  publicKey: string;
} {
  const publicKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const subject = (
    process.env.VAPID_SUBJECT || "mailto:korta.system@gmail.com"
  ).trim();

  if (!publicKey || !privateKey) {
    return { ready: false, publicKey: "" };
  }

  if (!vapidInitialized) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    vapidInitialized = true;
  }

  return { ready: true, publicKey };
}

export interface SavePushSubscriptionInput {
  clientId: string;
  barberId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string | null;
}

export async function savePushSubscription(
  input: SavePushSubscriptionInput
): Promise<void> {
  const supabase = getSupabase();

  if (supabase) {
    const { error } = await supabase.from("push_subscriptions").upsert(
      {
        client_id: input.clientId,
        barber_id: input.barberId,
        endpoint: input.endpoint,
        p256dh: input.p256dh,
        auth: input.auth,
        user_agent: input.userAgent || null,
      },
      { onConflict: "endpoint" }
    );
    if (error) throw new Error(error.message);
    return;
  }

  const db = await readLocalDb();
  const existingIdx = db.push_subscriptions.findIndex(
    (s) => s.endpoint === input.endpoint
  );
  const record: PushSubscriptionRecord = {
    id:
      existingIdx >= 0
        ? db.push_subscriptions[existingIdx].id
        : generateId(),
    client_id: input.clientId,
    barber_id: input.barberId,
    endpoint: input.endpoint,
    p256dh: input.p256dh,
    auth: input.auth,
    user_agent: input.userAgent || null,
    created_at: new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    db.push_subscriptions[existingIdx] = record;
  } else {
    db.push_subscriptions.push(record);
  }
  await writeLocalDb(db);
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  url: string;
  icon?: string;
  tag?: string;
}

export async function sendWebPushToClient(
  clientId: string,
  payload: PushNotificationPayload
): Promise<{ sent: number; removedExpired: number }> {
  const { ready } = ensureVapidConfigured();
  if (!ready) {
    throw new Error("Faltan las llaves VAPID en las variables de entorno.");
  }

  const supabase = getSupabase();
  let subs: PushSubscriptionRecord[] = [];

  if (supabase) {
    const { data, error } = await supabase
      .from("push_subscriptions")
      .select("*")
      .eq("client_id", clientId);
    if (error) throw new Error(error.message);
    subs = (data || []) as PushSubscriptionRecord[];
  } else {
    const db = await readLocalDb();
    subs = db.push_subscriptions.filter((s) => s.client_id === clientId);
  }

  if (subs.length === 0) {
    return { sent: 0, removedExpired: 0 };
  }

  let sent = 0;
  let removedExpired = 0;
  const expiredIds: string[] = [];

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        JSON.stringify(payload)
      );
      sent += 1;
    } catch (err) {
      const statusCode = (err as { statusCode?: number })?.statusCode;
      if (statusCode === 404 || statusCode === 410) {
        expiredIds.push(sub.id);
        removedExpired += 1;
      }
    }
  }

  if (expiredIds.length > 0) {
    if (supabase) {
      await supabase.from("push_subscriptions").delete().in("id", expiredIds);
    } else {
      const db = await readLocalDb();
      db.push_subscriptions = db.push_subscriptions.filter(
        (s) => !expiredIds.includes(s.id)
      );
      await writeLocalDb(db);
    }
  }

  return { sent, removedExpired };
}

/**
 * Procesa automáticamente a todos los clientes cuyo contador de 14 días venció
 * y aún no han recibido su recordatorio de este ciclo.
 */
export async function processDueRemindersCron(): Promise<{
  evaluated: number;
  notifiedClients: number;
  totalPushSent: number;
}> {
  const nowIso = new Date().toISOString();
  const supabase = getSupabase();

  let dueClients: Client[] = [];
  let barbersMap = new Map<string, Barber>();

  if (supabase) {
    const { data: clientsData, error: cErr } = await supabase
      .from("clients")
      .select("*")
      .eq("is_blocked", false)
      .eq("reminder_sent", false)
      .not("next_reminder_at", "is", null)
      .lte("next_reminder_at", nowIso)
      .limit(200);

    if (cErr) throw new Error(cErr.message);
    dueClients = (clientsData || []) as Client[];

    if (dueClients.length > 0) {
      const barberIds = Array.from(new Set(dueClients.map((c) => c.barber_id)));
      const { data: barbersData } = await supabase
        .from("barbers")
        .select("*")
        .in("id", barberIds);
      barbersMap = new Map(
        ((barbersData || []) as Barber[]).map((b) => [b.id, b])
      );
    }
  } else {
    const db = await readLocalDb();
    dueClients = db.clients.filter(
      (c) =>
        !c.is_blocked &&
        !c.reminder_sent &&
        Boolean(c.next_reminder_at) &&
        c.next_reminder_at! <= nowIso
    );
    barbersMap = new Map(db.barbers.map((b) => [b.id, b]));
  }

  let notifiedClients = 0;
  let totalPushSent = 0;

  for (const client of dueClients) {
    const barber = barbersMap.get(client.barber_id);
    if (!barber || !barber.is_active) continue;

    const rewardSnippet = barber.rewards_enabled
      ? ` Llevas ${client.stamps_count}/${barber.rewards_goal} sellos.`
      : "";

    const res = await sendWebPushToClient(client.id, {
      title: `💈 ¡Hola ${client.name}! ¿Toca retoque con ${barber.name}?`,
      body: `Ya pasaron ${barber.reminder_days} días desde tu ${
        client.last_cut || "último corte"
      }.${rewardSnippet} Toca aquí para separar tu turno.`,
      url: `/b/${barber.slug}`,
      icon: barber.logo_url || "/korta-icon-192.png",
      tag: `korta-14d-${client.id}`,
    });

    if (res.sent > 0) {
      notifiedClients += 1;
      totalPushSent += res.sent;

      if (supabase) {
        await supabase
          .from("clients")
          .update({ reminder_sent: true })
          .eq("id", client.id);
      } else {
        const db = await readLocalDb();
        db.clients = db.clients.map((c) =>
          c.id === client.id ? { ...c, reminder_sent: true } : c
        );
        await writeLocalDb(db);
      }
    }
  }

  return {
    evaluated: dueClients.length,
    notifiedClients,
    totalPushSent,
  };
}

// ============================================================================
// ALERTAS WEB PUSH EXCLUSIVAS PARA SUPER-ADMIN (CJTP SYSTEMS)
// ============================================================================

export async function saveAdminPushSubscription(input: {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string | null;
}): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from("admin_push_subscriptions").upsert(
      {
        endpoint: input.endpoint,
        p256dh: input.p256dh,
        auth: input.auth,
        user_agent: input.userAgent || null,
      },
      { onConflict: "endpoint" }
    );
    if (error) {
      throw new Error(
        "Ejecuta supabase/blindaje_produccion.sql en Supabase para habilitar alertas Push de Admin."
      );
    }
  }
}

export async function sendWebPushToSuperAdmin(
  payload: PushNotificationPayload
): Promise<number> {
  const { ready } = ensureVapidConfigured();
  if (!ready) return 0;

  const supabase = getSupabase();
  if (!supabase) return 0;

  const { data, error } = await supabase
    .from("admin_push_subscriptions")
    .select("*");

  if (error || !data) return 0;

  const subs = data as AdminPushSubscriptionRecord[];
  let sent = 0;
  const expiredIds: string[] = [];

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        JSON.stringify(payload)
      );
      sent += 1;
    } catch (err) {
      const statusCode = (err as { statusCode?: number })?.statusCode;
      if (statusCode === 404 || statusCode === 410) {
        expiredIds.push(sub.id);
      }
    }
  }

  if (expiredIds.length > 0) {
    await supabase
      .from("admin_push_subscriptions")
      .delete()
      .in("id", expiredIds);
  }

  return sent;
}

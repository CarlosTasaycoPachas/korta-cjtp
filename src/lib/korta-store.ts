import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { getSupabase, getSupabaseEnv } from "@/lib/supabase";
import {
  DEFAULT_CUTS_CATALOG,
  DEFAULT_EXTRAS_CATALOG,
  type Barber,
  type ChairStatus,
  type Client,
  type PushSubscriptionRecord,
  type QueueEntry,
  type QueueStatus,
  type Visit,
} from "@/types/korta";

export type PublicBarber = Omit<Barber, "access_pin">;

interface LocalDatabase {
  barbers: Barber[];
  clients: Client[];
  visits: Visit[];
  push_subscriptions: PushSubscriptionRecord[];
}

const LOCAL_DB_PATH = path.join(process.cwd(), "data", "local-db.json");

function createDefaultSeed(): LocalDatabase {
  return {
    barbers: [
      {
        id: "00000000-0000-4000-8000-000000000001",
        slug: "mateo-barber",
        name: "Mateo Barber",
        shop_name: "Chincha Alta",
        phone: "987654321",
        access_pin: "1234",
        logo_url: null,
        theme_color: "#f59e0b",
        cuts_catalog: DEFAULT_CUTS_CATALOG,
        extras_catalog: DEFAULT_EXTRAS_CATALOG,
        rewards_enabled: true,
        rewards_goal: 10,
        reward_description: "Corte #11 Gratis",
        reminder_days: 14,
        cooldown_days: 3,
        instagram_url: null,
        tiktok_url: null,
        is_active: true,
        created_at: new Date().toISOString(),
      },
    ],
    clients: [],
    visits: [],
    push_subscriptions: [],
  };
}

export async function readLocalDb(): Promise<LocalDatabase> {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Error de configuración: faltan las variables de Supabase en Cloudflare."
    );
  }
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf-8");
    return JSON.parse(raw) as LocalDatabase;
  } catch {
    const seed = createDefaultSeed();
    await writeLocalDb(seed);
    return seed;
  }
}

export async function writeLocalDb(data: LocalDatabase): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Error de configuración: no se puede escribir en disco en producción."
    );
  }
  await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export function getStorageMode(): "supabase" | "local-fallback" {
  return getSupabaseEnv().isConfigured ? "supabase" : "local-fallback";
}

export function toPublicBarber(barber: Barber): PublicBarber {
  const { access_pin: _pin, ...rest } = barber;
  void _pin;
  return rest;
}

export async function listBarbers(): Promise<Barber[]> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("barbers")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as Barber[];
  }

  const db = await readLocalDb();
  return db.barbers;
}

export async function getBarberBySlug(slug: string): Promise<Barber | null> {
  const cleanSlug = slug.trim().toLowerCase();
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("barbers")
      .select("*")
      .eq("slug", cleanSlug)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Barber | null) ?? null;
  }

  const db = await readLocalDb();
  return db.barbers.find((b) => b.slug === cleanSlug) ?? null;
}

export async function getBarberById(id: string): Promise<Barber | null> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("barbers")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Barber | null) ?? null;
  }

  const db = await readLocalDb();
  return db.barbers.find((b) => b.id === id) ?? null;
}

export async function authenticateBarber(
  identifier: string,
  pin: string
): Promise<Barber | null> {
  const cleanId = identifier
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");
  const cleanPin = pin.trim();
  if (!cleanId || !cleanPin) return null;

  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("barbers")
      .select("*")
      .or(`slug.eq.${cleanId},phone.eq.${cleanId}`)
      .limit(5);

    if (error) throw new Error(error.message);
    const match = (data as Barber[] | null)?.find(
      (b) => b.access_pin === cleanPin
    );
    return match ?? null;
  }

  const db = await readLocalDb();
  return (
    db.barbers.find(
      (b) =>
        (b.slug === cleanId || b.phone === cleanId) && b.access_pin === cleanPin
    ) ?? null
  );
}

export function isValidPeruPhone(phone: string): boolean {
  return /^9\d{8}$/.test(phone.trim());
}

export function isClientInCooldown(
  lastVisitAt: string | null,
  cooldownDays: number
): { inCooldown: boolean; nextAllowedAt: string | null } {
  if (!lastVisitAt) return { inCooldown: false, nextAllowedAt: null };
  const lastMs = new Date(lastVisitAt).getTime();
  if (Number.isNaN(lastMs)) return { inCooldown: false, nextAllowedAt: null };

  const cooldownMs = Math.max(1, cooldownDays) * 24 * 60 * 60 * 1000;
  const nextMs = lastMs + cooldownMs;
  const nowMs = Date.now();

  if (nowMs < nextMs) {
    return { inCooldown: true, nextAllowedAt: new Date(nextMs).toISOString() };
  }
  return { inCooldown: false, nextAllowedAt: null };
}

export async function getClientByPhone(
  barberId: string,
  phone: string
): Promise<Client | null> {
  const cleanPhone = phone.trim();
  const supabase = getSupabase();

  if (supabase) {
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .eq("barber_id", barberId)
      .eq("phone", cleanPhone)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Client | null) ?? null;
  }

  const db = await readLocalDb();
  return (
    db.clients.find((c) => c.barber_id === barberId && c.phone === cleanPhone) ??
    null
  );
}

export interface RegisterVisitInput {
  barber: Barber;
  phone: string;
  name?: string;
  cutName: string;
  extras: string[];
  source?: "qr" | "manual";
  bypassCooldown?: boolean;
}

export interface RegisterQrVisitResult {
  status: "registered" | "already_registered";
  client: Client;
  visit?: Visit;
  rewardUnlocked: boolean;
  nextAllowedAt?: string | null;
}

export async function registerQrVisit(
  input: RegisterVisitInput
): Promise<RegisterQrVisitResult> {
  const { barber } = input;
  const source = input.source ?? "qr";
  const cleanPhone = input.phone.trim();
  const cleanCut = input.cutName.trim();
  const cleanExtras = Array.isArray(input.extras)
    ? input.extras.map((e) => e.trim()).filter(Boolean)
    : [];

  if (!isValidPeruPhone(cleanPhone)) {
    throw new Error("Ingresa un celular válido de 9 dígitos que empiece con 9.");
  }

  if (!cleanCut) {
    throw new Error("Selecciona o escribe el corte realizado.");
  }

  const existingClient = await getClientByPhone(barber.id, cleanPhone);

  if (existingClient?.is_blocked && !input.bypassCooldown) {
    throw new Error(
      "Este número se encuentra restringido temporalmente en esta estación."
    );
  }

  // En escaneo QR del cliente respetamos bloqueo anti-doble-sello; en modo Manual del barbero se permite (ej. papá + hijo)
  if (existingClient && !input.bypassCooldown) {
    const cooldown = isClientInCooldown(
      existingClient.last_visit_at,
      barber.cooldown_days
    );
    if (cooldown.inCooldown) {
      return {
        status: "already_registered",
        client: existingClient,
        rewardUnlocked:
          barber.rewards_enabled &&
          existingClient.stamps_count >= barber.rewards_goal,
        nextAllowedAt: cooldown.nextAllowedAt,
      };
    }
  }

  const finalName = (input.name || existingClient?.name || "").trim();
  if (!finalName || finalName.length < 2) {
    throw new Error("Ingresa el nombre o apodo del cliente.");
  }

  const isCustomCut = !barber.cuts_catalog.some(
    (c) => c.toLowerCase() === cleanCut.toLowerCase()
  );

  const now = new Date();
  const nextReminder = new Date(
    now.getTime() + barber.reminder_days * 24 * 60 * 60 * 1000
  );

  const newStamps = (existingClient?.stamps_count ?? 0) + 1;
  const newTotalVisits = (existingClient?.total_visits ?? 0) + 1;

  const supabase = getSupabase();

  if (supabase) {
    let savedClient: Client;

    if (existingClient) {
      const { data, error } = await supabase
        .from("clients")
        .update({
          name: finalName,
          stamps_count: newStamps,
          total_visits: newTotalVisits,
          last_cut: cleanCut,
          last_extras: cleanExtras,
          last_visit_at: now.toISOString(),
          next_reminder_at: nextReminder.toISOString(),
          reminder_sent: false,
        })
        .eq("id", existingClient.id)
        .select("*")
        .single();

      if (error || !data) {
        throw new Error(error?.message || "No se pudo actualizar el cliente.");
      }
      savedClient = data as Client;
    } else {
      const { data, error } = await supabase
        .from("clients")
        .insert({
          barber_id: barber.id,
          phone: cleanPhone,
          name: finalName,
          stamps_count: 1,
          total_visits: 1,
          rewards_redeemed: 0,
          last_cut: cleanCut,
          last_extras: cleanExtras,
          last_visit_at: now.toISOString(),
          next_reminder_at: nextReminder.toISOString(),
          reminder_sent: false,
          is_blocked: false,
        })
        .select("*")
        .single();

      if (error || !data) {
        throw new Error(error?.message || "No se pudo registrar el cliente.");
      }
      savedClient = data as Client;
    }

    const { data: visitData, error: visitError } = await supabase
      .from("visits")
      .insert({
        barber_id: barber.id,
        client_id: savedClient.id,
        cut_name: cleanCut,
        is_custom_cut: isCustomCut,
        extras: cleanExtras,
        source,
        status: "valid",
      })
      .select("*")
      .single();

    if (visitError || !visitData) {
      throw new Error(visitError?.message || "No se pudo guardar la visita.");
    }

    // Si el cliente estaba en la Cola Virtual, lo marcamos como atendido automáticamente
    await supabase
      .from("queue_entries")
      .update({ status: "done" })
      .eq("barber_id", barber.id)
      .eq("client_phone", cleanPhone)
      .in("status", ["waiting", "in_chair"]);

    return {
      status: "registered",
      client: savedClient,
      visit: visitData as Visit,
      rewardUnlocked:
        barber.rewards_enabled && savedClient.stamps_count >= barber.rewards_goal,
    };
  }

  // Modo respaldo local
  const db = await readLocalDb();
  let savedClient: Client;

  if (existingClient) {
    savedClient = {
      ...existingClient,
      name: finalName,
      stamps_count: newStamps,
      total_visits: newTotalVisits,
      last_cut: cleanCut,
      last_extras: cleanExtras,
      last_visit_at: now.toISOString(),
      next_reminder_at: nextReminder.toISOString(),
      reminder_sent: false,
    };
    db.clients = db.clients.map((c) =>
      c.id === existingClient.id ? savedClient : c
    );
  } else {
    savedClient = {
      id: generateId(),
      barber_id: barber.id,
      phone: cleanPhone,
      name: finalName,
      stamps_count: 1,
      total_visits: 1,
      rewards_redeemed: 0,
      last_cut: cleanCut,
      last_extras: cleanExtras,
      last_visit_at: now.toISOString(),
      next_reminder_at: nextReminder.toISOString(),
      reminder_sent: false,
      is_blocked: false,
      created_at: now.toISOString(),
    };
    db.clients.push(savedClient);
  }

  const savedVisit: Visit = {
    id: generateId(),
    barber_id: barber.id,
    client_id: savedClient.id,
    cut_name: cleanCut,
    is_custom_cut: isCustomCut,
    extras: cleanExtras,
    source,
    status: "valid",
    created_at: now.toISOString(),
  };
  db.visits.unshift(savedVisit);
  await writeLocalDb(db);

  return {
    status: "registered",
    client: savedClient,
    visit: savedVisit,
    rewardUnlocked:
      barber.rewards_enabled && savedClient.stamps_count >= barber.rewards_goal,
  };
}

export interface BarberDashboardData {
  barber: Barber;
  clients: Client[];
  recentVisits: Visit[];
  pushSubscribedClientIds: string[];
  queue: QueueEntry[];
  announcement: string;
  stats: {
    todayCuts: number;
    weekCuts: number;
    totalClients: number;
    topCut: string;
    dueRemindersCount: number;
  };
}

export async function getBarberDashboardData(
  barber: Barber
): Promise<BarberDashboardData> {
  const supabase = getSupabase();
  let clients: Client[] = [];
  let visits: Visit[] = [];
  let pushSubscribedClientIds: string[] = [];

  if (supabase) {
    const [clientsRes, visitsRes, pushRes] = await Promise.all([
      supabase
        .from("clients")
        .select("*")
        .eq("barber_id", barber.id)
        .order("last_visit_at", { ascending: false, nullsFirst: false }),
      supabase
        .from("visits")
        .select("*, clients(id, name, phone, stamps_count)")
        .eq("barber_id", barber.id)
        .order("created_at", { ascending: false })
        .limit(80),
      supabase
        .from("push_subscriptions")
        .select("client_id")
        .eq("barber_id", barber.id),
    ]);

    if (clientsRes.error) throw new Error(clientsRes.error.message);
    if (visitsRes.error) throw new Error(visitsRes.error.message);

    clients = (clientsRes.data || []) as Client[];
    visits = (visitsRes.data || []) as Visit[];
    pushSubscribedClientIds = Array.from(
      new Set(
        ((pushRes.data || []) as { client_id: string }[]).map(
          (r) => r.client_id
        )
      )
    );
  } else {
    const db = await readLocalDb();
    clients = db.clients
      .filter((c) => c.barber_id === barber.id)
      .sort((a, b) =>
        (b.last_visit_at || "").localeCompare(a.last_visit_at || "")
      );
    const clientMap = new Map(clients.map((c) => [c.id, c]));
    visits = db.visits
      .filter((v) => v.barber_id === barber.id)
      .slice(0, 80)
      .map((v) => {
        const cl = clientMap.get(v.client_id);
        return {
          ...v,
          clients: cl
            ? {
                id: cl.id,
                name: cl.name,
                phone: cl.phone,
                stamps_count: cl.stamps_count,
              }
            : undefined,
        };
      });
    pushSubscribedClientIds = Array.from(
      new Set(
        db.push_subscriptions
          .filter((s) => s.barber_id === barber.id)
          .map((s) => s.client_id)
      )
    );
  }

  const now = new Date();
  // Medianoche exacta en hora de Perú (America/Lima, UTC-5 sin horario de verano)
  const PERU_OFFSET_MS = -5 * 60 * 60 * 1000;
  const peruNow = new Date(now.getTime() + PERU_OFFSET_MS);
  const startOfToday =
    Date.UTC(
      peruNow.getUTCFullYear(),
      peruNow.getUTCMonth(),
      peruNow.getUTCDate()
    ) - PERU_OFFSET_MS;
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  const validVisits = visits.filter(
    (v) => v.status === "valid" && v.source !== "redeem"
  );

  const todayCuts = validVisits.filter(
    (v) => new Date(v.created_at).getTime() >= startOfToday
  ).length;

  const weekCuts = validVisits.filter(
    (v) => new Date(v.created_at).getTime() >= sevenDaysAgo
  ).length;

  const cutFreq = new Map<string, number>();
  for (const v of validVisits) {
    cutFreq.set(v.cut_name, (cutFreq.get(v.cut_name) || 0) + 1);
  }
  let topCut = "—";
  let maxCount = 0;
  for (const [cut, cnt] of cutFreq.entries()) {
    if (cnt > maxCount) {
      maxCount = cnt;
      topCut = cut;
    }
  }

  const dueRemindersCount = clients.filter(
    (c) =>
      !c.is_blocked &&
      c.next_reminder_at &&
      new Date(c.next_reminder_at).getTime() <= now.getTime()
  ).length;

  const announcement = await getSystemAnnouncement();
  const queueSummary = await getBarberQueueSummary(barber);

  return {
    barber,
    clients,
    recentVisits: visits,
    pushSubscribedClientIds,
    queue: queueSummary.entries,
    announcement,
    stats: {
      todayCuts,
      weekCuts,
      totalClients: clients.length,
      topCut,
      dueRemindersCount,
    },
  };
}

/**
 * Anula una visita por error o intento de trampa:
 * - Resta 1 sello y 1 visita total al cliente
 * - Restaura la fecha de última visita y recalcula el contador de 14 días según su corte real anterior
 */
export async function cancelVisitByBarber(
  barber: Barber,
  visitId: string
): Promise<void> {
  const supabase = getSupabase();

  if (supabase) {
    const { data: visit, error: vErr } = await supabase
      .from("visits")
      .select("*")
      .eq("id", visitId)
      .eq("barber_id", barber.id)
      .maybeSingle();

    if (vErr || !visit) throw new Error("No se encontró el registro de visita.");
    if (visit.status === "cancelled") return;

    const { error: cancelErr } = await supabase
      .from("visits")
      .update({ status: "cancelled" })
      .eq("id", visitId);

    if (cancelErr) throw new Error(cancelErr.message);

    if (visit.source === "redeem") return;

    const { data: client } = await supabase
      .from("clients")
      .select("*")
      .eq("id", visit.client_id)
      .maybeSingle();

    if (!client) return;

    // Buscar la visita válida anterior real de ese cliente
    const { data: prevVisits } = await supabase
      .from("visits")
      .select("*")
      .eq("client_id", client.id)
      .eq("status", "valid")
      .neq("source", "redeem")
      .order("created_at", { ascending: false })
      .limit(1);

    const prevVisit = (prevVisits as Visit[] | null)?.[0] ?? null;

    const prevVisitDate = prevVisit ? new Date(prevVisit.created_at) : null;
    const restoredReminder = prevVisitDate
      ? new Date(
          prevVisitDate.getTime() + barber.reminder_days * 24 * 60 * 60 * 1000
        ).toISOString()
      : null;

    await supabase
      .from("clients")
      .update({
        stamps_count: Math.max(0, (client.stamps_count || 0) - 1),
        total_visits: Math.max(0, (client.total_visits || 0) - 1),
        last_cut: prevVisit ? prevVisit.cut_name : null,
        last_extras: prevVisit ? prevVisit.extras : [],
        last_visit_at: prevVisit ? prevVisit.created_at : null,
        next_reminder_at: restoredReminder,
      })
      .eq("id", client.id);

    return;
  }

  const db = await readLocalDb();
  const target = db.visits.find(
    (v) => v.id === visitId && v.barber_id === barber.id
  );
  if (!target || target.status === "cancelled") return;
  target.status = "cancelled";

  if (target.source !== "redeem") {
    const client = db.clients.find((c) => c.id === target.client_id);
    if (client) {
      const prevVisit = db.visits.find(
        (v) =>
          v.client_id === client.id &&
          v.status === "valid" &&
          v.source !== "redeem"
      );
      client.stamps_count = Math.max(0, client.stamps_count - 1);
      client.total_visits = Math.max(0, client.total_visits - 1);
      client.last_cut = prevVisit ? prevVisit.cut_name : null;
      client.last_extras = prevVisit ? prevVisit.extras : [];
      client.last_visit_at = prevVisit ? prevVisit.created_at : null;
      client.next_reminder_at = prevVisit
        ? new Date(
            new Date(prevVisit.created_at).getTime() +
              barber.reminder_days * 24 * 60 * 60 * 1000
          ).toISOString()
        : null;
    }
  }
  await writeLocalDb(db);
}

/**
 * Confirma el canje de premio (ej. llegó a 10/10 sellos):
 * Descuenta la meta de sellos y suma +1 a premios canjeados
 */
export async function redeemRewardByBarber(
  barber: Barber,
  clientId: string
): Promise<Client> {
  const goal = Math.max(1, barber.rewards_goal || 10);
  const supabase = getSupabase();

  if (supabase) {
    const { data: client, error } = await supabase
      .from("clients")
      .select("*")
      .eq("id", clientId)
      .eq("barber_id", barber.id)
      .maybeSingle();

    if (error || !client) throw new Error("Cliente no encontrado.");
    if (client.stamps_count < goal) {
      throw new Error(
        `Al cliente aún le faltan ${goal - client.stamps_count} sellos para el premio.`
      );
    }

    const { data: updated, error: upErr } = await supabase
      .from("clients")
      .update({
        stamps_count: Math.max(0, client.stamps_count - goal),
        rewards_redeemed: (client.rewards_redeemed || 0) + 1,
      })
      .eq("id", client.id)
      .select("*")
      .single();

    if (upErr || !updated) {
      throw new Error(upErr?.message || "No se pudo canjear el premio.");
    }

    await supabase.from("visits").insert({
      barber_id: barber.id,
      client_id: client.id,
      cut_name: `🎁 Canje: ${barber.reward_description}`,
      is_custom_cut: false,
      extras: [],
      source: "redeem",
      status: "valid",
    });

    return updated as Client;
  }

  const db = await readLocalDb();
  const client = db.clients.find(
    (c) => c.id === clientId && c.barber_id === barber.id
  );
  if (!client) throw new Error("Cliente no encontrado.");
  if (client.stamps_count < goal) {
    throw new Error("El cliente aún no alcanza la meta de sellos.");
  }

  client.stamps_count = Math.max(0, client.stamps_count - goal);
  client.rewards_redeemed = (client.rewards_redeemed || 0) + 1;
  db.visits.unshift({
    id: generateId(),
    barber_id: barber.id,
    client_id: client.id,
    cut_name: `🎁 Canje: ${barber.reward_description}`,
    is_custom_cut: false,
    extras: [],
    source: "redeem",
    status: "valid",
    created_at: new Date().toISOString(),
  });
  await writeLocalDb(db);
  return client;
}

export async function toggleClientBlocked(
  barber: Barber,
  clientId: string,
  blocked: boolean
): Promise<Client> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("clients")
      .update({ is_blocked: blocked })
      .eq("id", clientId)
      .eq("barber_id", barber.id)
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Error al actualizar.");
    return data as Client;
  }

  const db = await readLocalDb();
  const client = db.clients.find(
    (c) => c.id === clientId && c.barber_id === barber.id
  );
  if (!client) throw new Error("Cliente no encontrado.");
  client.is_blocked = blocked;
  await writeLocalDb(db);
  return client;
}

export interface UpdateBarberSettingsInput {
  name?: string;
  shop_name?: string | null;
  phone?: string;
  access_pin?: string;
  logo_url?: string | null;
  theme_color?: string;
  cuts_catalog?: string[];
  extras_catalog?: string[];
  rewards_enabled?: boolean;
  rewards_goal?: number;
  reward_description?: string;
  reminder_days?: number;
  cooldown_days?: number;
  instagram_url?: string | null;
  tiktok_url?: string | null;
  show_whatsapp?: boolean;
}

export async function updateBarberSettings(
  barber: Barber,
  updates: UpdateBarberSettingsInput
): Promise<Barber> {
  const payload: UpdateBarberSettingsInput = {};

  if (updates.name !== undefined && updates.name.trim().length >= 2) {
    payload.name = updates.name.trim();
  }
  if (updates.shop_name !== undefined) {
    payload.shop_name = updates.shop_name?.trim() || null;
  }
  if (updates.phone !== undefined) {
    const cleanPhone = updates.phone.replace(/\D/g, "");
    if (!isValidPeruPhone(cleanPhone)) {
      throw new Error("El WhatsApp del barbero debe tener 9 dígitos y empezar con 9.");
    }
    payload.phone = cleanPhone;
  }
  if (updates.access_pin !== undefined && updates.access_pin.trim().length >= 4) {
    payload.access_pin = updates.access_pin.trim();
  }
  if (updates.logo_url !== undefined) {
    payload.logo_url = updates.logo_url?.trim() || null;
  }
  if (updates.theme_color !== undefined && /^#[0-9a-fA-F]{6}$/.test(updates.theme_color)) {
    payload.theme_color = updates.theme_color;
  }
  if (Array.isArray(updates.cuts_catalog) && updates.cuts_catalog.length > 0) {
    payload.cuts_catalog = updates.cuts_catalog.map((c) => c.trim()).filter(Boolean);
  }
  if (Array.isArray(updates.extras_catalog)) {
    payload.extras_catalog = updates.extras_catalog.map((e) => e.trim()).filter(Boolean);
  }
  if (typeof updates.rewards_enabled === "boolean") {
    payload.rewards_enabled = updates.rewards_enabled;
  }
  if (updates.rewards_goal !== undefined) {
    payload.rewards_goal = Math.min(30, Math.max(2, Number(updates.rewards_goal) || 10));
  }
  if (updates.reward_description !== undefined && updates.reward_description.trim()) {
    payload.reward_description = updates.reward_description.trim();
  }
  if (updates.reminder_days !== undefined) {
    payload.reminder_days = Math.min(60, Math.max(3, Number(updates.reminder_days) || 14));
  }
  if (updates.cooldown_days !== undefined) {
    payload.cooldown_days = Math.min(15, Math.max(1, Number(updates.cooldown_days) || 3));
  }
  if (updates.instagram_url !== undefined) {
    payload.instagram_url = updates.instagram_url?.trim() || null;
  }
  if (updates.tiktok_url !== undefined) {
    payload.tiktok_url = updates.tiktok_url?.trim() || null;
  }
  if (typeof updates.show_whatsapp === "boolean") {
    payload.show_whatsapp = updates.show_whatsapp;
  }

  const supabase = getSupabase();
  if (supabase) {
    let { data, error } = await supabase
      .from("barbers")
      .update(payload)
      .eq("id", barber.id)
      .select("*")
      .single();

    if (error && error.message.includes("show_whatsapp")) {
      const { show_whatsapp: _sw, ...fallbackPayload } = payload;
      void _sw;
      const retry = await supabase
        .from("barbers")
        .update(fallbackPayload)
        .eq("id", barber.id)
        .select("*")
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) {
      throw new Error(error?.message || "No se pudo guardar la configuración.");
    }
    return data as Barber;
  }

  const db = await readLocalDb();
  const updated: Barber = { ...barber, ...payload };
  db.barbers = db.barbers.map((b) => (b.id === barber.id ? updated : b));
  await writeLocalDb(db);
  return updated;
}

export function generateId(): string {
  return crypto.randomUUID();
}

// ============================================================================
// FUNCIONES EXCLUSIVAS SUPER-ADMIN (CJTP SYSTEMS)
// ============================================================================

export function slugifyBarberName(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function isBarberPending(barber: Barber): boolean {
  return (
    barber.approval_status === "pending" ||
    barber.tiktok_url === "__PENDING__"
  );
}

export interface BarberWithMetrics extends Barber {
  clients_count: number;
  valid_visits_count: number;
}

export interface SuperAdminOverview {
  barbers: BarberWithMetrics[];
  announcement: string;
  totals: {
    totalBarbers: number;
    activeBarbers: number;
    pausedBarbers: number;
    pendingBarbers: number;
    totalClients: number;
    totalValidVisits: number;
  };
}

export async function getSystemAnnouncement(): Promise<string> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", "barber_announcement")
      .maybeSingle();
    if (!error && data) {
      return (data as { value: string }).value || "";
    }
    return "";
  }
  return "";
}

export async function setSystemAnnouncement(message: string): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from("system_settings").upsert(
      {
        key: "barber_announcement",
        value: message.trim(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );
    if (error) {
      throw new Error(error.message);
    }
  }
}

export async function getSuperAdminOverview(): Promise<SuperAdminOverview> {
  const supabase = getSupabase();
  const announcement = await getSystemAnnouncement();

  if (supabase) {
    const [barbersRes, clientsRes, visitsRes] = await Promise.all([
      supabase
        .from("barbers")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("clients").select("id, barber_id"),
      supabase.from("visits").select("id, barber_id, status, source"),
    ]);

    if (barbersRes.error) throw new Error(barbersRes.error.message);
    if (clientsRes.error) throw new Error(clientsRes.error.message);
    if (visitsRes.error) throw new Error(visitsRes.error.message);

    const barbers = (barbersRes.data || []) as Barber[];
    const clients = (clientsRes.data || []) as { id: string; barber_id: string }[];
    const visits = (visitsRes.data || []) as {
      id: string;
      barber_id: string;
      status: string;
      source: string;
    }[];

    const clientCountByBarber = new Map<string, number>();
    for (const c of clients) {
      clientCountByBarber.set(
        c.barber_id,
        (clientCountByBarber.get(c.barber_id) || 0) + 1
      );
    }

    const validVisits = visits.filter(
      (v) => v.status === "valid" && v.source !== "redeem"
    );
    const visitCountByBarber = new Map<string, number>();
    for (const v of validVisits) {
      visitCountByBarber.set(
        v.barber_id,
        (visitCountByBarber.get(v.barber_id) || 0) + 1
      );
    }

    const enriched: BarberWithMetrics[] = barbers.map((b) => ({
      ...b,
      clients_count: clientCountByBarber.get(b.id) || 0,
      valid_visits_count: visitCountByBarber.get(b.id) || 0,
    }));

    const pendingBarbers = enriched.filter((b) => isBarberPending(b)).length;
    const activeBarbers = enriched.filter(
      (b) => b.is_active && !isBarberPending(b)
    ).length;

    return {
      barbers: enriched,
      announcement,
      totals: {
        totalBarbers: enriched.length,
        activeBarbers,
        pausedBarbers: Math.max(
          0,
          enriched.length - activeBarbers - pendingBarbers
        ),
        pendingBarbers,
        totalClients: clients.length,
        totalValidVisits: validVisits.length,
      },
    };
  }

  const db = await readLocalDb();
  const validVisits = db.visits.filter(
    (v) => v.status === "valid" && v.source !== "redeem"
  );
  const enriched: BarberWithMetrics[] = db.barbers.map((b) => ({
    ...b,
    clients_count: db.clients.filter((c) => c.barber_id === b.id).length,
    valid_visits_count: validVisits.filter((v) => v.barber_id === b.id).length,
  }));
  const pendingBarbers = enriched.filter((b) => isBarberPending(b)).length;
  const activeBarbers = enriched.filter(
    (b) => b.is_active && !isBarberPending(b)
  ).length;

  return {
    barbers: enriched,
    announcement,
    totals: {
      totalBarbers: enriched.length,
      activeBarbers,
      pausedBarbers: Math.max(
        0,
        enriched.length - activeBarbers - pendingBarbers
      ),
      pendingBarbers,
      totalClients: db.clients.length,
      totalValidVisits: validVisits.length,
    },
  };
}

export interface CreateBarberAdminInput {
  name: string;
  slug?: string;
  shop_name?: string;
  phone: string;
  access_pin: string;
  theme_color?: string;
  rewards_enabled?: boolean;
}

export async function createBarberByAdmin(
  input: CreateBarberAdminInput
): Promise<Barber> {
  const cleanName = input.name.trim();
  if (cleanName.length < 2) {
    throw new Error("Ingresa el nombre artístico del barbero.");
  }

  const cleanSlug = slugifyBarberName(input.slug || cleanName);
  if (cleanSlug.length < 2) {
    throw new Error("El identificador URL (slug) no es válido.");
  }

  const cleanPhone = input.phone.replace(/\D/g, "");
  if (!isValidPeruPhone(cleanPhone)) {
    throw new Error("El celular del barbero debe tener 9 dígitos y empezar con 9.");
  }

  const cleanPin = input.access_pin.trim();
  if (cleanPin.length < 4) {
    throw new Error("El PIN debe tener al menos 4 caracteres.");
  }

  const existing = await getBarberBySlug(cleanSlug);
  if (existing) {
    throw new Error(
      `Ya existe un barbero con el enlace /b/${cleanSlug}. Elige otro identificador.`
    );
  }

  const themeColor =
    input.theme_color && /^#[0-9a-fA-F]{6}$/.test(input.theme_color)
      ? input.theme_color
      : "#f59e0b";

  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("barbers")
      .insert({
        slug: cleanSlug,
        name: cleanName,
        shop_name: input.shop_name?.trim() || null,
        phone: cleanPhone,
        access_pin: cleanPin,
        theme_color: themeColor,
        cuts_catalog: DEFAULT_CUTS_CATALOG,
        extras_catalog: DEFAULT_EXTRAS_CATALOG,
        rewards_enabled: input.rewards_enabled ?? true,
        rewards_goal: 10,
        reward_description: "Corte #11 Gratis",
        reminder_days: 14,
        cooldown_days: 3,
        is_active: true,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "No se pudo crear el barbero.");
    }
    return data as Barber;
  }

  const db = await readLocalDb();
  const created: Barber = {
    id: generateId(),
    slug: cleanSlug,
    name: cleanName,
    shop_name: input.shop_name?.trim() || null,
    phone: cleanPhone,
    access_pin: cleanPin,
    logo_url: null,
    theme_color: themeColor,
    cuts_catalog: DEFAULT_CUTS_CATALOG,
    extras_catalog: DEFAULT_EXTRAS_CATALOG,
    rewards_enabled: input.rewards_enabled ?? true,
    rewards_goal: 10,
    reward_description: "Corte #11 Gratis",
    reminder_days: 14,
    cooldown_days: 3,
    instagram_url: null,
    tiktok_url: null,
    is_active: true,
    created_at: new Date().toISOString(),
  };
  db.barbers.unshift(created);
  await writeLocalDb(db);
  return created;
}

export async function updateBarberAdminControl(
  barberId: string,
  updates: { is_active?: boolean; access_pin?: string }
): Promise<void> {
  const payload: { is_active?: boolean; access_pin?: string } = {};
  if (typeof updates.is_active === "boolean") {
    payload.is_active = updates.is_active;
  }
  if (updates.access_pin !== undefined) {
    const pin = updates.access_pin.trim();
    if (pin.length < 4) {
      throw new Error("El nuevo PIN debe tener al menos 4 caracteres.");
    }
    payload.access_pin = pin;
  }

  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase
      .from("barbers")
      .update(payload)
      .eq("id", barberId);
    if (error) throw new Error(error.message);
    return;
  }

  const db = await readLocalDb();
  db.barbers = db.barbers.map((b) =>
    b.id === barberId ? { ...b, ...payload } : b
  );
  await writeLocalDb(db);
}

export async function deleteBarberByAdmin(barberId: string): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase.from("barbers").delete().eq("id", barberId);
    if (error) throw new Error(error.message);
    return;
  }

  const db = await readLocalDb();
  db.barbers = db.barbers.filter((b) => b.id !== barberId);
  db.clients = db.clients.filter((c) => c.barber_id !== barberId);
  db.visits = db.visits.filter((v) => v.barber_id !== barberId);
  await writeLocalDb(db);
}

export async function approveBarberByAdmin(barberId: string): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    const { error } = await supabase
      .from("barbers")
      .update({
        is_active: true,
        approval_status: "approved",
        tiktok_url: null,
      })
      .eq("id", barberId);

    if (error && (error.message.includes("approval_status") || error.message.includes("email"))) {
      const retry = await supabase
        .from("barbers")
        .update({ is_active: true, tiktok_url: null })
        .eq("id", barberId);
      if (retry.error) throw new Error(retry.error.message);
      return;
    }
    if (error) throw new Error(error.message);
    return;
  }

  const db = await readLocalDb();
  db.barbers = db.barbers.map((b) =>
    b.id === barberId
      ? { ...b, is_active: true, approval_status: "approved", tiktok_url: null }
      : b
  );
  await writeLocalDb(db);
}

export interface SubmitBarberApplicationInput {
  name: string;
  phone: string;
  email?: string;
  socialProof: string;
  accessPin: string;
  themeColor?: string;
  rewardsEnabled?: boolean;
}

export async function submitBarberApplication(
  input: SubmitBarberApplicationInput
): Promise<Barber> {
  const cleanName = input.name.trim();
  if (cleanName.length < 2 || cleanName.length > 45) {
    throw new Error("Escribe tu nombre artístico (entre 2 y 45 caracteres).");
  }

  const cleanPhone = input.phone.replace(/\D/g, "");
  if (!isValidPeruPhone(cleanPhone)) {
    throw new Error("Ingresa un celular válido de 9 dígitos empezando con 9.");
  }

  const cleanEmail = (input.email || "").trim().toLowerCase() || null;
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error("El correo electrónico no tiene un formato válido.");
  }

  const cleanSocial = input.socialProof.trim();
  if (cleanSocial.length < 3 || cleanSocial.length > 120) {
    throw new Error(
      "Indica tu @usuario de Instagram/TikTok o quién te refirió para verificar tu estación."
    );
  }

  const cleanPin = input.accessPin.trim();
  if (!/^\d{4}$/.test(cleanPin)) {
    throw new Error("Elige un PIN numérico de exactamente 4 dígitos.");
  }

  const allBarbers = await listBarbers();
  const duplicatePhone = allBarbers.find((b) => b.phone === cleanPhone);
  if (duplicatePhone) {
    throw new Error(
      "Este número ya tiene una estación registrada o en revisión."
    );
  }

  let baseSlug = slugifyBarberName(cleanName);
  if (baseSlug.length < 2) baseSlug = `barbero-${cleanPhone.slice(-4)}`;
  if (allBarbers.some((b) => b.slug === baseSlug)) {
    baseSlug = `${baseSlug}-${cleanPhone.slice(-3)}`;
  }

  const themeColor =
    input.themeColor && /^#[0-9a-fA-F]{6}$/.test(input.themeColor)
      ? input.themeColor
      : "#f59e0b";

  const supabase = getSupabase();
  if (supabase) {
    let { data, error } = await supabase
      .from("barbers")
      .insert({
        slug: baseSlug,
        name: cleanName,
        shop_name: null,
        phone: cleanPhone,
        email: cleanEmail,
        access_pin: cleanPin,
        theme_color: themeColor,
        cuts_catalog: DEFAULT_CUTS_CATALOG,
        extras_catalog: DEFAULT_EXTRAS_CATALOG,
        rewards_enabled: input.rewardsEnabled ?? true,
        rewards_goal: 10,
        reward_description: "Corte #11 Gratis",
        reminder_days: 14,
        cooldown_days: 3,
        instagram_url: cleanSocial,
        tiktok_url: "__PENDING__",
        is_active: false,
        approval_status: "pending",
      })
      .select("*")
      .single();

    if (error && (error.message.includes("approval_status") || error.message.includes("email"))) {
      const retry = await supabase
        .from("barbers")
        .insert({
          slug: baseSlug,
          name: cleanName,
          shop_name: null,
          phone: cleanPhone,
          access_pin: cleanPin,
          theme_color: themeColor,
          cuts_catalog: DEFAULT_CUTS_CATALOG,
          extras_catalog: DEFAULT_EXTRAS_CATALOG,
          rewards_enabled: input.rewardsEnabled ?? true,
          rewards_goal: 10,
          reward_description: "Corte #11 Gratis",
          reminder_days: 14,
          cooldown_days: 3,
          instagram_url: cleanSocial,
          tiktok_url: "__PENDING__",
          is_active: false,
        })
        .select("*")
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) {
      throw new Error(error?.message || "No se pudo enviar tu solicitud.");
    }
    return data as Barber;
  }

  const db = await readLocalDb();
  const created: Barber = {
    id: generateId(),
    slug: baseSlug,
    name: cleanName,
    shop_name: null,
    phone: cleanPhone,
    access_pin: cleanPin,
    logo_url: null,
    theme_color: themeColor,
    cuts_catalog: DEFAULT_CUTS_CATALOG,
    extras_catalog: DEFAULT_EXTRAS_CATALOG,
    rewards_enabled: input.rewardsEnabled ?? true,
    rewards_goal: 10,
    reward_description: "Corte #11 Gratis",
    reminder_days: 14,
    cooldown_days: 3,
    instagram_url: cleanSocial,
    tiktok_url: "__PENDING__",
    is_active: false,
    approval_status: "pending",
    show_whatsapp: true,
    created_at: new Date().toISOString(),
  };
  db.barbers.unshift(created);
  await writeLocalDb(db);
  return created;
}


// ============================================================================
// COLA VIRTUAL INTELIGENTE & SEMÁFORO DE SILLA (KORTA)
// ============================================================================

export function estimateCutMinutes(
  cutName: string,
  defaultMinutes = 35
): number {
  const lower = cutName.toLowerCase();
  if (lower.includes("diseño") || lower.includes("diseno")) return 55;
  if (lower.includes("barba")) return 50;
  if (lower.includes("clásico") || lower.includes("clasico")) return 30;
  if (lower.includes("cejas")) return 20;
  return Math.max(20, Math.min(90, defaultMinutes || 35));
}

export interface QueueSummary {
  chairStatus: ChairStatus;
  waitingCount: number;
  estimatedWaitMinutes: number;
  entries: QueueEntry[];
}

export async function getBarberQueueSummary(
  barber: Barber
): Promise<QueueSummary> {
  const chairStatus: ChairStatus = barber.chair_status || "free";
  const defaultMin = barber.default_cut_minutes || 35;
  const supabase = getSupabase();

  let entries: QueueEntry[] = [];

  if (supabase) {
    const { data, error } = await supabase
      .from("queue_entries")
      .select("*")
      .eq("barber_id", barber.id)
      .in("status", ["waiting", "in_chair"])
      .order("created_at", { ascending: true });

    if (!error && data) {
      entries = data as QueueEntry[];
    }
  }

  let estimatedWaitMinutes = entries.reduce(
    (acc, item) => acc + (item.estimated_minutes || defaultMin),
    0
  );

  // Si la silla está ocupada sin QR (walk-in), sumamos el tiempo restante estimado
  if (chairStatus === "busy" && !entries.some((e) => e.status === "in_chair")) {
    const elapsedMin = barber.busy_since
      ? Math.floor((Date.now() - new Date(barber.busy_since).getTime()) / 60000)
      : 0;
    const remaining = Math.max(10, defaultMin - Math.max(0, elapsedMin));
    estimatedWaitMinutes += remaining;
  }

  return {
    chairStatus,
    waitingCount: entries.filter((e) => e.status === "waiting").length,
    estimatedWaitMinutes,
    entries,
  };
}

export async function joinBarberQueue(
  barber: Barber,
  input: { phone: string; name: string; cutName: string }
): Promise<QueueSummary> {
  const cleanPhone = input.phone.replace(/\D/g, "");
  if (!isValidPeruPhone(cleanPhone)) {
    throw new Error("Ingresa un celular válido de 9 dígitos empezando con 9.");
  }

  const cleanName = input.name.trim();
  if (cleanName.length < 2) {
    throw new Error("Ingresa tu nombre o apodo para anotarte en la fila.");
  }

  const cleanCut = input.cutName.trim() || "Fade";
  const estMinutes = estimateCutMinutes(
    cleanCut,
    barber.default_cut_minutes || 35
  );

  const supabase = getSupabase();
  if (!supabase) {
    throw new Error("Cola virtual disponible solo con Supabase conectado.");
  }

  const { data: existing } = await supabase
    .from("queue_entries")
    .select("id")
    .eq("barber_id", barber.id)
    .eq("client_phone", cleanPhone)
    .in("status", ["waiting", "in_chair"])
    .maybeSingle();

  if (existing) {
    throw new Error("Ya tienes un turno activo en esta fila.");
  }

  const { error } = await supabase.from("queue_entries").insert({
    barber_id: barber.id,
    client_phone: cleanPhone,
    client_name: cleanName,
    cut_name: cleanCut,
    estimated_minutes: estMinutes,
    status: "waiting",
  });

  if (error) {
    throw new Error(error.message);
  }

  return getBarberQueueSummary(barber);
}

export async function leaveBarberQueue(
  barber: Barber,
  phone: string
): Promise<QueueSummary> {
  const cleanPhone = phone.replace(/\D/g, "");
  const supabase = getSupabase();
  if (supabase && cleanPhone) {
    await supabase
      .from("queue_entries")
      .update({ status: "cancelled" })
      .eq("barber_id", barber.id)
      .eq("client_phone", cleanPhone)
      .in("status", ["waiting", "in_chair"]);
  }
  return getBarberQueueSummary(barber);
}

export async function setBarberChairStatus(
  barber: Barber,
  status: ChairStatus
): Promise<Barber> {
  const supabase = getSupabase();
  const payload = {
    chair_status: status,
    busy_since: status === "busy" ? new Date().toISOString() : null,
  };

  if (supabase) {
    const { data, error } = await supabase
      .from("barbers")
      .update(payload)
      .eq("id", barber.id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data as Barber;
  }

  return { ...barber, ...payload };
}

export async function updateQueueEntryStatus(
  barber: Barber,
  entryId: string,
  status: QueueStatus
): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  const { error } = await supabase
    .from("queue_entries")
    .update({ status })
    .eq("id", entryId)
    .eq("barber_id", barber.id);

  if (error) throw new Error(error.message);
}

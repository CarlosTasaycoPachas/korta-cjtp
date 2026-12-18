export type VisitSource = "qr" | "manual" | "redeem";
export type VisitStatus = "valid" | "cancelled";
export type BarberApprovalStatus = "pending" | "approved";
export type ChairStatus = "free" | "busy" | "break";
export type QueueStatus = "waiting" | "in_chair" | "done" | "cancelled";

export interface QueueEntry {
  id: string;
  barber_id: string;
  client_phone: string;
  client_name: string;
  cut_name: string;
  estimated_minutes: number;
  status: QueueStatus;
  created_at: string;
}

export interface Barber {
  id: string;
  slug: string;
  name: string;
  shop_name: string | null;
  phone: string;
  email?: string | null;
  access_pin: string;
  logo_url: string | null;
  theme_color: string;
  cuts_catalog: string[];
  extras_catalog: string[];
  rewards_enabled: boolean;
  rewards_goal: number;
  reward_description: string;
  reminder_days: number;
  cooldown_days: number;
  instagram_url: string | null;
  tiktok_url: string | null;
  is_active: boolean;
  approval_status?: BarberApprovalStatus;
  show_whatsapp?: boolean;
  chair_status?: ChairStatus;
  busy_since?: string | null;
  default_cut_minutes?: number;
  created_at: string;
}

export interface Client {
  id: string;
  barber_id: string;
  phone: string;
  name: string;
  stamps_count: number;
  total_visits: number;
  rewards_redeemed: number;
  last_cut: string | null;
  last_extras: string[];
  last_visit_at: string | null;
  next_reminder_at: string | null;
  reminder_sent: boolean;
  is_blocked: boolean;
  created_at: string;
}

export interface Visit {
  id: string;
  barber_id: string;
  client_id: string;
  cut_name: string;
  is_custom_cut: boolean;
  extras: string[];
  source: VisitSource;
  status: VisitStatus;
  created_at: string;
  clients?: Pick<Client, "id" | "name" | "phone" | "stamps_count">;
}

export interface PushSubscriptionRecord {
  id: string;
  client_id: string;
  barber_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_agent: string | null;
  created_at: string;
}

export interface AdminPushSubscriptionRecord {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_agent: string | null;
  created_at: string;
}

export const DEFAULT_CUTS_CATALOG = [
  "Low Fade",
  "Mid Fade",
  "High Fade",
  "Taper Fade",
  "Mullet",
  "Clásico",
];

export const DEFAULT_EXTRAS_CATALOG = ["+ Barba", "+ Cejas", "+ Diseño"];

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function getSupabaseEnv() {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  const activeKey =
    typeof window === "undefined" && serviceRoleKey ? serviceRoleKey : anonKey;

  const isConfigured =
    url.startsWith("https://") &&
    url.includes(".supabase.co") &&
    activeKey.length > 20;

  return {
    url,
    anonKey,
    serviceRoleKey,
    activeKey,
    usingServiceRole: Boolean(serviceRoleKey),
    isConfigured,
  };
}

let cachedClient: SupabaseClient | null = null;
let cachedKeyUsed = "";

export function getSupabase(): SupabaseClient | null {
  const { url, activeKey, isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return null;
  }

  if (!cachedClient || cachedKeyUsed !== activeKey) {
    cachedClient = createClient(url, activeKey, {
      auth: { persistSession: false },
    });
    cachedKeyUsed = activeKey;
  }

  return cachedClient;
}

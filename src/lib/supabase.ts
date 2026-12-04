import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function getSupabaseEnv() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  const isConfigured =
    url.startsWith("https://") &&
    url.includes(".supabase.co") &&
    anonKey.length > 20;

  return {
    url,
    anonKey,
    serviceRoleKey,
    isConfigured,
  };
}

let cachedClient: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  const { url, anonKey, serviceRoleKey, isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return null;
  }

  // En servidor usamos service_role si existe; si no, usamos anon key
  const keyToUse =
    typeof window === "undefined" && serviceRoleKey ? serviceRoleKey : anonKey;

  if (!cachedClient) {
    cachedClient = createClient(url, keyToUse, {
      auth: { persistSession: false },
    });
  }

  return cachedClient;
}

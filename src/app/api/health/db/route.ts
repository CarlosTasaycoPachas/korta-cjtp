import fs from "node:fs/promises";
import path from "node:path";
import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { getSupabase, getSupabaseEnv } from "@/lib/supabase";
import { readLocalDb } from "@/lib/korta-store";

export async function GET(req: NextRequest) {
  await connection();

  if (process.env.NODE_ENV === "production") {
    const expected = (process.env.KORTA_ADMIN_PIN || "").trim();
    const provided = (req.headers.get("x-admin-pin") || "").trim();
    if (!expected || provided !== expected) {
      return Response.json(
        { error: "Diagnóstico deshabilitado en producción." },
        { status: 403 }
      );
    }
  }

  const schemaPath = path.join(process.cwd(), "supabase", "schema.sql");
  let sqlScript = "";
  try {
    sqlScript = await fs.readFile(schemaPath, "utf-8");
  } catch {
    sqlScript = "-- No se encontró supabase/schema.sql";
  }

  const env = getSupabaseEnv();

  if (!env.isConfigured) {
    const localDb = await readLocalDb();
    return Response.json({
      mode: "local-fallback",
      configured: false,
      schemaReady: false,
      barberCount: localDb.barbers.length,
      sampleBarber: localDb.barbers[0] ?? null,
      message:
        "Aún no has pegado tus llaves en .env.local. Mientras tanto, el modo local de respaldo está activo en tu laptop para que nada se detenga.",
      sqlScript,
    });
  }

  const supabase = getSupabase();
  if (!supabase) {
    return Response.json({
      mode: "local-fallback",
      configured: false,
      schemaReady: false,
      barberCount: 0,
      sampleBarber: null,
      message: "No se pudo inicializar el cliente de Supabase.",
      sqlScript,
    });
  }

  const { data, error, count } = await supabase
    .from("barbers")
    .select("id, slug, name, theme_color, is_active", { count: "exact" })
    .limit(5);

  if (error) {
    return Response.json({
      mode: "supabase",
      configured: true,
      schemaReady: false,
      barberCount: 0,
      sampleBarber: null,
      error: error.message,
      message:
        "¡Conectado a tu proyecto Supabase! Solo falta ejecutar el script SQL en el SQL Editor de Supabase para crear las 4 tablas.",
      sqlScript,
    });
  }

  return Response.json({
    mode: "supabase",
    configured: true,
    schemaReady: true,
    barberCount: count ?? data?.length ?? 0,
    sampleBarber: data?.[0] ?? null,
    message:
      "¡Conexión 100% operativa con Supabase en la nube! Las tablas de KORTA están creadas y listas.",
    sqlScript,
  });
}

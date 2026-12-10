import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { readLocalDb } from "@/lib/korta-store";
import { checkRateLimit, getClientIp, resetRateLimit } from "@/lib/security";

export async function GET(req: NextRequest) {
  await connection();

  const ip = getClientIp(req);
  const expected = (process.env.KORTA_ADMIN_PIN || "cjtp2026").trim();
  const provided = (req.headers.get("x-admin-pin") || "").trim();

  if (!provided || provided !== expected) {
    const rl = checkRateLimit(`admin-backup-fail:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return Response.json(
        { error: "Demasiados intentos fallidos." },
        { status: 429 }
      );
    }
    return Response.json({ error: "No autorizado." }, { status: 401 });
  }

  resetRateLimit(`admin-backup-fail:${ip}`);

  try {
    const supabase = getSupabase();
    if (supabase) {
      const [barbers, clients, visits, settings] = await Promise.all([
        supabase.from("barbers").select("*"),
        supabase.from("clients").select("*"),
        supabase.from("visits").select("*"),
        supabase.from("system_settings").select("*"),
      ]);

      if (barbers.error) throw new Error(barbers.error.message);
      if (clients.error) throw new Error(clients.error.message);
      if (visits.error) throw new Error(visits.error.message);

      const backupPayload = {
        exported_at: new Date().toISOString(),
        source: "supabase",
        data: {
          barbers: barbers.data || [],
          clients: clients.data || [],
          visits: visits.data || [],
          system_settings: settings.data || [],
        },
      };

      return new Response(JSON.stringify(backupPayload, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="korta-backup-${new Date()
            .toISOString()
            .slice(0, 10)}.json"`,
        },
      });
    }

    const local = await readLocalDb();
    const backupPayload = {
      exported_at: new Date().toISOString(),
      source: "local-fallback",
      data: local,
    };

    return new Response(JSON.stringify(backupPayload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="korta-backup-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error generando respaldo.";
    return Response.json({ error: message }, { status: 500 });
  }
}

import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { processDueRemindersCron } from "@/lib/web-push";

export async function GET(req: NextRequest) {
  await connection();

  const cronSecret = (process.env.CRON_SECRET || "").trim();
  const adminPin = (process.env.KORTA_ADMIN_PIN || "cjtp2026").trim();
  const authHeader = (req.headers.get("authorization") || "").trim();
  const providedAdminPin = (req.headers.get("x-admin-pin") || "").trim();

  // Si CRON_SECRET está configurado en producción, exigimos Bearer CRON_SECRET o x-admin-pin
  if (cronSecret) {
    const validBearer = authHeader === `Bearer ${cronSecret}`;
    const validAdmin = providedAdminPin === adminPin;
    if (!validBearer && !validAdmin) {
      return Response.json({ error: "No autorizado." }, { status: 401 });
    }
  }

  try {
    const summary = await processDueRemindersCron();
    return Response.json({
      ok: true,
      executedAt: new Date().toISOString(),
      ...summary,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error ejecutando recordatorios.";
    return Response.json({ error: message }, { status: 500 });
  }
}

import type { NextRequest } from "next/server";
import {
  saveAdminPushSubscription,
  sendWebPushToSuperAdmin,
} from "@/lib/web-push";

export async function POST(req: NextRequest) {
  const expected = (process.env.KORTA_ADMIN_PIN || "cjtp2026").trim();
  const provided = (req.headers.get("x-admin-pin") || "").trim();

  if (!provided || provided !== expected) {
    return Response.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      subscription?: {
        endpoint?: string;
        keys?: { p256dh?: string; auth?: string };
      };
    };

    const sub = body.subscription;
    if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) {
      return Response.json(
        { error: "Datos de suscripción incompletos." },
        { status: 400 }
      );
    }

    await saveAdminPushSubscription({
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
      userAgent: req.headers.get("user-agent"),
    });

    await sendWebPushToSuperAdmin({
      title: "🛡️ Alertas CJTP Systems Activadas",
      body: "Te avisaremos en esta barra apenas un barbero nuevo solicite su estación KORTA.",
      url: "/admin",
      tag: "korta-admin-welcome",
    });

    return Response.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "No se pudo suscribir las alertas de Admin.";
    return Response.json({ error: message }, { status: 400 });
  }
}

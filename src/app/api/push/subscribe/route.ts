import type { NextRequest } from "next/server";
import { getBarberBySlug } from "@/lib/korta-store";
import { savePushSubscription, sendWebPushToClient } from "@/lib/web-push";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      barberSlug?: string;
      clientId?: string;
      clientName?: string;
      sendWelcomeTest?: boolean;
      subscription?: {
        endpoint?: string;
        keys?: { p256dh?: string; auth?: string };
      };
    };

    const slug = (body.barberSlug || "").trim();
    const clientId = (body.clientId || "").trim();
    const sub = body.subscription;

    if (
      !slug ||
      !clientId ||
      !sub?.endpoint ||
      !sub?.keys?.p256dh ||
      !sub?.keys?.auth
    ) {
      return Response.json(
        { error: "Datos de suscripción Web Push incompletos." },
        { status: 400 }
      );
    }

    const barber = await getBarberBySlug(slug);
    if (!barber) {
      return Response.json({ error: "Barbero no encontrado." }, { status: 404 });
    }

    await savePushSubscription({
      clientId,
      barberId: barber.id,
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
      userAgent: req.headers.get("user-agent"),
    });

    if (body.sendWelcomeTest) {
      await sendWebPushToClient(clientId, {
        title: `🔔 ¡Avisos activados con ${barber.name}!`,
        body: `Perfecto${
          body.clientName ? `, ${body.clientName}` : ""
        }. Te avisaremos aquí mismo en ${barber.reminder_days} días cuando toque mantener tu estilo fresco.`,
        url: `/b/${barber.slug}`,
        icon: barber.logo_url || "/korta-icon-192.png",
        tag: `korta-welcome-${clientId}`,
      });
    }

    return Response.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudo guardar la suscripción.";
    return Response.json({ error: message }, { status: 500 });
  }
}

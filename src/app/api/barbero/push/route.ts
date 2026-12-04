import type { NextRequest } from "next/server";
import { requireAuthenticatedBarber } from "@/lib/barber-auth";
import { sendWebPushToClient } from "@/lib/web-push";

export async function POST(req: NextRequest) {
  try {
    const barber = await requireAuthenticatedBarber(req);
    const body = (await req.json()) as {
      clientId?: string;
      clientName?: string;
      lastCut?: string;
      stampsCount?: number;
    };

    if (!body.clientId) {
      return Response.json(
        { error: "Falta el identificador del cliente." },
        { status: 400 }
      );
    }

    const rewardPart = barber.rewards_enabled
      ? ` Llevas ${body.stampsCount ?? 0}/${barber.rewards_goal} sellos.`
      : "";

    const result = await sendWebPushToClient(body.clientId, {
      title: `💈 ${barber.name} te espera`,
      body: `¡Hola ${body.clientName || "crack"}! Ya toca mantener fresco tu ${
        body.lastCut || "corte"
      }.${rewardPart} Toca aquí para separar tu turno.`,
      url: `/b/${barber.slug}`,
      icon: barber.logo_url || "/korta-icon-192.png",
      tag: `korta-manual-${body.clientId}`,
    });

    if (result.sent === 0) {
      return Response.json(
        {
          error:
            "Este cliente aún no activó las notificaciones emergentes en su navegador. Usa el botón de WhatsApp.",
        },
        { status: 400 }
      );
    }

    return Response.json({ ok: true, sent: result.sent });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudo enviar la notificación.";
    return Response.json({ error: message }, { status: 400 });
  }
}

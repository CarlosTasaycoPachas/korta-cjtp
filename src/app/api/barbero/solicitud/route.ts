import type { NextRequest } from "next/server";
import { submitBarberApplication } from "@/lib/korta-store";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { sendWebPushToSuperAdmin } from "@/lib/web-push";
import { sendNewBarberEmailNotification } from "@/lib/email";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  // Capa 1 Anti-Spam: Máximo 2 solicitudes por IP cada hora
  const rl = checkRateLimit(`apply:${ip}`, 2, 60 * 60 * 1000);
  if (!rl.allowed) {
    return Response.json(
      {
        error:
          "Ya recibimos una solicitud reciente desde tu red. Intenta más tarde.",
      },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      email?: string;
      socialProof?: string;
      accessPin?: string;
      themeColor?: string;
      rewardsEnabled?: boolean;
      websiteHoneypot?: string;
      formOpenedAt?: number;
    };

    // Capa 2 Anti-Bots (Honeypot oculto): si viene lleno, descartamos en silencio
    if (body.websiteHoneypot && body.websiteHoneypot.trim().length > 0) {
      return Response.json({ ok: true });
    }

    // Capa 3 Anti-Bots (Velocidad inhumana < 2.5 segundos)
    if (
      body.formOpenedAt &&
      Date.now() - Number(body.formOpenedAt) < 2500
    ) {
      return Response.json({ ok: true });
    }

    const created = await submitBarberApplication({
      name: body.name || "",
      phone: body.phone || "",
      email: body.email,
      socialProof: body.socialProof || "",
      accessPin: body.accessPin || "",
      themeColor: body.themeColor,
      rewardsEnabled: body.rewardsEnabled,
    });

    // Notificación emergente instantánea al dispositivo del Super-Admin (CJTP Systems)
    await Promise.allSettled([
      sendWebPushToSuperAdmin({
        title: `🚀 Nueva solicitud KORTA: ${created.name}`,
        body: `Red/Referencia: ${created.instagram_url || "—"} • Toca para revisar y aprobar en /admin.`,
        url: "/admin",
        tag: `korta-new-barber-${created.id}`,
      }),
      sendNewBarberEmailNotification({
        name: created.name,
        phone: created.phone,
        slug: created.slug,
        socialProof: created.instagram_url || "—",
      }),
    ]);

    return Response.json({
      ok: true,
      slug: created.slug,
      name: created.name,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "No se pudo procesar tu solicitud.";
    return Response.json({ error: message }, { status: 400 });
  }
}

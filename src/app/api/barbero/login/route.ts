import type { NextRequest } from "next/server";
import {
  authenticateBarber,
  getBarberDashboardData,
  isBarberPending,
} from "@/lib/korta-store";
import { checkRateLimit, getClientIp, resetRateLimit } from "@/lib/security";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`barber-login:${ip}`, 6, 10 * 60 * 1000);
  if (!rl.allowed) {
    return Response.json(
      {
        error: `Demasiados intentos. Por seguridad espera ${Math.ceil(
          rl.retryAfterSec / 60
        )} minutos.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as {
      identifier?: string;
      pin?: string;
    };

    const barber = await authenticateBarber(
      body.identifier || "",
      body.pin || ""
    );

    if (!barber) {
      return Response.json(
        {
          error:
            "Usuario/celular o PIN incorrectos. Verifica tus datos de acceso.",
        },
        { status: 401 }
      );
    }

    if (isBarberPending(barber)) {
      return Response.json(
        {
          error:
            "⏳ Tu estación está en revisión de seguridad por KORTA. Apenas sea verificada podrás ingresar con este mismo PIN.",
        },
        { status: 403 }
      );
    }

    resetRateLimit(`barber-login:${ip}`);
    const dashboard = await getBarberDashboardData(barber);
    return Response.json(dashboard);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al iniciar sesión.";
    return Response.json({ error: message }, { status: 500 });
  }
}

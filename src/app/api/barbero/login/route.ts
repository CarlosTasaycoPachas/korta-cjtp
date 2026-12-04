import type { NextRequest } from "next/server";
import { authenticateBarber, getBarberDashboardData } from "@/lib/korta-store";

export async function POST(req: NextRequest) {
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

    const dashboard = await getBarberDashboardData(barber);
    return Response.json(dashboard);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al iniciar sesión.";
    return Response.json({ error: message }, { status: 500 });
  }
}

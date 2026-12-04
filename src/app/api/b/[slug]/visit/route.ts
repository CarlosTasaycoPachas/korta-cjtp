import type { NextRequest } from "next/server";
import { getBarberBySlug, registerQrVisit } from "@/lib/korta-store";

export async function POST(
  req: NextRequest,
  ctx: RouteContext<"/api/b/[slug]/visit">
) {
  const { slug } = await ctx.params;

  try {
    const barber = await getBarberBySlug(slug);
    if (!barber) {
      return Response.json({ error: "Barbero no encontrado." }, { status: 404 });
    }

    if (!barber.is_active) {
      return Response.json(
        { error: "Esta estación se encuentra pausada temporalmente." },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      phone?: string;
      name?: string;
      cutName?: string;
      extras?: string[];
    };

    const result = await registerQrVisit({
      barber,
      phone: body.phone || "",
      name: body.name,
      cutName: body.cutName || "",
      extras: body.extras || [],
    });

    return Response.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudo registrar la visita.";
    return Response.json({ error: message }, { status: 400 });
  }
}

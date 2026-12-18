import type { NextRequest } from "next/server";
import { connection } from "next/server";
import {
  getBarberBySlug,
  getBarberQueueSummary,
  joinBarberQueue,
  leaveBarberQueue,
} from "@/lib/korta-store";

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<"/api/b/[slug]/queue">
) {
  await connection();
  const { slug } = await ctx.params;

  try {
    const barber = await getBarberBySlug(slug);
    if (!barber || !barber.is_active) {
      return Response.json(
        { error: "Estación no disponible." },
        { status: 404 }
      );
    }

    const summary = await getBarberQueueSummary(barber);
    return Response.json(summary);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error de cola.";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  ctx: RouteContext<"/api/b/[slug]/queue">
) {
  const { slug } = await ctx.params;

  try {
    const barber = await getBarberBySlug(slug);
    if (!barber || !barber.is_active) {
      return Response.json(
        { error: "Estación no disponible." },
        { status: 404 }
      );
    }

    const body = (await req.json()) as {
      phone?: string;
      name?: string;
      cutName?: string;
    };

    const summary = await joinBarberQueue(barber, {
      phone: body.phone || "",
      name: body.name || "",
      cutName: body.cutName || "Fade",
    });

    return Response.json(summary);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudo anotar en la cola.";
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  ctx: RouteContext<"/api/b/[slug]/queue">
) {
  const { slug } = await ctx.params;
  const phone = (req.nextUrl.searchParams.get("phone") || "").trim();

  try {
    const barber = await getBarberBySlug(slug);
    if (!barber) {
      return Response.json({ error: "Barbero no encontrado." }, { status: 404 });
    }

    const summary = await leaveBarberQueue(barber, phone);
    return Response.json(summary);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudo cancelar el turno.";
    return Response.json({ error: message }, { status: 400 });
  }
}

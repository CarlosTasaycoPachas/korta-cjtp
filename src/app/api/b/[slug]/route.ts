import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { getBarberBySlug, toPublicBarber } from "@/lib/korta-store";

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<"/api/b/[slug]">
) {
  await connection();
  const { slug } = await ctx.params;

  try {
    const barber = await getBarberBySlug(slug);
    if (!barber) {
      return Response.json(
        { error: "No encontramos esta estación de barbería." },
        { status: 404 }
      );
    }

    return Response.json({
      barber: toPublicBarber(barber),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error interno";
    return Response.json({ error: message }, { status: 500 });
  }
}

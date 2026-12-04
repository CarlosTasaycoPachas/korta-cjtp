import type { NextRequest } from "next/server";
import { connection } from "next/server";
import {
  getBarberBySlug,
  getClientByPhone,
  isClientInCooldown,
  isValidPeruPhone,
} from "@/lib/korta-store";

export async function GET(
  req: NextRequest,
  ctx: RouteContext<"/api/b/[slug]/client">
) {
  await connection();
  const { slug } = await ctx.params;
  const phone = (req.nextUrl.searchParams.get("phone") || "").trim();

  if (!isValidPeruPhone(phone)) {
    return Response.json(
      { error: "Celular inválido. Debe tener 9 dígitos y empezar con 9." },
      { status: 400 }
    );
  }

  try {
    const barber = await getBarberBySlug(slug);
    if (!barber) {
      return Response.json({ error: "Barbero no encontrado." }, { status: 404 });
    }

    const client = await getClientByPhone(barber.id, phone);
    if (!client) {
      return Response.json({ exists: false });
    }

    const cooldown = isClientInCooldown(
      client.last_visit_at,
      barber.cooldown_days
    );

    return Response.json({
      exists: true,
      client,
      inCooldown: cooldown.inCooldown,
      nextAllowedAt: cooldown.nextAllowedAt,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error de consulta";
    return Response.json({ error: message }, { status: 500 });
  }
}

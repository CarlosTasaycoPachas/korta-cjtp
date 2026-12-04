import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { requireAuthenticatedBarber } from "@/lib/barber-auth";
import { getBarberDashboardData } from "@/lib/korta-store";

export async function GET(req: NextRequest) {
  await connection();

  try {
    const barber = await requireAuthenticatedBarber(req);
    const data = await getBarberDashboardData(barber);
    return Response.json(data);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Sesión expirada o inválida.";
    return Response.json({ error: message }, { status: 401 });
  }
}

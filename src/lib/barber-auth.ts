import type { NextRequest } from "next/server";
import { getBarberById } from "@/lib/korta-store";
import type { Barber } from "@/types/korta";

export async function requireAuthenticatedBarber(
  req: NextRequest
): Promise<Barber> {
  const barberId = (req.headers.get("x-barber-id") || "").trim();
  const barberPin = (req.headers.get("x-barber-pin") || "").trim();

  if (!barberId || !barberPin) {
    throw new Error("Sesión no iniciada. Ingresa con tu usuario y PIN.");
  }

  const barber = await getBarberById(barberId);
  if (!barber || barber.access_pin !== barberPin) {
    throw new Error("Credenciales inválidas o el PIN fue cambiado.");
  }

  return barber;
}

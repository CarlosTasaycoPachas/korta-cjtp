import type { NextRequest } from "next/server";
import { connection } from "next/server";
import {
  createBarberByAdmin,
  deleteBarberByAdmin,
  getSuperAdminOverview,
  updateBarberAdminControl,
} from "@/lib/korta-store";

function assertAdminPin(req: NextRequest) {
  const expected = (process.env.KORTA_ADMIN_PIN || "cjtp2026").trim();
  const provided = (req.headers.get("x-admin-pin") || "").trim();
  if (!provided || provided !== expected) {
    throw new Error("Clave maestra de CJTP Systems incorrecta.");
  }
}

export async function GET(req: NextRequest) {
  await connection();

  try {
    assertAdminPin(req);
    const overview = await getSuperAdminOverview();
    return Response.json(overview);
  } catch (err) {
    const message = err instanceof Error ? err.message : "No autorizado.";
    return Response.json({ error: message }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    assertAdminPin(req);

    const body = (await req.json()) as {
      action?: string;
      name?: string;
      slug?: string;
      shop_name?: string;
      phone?: string;
      access_pin?: string;
      theme_color?: string;
      rewards_enabled?: boolean;
      barberId?: string;
      is_active?: boolean;
    };

    switch (body.action) {
      case "create_barber": {
        await createBarberByAdmin({
          name: body.name || "",
          slug: body.slug,
          shop_name: body.shop_name,
          phone: body.phone || "",
          access_pin: body.access_pin || "1234",
          theme_color: body.theme_color,
          rewards_enabled: body.rewards_enabled,
        });
        break;
      }

      case "toggle_active": {
        if (!body.barberId) throw new Error("Falta el ID del barbero.");
        await updateBarberAdminControl(body.barberId, {
          is_active: Boolean(body.is_active),
        });
        break;
      }

      case "reset_pin": {
        if (!body.barberId) throw new Error("Falta el ID del barbero.");
        await updateBarberAdminControl(body.barberId, {
          access_pin: body.access_pin || "1234",
        });
        break;
      }

      case "delete_barber": {
        if (!body.barberId) throw new Error("Falta el ID del barbero.");
        await deleteBarberByAdmin(body.barberId);
        break;
      }

      default:
        return Response.json(
          { error: "Acción de Super-Admin no válida." },
          { status: 400 }
        );
    }

    const overview = await getSuperAdminOverview();
    return Response.json(overview);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al ejecutar la operación.";
    const status = message.includes("Clave maestra") ? 401 : 400;
    return Response.json({ error: message }, { status });
  }
}

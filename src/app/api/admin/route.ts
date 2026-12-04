import type { NextRequest } from "next/server";
import { connection } from "next/server";
import {
  approveBarberByAdmin,
  createBarberByAdmin,
  deleteBarberByAdmin,
  getSuperAdminOverview,
  setSystemAnnouncement,
  updateBarberAdminControl,
} from "@/lib/korta-store";
import { checkRateLimit, getClientIp, resetRateLimit } from "@/lib/security";

function verifyAdminRequest(req: NextRequest) {
  const ip = getClientIp(req);
  const expected = (process.env.KORTA_ADMIN_PIN || "cjtp2026").trim();
  const provided = (req.headers.get("x-admin-pin") || "").trim();

  if (!provided || provided !== expected) {
    const rl = checkRateLimit(`admin-fail:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      throw new Error(
        `Demasiados intentos fallidos. Espera ${Math.ceil(
          rl.retryAfterSec / 60
        )} min.`
      );
    }
    throw new Error("Clave maestra de CJTP Systems incorrecta.");
  }

  resetRateLimit(`admin-fail:${ip}`);
}

export async function GET(req: NextRequest) {
  await connection();

  try {
    verifyAdminRequest(req);
    const overview = await getSuperAdminOverview();
    return Response.json(overview);
  } catch (err) {
    const message = err instanceof Error ? err.message : "No autorizado.";
    const status = message.includes("Demasiados") ? 429 : 401;
    return Response.json({ error: message }, { status });
  }
}

export async function POST(req: NextRequest) {
  try {
    verifyAdminRequest(req);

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
      announcement?: string;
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

      case "approve_barber": {
        if (!body.barberId) throw new Error("Falta el ID del barbero.");
        await approveBarberByAdmin(body.barberId);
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

      case "set_announcement": {
        await setSystemAnnouncement(body.announcement || "");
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
    const status = message.includes("Clave maestra")
      ? 401
      : message.includes("Demasiados")
      ? 429
      : 400;
    return Response.json({ error: message }, { status });
  }
}

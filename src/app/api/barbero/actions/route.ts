import type { NextRequest } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAuthenticatedBarber } from "@/lib/barber-auth";
import {
  cancelVisitByBarber,
  getBarberDashboardData,
  redeemRewardByBarber,
  registerQrVisit,
  setBarberChairStatus,
  toggleClientBlocked,
  updateBarberSettings,
  updateQueueEntryStatus,
  type UpdateBarberSettingsInput,
} from "@/lib/korta-store";
import type { ChairStatus, QueueStatus } from "@/types/korta";

export async function POST(req: NextRequest) {
  try {
    const barber = await requireAuthenticatedBarber(req);
    const body = (await req.json()) as {
      action?: string;
      phone?: string;
      name?: string;
      cutName?: string;
      extras?: string[];
      visitId?: string;
      clientId?: string;
      blocked?: boolean;
      customCut?: string;
      chairStatus?: ChairStatus;
      entryId?: string;
      queueStatus?: QueueStatus;
      settings?: UpdateBarberSettingsInput;
    };

    switch (body.action) {
      case "manual_visit": {
        await registerQrVisit({
          barber,
          phone: body.phone || "",
          name: body.name,
          cutName: body.cutName || "",
          extras: body.extras || [],
          source: "manual",
          bypassCooldown: true,
        });
        break;
      }

      case "cancel_visit": {
        if (!body.visitId) throw new Error("Falta el identificador del corte.");
        await cancelVisitByBarber(barber, body.visitId);
        break;
      }

      case "redeem_reward": {
        if (!body.clientId) throw new Error("Falta el identificador del cliente.");
        await redeemRewardByBarber(barber, body.clientId);
        break;
      }

      case "toggle_block": {
        if (!body.clientId) throw new Error("Falta el identificador del cliente.");
        await toggleClientBlocked(barber, body.clientId, Boolean(body.blocked));
        break;
      }

      case "pin_custom_cut": {
        const cutToAdd = (body.customCut || "").trim();
        if (!cutToAdd) throw new Error("Nombre de corte vacío.");
        const exists = barber.cuts_catalog.some(
          (c) => c.toLowerCase() === cutToAdd.toLowerCase()
        );
        if (!exists) {
          const updatedBarber = await updateBarberSettings(barber, {
            cuts_catalog: [...barber.cuts_catalog, cutToAdd],
          });
          const refreshed = await getBarberDashboardData(updatedBarber);
          return Response.json(refreshed);
        }
        break;
      }

      case "set_chair_status": {
        const nextStatus = body.chairStatus || "free";
        const updatedBarber = await setBarberChairStatus(barber, nextStatus);
        const refreshed = await getBarberDashboardData(updatedBarber);
        return Response.json(refreshed);
      }

      case "queue_action": {
        if (!body.entryId || !body.queueStatus) {
          throw new Error("Falta el turno o estado de cola.");
        }
        await updateQueueEntryStatus(barber, body.entryId, body.queueStatus);
        break;
      }

      case "update_settings": {
        if (!body.settings) throw new Error("No se enviaron ajustes.");
        const updatedBarber = await updateBarberSettings(barber, body.settings);
        const refreshed = await getBarberDashboardData(updatedBarber);
        return Response.json(refreshed);
      }

      case "delete_client": {
        if (!body.clientId) throw new Error("Falta el cliente.");
        const sb = getSupabase();
        if (!sb) throw new Error("Base de datos no disponible.");
        const { error } = await sb
          .from("clients")
          .delete()
          .eq("id", body.clientId)
          .eq("barber_id", barber.id);
        if (error) throw new Error(error.message);
        break;
      }

      default:
        return Response.json(
          { error: "Acción no reconocida." },
          { status: 400 }
        );
    }

    const refreshed = await getBarberDashboardData(barber);
    return Response.json(refreshed);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudo completar la acción.";
    return Response.json({ error: message }, { status: 400 });
  }
}

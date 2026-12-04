import type { NextRequest } from "next/server";
import { requireAuthenticatedBarber } from "@/lib/barber-auth";
import { getSupabase } from "@/lib/supabase";
import { getBarberDashboardData, updateBarberSettings } from "@/lib/korta-store";

export async function POST(req: NextRequest) {
  try {
    const barber = await requireAuthenticatedBarber(req);
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return Response.json(
        { error: "Selecciona una imagen válida." },
        { status: 400 }
      );
    }

    if (file.size > 2 * 1024 * 1024) {
      return Response.json(
        { error: "El logo no debe superar los 2 MB." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const mime = file.type || "image/png";
    const ext = mime.includes("jpeg") || mime.includes("jpg")
      ? "jpg"
      : mime.includes("webp")
      ? "webp"
      : "png";

    let publicLogoUrl = "";
    const supabase = getSupabase();

    if (supabase) {
      const filePath = `${barber.slug}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("barber-logos")
        .upload(filePath, bytes, {
          contentType: mime,
          upsert: false,
        });

      if (uploadError) {
        // Fallback limpio a base64 si el bucket aún no acepta archivo directo
        publicLogoUrl = `data:${mime};base64,${bytes.toString("base64")}`;
      } else {
        const { data } = supabase.storage
          .from("barber-logos")
          .getPublicUrl(filePath);
        publicLogoUrl = data.publicUrl;
      }
    } else {
      publicLogoUrl = `data:${mime};base64,${bytes.toString("base64")}`;
    }

    const updatedBarber = await updateBarberSettings(barber, {
      logo_url: publicLogoUrl,
    });

    const dashboard = await getBarberDashboardData(updatedBarber);
    return Response.json(dashboard);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al subir el logo.";
    return Response.json({ error: message }, { status: 400 });
  }
}

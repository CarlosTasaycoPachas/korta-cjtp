"use client";

import { useEffect, useState } from "react";
import { Bell, BellRing, Check, Loader2, Share, Sparkles } from "lucide-react";
import { readableAccentText, useColorMode } from "@/components/ThemeProvider";
import type { Client } from "@/types/korta";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

interface PushReminderButtonProps {
  barberSlug: string;
  barberName: string;
  accentColor: string;
  client: Client;
}

export function PushReminderButton({
  barberSlug,
  barberName,
  accentColor,
  client,
}: PushReminderButtonProps) {
  const { mode } = useColorMode();
  const safeAccent = readableAccentText(accentColor, mode);

  const [supported, setSupported] = useState(true);
  const [iosNeedsInstall, setIosNeedsInstall] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);

    if (isIos && !isStandalone) {
      setIosNeedsInstall(true);
    }

    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setSupported(false);
      return;
    }

    navigator.serviceWorker
      .getRegistration("/sw.js")
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => {
        if (sub) {
          setSubscribed(true);
        }
      })
      .catch(() => {});
  }, []);

  const subscribeDevice = async (sendWelcomeTest = true) => {
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) {
      setStatusMsg("Falta configurar la clave pública VAPID.");
      return;
    }

    setLoading(true);
    setStatusMsg(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatusMsg(
          "Permiso de notificaciones bloqueado en tu navegador. Actívalo en el candadito de la barra de dirección."
        );
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });
      }

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberSlug,
          clientId: client.id,
          clientName: client.name,
          sendWelcomeTest,
          subscription: subscription.toJSON(),
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setStatusMsg(data.error || "No se pudo activar el recordatorio.");
        return;
      }

      setSubscribed(true);
      setStatusMsg(
        sendWelcomeTest
          ? "¡Listo! Te acabamos de enviar una notificación de prueba a tu barra."
          : "¡Notificaciones activadas en tu dispositivo!"
      );
    } catch (err) {
      const errText = err instanceof Error ? err.message.toLowerCase() : "";
      if (typeof window !== "undefined" && !window.isSecureContext) {
        setStatusMsg(
          "Para activar avisos desde tu celular se requiere conexión HTTPS (subir gratis a Vercel)."
        );
      } else if (errText.includes("push service") || errText.includes("abort")) {
        setStatusMsg(
          "Tu navegador bloqueó el servicio Push (en Brave: ve a Configuración → Privacidad y activa 'Usar servicios de Google para mensajes push', o ábrelo en Chrome)."
        );
      } else {
        setStatusMsg(
          "No se pudo conectar con el servidor (verifica que el proyecto esté encendido o desplegado en Vercel)."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  if (iosNeedsInstall) {
    return (
      <div className="rounded-2xl k-elevated p-3.5 text-xs k-text-secondary space-y-1.5">
        <div className="font-extrabold k-text-primary flex items-center gap-1.5">
          <Share size={14} style={{ color: safeAccent }} />
          ¿Usas iPhone? Activa tu aviso en 2 toques:
        </div>
        <p className="leading-relaxed">
          Toca el botón <strong>Compartir</strong> de Safari y elige{" "}
          <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong> para recibir
          alertas de {barberName} sin instalar apps.
        </p>
      </div>
    );
  }

  if (!supported) {
    return null;
  }

  return (
    <div className="space-y-2">
      {!subscribed ? (
        <button
          type="button"
          disabled={loading}
          onClick={() => subscribeDevice(true)}
          className="w-full py-3.5 rounded-2xl font-extrabold text-xs text-zinc-950 flex items-center justify-center gap-2 shadow-md transition hover:brightness-105 cursor-pointer disabled:opacity-60"
          style={{ backgroundColor: accentColor }}
        >
          {loading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Activando aviso en tu dispositivo...
            </>
          ) : (
            <>
              <BellRing size={16} />
              Activar aviso automático en mi celular
            </>
          )}
        </button>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-2">
          <div className="flex-1 w-full rounded-2xl k-elevated px-3.5 py-2.5 text-xs font-extrabold k-text-primary flex items-center justify-center gap-1.5">
            <Check size={15} className="text-emerald-500" />
            Recordatorio activo en tu barra
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => subscribeDevice(true)}
            className="w-full sm:w-auto px-3.5 py-2.5 rounded-2xl k-subtle text-xs font-bold k-text-primary inline-flex items-center justify-center gap-1.5 hover:opacity-85 cursor-pointer"
          >
            {loading ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Sparkles size={13} style={{ color: safeAccent }} />
            )}
            Probar aviso
          </button>
        </div>
      )}

      {statusMsg && (
        <p className="text-[11px] font-semibold k-text-secondary text-center flex items-center justify-center gap-1 pt-0.5">
          <Bell size={12} style={{ color: safeAccent }} /> {statusMsg}
        </p>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Dices,
  Download,
  ExternalLink,
  AtSign,
  KeyRound,
  Loader2,
  LogOut,
  Megaphone,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { BrandFooter, BrandMark } from "@/components/BrandMark";
import { QrPosterCard } from "@/components/QrPosterCard";
import {
  readableAccentText,
  ThemeModeToggle,
  useColorMode,
} from "@/components/ThemeProvider";
import type { BarberWithMetrics, SuperAdminOverview } from "@/lib/korta-store";

const QUICK_COLORS = [
  { name: "Oro", hex: "#f59e0b" },
  { name: "Neón", hex: "#10b981" },
  { name: "Navaja", hex: "#ef4444" },
  { name: "Hielo", hex: "#06b6d4" },
];

function localSlugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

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

function isPendingItem(b: BarberWithMetrics): boolean {
  return b.approval_status === "pending" || b.tiktok_url === "__PENDING__";
}

export default function SuperAdminPage() {
  const { mode } = useColorMode();
  const safeAmber = readableAccentText("#f59e0b", mode);
  const safeGreen = readableAccentText("#10b981", mode);

  const [adminPinInput, setAdminPinInput] = useState("");
  const [savedPin, setSavedPin] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [overview, setOverview] = useState<SuperAdminOverview | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Global Announcement Input
  const [announcementText, setAnnouncementText] = useState("");

  // Create Barber Form
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [newShop, setNewShop] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPin, setNewPin] = useState("1234");
  const [newColor, setNewColor] = useState("#f59e0b");
  const [newRewards, setNewRewards] = useState(true);

  const [search, setSearch] = useState("");
  const [posterBarber, setPosterBarber] = useState<BarberWithMetrics | null>(
    null
  );
  const [origin, setOrigin] = useState("https://korta-five.vercel.app");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const fetchOverview = useCallback(async (pin: string) => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/admin", {
        headers: { "x-admin-pin": pin },
        cache: "no-store",
      });
      const data = (await res.json()) as SuperAdminOverview & { error?: string };
      if (!res.ok || !data.barbers) {
        window.localStorage.removeItem("korta-superadmin-pin");
        setSavedPin(null);
        setOverview(null);
        setAuthError(data.error || "Clave maestra incorrecta.");
        return;
      }
      setSavedPin(pin);
      setOverview(data);
      setAnnouncementText(data.announcement || "");
    } catch {
      setAuthError("Error al conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const stored = window.localStorage.getItem("korta-superadmin-pin");
    if (stored) {
      fetchOverview(stored);
    } else {
      setLoading(false);
    }
  }, [fetchOverview]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = adminPinInput.trim();
    if (!clean) return;
    window.localStorage.setItem("korta-superadmin-pin", clean);
    await fetchOverview(clean);
  };

  const handleLogout = () => {
    window.localStorage.removeItem("korta-superadmin-pin");
    setSavedPin(null);
    setOverview(null);
    setAdminPinInput("");
  };

  const runAdminAction = async (
    body: Record<string, unknown>,
    successText?: string
  ) => {
    if (!savedPin) return false;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-pin": savedPin,
        },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as SuperAdminOverview & { error?: string };
      if (!res.ok || !data.barbers) {
        setErrorMsg(data.error || "No se pudo completar la operación.");
        return false;
      }
      setOverview(data);
      if (successText) showToast(successText);
      return true;
    } catch {
      setErrorMsg("Error de conexión al guardar.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const enableAdminPushAlerts = async () => {
    if (!savedPin) return;
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) {
      setErrorMsg("Falta configurar NEXT_PUBLIC_VAPID_PUBLIC_KEY.");
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setErrorMsg("Debes permitir notificaciones en el navegador.");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });
      }

      const res = await fetch("/api/admin/push", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-pin": savedPin,
        },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });
      const payload = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !payload.ok) {
        setErrorMsg(payload.error || "No se pudo activar alertas Admin.");
        return;
      }
      showToast("🛡️ Alertas de nuevas solicitudes activadas en este equipo");
    } catch {
      setErrorMsg(
        "Asegúrate de abrir en Chrome o tener activo Google Push en Brave."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCreateBarber = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await runAdminAction(
      {
        action: "create_barber",
        name: newName,
        slug: newSlug || localSlugify(newName),
        shop_name: newShop,
        phone: newPhone,
        access_pin: newPin,
        theme_color: newColor,
        rewards_enabled: newRewards,
      },
      `🎉 Estación "${newName}" creada y activa`
    );

    if (ok) {
      setNewName("");
      setNewSlug("");
      setSlugTouched(false);
      setNewShop("");
      setNewPhone("");
      setNewPin(String(Math.floor(1000 + Math.random() * 9000)));
      setShowCreate(false);
    }
  };

  if (loading && !overview) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={28} className="animate-spin text-amber-500" />
      </div>
    );
  }

  // ================= LOGIN PRIVADO SUPER-ADMIN =================
  if (!overview || !savedPin) {
    return (
      <div className="min-h-screen flex flex-col justify-between">
        <header className="w-full k-header backdrop-blur-md">
          <div className="max-w-5xl mx-auto px-4 h-20 flex items-center justify-between">
            <Link href="/">
              <BrandMark size="sm" />
            </Link>
            <ThemeModeToggle />
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl k-card p-7 space-y-6 shadow-2xl">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-zinc-950 flex items-center justify-center mx-auto shadow-md">
                <ShieldCheck size={24} />
              </div>
              <span
                className="text-[11px] font-extrabold uppercase tracking-widest block pt-1"
                style={{ color: safeAmber }}
              >
                Acceso Restringido
              </span>
              <h1
                className="text-2xl font-extrabold k-text-primary"
                style={{ fontFamily: "var(--font-display)" }}
              >
                CJTP Systems — Admin
              </h1>
              <p className="text-xs k-text-secondary">
                Consola privada de administración global de la red KORTA.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider k-text-secondary mb-1.5">
                  Clave Maestra de Propietario
                </label>
                <div className="relative">
                  <KeyRound
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 k-text-muted"
                  />
                  <input
                    type="password"
                    required
                    value={adminPinInput}
                    onChange={(e) => setAdminPinInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-2xl k-input pl-10 pr-4 py-3 text-sm font-bold"
                  />
                </div>
              </div>

              {authError && (
                <p className="rounded-xl bg-red-500/10 border border-red-500/35 px-3.5 py-2.5 text-xs font-bold text-red-600 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle size={15} /> {authError}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-sm shadow-lg transition cursor-pointer"
              >
                Ingresar a Consola
              </button>
            </form>
          </div>
        </main>

        <BrandFooter />
      </div>
    );
  }

  // ================= CONSOLA SUPER-ADMIN =================
  const { barbers, totals } = overview;
  const pendingApplications = barbers.filter((b) => isPendingItem(b));
  const approvedBarbers = barbers.filter((b) => !isPendingItem(b));

  const filteredBarbers = approvedBarbers.filter((b) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      b.name.toLowerCase().includes(q) ||
      b.slug.toLowerCase().includes(q) ||
      (b.shop_name || "").toLowerCase().includes(q) ||
      b.phone.includes(q)
    );
  });

  return (
    <div className="min-h-dvh flex flex-col justify-between">
      <header className="w-full k-header backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 min-h-16 sm:h-20 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link href="/" className="shrink-0">
              <BrandMark size="sm" />
            </Link>
            <span
              className="hidden md:inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 shrink-0"
              style={{ color: safeAmber }}
            >
              <ShieldCheck size={13} /> Super-Admin CJTP
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeModeToggle />

            <button
              type="button"
              onClick={() => fetchOverview(savedPin)}
              title="Actualizar métricas"
              className="p-2 sm:p-2.5 rounded-xl k-subtle k-text-primary hover:opacity-85 cursor-pointer"
            >
              <RefreshCw size={15} className={busy ? "animate-spin" : ""} />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl k-subtle text-xs font-bold k-text-secondary hover:opacity-85 cursor-pointer"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>

        {/* Barra de herramientas rápidas (nunca tapa el logo en móvil) */}
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 pb-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            disabled={busy}
            onClick={enableAdminPushAlerts}
            title="Recibir notificaciones emergentes cuando un barbero solicite cuenta"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BellRing size={13} />
            <span>Alertas en mi Barra</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const res = await fetch("/api/cron/reminders", {
                  headers: { "x-admin-pin": savedPin },
                  cache: "no-store",
                });
                const r = (await res.json()) as {
                  notifiedClients?: number;
                  evaluated?: number;
                };
                showToast(
                  `🔔 Barrido 14d: ${r.notifiedClients ?? 0} avisados de ${
                    r.evaluated ?? 0
                  } vencidos`
                );
              } finally {
                setBusy(false);
              }
            }}
            title="Ejecutar barrido manual de recordatorios de 14 días"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl k-subtle text-xs font-bold k-text-primary hover:opacity-85 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Clock size={13} style={{ color: safeAmber }} />
            <span>Barrido 14d</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const res = await fetch("/api/admin/backup", {
                  headers: { "x-admin-pin": savedPin },
                });
                if (!res.ok) {
                  setErrorMsg("No se pudo descargar el respaldo.");
                  return;
                }
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `korta-backup-${new Date()
                  .toISOString()
                  .slice(0, 10)}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(url), 2000);
                showToast("💾 Respaldo completo descargado");
              } finally {
                setBusy(false);
              }
            }}
            title="Descargar copia de seguridad de toda la base de datos"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl k-subtle text-xs font-bold k-text-primary hover:opacity-85 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download size={13} style={{ color: safeGreen }} />
            <span>Respaldo (.json)</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 rounded-2xl bg-emerald-500 text-zinc-950 px-4 py-3 text-xs font-extrabold shadow-2xl flex items-center justify-center sm:justify-start gap-2">
          <Check size={16} className="shrink-0" /> <span>{toast}</span>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-7">
        {/* Global Executive Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
          <div className="rounded-3xl k-card p-5 shadow-sm">
            <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted">
              Solicitudes Nuevas
            </span>
            <div
              className="text-3xl font-black mt-1"
              style={{ color: safeAmber }}
            >
              {totals.pendingBarbers}
            </div>
          </div>

          <div className="rounded-3xl k-card p-5 shadow-sm">
            <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted">
              Barberos Activos
            </span>
            <div
              className="text-3xl font-black mt-1"
              style={{ color: safeGreen }}
            >
              {totals.activeBarbers}
            </div>
          </div>

          <div className="rounded-3xl k-card p-5 shadow-sm">
            <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted">
              Pausados
            </span>
            <div className="text-3xl font-black k-text-primary mt-1">
              {totals.pausedBarbers}
            </div>
          </div>

          <div className="rounded-3xl k-card p-5 shadow-sm">
            <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted">
              Clientes en Red
            </span>
            <div className="text-3xl font-black k-text-primary mt-1">
              {totals.totalClients}
            </div>
          </div>

          <div className="rounded-3xl k-card p-5 shadow-sm col-span-2 md:col-span-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted">
              Cortes Totales
            </span>
            <div className="text-3xl font-black k-text-primary mt-1">
              {totals.totalValidVisits}
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-xs font-bold text-red-600 dark:text-red-300 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertCircle size={15} /> {errorMsg}
            </span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* ==================== BANDEJA DE SOLICITUDES PENDIENTES ==================== */}
        {pendingApplications.length > 0 && (
          <section className="rounded-3xl k-card p-6 space-y-4 border-2 border-amber-500/60 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold k-text-primary flex items-center gap-2">
                  <Clock size={18} style={{ color: safeAmber }} />
                  Solicitudes de Nuevos Barberos ({pendingApplications.length})
                </h2>
                <p className="text-xs k-text-secondary">
                  Revisa su red social/referencia de forma anónima. Si lo apruebas,
                  ya podrá entrar en <code>/barbero</code> con el PIN que él mismo
                  creó.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingApplications.map((app) => {
                const socialRaw = (app.instagram_url || "").trim();
                const socialClean = socialRaw.replace(/^@/, "");
                const socialHref = socialRaw.startsWith("http")
                  ? socialRaw
                  : `https://www.instagram.com/${socialClean}`;

                return (
                  <div
                    key={app.id}
                    className="rounded-2xl k-elevated p-4 space-y-3 border k-border"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-extrabold k-text-primary">
                          {app.name}
                        </h3>
                        <p className="text-xs font-mono k-text-muted">
                          Cel: {app.phone} • /b/{app.slug}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-500/20 text-amber-500">
                        ⏳ En revisión
                      </span>
                    </div>

                    <div className="rounded-xl k-subtle p-3 text-xs flex items-center justify-between gap-2">
                      <span className="font-bold k-text-secondary truncate flex items-center gap-1.5">
                        <AtSign size={14} style={{ color: safeAmber }} />
                        {socialRaw || "Sin referencia"}
                      </span>
                      {socialRaw && (
                        <a
                          href={socialHref}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-extrabold underline shrink-0 inline-flex items-center gap-1"
                          style={{ color: safeAmber }}
                        >
                          Revisar <ExternalLink size={11} />
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAdminAction(
                            { action: "approve_barber", barberId: app.id },
                            `✅ Estación "${app.name}" aprobada y activada`
                          )
                        }
                        className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 size={14} /> Aprobar Estación
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAdminAction(
                            { action: "delete_barber", barberId: app.id },
                            `🗑️ Solicitud descartada`
                          )
                        }
                        className="px-3.5 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={14} /> Descartar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== COMUNICADO GLOBAL DE ACTUALIZACIONES ==================== */}
        <section className="rounded-3xl k-card p-5 space-y-3 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider k-text-primary">
            <Megaphone size={15} style={{ color: safeAmber }} />
            Comunicado de Actualización para todos los Barberos (Opcional)
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              placeholder="Ej. ✨ Nueva mejora activa: ahora puedes descargar tu Afiche QR en PNG HD..."
              className="flex-1 rounded-xl k-input px-3.5 py-2.5 text-xs font-semibold"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAdminAction(
                  {
                    action: "set_announcement",
                    announcement: announcementText,
                  },
                  announcementText.trim()
                    ? "📢 Comunicado publicado en los paneles"
                    : "Comunicado ocultado"
                )
              }
              className="px-4 py-2.5 rounded-xl k-subtle text-xs font-extrabold k-text-primary hover:opacity-85 shrink-0 cursor-pointer"
            >
              {announcementText.trim() ? "Publicar Aviso" : "Limpiar Aviso"}
            </button>
          </div>
        </section>

        {/* Toolbar: Search + Manual Create Barber */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 k-text-muted"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar estación aprobada..."
              className="w-full rounded-2xl k-input pl-10 pr-4 py-2.5 text-xs font-bold"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs shadow-md transition cursor-pointer"
          >
            <UserPlus size={16} />
            {showCreate ? "Cerrar formulario" : "+ Crear Estación Manual"}
          </button>
        </div>

        {/* Create New Barber Form */}
        {showCreate && (
          <form
            onSubmit={handleCreateBarber}
            className="rounded-3xl k-card p-6 space-y-5 shadow-xl border-2 border-amber-500/50"
          >
            <div className="flex items-center justify-between border-b k-border pb-3">
              <div>
                <h2 className="text-base font-extrabold k-text-primary">
                  Registrar Estación Manualmente
                </h2>
                <p className="text-xs k-text-muted">
                  Para barberos de tu círculo directo que creas tú mismo.
                </p>
              </div>
              <Plus size={20} style={{ color: safeAmber }} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold k-text-secondary mb-1">
                  Nombre artístico *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewName(val);
                    if (!slugTouched) setNewSlug(localSlugify(val));
                  }}
                  placeholder="Ej. Kevin Fade"
                  className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold k-text-secondary mb-1">
                  Enlace QR (/b/...) *
                </label>
                <input
                  type="text"
                  required
                  value={newSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setNewSlug(localSlugify(e.target.value));
                  }}
                  placeholder="kevin-fade"
                  className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold k-text-secondary mb-1">
                  Nombre del Local (Opcional)
                </label>
                <input
                  type="text"
                  value={newShop}
                  onChange={(e) => setNewShop(e.target.value)}
                  placeholder="Ej. Vega Studio"
                  className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold k-text-secondary mb-1">
                  Celular del barbero (9 dígitos) *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={9}
                  required
                  value={newPhone}
                  onChange={(e) =>
                    setNewPhone(e.target.value.replace(/\D/g, "").slice(0, 9))
                  }
                  placeholder="987654321"
                  className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold k-text-secondary mb-1">
                  PIN inicial *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    className="flex-1 rounded-xl k-input px-3.5 py-2.5 text-sm font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setNewPin(String(Math.floor(1000 + Math.random() * 9000)))
                    }
                    title="Generar PIN aleatorio"
                    className="px-3 rounded-xl k-subtle k-text-primary cursor-pointer"
                  >
                    <Dices size={16} />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold k-text-secondary mb-1">
                  Color inicial
                </label>
                <div className="flex items-center gap-2 pt-1">
                  {QUICK_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setNewColor(c.hex)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        newColor === c.hex
                          ? "k-subtle ring-2 ring-current"
                          : "k-elevated"
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t k-border">
              <label className="inline-flex items-center gap-2 text-xs font-bold k-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={newRewards}
                  onChange={(e) => setNewRewards(e.target.checked)}
                  className="rounded"
                />
                Iniciar con tarjeta de premios activada
              </label>

              <button
                type="submit"
                disabled={busy}
                className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs shadow-md cursor-pointer"
              >
                {busy ? "Creando..." : "Crear Barbero y Generar QR"}
              </button>
            </div>
          </form>
        )}

        {/* Approved Barbers Roster */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBarbers.map((b) => {
            const welcomeText = encodeURIComponent(
              `¡Bienvenido a *KORTA* (By CJTP Systems), ${b.name}! 💈🔥\n\n` +
                `Aquí tienes tus accesos oficiales:\n` +
                `🔹 *Tu link QR de clientes:* ${origin}/b/${b.slug}\n` +
                `🔹 *Tu Panel de Barbero:* ${origin}/barbero\n` +
                `👤 *Usuario:* ${b.slug} (o tu celular ${b.phone})\n` +
                `🔑 *PIN:* ${b.access_pin}`
            );

            return (
              <div
                key={b.id}
                className={`rounded-3xl k-card p-5 space-y-4 shadow-md border-l-4 ${
                  !b.is_active ? "opacity-75" : ""
                }`}
                style={{ borderLeftColor: b.theme_color || "#f59e0b" }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm text-zinc-950 shrink-0 shadow"
                      style={{ backgroundColor: b.theme_color || "#f59e0b" }}
                    >
                      {b.name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold k-text-primary truncate">
                        {b.name}
                      </h3>
                      <p className="text-xs k-text-muted truncate">
                        {b.shop_name || "Estación Independiente"} • {b.phone}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${
                      b.is_active
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {b.is_active ? "🟢 Activo" : "⏸️ Pausado"}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-2xl k-elevated p-3 text-center">
                  <div>
                    <span className="text-[10px] uppercase font-bold k-text-muted block">
                      Clientes
                    </span>
                    <span className="text-sm font-black k-text-primary">
                      {b.clients_count}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold k-text-muted block">
                      Cortes
                    </span>
                    <span className="text-sm font-black k-text-primary">
                      {b.valid_visits_count}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold k-text-muted block">
                      PIN
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextPin = window.prompt(
                          `Nuevo PIN para ${b.name} (mín. 4 dígitos):`,
                          b.access_pin
                        );
                        if (nextPin && nextPin.trim().length >= 4) {
                          runAdminAction(
                            {
                              action: "reset_pin",
                              barberId: b.id,
                              access_pin: nextPin.trim(),
                            },
                            `🔑 PIN de ${b.name} actualizado`
                          );
                        }
                      }}
                      className="text-sm font-mono font-black underline cursor-pointer"
                      style={{ color: safeAmber }}
                    >
                      {b.access_pin}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <Link
                    href={`/b/${b.slug}`}
                    target="_blank"
                    className="font-mono font-bold underline inline-flex items-center gap-1 k-text-secondary hover:opacity-80"
                  >
                    /b/{b.slug} <ExternalLink size={12} />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setPosterBarber(b)}
                    className="inline-flex items-center gap-1 font-extrabold k-text-primary hover:opacity-80 cursor-pointer"
                  >
                    <QrCode size={14} style={{ color: safeAmber }} />
                    Ver Afiche QR
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t k-border">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAdminAction(
                        {
                          action: "toggle_active",
                          barberId: b.id,
                          is_active: !b.is_active,
                        },
                        b.is_active
                          ? `⏸️ Estación de ${b.name} pausada`
                          : `🟢 Estación de ${b.name} reactivada`
                      )
                    }
                    className={`flex-1 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      b.is_active
                        ? "k-subtle k-text-primary"
                        : "bg-emerald-500 text-zinc-950"
                    }`}
                  >
                    {b.is_active ? (
                      <>
                        <PauseCircle size={14} /> Pausar Mes
                      </>
                    ) : (
                      <>
                        <PlayCircle size={14} /> Reactivar
                      </>
                    )}
                  </button>

                  <a
                    href={`https://wa.me/51${b.phone}?text=${welcomeText}`}
                    target="_blank"
                    rel="noreferrer"
                    title="Opcional: solo úsalo con personas de tu confianza"
                    className="px-3.5 py-2 rounded-xl k-subtle text-xs font-bold k-text-secondary inline-flex items-center gap-1.5 hover:opacity-85"
                  >
                    <MessageCircle size={13} /> WA (Confianza)
                  </a>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          `¿Eliminar permanentemente a "${b.name}" y sus datos?`
                        )
                      ) {
                        runAdminAction(
                          { action: "delete_barber", barberId: b.id },
                          `🗑️ Estación "${b.name}" eliminada`
                        );
                      }
                    }}
                    className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {posterBarber && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-4xl rounded-3xl k-card p-4 sm:p-6 space-y-4 my-auto max-h-[92dvh] overflow-y-auto overscroll-contain shadow-2xl">
            <div className="flex items-center justify-between border-b k-border pb-3 print:hidden">
              <div>
                <h3 className="text-base font-extrabold k-text-primary">
                  Afiche QR de {posterBarber.name}
                </h3>
                <p className="text-xs k-text-muted">
                  Descárgalo en PNG HD o imprímelo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPosterBarber(null)}
                className="p-2 rounded-xl k-subtle k-text-primary cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <QrPosterCard barber={posterBarber} />
          </div>
        </div>
      )}

      <BrandFooter />
    </div>
  );
}

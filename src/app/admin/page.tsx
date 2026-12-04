"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BellRing,
  Check,
  Dices,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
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

  // Create Barber Form
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [newShop, setNewShop] = useState("Chincha Alta");
  const [newPhone, setNewPhone] = useState("");
  const [newPin, setNewPin] = useState("1234");
  const [newColor, setNewColor] = useState("#f59e0b");
  const [newRewards, setNewRewards] = useState(true);

  // Search & Poster Modal
  const [search, setSearch] = useState("");
  const [posterBarber, setPosterBarber] = useState<BarberWithMetrics | null>(
    null
  );
  const [origin, setOrigin] = useState("http://localhost:3000");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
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
      `🎉 Estación "${newName}" creada y lista`
    );

    if (ok) {
      setNewName("");
      setNewSlug("");
      setSlugTouched(false);
      setNewPhone("");
      setNewPin(String(Math.floor(1000 + Math.random() * 9000)));
      setShowCreate(false);
    }
  };

  const generateRandomPin = () => {
    setNewPin(String(Math.floor(1000 + Math.random() * 9000)));
  };

  if (loading && !overview) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={28} className="animate-spin text-amber-500" />
      </div>
    );
  }

  // ================= LOGIN SUPER-ADMIN =================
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
                Acceso Exclusivo Propietario
              </span>
              <h1
                className="text-2xl font-extrabold k-text-primary"
                style={{ fontFamily: "var(--font-display)" }}
              >
                CJTP Systems — Admin
              </h1>
              <p className="text-xs k-text-secondary">
                Gestiona barberos suscritos, crea nuevos QR y controla activaciones.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider k-text-secondary mb-1.5">
                  Clave Maestra (KORTA_ADMIN_PIN)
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
                Entrar a Consola CJTP Systems
              </button>
            </form>

            <div className="pt-3 border-t k-border text-center">
              <button
                type="button"
                onClick={() => setAdminPinInput("cjtp2026")}
                className="text-xs font-bold k-text-muted hover:opacity-80 underline cursor-pointer"
              >
                ⚡ Autocompletar clave local (.env.local: cjtp2026)
              </button>
            </div>
          </div>
        </main>

        <BrandFooter />
      </div>
    );
  }

  // ================= CONSOLA SUPER-ADMIN =================
  const { barbers, totals } = overview;
  const filteredBarbers = barbers.filter((b) => {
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
    <div className="min-h-screen flex flex-col justify-between">
      <header className="w-full k-header backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/">
              <BrandMark size="sm" />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35" style={{ color: safeAmber }}>
              <ShieldCheck size={13} /> Super-Admin CJTP
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeModeToggle />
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
                    `🔔 Barrido listo: ${r.notifiedClients ?? 0} avisados de ${
                      r.evaluated ?? 0
                    } vencidos`
                  );
                } finally {
                  setBusy(false);
                }
              }}
              title="Ejecutar barrido manual de recordatorios de 14 días"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl k-subtle text-xs font-bold k-text-primary hover:opacity-85 cursor-pointer"
            >
              <BellRing size={14} style={{ color: safeAmber }} />
              <span className="hidden md:inline">Barrido 14d</span>
            </button>
            <button
              type="button"
              onClick={() => fetchOverview(savedPin)}
              title="Actualizar métricas"
              className="p-2.5 rounded-xl k-subtle k-text-primary hover:opacity-85 cursor-pointer"
            >
              <RefreshCw size={15} className={busy ? "animate-spin" : ""} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl k-subtle text-xs font-bold k-text-secondary hover:opacity-85 cursor-pointer"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-2xl bg-emerald-500 text-zinc-950 px-4 py-3 text-xs font-extrabold shadow-2xl flex items-center gap-2">
          <Check size={16} /> {toast}
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-7">
        {/* Global Executive Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
          <div className="rounded-3xl k-card p-5 shadow-sm">
            <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted">
              Total Barberos
            </span>
            <div className="text-3xl font-black k-text-primary mt-1">
              {totals.totalBarbers}
            </div>
          </div>

          <div className="rounded-3xl k-card p-5 shadow-sm">
            <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted">
              Activos (Al día)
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
            <div className="text-3xl font-black text-amber-500 mt-1">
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
            <div
              className="text-3xl font-black mt-1"
              style={{ color: safeAmber }}
            >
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

        {/* Toolbar: Search + New Barber Button */}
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
              placeholder="Buscar barbero, local o celular..."
              className="w-full rounded-2xl k-input pl-10 pr-4 py-2.5 text-xs font-bold"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs shadow-md transition cursor-pointer"
          >
            <UserPlus size={16} />
            {showCreate ? "Cerrar formulario" : "+ Dar de Alta Nuevo Barbero"}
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
                  Registrar Nueva Estación KORTA
                </h2>
                <p className="text-xs k-text-muted">
                  Genera su link QR permanente, su PIN y su afiche imprimible al
                  instante.
                </p>
              </div>
              <Plus size={20} style={{ color: safeAmber }} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold k-text-secondary mb-1">
                  Nombre artístico del barbero *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewName(val);
                    if (!slugTouched) {
                      setNewSlug(localSlugify(val));
                    }
                  }}
                  placeholder="Ej. Kevin Fade"
                  className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold k-text-secondary mb-1">
                  Identificador de su QR (/b/...) *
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
                  Local / Zona (Opcional)
                </label>
                <input
                  type="text"
                  value={newShop}
                  onChange={(e) => setNewShop(e.target.value)}
                  placeholder="Ej. Vega - Chincha Alta"
                  className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold k-text-secondary mb-1">
                  WhatsApp del barbero (9 dígitos) *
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
                  PIN inicial de acceso *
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
                    onClick={generateRandomPin}
                    title="Generar PIN aleatorio de 4 dígitos"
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
                        newColor === c.hex ? "k-subtle ring-2 ring-current" : "k-elevated"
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
                Iniciar con tarjeta de premios activada (10 cortes = Corte #11 Gratis)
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

        {/* Barbers Roster */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBarbers.map((b) => {
            const welcomeText = encodeURIComponent(
              `¡Bienvenido a *KORTA* (By CJTP Systems), ${b.name}! 💈🔥\n\n` +
                `Aquí tienes tus accesos oficiales:\n` +
                `🔹 *Tu link QR de clientes:* ${origin}/b/${b.slug}\n` +
                `🔹 *Tu Panel de Barbero:* ${origin}/barbero\n` +
                `👤 *Usuario:* ${b.slug} (o tu celular ${b.phone})\n` +
                `🔑 *PIN:* ${b.access_pin}\n\n` +
                `Cualquier cambio de colores, cortes o premios lo haces en vivo sin cambiar tu QR.`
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
                        {b.shop_name || "Independiente"} • {b.phone}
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

                {/* Quick Stats & Credentials Row */}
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
                      PIN Actual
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
                      title="Haz clic para cambiar el PIN"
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

                {/* Action Buttons */}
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
                    className="flex-1 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle size={14} /> Enviar Accesos
                  </a>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          `¿Eliminar permanentemente a "${b.name}" y todos sus registros? (Si solo dejó de pagar este mes, usa "Pausar Mes" en su lugar).`
                        )
                      ) {
                        runAdminAction(
                          { action: "delete_barber", barberId: b.id },
                          `🗑️ Estación "${b.name}" eliminada`
                        );
                      }
                    }}
                    title="Eliminar estación permanentemente"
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

      {/* Modal to view/download any Barber's QR Poster right from Super-Admin */}
      {posterBarber && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-4xl rounded-3xl k-card p-6 space-y-4 my-8 max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b k-border pb-3 print:hidden">
              <div>
                <h3 className="text-base font-extrabold k-text-primary">
                  Afiche QR de {posterBarber.name}
                </h3>
                <p className="text-xs k-text-muted">
                  Descárgalo en PNG HD o imprímelo para entregárselo listo.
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

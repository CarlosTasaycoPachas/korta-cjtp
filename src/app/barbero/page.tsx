"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Ban,
  BellRing,
  CalendarClock,
  Check,
  Crown,
  Gift,
  KeyRound,
  Loader2,
  LogOut,
  MessageCircle,
  Palette,
  Pin,
  Plus,
  QrCode,
  RefreshCw,
  Scissors,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { BrandFooter, BrandMark } from "@/components/BrandMark";
import { QrPosterCard } from "@/components/QrPosterCard";
import {
  readableAccentText,
  ThemeModeToggle,
  useColorMode,
} from "@/components/ThemeProvider";
import type { BarberDashboardData } from "@/lib/korta-store";

type PanelTab = "chair" | "clients" | "style" | "qr";

const PRESET_COLORS = [
  { name: "Botella", hex: "#143628" },
  { name: "Cuero", hex: "#9c5221" },
  { name: "Dorado 1920", hex: "#c88a4b" },
  { name: "Navaja", hex: "#991b1b" },
  { name: "Tinta", hex: "#1c1917" },
  { name: "Marino", hex: "#1e3a5f" },
];

export default function BarberPanelPage() {
  const { mode } = useColorMode();

  // Auth state
  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState("");
  const [sessionCreds, setSessionCreds] = useState<{
    barberId: string;
    pin: string;
  } | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard state
  const [data, setData] = useState<BarberDashboardData | null>(null);
  const [activeTab, setActiveTab] = useState<PanelTab>("chair");
  const [busyAction, setBusyAction] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Manual visit form
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualPhone, setManualPhone] = useState("");
  const [manualName, setManualName] = useState("");
  const [manualCut, setManualCut] = useState("Low Fade");
  const [manualExtras, setManualExtras] = useState<string[]>([]);

  // Clients filter
  const [clientSearch, setClientSearch] = useState("");
  const [clientToDelete, setClientToDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [clientFilter, setClientFilter] = useState<"all" | "reward" | "due">("all");

  // Settings form state
  const [formName, setFormName] = useState("");
  const [formShop, setFormShop] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formPin, setFormPin] = useState("");
  const [formColor, setFormColor] = useState("#f59e0b");
  const [formCuts, setFormCuts] = useState<string[]>([]);
  const [newCutChip, setNewCutChip] = useState("");
  const [formExtras, setFormExtras] = useState<string[]>([]);
  const [newExtraChip, setNewExtraChip] = useState("");
  const [formRewardsEnabled, setFormRewardsEnabled] = useState(true);
  const [formRewardsGoal, setFormRewardsGoal] = useState(10);
  const [formRewardDesc, setFormRewardDesc] = useState("Corte #11 Gratis");
  const [formReminderDays, setFormReminderDays] = useState(14);
  const [formCooldownDays, setFormCooldownDays] = useState(3);
  const [formShowWhatsapp, setFormShowWhatsapp] = useState(true);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const syncSettingsFromBarber = useCallback((d: BarberDashboardData) => {
    const b = d.barber;
    setFormName(b.name);
    setFormShop(b.shop_name || "");
    setFormPhone(b.phone);
    setFormPin(b.access_pin);
    setFormColor(b.theme_color || "#f59e0b");
    setFormCuts(b.cuts_catalog || []);
    setFormExtras(b.extras_catalog || []);
    setFormRewardsEnabled(b.rewards_enabled);
    setFormRewardsGoal(b.rewards_goal || 10);
    setFormRewardDesc(b.reward_description || "Corte #11 Gratis");
    setFormReminderDays(b.reminder_days || 14);
    setFormCooldownDays(b.cooldown_days || 3);
    setFormShowWhatsapp(b.show_whatsapp !== false);
    if (b.cuts_catalog?.[0]) {
      setManualCut(b.cuts_catalog[0]);
    }
  }, []);

  const fetchDashboard = useCallback(
    async (creds: { barberId: string; pin: string }) => {
      try {
        const res = await fetch("/api/barbero/dashboard", {
          headers: {
            "x-barber-id": creds.barberId,
            "x-barber-pin": creds.pin,
          },
          cache: "no-store",
        });
        if (!res.ok) {
          window.localStorage.removeItem("korta-barber-session");
          setSessionCreds(null);
          setData(null);
          return;
        }
        const payload = (await res.json()) as BarberDashboardData;
        setData(payload);
        syncSettingsFromBarber(payload);
      } finally {
        setAuthLoading(false);
      }
    },
    [syncSettingsFromBarber]
  );

  // Restore saved session on mount
  useEffect(() => {
    const raw = window.localStorage.getItem("korta-barber-session");
    if (!raw) {
      setAuthLoading(false);
      return;
    }
    try {
      const parsed = JSON.parse(raw) as { barberId: string; pin: string };
      if (parsed.barberId && parsed.pin) {
        setSessionCreds(parsed);
        fetchDashboard(parsed);
      } else {
        setAuthLoading(false);
      }
    } catch {
      setAuthLoading(false);
    }
  }, [fetchDashboard]);

  // Auto-refresh live visits every 20 seconds when in Mi Silla tab
  useEffect(() => {
    if (!sessionCreds || activeTab !== "chair") return;
    const timer = setInterval(() => {
      fetchDashboard(sessionCreds);
    }, 20000);
    return () => clearInterval(timer);
  }, [sessionCreds, activeTab, fetchDashboard]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/barbero/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, pin }),
      });
      const payload = (await res.json()) as BarberDashboardData & {
        error?: string;
      };

      if (!res.ok || !payload.barber) {
        setAuthError(payload.error || "Credenciales inválidas.");
        return;
      }

      const creds = {
        barberId: payload.barber.id,
        pin: payload.barber.access_pin,
      };
      window.localStorage.setItem("korta-barber-session", JSON.stringify(creds));
      setSessionCreds(creds);
      setData(payload);
      syncSettingsFromBarber(payload);
    } catch {
      setAuthError("No pudimos conectar con el servidor.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    window.localStorage.removeItem("korta-barber-session");
    setSessionCreds(null);
    setData(null);
    setPin("");
  };

  const runBarberAction = async (
    body: Record<string, unknown>,
    successMsg?: string
  ) => {
    if (!sessionCreds) return false;
    setBusyAction(true);
    setErrorBanner(null);
    try {
      const res = await fetch("/api/barbero/actions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-barber-id": sessionCreds.barberId,
          "x-barber-pin": sessionCreds.pin,
        },
        body: JSON.stringify(body),
      });
      const payload = (await res.json()) as BarberDashboardData & {
        error?: string;
      };
      if (!res.ok || !payload.barber) {
        setErrorBanner(payload.error || "No se pudo ejecutar la acción.");
        return false;
      }

      // Si el barbero cambió su propio PIN, actualizamos sesión local
      if (payload.barber.access_pin !== sessionCreds.pin) {
        const nextCreds = {
          barberId: payload.barber.id,
          pin: payload.barber.access_pin,
        };
        setSessionCreds(nextCreds);
        window.localStorage.setItem(
          "korta-barber-session",
          JSON.stringify(nextCreds)
        );
      }

      setData(payload);
      syncSettingsFromBarber(payload);
      if (successMsg) showToast(successMsg);
      return true;
    } catch {
      setErrorBanner("Error de red al guardar.");
      return false;
    } finally {
      setBusyAction(false);
    }
  };

  const handleManualPhoneChange = (raw: string) => {
    const clean = raw.replace(/\D/g, "").slice(0, 9);
    setManualPhone(clean);
    if (clean.length === 9 && data) {
      const match = data.clients.find((c) => c.phone === clean);
      if (match) {
        setManualName(match.name);
        if (match.last_cut) setManualCut(match.last_cut);
      }
    }
  };

  const handleSubmitManualVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await runBarberAction(
      {
        action: "manual_visit",
        phone: manualPhone,
        name: manualName,
        cutName: manualCut,
        extras: manualExtras,
      },
      "✂️ Corte manual sumado correctamente"
    );
    if (ok) {
      setManualPhone("");
      setManualName("");
      setManualExtras([]);
      setShowManualForm(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !sessionCreds) return;

    setBusyAction(true);
    setErrorBanner(null);
    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch("/api/barbero/logo", {
        method: "POST",
        headers: {
          "x-barber-id": sessionCreds.barberId,
          "x-barber-pin": sessionCreds.pin,
        },
        body: fd,
      });
      const payload = (await res.json()) as BarberDashboardData & {
        error?: string;
      };
      if (!res.ok || !payload.barber) {
        setErrorBanner(payload.error || "No se pudo subir el logo.");
        return;
      }
      setData(payload);
      syncSettingsFromBarber(payload);
      showToast("🖼️ Logo actualizado en vivo");
    } catch {
      setErrorBanner("Error al subir la imagen.");
    } finally {
      setBusyAction(false);
      e.target.value = "";
    }
  };

  // ================= LOADING SCREEN =================
  if (authLoading && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={28} className="animate-spin text-[var(--k-accent)]" />
      </div>
    );
  }

  // ================= LOGIN VIEW =================
  if (!data || !sessionCreds) {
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
          <div className="w-full max-w-md rounded-3xl k-card p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl k-bottle flex items-center justify-center mx-auto shadow-md">
                <Scissors size={22} className="-rotate-45" />
              </div>
              <h1 className="text-2xl font-bold font-serif k-text-primary pt-1 tracking-tight">
                Panel del Barbero
              </h1>
              <p className="text-xs k-text-secondary">
                Controla tu silla, tus clientes y personaliza tu QR en tiempo real.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider k-text-secondary mb-1.5">
                  Tu usuario QR o Celular
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Ej. mateo-barber o 987654321"
                  className="w-full rounded-2xl k-input px-4 py-3 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider k-text-secondary mb-1.5">
                  PIN de Acceso
                </label>
                <div className="relative">
                  <KeyRound
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 k-text-muted"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="••••"
                    className="w-full rounded-2xl k-input pl-10 pr-4 py-3 text-sm font-bold tracking-widest"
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
                disabled={authLoading}
                className="w-full py-3.5 rounded-2xl k-accent-btn font-bold text-sm shadow-lg transition cursor-pointer"
              >
                {authLoading ? "Entrando..." : "Entrar a mi Estación"}
              </button>
            </form>

            <div className="pt-3 border-t k-border text-center space-y-2">
              <p className="text-[11px] k-text-muted">
                ¿Olvidaste tu PIN? Escribe a{" "}
                <a
                  href={`mailto:${
                    process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "korta.system@gmail.com"
                  }?subject=${encodeURIComponent("Recuperar mi PIN en KORTA")}`}
                  className="font-bold text-amber-400 underline"
                >
                  {process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "korta.system@gmail.com"}
                </a>{" "}
                desde tu correo registrado.
              </p>
              <Link
                href="/"
                className="block text-xs font-bold k-text-muted hover:opacity-80 underline"
              >
                ¿Aún no tienes estación KORTA? Solicita tu QR aquí
              </Link>
            </div>
          </div>
        </main>

        <BrandFooter />
      </div>
    );
  }

  // ================= AUTHENTICATED DASHBOARD =================
  const { barber, clients, recentVisits, stats } = data;
  const accent =
    (activeTab === "style" ? formColor : barber.theme_color) || "#f59e0b";
  const safeAccent = readableAccentText(accent, mode);
  const nowMs = Date.now();

  const filteredClients = clients.filter((c) => {
    const matchesSearch =
      !clientSearch.trim() ||
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      c.phone.includes(clientSearch.trim());

    if (!matchesSearch) return false;
    if (clientFilter === "reward") {
      return barber.rewards_enabled && c.stamps_count >= barber.rewards_goal;
    }
    if (clientFilter === "due") {
      return (
        !c.is_blocked &&
        Boolean(c.next_reminder_at) &&
        new Date(c.next_reminder_at!).getTime() <= nowMs
      );
    }
    return true;
  });

  return (
    <div className="min-h-dvh flex flex-col justify-between">
      {/* Top Navbar */}
      <header className="w-full k-header backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 min-h-16 sm:h-20 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link href="/" className="shrink-0">
              <BrandMark size="sm" accentColor={accent} />
            </Link>
            <span className="hidden md:inline-block text-xs font-extrabold px-3 py-1 rounded-full k-subtle k-text-primary truncate max-w-[180px]">
              {barber.name}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeModeToggle />
            <button
              type="button"
              onClick={() => fetchDashboard(sessionCreds)}
              title="Refrescar datos"
              className="p-2 sm:p-2.5 rounded-xl k-subtle k-text-primary hover:opacity-85 transition cursor-pointer"
            >
              <RefreshCw size={15} className={busyAction ? "animate-spin" : ""} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl k-subtle text-xs font-bold k-text-secondary hover:opacity-85 transition cursor-pointer"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 flex gap-1.5 overflow-x-auto no-scrollbar pb-2.5">
          {[
            { id: "chair", label: "Mi Silla Hoy", icon: Scissors },
            {
              id: "clients",
              label: `Clientes (${clients.length})`,
              icon: Users,
            },
            { id: "style", label: "Mi Estilo y Premios", icon: Palette },
            { id: "qr", label: "Mi Afiche QR", icon: QrCode },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as PanelTab)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? "k-bottle shadow-sm"
                    : "k-subtle k-text-secondary hover:opacity-90"
                }`}
              >
                <Icon size={14} />
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Toast & Error Alerts */}
      {toast && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 rounded-2xl bg-emerald-500 text-[#f5efe6] px-4 py-3 text-xs font-extrabold shadow-2xl flex items-center justify-center sm:justify-start gap-2">
          <Check size={16} className="shrink-0" /> <span>{toast}</span>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 py-6 sm:py-8 space-y-6">
        {data.announcement && (
          <div
            className="rounded-2xl p-4 border flex items-start gap-3 shadow-sm"
            style={{
              backgroundColor: `${accent}18`,
              borderColor: `${accent}55`,
            }}
          >
            <BellRing size={17} className="shrink-0 mt-0.5" style={{ color: safeAccent }} />
            <div className="text-xs k-text-primary leading-relaxed">
              <strong className="font-extrabold uppercase tracking-wider block mb-0.5" style={{ color: safeAccent }}>
                Novedad del Sistema KORTA
              </strong>
              {data.announcement}
            </div>
          </div>
        )}

        {errorBanner && (
          <div className="rounded-2xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-xs font-bold text-red-600 dark:text-red-300 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertCircle size={15} /> {errorBanner}
            </span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* ==================== TAB 1: MI SILLA HOY ==================== */}
        {activeTab === "chair" && (
          <div className="space-y-6">
            {/* Semáforo de Silla en 1 toque (ideal para clientes sin QR) */}
            <div className="rounded-3xl k-card overflow-hidden shadow-sm">
              <div className="k-barber-pole" />
              <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted block">
                    Estado de tu Silla en Vivo
                  </span>
                  <p className="text-xs k-text-secondary">
                    Si entra alguien sin QR, toca{" "}
                    <strong className="k-text-primary">Atendiendo</strong> para
                    que tu Cola Virtual calcule la espera sola.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  {[
                    { id: "free", label: "🟢 Libre" },
                    { id: "busy", label: "✂️ Atendiendo (Sin QR)" },
                    { id: "break", label: "☕ En Pausa" },
                  ].map((st) => {
                    const active = (barber.chair_status || "free") === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          runBarberAction(
                            { action: "set_chair_status", chairStatus: st.id },
                            `Estado cambiado a: ${st.label}`
                          )
                        }
                        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                          active
                            ? "text-[#f5efe6] border-transparent shadow-sm"
                            : "k-elevated k-text-secondary hover:opacity-85"
                        }`}
                        style={active ? { backgroundColor: accent } : undefined}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Cola Virtual en Vivo */}
            {data.queue && data.queue.length > 0 && (
              <div className="rounded-3xl k-card overflow-hidden shadow-md border" style={{ borderColor: `${accent}55` }}>
                <div className="px-5 py-3.5 border-b k-border k-elevated flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider k-text-primary">
                    ⏳ Cola Virtual ({data.queue.length} en espera)
                  </span>
                </div>
                <div className="divide-y k-border">
                  {data.queue.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-6 h-6 rounded-lg text-xs font-black text-[#f5efe6] flex items-center justify-center"
                            style={{ backgroundColor: accent }}
                          >
                            {idx + 1}
                          </span>
                          <span className="text-sm font-extrabold k-text-primary">
                            {q.client_name}
                          </span>
                          <span className="text-xs font-mono k-text-muted">
                            ({q.client_phone})
                          </span>
                        </div>
                        <p className="text-xs k-text-secondary mt-0.5">
                          {q.cut_name} • ~{q.estimated_minutes} min
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            runBarberAction(
                              {
                                action: "queue_action",
                                entryId: q.id,
                                queueStatus: "done",
                              },
                              `✅ ${q.client_name} atendido`
                            )
                          }
                          className="px-3 py-1.5 rounded-xl bg-emerald-500 text-[#f5efe6] text-xs font-extrabold cursor-pointer"
                        >
                          Listo
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            runBarberAction(
                              {
                                action: "queue_action",
                                entryId: q.id,
                                queueStatus: "cancelled",
                              },
                              `Turno retirado`
                            )
                          }
                          className="px-3 py-1.5 rounded-xl bg-red-500/10 text-red-500 text-xs font-bold cursor-pointer"
                        >
                          Quitar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4 Clean Counters (Zero Money!) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-3xl k-card p-5 shadow-sm">
                <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted">
                  Cortes Hoy
                </span>
                <div
                  className="text-3xl font-black mt-1"
                  style={{ color: safeAccent }}
                >
                  {stats.todayCuts}
                </div>
              </div>

              <div className="rounded-3xl k-card p-5 shadow-sm">
                <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted">
                  Últimos 7 Días
                </span>
                <div className="text-3xl font-black k-text-primary mt-1">
                  {stats.weekCuts}
                </div>
              </div>

              <div className="rounded-3xl k-card p-5 shadow-sm">
                <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted">
                  Clientes Fieles
                </span>
                <div className="text-3xl font-black k-text-primary mt-1">
                  {stats.totalClients}
                </div>
              </div>

              <div className="rounded-3xl k-card p-5 shadow-sm">
                <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted">
                  Corte Más Pedido
                </span>
                <div className="text-lg font-extrabold k-text-primary mt-2 truncate">
                  {stats.topCut}
                </div>
              </div>
            </div>

            {/* Action Bar: Manual Stamp + Due Reminders Shortcut */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowManualForm((v) => !v)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl k-accent-btn k-btn-shine font-bold text-xs shadow-md transition hover:-translate-y-0.5 cursor-pointer"
              >
                <UserPlus size={16} />
                {showManualForm
                  ? "Cerrar registro manual"
                  : "+ Sumar Corte / Sello Manual (Sin megas o Papá + Hijo)"}
              </button>

              {stats.dueRemindersCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setClientFilter("due");
                    setActiveTab("clients");
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl k-card text-xs font-extrabold k-text-primary cursor-pointer"
                >
                  <CalendarClock size={15} style={{ color: safeAccent }} />
                  Tienes {stats.dueRemindersCount} cliente(s) por recordar hoy →
                </button>
              )}
            </div>

            {/* Manual Visit Form */}
            {showManualForm && (
              <form
                onSubmit={handleSubmitManualVisit}
                className="rounded-3xl k-card p-5 sm:p-6 space-y-4 shadow-lg border-2"
                style={{ borderColor: `${accent}66` }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold k-text-primary">
                      Registrar Corte Manual desde tu Celular
                    </h3>
                    <p className="text-xs k-text-muted">
                      Úsalo si el cliente no tiene datos/batería o si vino con su hijo y
                      necesita un sello adicional hoy.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Celular del cliente (9 dígitos)
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={9}
                      required
                      value={manualPhone}
                      onChange={(e) => handleManualPhoneChange(e.target.value)}
                      placeholder="987654321"
                      className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Nombre del cliente
                    </label>
                    <input
                      type="text"
                      required
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                      placeholder="Se autocompleta si ya existe"
                      className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold k-text-secondary mb-1.5">
                    Corte realizado
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {barber.cuts_catalog.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setManualCut(c)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                          manualCut === c
                            ? "text-[#f5efe6] border-transparent"
                            : "k-elevated k-text-secondary"
                        }`}
                        style={manualCut === c ? { backgroundColor: accent } : undefined}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="px-5 py-2.5 rounded-xl font-extrabold text-xs text-[#f5efe6] cursor-pointer"
                    style={{ backgroundColor: accent }}
                  >
                    Guardar Corte Manual
                  </button>
                </div>
              </form>
            )}

            {/* Reportes de Valor (Club 1920) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-korta-enter">
              <div className="rounded-3xl k-bottle p-5 space-y-2 shadow-md">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] opacity-80 block">
                  Retención KORTA
                </span>
                <p className="text-2xl font-bold font-serif">
                  {clients.filter((c) => c.total_visits > 1).length} clientes
                </p>
                <p className="text-xs opacity-85 leading-relaxed">
                  Han regresado más de 1 vez gracias a tu tarjeta y recordatorios.
                </p>
              </div>

              <div className="rounded-3xl k-card p-5 space-y-2 shadow-md">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] k-text-muted block">
                  Top Clientes Fieles
                </span>
                {clients.length === 0 ? (
                  <p className="text-xs k-text-muted pt-1">
                    Aún sin clientes registrados.
                  </p>
                ) : (
                  <div className="space-y-1.5 pt-1">
                    {[...clients]
                      .sort((a, b) => b.total_visits - a.total_visits)
                      .slice(0, 3)
                      .map((cl, i) => (
                        <div
                          key={cl.id}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="font-bold k-text-primary truncate">
                            {i + 1}. {cl.name}
                          </span>
                          <span className="font-extrabold text-[var(--k-accent)] shrink-0">
                            {cl.total_visits} visitas
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl k-card p-5 space-y-2 shadow-md">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] k-text-muted block">
                  Día de Mayor Demanda
                </span>
                {recentVisits.length === 0 ? (
                  <p className="text-xs k-text-muted pt-1">
                    Registra cortes para ver tu día pico.
                  </p>
                ) : (
                  (() => {
                    const counts: Record<string, number> = {};
                    for (const v of recentVisits) {
                      const d = new Date(v.created_at).toLocaleDateString("es-PE", {
                        weekday: "long",
                      });
                      counts[d] = (counts[d] || 0) + 1;
                    }
                    const topDay = Object.entries(counts).sort(
                      (a, b) => b[1] - a[1]
                    )[0];
                    return (
                      <>
                        <p className="text-2xl font-bold font-serif k-text-primary capitalize">
                          {topDay?.[0] || "—"}
                        </p>
                        <p className="text-xs k-text-secondary">
                          {topDay?.[1] || 0} cortes recientes registrados ese día.
                        </p>
                      </>
                    );
                  })()
                )}
              </div>
            </div>

            {/* Live Recent Visits Feed */}
            <div className="rounded-3xl k-card overflow-hidden shadow-md">
              <div className="px-5 py-4 border-b k-border flex items-center justify-between k-elevated">
                <div>
                  <h2 className="text-sm font-extrabold k-text-primary">
                    Actividad Reciente en tu QR
                  </h2>
                  <p className="text-xs k-text-muted">
                    Si alguien escanea por error o intenta hacer trampa, anula el sello
                    en 1 toque.
                  </p>
                </div>
              </div>

              {recentVisits.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <Scissors size={28} className="mx-auto k-text-muted" />
                  <p className="text-sm font-bold k-text-secondary">
                    Aún no hay cortes registrados hoy.
                  </p>
                  <p className="text-xs k-text-muted">
                    Cuando un cliente escanee tu QR en{" "}
                    <Link
                      href={`/b/${barber.slug}`}
                      className="underline font-bold"
                      style={{ color: safeAccent }}
                    >
                      /b/{barber.slug}
                    </Link>
                    , aparecerá aquí al instante.
                  </p>
                </div>
              ) : (
                <div className="divide-y k-border">
                  {recentVisits.map((v) => {
                    const isCancelled = v.status === "cancelled";
                    const canPinCustom =
                      v.is_custom_cut &&
                      !isCancelled &&
                      !barber.cuts_catalog.some(
                        (c) => c.toLowerCase() === v.cut_name.toLowerCase()
                      );

                    return (
                      <div
                        key={v.id}
                        className={`p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isCancelled ? "opacity-50" : ""
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold k-text-primary">
                              {v.clients?.name || "Cliente"}
                            </span>
                            {v.clients?.phone && (
                              <span className="text-xs font-mono k-text-muted">
                                ({v.clients.phone})
                              </span>
                            )}
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md k-subtle k-text-secondary">
                              {v.source === "qr"
                                ? "Escaneo QR"
                                : v.source === "manual"
                                ? "Manual"
                                : "Canje Premio"}
                            </span>
                            {isCancelled && (
                              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-red-500/15 text-red-500">
                                Anulado
                              </span>
                            )}
                          </div>

                          <div className="text-xs font-bold k-text-secondary">
                            {v.cut_name}
                            {v.extras?.length ? ` (${v.extras.join(" ")})` : ""}
                            <span className="font-normal k-text-muted ml-2">
                              •{" "}
                              {new Date(v.created_at).toLocaleString("es-PE", {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!isCancelled &&
                            barber.rewards_enabled &&
                            (v.clients?.stamps_count ?? 0) >= barber.rewards_goal && (
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() =>
                                  runBarberAction(
                                    {
                                      action: "redeem_reward",
                                      clientId: v.client_id,
                                    },
                                    `🎁 Premio canjeado para ${
                                      v.clients?.name || "cliente"
                                    }`
                                  )
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold text-[#f5efe6] shadow-sm cursor-pointer"
                                style={{ backgroundColor: accent }}
                              >
                                <Gift size={13} /> Canjear Premio
                              </button>
                            )}

                          {canPinCustom && (
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() =>
                                runBarberAction(
                                  {
                                    action: "pin_custom_cut",
                                    customCut: v.cut_name,
                                  },
                                  `📌 "${v.cut_name}" fijado en tu cinta`
                                )
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl k-subtle text-xs font-bold k-text-primary hover:opacity-90 cursor-pointer"
                            >
                              <Pin size={12} style={{ color: safeAccent }} />
                              Fijar en mi cinta
                            </button>
                          )}

                          {!isCancelled && v.source !== "redeem" && (
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    "¿Anular este sello? Se descontará del cliente y se revertirá su reloj de 14 días."
                                  )
                                ) {
                                  runBarberAction(
                                    { action: "cancel_visit", visitId: v.id },
                                    "🗑️ Sello anulado y corregido"
                                  );
                                }
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-xs font-bold text-red-600 dark:text-red-400 transition cursor-pointer"
                            >
                              <Trash2 size={13} /> Anular sello
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: CARTERA DE CLIENTES ==================== */}
        {activeTab === "clients" && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <div className="relative flex-1 max-w-md">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 k-text-muted"
                />
                <input
                  type="text"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Buscar por nombre o celular..."
                  className="w-full rounded-2xl k-input pl-10 pr-4 py-2.5 text-xs font-bold"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { id: "all", label: "Todos" },
                  { id: "reward", label: "🎁 Premio Listo" },
                  { id: "due", label: `⏰ Por recordar (${stats.dueRemindersCount})` },
                ].map((f) => {
                  const active = clientFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        setClientFilter(f.id as "all" | "reward" | "due")
                      }
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                        active
                          ? "text-[#f5efe6]"
                          : "k-card k-text-secondary hover:opacity-90"
                      }`}
                      style={active ? { backgroundColor: accent } : undefined}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredClients.length === 0 ? (
              <div className="rounded-3xl k-card p-10 text-center">
                <p className="text-sm font-bold k-text-secondary">
                  No se encontraron clientes con ese filtro.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredClients.map((c) => {
                  const hasReward =
                    barber.rewards_enabled && c.stamps_count >= barber.rewards_goal;
                  const hasPush =
                    data.pushSubscribedClientIds?.includes(c.id) ?? false;
                  const isDue =
                    c.next_reminder_at &&
                    new Date(c.next_reminder_at).getTime() <= nowMs;

                  const waText = encodeURIComponent(
                    `¡Hola ${c.name}! 💈 Te saluda ${barber.name}. Ya pasaron unos días desde tu último ${
                      c.last_cut || "corte"
                    }${
                      barber.rewards_enabled
                        ? ` (llevas ${c.stamps_count}/${barber.rewards_goal} sellos)`
                        : ""
                    }. ¿Coordinamos tu próximo retoque esta semana?`
                  );

                  return (
                    <div
                      key={c.id}
                      className={`rounded-3xl k-card p-5 space-y-3.5 shadow-sm ${
                        c.is_blocked ? "opacity-60" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-extrabold k-text-primary">
                              {c.name}
                            </h3>
                            {hasPush && (
                              <span
                                title="Notificaciones emergentes activadas en su celular"
                                className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1"
                              >
                                <BellRing size={10} /> Push
                              </span>
                            )}
                            {c.is_blocked && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-500/20 text-red-500">
                                Bloqueado
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-mono k-text-muted">{c.phone}</p>
                        </div>

                        {barber.rewards_enabled && (
                          <span
                            className="px-3 py-1 rounded-full text-xs font-black flex items-center gap-1"
                            style={{
                              backgroundColor: hasReward ? accent : `${accent}20`,
                              color: hasReward ? "#09090b" : safeAccent,
                            }}
                          >
                            <Crown size={13} />
                            {c.stamps_count} / {barber.rewards_goal}
                          </span>
                        )}
                      </div>

                      <div className="text-xs k-text-secondary space-y-1">
                        <div>
                          Último estilo:{" "}
                          <strong className="k-text-primary">
                            {c.last_cut || "—"}
                          </strong>{" "}
                          • Total visitas: <strong>{c.total_visits}</strong>
                        </div>
                        {c.next_reminder_at && (
                          <div className="flex items-center gap-1.5">
                            <CalendarClock
                              size={13}
                              style={{ color: isDue ? "#ef4444" : safeAccent }}
                            />
                            <span>
                              Recordatorio:{" "}
                              <strong className="k-text-primary">
                                {new Date(c.next_reminder_at).toLocaleDateString(
                                  "es-PE",
                                  { day: "numeric", month: "short" }
                                )}
                              </strong>{" "}
                              {isDue && (
                                <span className="text-[var(--k-accent)] font-extrabold">
                                  (¡Ya toca!)
                                </span>
                              )}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {hasReward && (
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() =>
                              runBarberAction(
                                { action: "redeem_reward", clientId: c.id },
                                `🎁 Premio canjeado para ${c.name}`
                              )
                            }
                            className="flex-1 py-2 rounded-xl font-extrabold text-xs text-[#f5efe6] flex items-center justify-center gap-1.5 shadow cursor-pointer"
                            style={{ backgroundColor: accent }}
                          >
                            <Gift size={14} /> Confirmar Canje
                          </button>
                        )}

                        {hasPush && !c.is_blocked && (
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={async () => {
                              setBusyAction(true);
                              setErrorBanner(null);
                              try {
                                const res = await fetch("/api/barbero/push", {
                                  method: "POST",
                                  headers: {
                                    "Content-Type": "application/json",
                                    "x-barber-id": sessionCreds.barberId,
                                    "x-barber-pin": sessionCreds.pin,
                                  },
                                  body: JSON.stringify({
                                    clientId: c.id,
                                    clientName: c.name,
                                    lastCut: c.last_cut,
                                    stampsCount: c.stamps_count,
                                  }),
                                });
                                const p = (await res.json()) as {
                                  ok?: boolean;
                                  error?: string;
                                };
                                if (!res.ok) {
                                  setErrorBanner(
                                    p.error || "No se pudo enviar notificación."
                                  );
                                } else {
                                  showToast(
                                    `🔔 Notificación enviada a la barra de ${c.name}`
                                  );
                                }
                              } finally {
                                setBusyAction(false);
                              }
                            }}
                            className="px-3.5 py-2 rounded-xl k-elevated text-xs font-extrabold k-text-primary inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                          >
                            <BellRing size={13} style={{ color: safeAccent }} />
                            Aviso Push
                          </button>
                        )}

                        <a
                          href={`https://wa.me/51${c.phone}?text=${waText}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#f5efe6] font-extrabold text-xs inline-flex items-center gap-1.5"
                        >
                          <MessageCircle size={14} /> Recordar WhatsApp
                        </a>

                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            runBarberAction(
                              {
                                action: "toggle_block",
                                clientId: c.id,
                                blocked: !c.is_blocked,
                              },
                              c.is_blocked
                                ? "Cliente desbloqueado"
                                : "Número bloqueado"
                            )
                          }
                          title={
                            c.is_blocked ? "Desbloquear número" : "Bloquear por mal uso"
                          }
                          className="p-2 rounded-xl k-subtle k-text-muted hover:text-red-500 cursor-pointer"
                        >
                          <Ban size={14} />
                        </button>

                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => setClientToDelete(c)}
                          title="Eliminar cliente"
                          className="p-2 rounded-xl k-subtle k-text-muted hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 3: MI ESTILO Y PREMIOS ==================== */}
        {activeTab === "style" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-6">
              {/* Identity & Logo */}
              <div className="rounded-3xl k-card p-6 space-y-5 shadow-md">
                <h2 className="text-base font-extrabold k-text-primary">
                  1. Tu Marca Personal y Logo
                </h2>

                <div className="flex flex-wrap items-center gap-4">
                  {barber.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={barber.logo_url}
                      alt={barber.name}
                      className="w-20 h-20 rounded-3xl object-cover border-2"
                      style={{ borderColor: formColor }}
                    />
                  ) : (
                    <div
                      className="w-20 h-20 rounded-3xl flex items-center justify-center font-black text-2xl text-[#f5efe6]"
                      style={{ backgroundColor: formColor }}
                    >
                      {formName
                        .split(" ")
                        .map((w) => w[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl k-elevated text-xs font-extrabold k-text-primary cursor-pointer hover:opacity-90">
                      <Upload size={14} />
                      Subir Logo / Foto (máx. 2MB)
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                    {barber.logo_url && (
                      <button
                        type="button"
                        onClick={() =>
                          runBarberAction(
                            {
                              action: "update_settings",
                              settings: { logo_url: null },
                            },
                            "Logo quitado, usando iniciales"
                          )
                        }
                        className="block text-xs font-bold text-red-500 underline cursor-pointer"
                      >
                        Quitar logo y usar iniciales
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Nombre artístico
                    </label>
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Barbería / Local (Opcional)
                    </label>
                    <input
                      type="text"
                      value={formShop}
                      onChange={(e) => setFormShop(e.target.value)}
                      placeholder="Ej. Vega Studio - Chincha"
                      className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Tu WhatsApp (9 dígitos)
                    </label>
                    <input
                      type="tel"
                      maxLength={9}
                      value={formPhone}
                      onChange={(e) =>
                        setFormPhone(e.target.value.replace(/\D/g, "").slice(0, 9))
                      }
                      className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Tu PIN de acceso al panel
                    </label>
                    <input
                      type="text"
                      value={formPin}
                      onChange={(e) => setFormPin(e.target.value)}
                      className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>
                </div>

                {/* Color Picker */}
                <div>
                  <label className="block text-xs font-bold k-text-secondary mb-2">
                    Color principal de tu interfaz y afiche QR
                  </label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setFormColor(c.hex)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer ${
                          formColor.toLowerCase() === c.hex.toLowerCase()
                            ? "k-subtle ring-2 ring-current"
                            : "k-elevated"
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.name}
                      </button>
                    ))}
                    <label className="px-3 py-1.5 rounded-xl k-elevated text-xs font-bold inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="color"
                        value={formColor}
                        onChange={(e) => setFormColor(e.target.value)}
                        className="w-6 h-6 rounded border-0 cursor-pointer"
                      />
                      Libre
                    </label>
                  </div>
                </div>
              </div>

              {/* Cuts & Extras Ribbon Editor */}
              <div className="rounded-3xl k-card p-6 space-y-4 shadow-md">
                <h2 className="text-base font-extrabold k-text-primary">
                  2. Tu Cinta Rápida de Cortes
                </h2>
                <div className="flex flex-wrap gap-2">
                  {formCuts.map((cut) => (
                    <span
                      key={cut}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl k-elevated text-xs font-bold k-text-primary"
                    >
                      {cut}
                      {formCuts.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setFormCuts((prev) => prev.filter((c) => c !== cut))
                          }
                          className="k-text-muted hover:text-red-500 cursor-pointer"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCutChip}
                    onChange={(e) => setNewCutChip(e.target.value)}
                    placeholder="Nuevo corte (ej. Burst Fade)"
                    className="flex-1 min-w-0 rounded-xl k-input px-3.5 py-2 text-xs font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const v = newCutChip.trim();
                      if (v && !formCuts.includes(v)) {
                        setFormCuts((prev) => [...prev, v]);
                        setNewCutChip("");
                      }
                    }}
                    className="px-3.5 sm:px-4 py-2 rounded-xl k-subtle text-xs font-extrabold k-text-primary inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Plus size={14} /> Agregar
                  </button>
                </div>

                {/* Extras */}
                <div className="pt-2">
                  <label className="block text-xs font-bold k-text-secondary mb-2">
                    Adicionales opcionales
                  </label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {formExtras.map((ex) => (
                      <span
                        key={ex}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl k-subtle text-xs font-bold k-text-primary"
                      >
                        {ex}
                        <button
                          type="button"
                          onClick={() =>
                            setFormExtras((prev) => prev.filter((i) => i !== ex))
                          }
                          className="k-text-muted hover:text-red-500 cursor-pointer"
                        >
                          <X size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newExtraChip}
                      onChange={(e) => setNewExtraChip(e.target.value)}
                      placeholder="Ej. + Mascarilla Negra"
                      className="flex-1 min-w-0 rounded-xl k-input px-3.5 py-2 text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const v = newExtraChip.trim();
                        if (v && !formExtras.includes(v)) {
                          setFormExtras((prev) => [...prev, v]);
                          setNewExtraChip("");
                        }
                      }}
                      className="px-3.5 sm:px-4 py-2 rounded-xl k-subtle text-xs font-extrabold k-text-primary inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Plus size={14} /> Agregar
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Rewards & 14-day Timer Config */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-3xl k-card p-6 space-y-5 shadow-md">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold k-text-primary flex items-center gap-2">
                    <Gift size={18} style={{ color: safeAccent }} />
                    3. Premios y Recordatorios
                  </h2>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setFormRewardsEnabled((v) => !v)}
                    className="w-full rounded-2xl k-elevated p-4 flex items-center justify-between text-left cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-extrabold k-text-primary block">
                        Tarjeta de Sellos y Premios
                      </span>
                      <span className="text-[11px] k-text-muted">
                        {formRewardsEnabled
                          ? "Tus clientes acumulan sellos por cada visita"
                          : "Desactivado (solo guarda corte y recordatorio)"}
                      </span>
                    </div>
                    <span
                      className="px-3 py-1 rounded-lg text-xs font-black text-[#f5efe6]"
                      style={{
                        backgroundColor: formRewardsEnabled ? formColor : "#9ca3af",
                      }}
                    >
                      {formRewardsEnabled ? "ACTIVO" : "OFF"}
                    </span>
                  </button>
                </div>

                {formRewardsEnabled && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold k-text-secondary mb-1">
                        ¿Cuántos cortes para ganar el premio?
                      </label>
                      <input
                        type="number"
                        min={2}
                        max={30}
                        value={formRewardsGoal}
                        onChange={(e) => setFormRewardsGoal(Number(e.target.value))}
                        className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold k-text-secondary mb-1">
                        ¿Qué premio entregas al cumplir la meta?
                      </label>
                      <input
                        type="text"
                        value={formRewardDesc}
                        onChange={(e) => setFormRewardDesc(e.target.value)}
                        placeholder="Ej. Corte #11 Gratis o Mascarilla Gratis"
                        className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 pt-2 border-t k-border items-end">
                  <div className="flex flex-col justify-between h-full">
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Recordatorio (días)
                    </label>
                    <input
                      type="number"
                      min={3}
                      max={60}
                      value={formReminderDays}
                      onChange={(e) => setFormReminderDays(Number(e.target.value))}
                      className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>
                  <div className="flex flex-col justify-between h-full">
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Bloqueo doble QR (días)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={formCooldownDays}
                      onChange={(e) => setFormCooldownDays(Number(e.target.value))}
                      className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setFormShowWhatsapp((v) => !v)}
                  className="w-full rounded-2xl k-elevated p-3.5 flex items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <span className="text-xs font-extrabold k-text-primary block">
                      Botón de WhatsApp en tu QR
                    </span>
                    <span className="text-[11px] k-text-muted">
                      {formShowWhatsapp
                        ? "Tus clientes ven el botón para escribirte directo"
                        : "Oculto por privacidad (solo notificaciones Push)"}
                    </span>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-lg text-[11px] font-black text-[#f5efe6]"
                    style={{
                      backgroundColor: formShowWhatsapp ? formColor : "#9ca3af",
                    }}
                  >
                    {formShowWhatsapp ? "VISIBLE" : "OCULTO"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() =>
                    runBarberAction(
                      {
                        action: "update_settings",
                        settings: {
                          name: formName,
                          shop_name: formShop,
                          phone: formPhone,
                          access_pin: formPin,
                          theme_color: formColor,
                          cuts_catalog: formCuts,
                          extras_catalog: formExtras,
                          rewards_enabled: formRewardsEnabled,
                          rewards_goal: formRewardsGoal,
                          reward_description: formRewardDesc,
                          reminder_days: formReminderDays,
                          cooldown_days: formCooldownDays,
                          show_whatsapp: formShowWhatsapp,
                        },
                      },
                      "✨ Cambios guardados y aplicados a tu QR"
                    )
                  }
                  className="w-full py-4 rounded-2xl k-accent-btn k-btn-shine font-bold text-sm shadow-lg transition hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles size={16} />
                  Guardar Todos mis Cambios
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: MI AFICHE QR ==================== */}
        {activeTab === "qr" && <QrPosterCard barber={barber} />}
      </main>

      <BrandFooter accentColor={accent} />

      {/* Modal de Confirmación para Eliminar Cliente */}
      {clientToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl k-card p-6 space-y-4 shadow-2xl animate-korta-enter">
            <div className="space-y-1.5 text-center">
              <div className="w-11 h-11 rounded-2xl bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
                <Trash2 size={20} />
              </div>
              <h3 className="text-lg font-bold font-serif k-text-primary">
                ¿Eliminar a {clientToDelete.name}?
              </h3>
              <p className="text-xs k-text-secondary leading-relaxed">
                Se borrará su historial, sellos acumulados y recordatorios de forma permanente.
              </p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setClientToDelete(null)}
                className="flex-1 py-2.5 rounded-xl k-elevated font-bold text-xs k-text-primary cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={async () => {
                  const target = clientToDelete;
                  setClientToDelete(null);
                  await runBarberAction(
                    { action: "delete_client", clientId: target.id },
                    `Cliente ${target.name} eliminado`
                  );
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs cursor-pointer"
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

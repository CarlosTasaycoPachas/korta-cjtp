"use client";

import { useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertCircle,
  ArrowRight,
  AtSign,
  BellRing,
  Check,
  CheckCircle2,
  Crown,
  Flame,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  Plus,
  QrCode,
  Scissors,
  ShieldCheck,
  Sparkles,
  Smartphone,
  UserCheck,
  X,
} from "lucide-react";
import { BrandFooter, BrandMark } from "@/components/BrandMark";
import {
  readableAccentText,
  ThemeModeToggle,
  useColorMode,
} from "@/components/ThemeProvider";

const THEMES = [
  { id: "gold", name: "Oro", fullName: "Oro Imperial", color: "#f59e0b" },
  { id: "neon", name: "Neón", fullName: "Neón Urbano", color: "#10b981" },
  { id: "crimson", name: "Navaja", fullName: "Rojo Navaja", color: "#ef4444" },
  { id: "ice", name: "Hielo", fullName: "Azul Hielo", color: "#06b6d4" },
];

const INITIAL_CUTS = [
  "Low Fade",
  "Mid Fade",
  "High Fade",
  "Taper Fade",
  "Mullet",
  "Clásico",
];

const EXTRAS = ["+ Barba", "+ Cejas", "+ Diseño"];

export default function HomePage() {
  const { mode } = useColorMode();
  const [theme, setTheme] = useState(THEMES[0]);
  const [barberName, setBarberName] = useState("Mateo Barber");
  const [rewardsEnabled, setRewardsEnabled] = useState(true);
  const [cuts, setCuts] = useState<string[]>(INITIAL_CUTS);
  const [selectedCut, setSelectedCut] = useState("Low Fade");
  const [selectedExtras, setSelectedExtras] = useState<string[]>(["+ Cejas"]);
  const [addingCustom, setAddingCustom] = useState(false);
  const [customCutInput, setCustomCutInput] = useState("");
  const [previewDone, setPreviewDone] = useState(false);

  // Fast 15-Second Application Modal State
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [formOpenedAt, setFormOpenedAt] = useState<number>(0);
  const [applyName, setApplyName] = useState("");
  const [applyPhone, setApplyPhone] = useState("");
  const [applyEmail, setApplyEmail] = useState("");
  const [applySocial, setApplySocial] = useState("");
  const [applyPin, setApplyPin] = useState("");
  const [websiteHoneypot, setWebsiteHoneypot] = useState("");
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applySuccessSlug, setApplySuccessSlug] = useState<string | null>(null);

  const safeAccent = readableAccentText(theme.color, mode);
  const supportEmail = (
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "korta.system@gmail.com"
  ).trim();

  const openOnboarding = () => {
    setApplyName(barberName === "Mateo Barber" ? "" : barberName);
    setApplyError(null);
    setApplySuccessSlug(null);
    setFormOpenedAt(Date.now());
    setShowApplyModal(true);
  };

  const toggleExtra = (extra: string) => {
    setSelectedExtras((prev) =>
      prev.includes(extra)
        ? prev.filter((item) => item !== extra)
        : [...prev, extra]
    );
  };

  const handleAddCustomCut = () => {
    const trimmed = customCutInput.trim();
    if (!trimmed) return;
    if (!cuts.includes(trimmed)) {
      setCuts((prev) => [...prev, trimmed]);
    }
    setSelectedCut(trimmed);
    setCustomCutInput("");
    setAddingCustom(false);
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplyError(null);
    setApplying(true);
    try {
      const res = await fetch("/api/barbero/solicitud", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: applyName,
          phone: applyPhone,
          email: applyEmail,
          socialProof: applySocial,
          accessPin: applyPin,
          themeColor: theme.color,
          rewardsEnabled,
          websiteHoneypot,
          formOpenedAt,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        slug?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setApplyError(data.error || "No se pudo enviar tu solicitud.");
        return;
      }
      setApplySuccessSlug(data.slug || "tu-estacion");
    } catch {
      setApplyError("Error de conexión. Intenta nuevamente.");
    } finally {
      setApplying(false);
    }
  };

  const previewSlug =
    barberName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "mi-silla";

  return (
    <div className="min-h-dvh flex flex-col justify-between relative">
      {/* Dynamic Ambient Spotlight matching selected Barber Color */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] -z-10 transition-all duration-500"
        style={{
          background: `radial-gradient(ellipse 80% 55% at 50% -10%, ${theme.color}28, transparent 72%)`,
        }}
      />

      {/* Ultra-Clean Header: Full BrandMark on Left + 2 Sleek Controls on Right */}
      <header className="w-full k-header backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2">
          <BrandMark size="sm" accentColor={theme.color} />

          <div className="flex items-center gap-2 shrink-0">
            <ThemeModeToggle />

            <Link
              href="/barbero"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-xl k-subtle k-text-primary hover:opacity-90 transition whitespace-nowrap"
            >
              <Scissors size={14} style={{ color: safeAccent }} className="-rotate-45" />
              <span>Entrar</span>
            </Link>

            <button
              type="button"
              onClick={openOnboarding}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-extrabold px-4 py-2 rounded-xl text-zinc-950 shadow-md transition hover:brightness-105 cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: theme.color }}
            >
              <QrCode size={14} />
              <span>Solicitar mi QR</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-12 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: High-Impact Hero + Live Push Preview + Customizer */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-8 min-w-0">
            {/* HERO */}
            <div className="space-y-4">
              <div
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider border"
                style={{
                  borderColor: `${theme.color}55`,
                  backgroundColor: `${theme.color}16`,
                  color: safeAccent,
                }}
              >
                <Sparkles size={13} className="shrink-0" />
                <span>Cero descargas • Fidelización por QR</span>
              </div>

              <h1
                className="text-[2.15rem] sm:text-5xl lg:text-[3.45rem] font-black tracking-tight k-text-primary leading-[1.06]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Tu silla. Tu QR.{" "}
                <span className="block mt-0.5" style={{ color: safeAccent }}>
                  Tus clientes siempre de vuelta.
                </span>
              </h1>

              <p className="k-text-secondary text-sm sm:text-base leading-relaxed max-w-lg">
                Pega tu QR en el espejo: tu cliente registra su corte en{" "}
                <strong className="k-text-primary">10 segundos</strong>, suma
                sellos VIP y recibe un{" "}
                <strong className="k-text-primary">
                  aviso automático en su barra a los 14 días
                </strong>
                .
              </p>

              {/* ✨ SHOWSTOPPER VISUAL ABOVE THE FOLD: Live Animated Push Notification ✨ */}
              <div className="pt-1 pb-1">
                <div
                  className="animate-korta-float rounded-2xl k-card p-3.5 sm:p-4 border relative overflow-hidden"
                  style={{
                    borderColor: `${theme.color}55`,
                    boxShadow: `0 16px 38px -14px ${theme.color}33`,
                  }}
                >
                  <div
                    className="absolute inset-y-0 left-0 w-1"
                    style={{ backgroundColor: theme.color }}
                  />
                  <div className="flex items-start gap-3 pl-1">
                    <div className="relative shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/korta-icon.png"
                        alt="Notificación KORTA"
                        className="w-10 h-10 rounded-xl object-contain shadow"
                      />
                      <span
                        className="absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-zinc-950 animate-ping"
                        style={{ backgroundColor: theme.color }}
                      />
                      <span
                        className="absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-zinc-950"
                        style={{ backgroundColor: theme.color }}
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold k-text-primary truncate">
                          {barberName || "Tu Barbería"} • KORTA
                        </span>
                        <span
                          className="text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: `${theme.color}22`,
                            color: safeAccent,
                          }}
                        >
                          Día 14 • Automático
                        </span>
                      </div>
                      <p className="text-xs k-text-secondary leading-snug">
                        ¡Hola Carlos! 💈 Ya toca refrescar tu{" "}
                        <strong className="k-text-primary">Low Fade</strong>. Llevas{" "}
                        <strong style={{ color: safeAccent }}>8/10 sellos</strong>{" "}
                        para tu Corte Gratis 🔥
                      </p>

                      {/* Mini visual stamp strip */}
                      <div className="flex items-center gap-1 pt-1">
                        {Array.from({ length: 10 }).map((_, i) => (
                          <span
                            key={i}
                            className="h-1.5 flex-1 rounded-full transition-all duration-300"
                            style={{
                              backgroundColor:
                                i < 8 ? theme.color : "rgba(161,161,170,0.25)",
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Instant Thumb Color Switcher right below the live notification */}
                <div className="flex items-center justify-between gap-2 mt-3 px-1">
                  <span className="text-[11px] font-bold k-text-muted">
                    Toca para probar tu color:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {THEMES.map((t) => {
                      const active = t.id === theme.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTheme(t)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold flex items-center gap-1.5 transition cursor-pointer border ${
                            active
                              ? "k-elevated k-text-primary shadow-sm"
                              : "border-transparent k-text-muted opacity-75 hover:opacity-100"
                          }`}
                          style={
                            active ? { borderColor: `${t.color}88` } : undefined
                          }
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: t.color }}
                          />
                          <span>{t.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Primary Shimmering CTA + Secondary Button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={openOnboarding}
                  className="k-btn-shine inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-black text-sm text-zinc-950 shadow-xl transition transform active:scale-[0.99] hover:brightness-105 cursor-pointer"
                  style={{
                    backgroundColor: theme.color,
                    boxShadow: `0 12px 30px -8px ${theme.color}66`,
                  }}
                >
                  <span>Crear mi Estación KORTA en 15 seg</span>
                  <ArrowRight size={17} />
                </button>

                <Link
                  href="/barbero"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl k-card font-bold text-sm k-text-primary hover:opacity-90 transition"
                >
                  Ya tengo cuenta → Entrar
                </Link>
              </div>
            </div>

            {/* Interactive Customizer Card */}
            <div className="rounded-3xl k-card p-4 sm:p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b k-border pb-3.5">
                <div>
                  <h2
                    className="text-base font-extrabold k-text-primary"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    Diseña tu Estación en Vivo
                  </h2>
                  <p className="text-xs k-text-muted mt-0.5">
                    Personaliza tu nombre y premios: mira cómo cambia el celular
                    interactivo.
                  </p>
                </div>
                <QrCode size={20} style={{ color: safeAccent }} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold k-text-secondary mb-1.5">
                    Tu nombre artístico o barbería
                  </label>
                  <input
                    type="text"
                    value={barberName}
                    onChange={(e) => setBarberName(e.target.value)}
                    placeholder="Ej. Kevin Fade"
                    className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold k-text-secondary mb-1.5">
                    Tarjeta VIP de premios
                  </label>
                  <button
                    type="button"
                    onClick={() => setRewardsEnabled((v) => !v)}
                    className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-semibold flex items-center justify-between cursor-pointer"
                  >
                    <span className="k-text-primary">
                      {rewardsEnabled
                        ? "10 cortes = Premio"
                        : "Solo Ficha de Estilo"}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-md text-[11px] font-black text-zinc-950"
                      style={{
                        backgroundColor: rewardsEnabled ? theme.color : "#9ca3af",
                      }}
                    >
                      {rewardsEnabled ? "ON" : "OFF"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Printable QR Mini Preview */}
              <div className="rounded-2xl k-elevated p-3.5 sm:p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 bg-white rounded-xl border border-zinc-200 shrink-0 shadow-sm">
                    <QRCodeSVG
                      value={`https://korta-five.vercel.app/b/${previewSlug}`}
                      size={66}
                      bgColor="#ffffff"
                      fgColor="#09090b"
                      level="M"
                    />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider k-text-muted block">
                      Afiche QR permanente
                    </span>
                    <div className="text-sm sm:text-base font-extrabold k-text-primary truncate">
                      {barberName || "Tu Estación"}
                    </div>
                    <div className="text-[11px] font-mono k-text-muted truncate">
                      /b/{previewSlug}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openOnboarding}
                  className="px-3.5 py-2.5 rounded-xl font-extrabold text-xs text-zinc-950 shadow transition hover:brightness-105 cursor-pointer shrink-0"
                  style={{ backgroundColor: theme.color }}
                >
                  Reservar →
                </button>
              </div>
            </div>

            {/* 3 Crisp Pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl k-card p-4 space-y-1.5">
                <Smartphone size={18} style={{ color: safeAccent }} />
                <h3 className="text-sm font-extrabold k-text-primary">
                  En 10 Segundos
                </h3>
                <p className="text-xs k-text-secondary leading-relaxed">
                  Reconoce clientes frecuentes por su celular y les ofrece repetir
                  su último corte en 1 toque.
                </p>
              </div>
              <div className="rounded-2xl k-card p-4 space-y-1.5">
                <BellRing size={18} style={{ color: safeAccent }} />
                <h3 className="text-sm font-extrabold k-text-primary">
                  Reloj de 14 Días
                </h3>
                <p className="text-xs k-text-secondary leading-relaxed">
                  Alerta automática en la barra superior del celular. Si vuelve
                  antes, se reinicia solo.
                </p>
              </div>
              <div className="rounded-2xl k-card p-4 space-y-1.5">
                <ShieldCheck size={18} style={{ color: safeAccent }} />
                <h3 className="text-sm font-extrabold k-text-primary">
                  100% Independiente
                </h3>
                <p className="text-xs k-text-secondary leading-relaxed">
                  Cero control de tus tarifas. Si cambias de barbería mañana, tu
                  QR y tus clientes van contigo.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Mobile Client Simulator */}
          <div className="lg:col-span-5 flex flex-col items-center w-full">
            <div className="text-[11px] font-extrabold uppercase tracking-widest k-text-muted mb-2.5 flex items-center gap-1.5">
              <Sparkles size={12} style={{ color: safeAccent }} />
              Simulador interactivo — Toca los botones
            </div>

            <div
              className="w-full max-w-[390px] rounded-[2.2rem] sm:rounded-[2.6rem] p-2.5 sm:p-3 bg-zinc-950 border-2 shadow-2xl"
              style={{
                borderColor: `${theme.color}45`,
                boxShadow: `0 25px 60px -18px ${theme.color}26`,
              }}
            >
              <div className="rounded-[1.75rem] sm:rounded-[2.1rem] k-card overflow-hidden flex flex-col sm:min-h-[590px] justify-between">
                <div>
                  <div className="px-6 pt-3 pb-2 flex items-center justify-between text-[11px] k-text-muted font-bold">
                    <span>9:41</span>
                    <div className="w-20 h-4 rounded-full bg-zinc-900/90" />
                    <span>5G • 100%</span>
                  </div>

                  <div
                    className="px-5 pt-4 pb-5 border-b k-border"
                    style={{
                      background: `radial-gradient(circle at 50% 0%, ${theme.color}32 0%, transparent 76%)`,
                    }}
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-base text-zinc-950 shadow-md shrink-0"
                        style={{ backgroundColor: theme.color }}
                      >
                        {(barberName || "MB")
                          .split(" ")
                          .map((w) => w[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-widest k-text-muted font-bold block">
                          Estación Oficial Verificada
                        </span>
                        <h3
                          className="text-lg font-black k-text-primary leading-tight truncate"
                          style={{ fontFamily: "var(--font-display)" }}
                        >
                          {barberName || "Tu Estación"}
                        </h3>
                        <span
                          className="text-xs font-bold inline-flex items-center gap-1 mt-0.5"
                          style={{ color: safeAccent }}
                        >
                          <UserCheck size={13} /> ¡Hola de nuevo, Carlos!
                        </span>
                      </div>
                    </div>
                  </div>

                  {!previewDone ? (
                    <div className="p-5 space-y-4">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCut("Low Fade");
                          setSelectedExtras(["+ Cejas"]);
                          setPreviewDone(true);
                        }}
                        className="w-full rounded-2xl p-3.5 border text-left flex items-center justify-between transition hover:opacity-95 cursor-pointer"
                        style={{
                          borderColor: `${theme.color}66`,
                          backgroundColor: `${theme.color}18`,
                        }}
                      >
                        <div>
                          <div
                            className="text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1"
                            style={{ color: safeAccent }}
                          >
                            <Flame size={13} /> Repetir en 1 toque
                          </div>
                          <div className="text-sm font-extrabold k-text-primary mt-0.5">
                            Low Fade + Cejas
                          </div>
                        </div>
                        <span
                          className="px-3 py-1 rounded-xl text-xs font-black text-zinc-950"
                          style={{ backgroundColor: theme.color }}
                        >
                          Listo
                        </span>
                      </button>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider k-text-secondary mb-2">
                          ¿Qué corte te hiciste hoy?
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {cuts.map((cut) => {
                            const active = selectedCut === cut;
                            return (
                              <button
                                key={cut}
                                type="button"
                                onClick={() => setSelectedCut(cut)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                                  active
                                    ? "text-zinc-950 border-transparent shadow-sm"
                                    : "k-elevated k-text-secondary hover:opacity-85"
                                }`}
                                style={
                                  active
                                    ? { backgroundColor: theme.color }
                                    : undefined
                                }
                              >
                                {cut}
                              </button>
                            );
                          })}

                          <button
                            type="button"
                            onClick={() => setAddingCustom((v) => !v)}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold border border-dashed k-border k-text-secondary inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus size={13} /> Otro
                          </button>
                        </div>

                        {addingCustom && (
                          <div className="mt-2.5 flex gap-2">
                            <input
                              type="text"
                              value={customCutInput}
                              onChange={(e) => setCustomCutInput(e.target.value)}
                              placeholder="Ej. Carlos Fade..."
                              className="flex-1 rounded-xl k-input px-3 py-1.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={handleAddCustomCut}
                              className="px-3 py-1.5 rounded-xl text-xs font-extrabold text-zinc-950 cursor-pointer"
                              style={{ backgroundColor: theme.color }}
                            >
                              Fijar
                            </button>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider k-text-secondary mb-2">
                          Adicionales (Opcional)
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {EXTRAS.map((extra) => {
                            const active = selectedExtras.includes(extra);
                            return (
                              <button
                                key={extra}
                                type="button"
                                onClick={() => toggleExtra(extra)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                  active
                                    ? "border-transparent"
                                    : "k-subtle k-text-secondary"
                                }`}
                                style={
                                  active
                                    ? {
                                        backgroundColor:
                                          mode === "light" ? "#09090b" : "#ffffff",
                                        color:
                                          mode === "light" ? "#ffffff" : "#09090b",
                                      }
                                    : undefined
                                }
                              >
                                {extra}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPreviewDone(true)}
                        className="k-btn-shine w-full py-3.5 rounded-2xl font-black text-sm text-zinc-950 shadow-md transition transform active:scale-[0.99] mt-2 cursor-pointer"
                        style={{ backgroundColor: theme.color }}
                      >
                        Registrar mi Korte ✨
                      </button>
                    </div>
                  ) : (
                    <div className="p-5 space-y-4 animate-korta-pop">
                      <div className="rounded-2xl k-elevated p-4 text-center space-y-2">
                        <span
                          className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full"
                          style={{
                            backgroundColor: `${theme.color}25`,
                            color: safeAccent,
                          }}
                        >
                          <Check size={14} /> ¡Sello Sumado!
                        </span>
                        <h4 className="text-base font-extrabold k-text-primary">
                          {selectedCut}{" "}
                          {selectedExtras.length > 0 &&
                            `(${selectedExtras.join(" ")})`}
                        </h4>
                        <p className="text-xs k-text-secondary">
                          Aviso programado en{" "}
                          <strong className="k-text-primary">14 días</strong>.
                        </p>
                      </div>

                      {rewardsEnabled ? (
                        <div
                          className="rounded-2xl p-4 space-y-3 border"
                          style={{
                            borderColor: `${theme.color}50`,
                            background: `linear-gradient(145deg, ${theme.color}16, transparent)`,
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold k-text-primary flex items-center gap-1.5">
                              <Crown size={15} style={{ color: safeAccent }} />
                              Pase VIP Fidelidad
                            </span>
                            <span
                              className="text-xs font-black"
                              style={{ color: safeAccent }}
                            >
                              5 / 10
                            </span>
                          </div>
                          <div className="grid grid-cols-5 gap-2">
                            {Array.from({ length: 10 }).map((_, idx) => {
                              const filled = idx < 5;
                              return (
                                <div
                                  key={idx}
                                  className={`h-10 rounded-xl flex items-center justify-center text-xs font-black border ${
                                    filled
                                      ? "text-zinc-950 border-transparent shadow-sm animate-korta-pop"
                                      : "k-subtle k-text-muted"
                                  }`}
                                  style={
                                    filled
                                      ? { backgroundColor: theme.color }
                                      : undefined
                                  }
                                >
                                  {filled ? "✂️" : idx + 1}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-2xl k-elevated p-4 space-y-1.5">
                          <span className="text-xs font-bold k-text-primary block">
                            Ficha de Estilo Personal Guardada
                          </span>
                          <p className="text-xs k-text-secondary">
                            En tu próxima visita tu corte favorito saldrá listo en
                            un solo toque.
                          </p>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setPreviewDone(false)}
                        className="w-full py-2.5 rounded-xl k-subtle text-xs font-bold k-text-primary transition cursor-pointer"
                      >
                        ← Probar otro corte
                      </button>
                    </div>
                  )}
                </div>

                <div className="py-3 px-4 border-t k-border text-center k-elevated">
                  <span
                    className="text-[11px] font-black tracking-[0.2em] k-text-primary uppercase"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    KORT<span style={{ color: safeAccent }}>A</span>
                  </span>
                  <span className="text-[8.5px] tracking-[0.2em] k-text-muted font-bold uppercase block">
                    By CJTP Systems
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* 15-Second Anti-Spam Barber Onboarding Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-3xl k-card p-5 sm:p-7 space-y-5 shadow-2xl relative my-auto animate-korta-pop">
            <button
              type="button"
              onClick={() => setShowApplyModal(false)}
              className="absolute right-4 top-4 p-2 rounded-xl k-subtle k-text-secondary cursor-pointer"
            >
              <X size={16} />
            </button>

            {!applySuccessSlug ? (
              <>
                <div className="space-y-1 pr-8">
                  <span
                    className="text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: safeAccent }}
                  >
                    Activación Verificada • 15 Segundos
                  </span>
                  <h2
                    className="text-2xl font-black k-text-primary"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    Solicita tu QR Oficial
                  </h2>
                  <p className="text-xs k-text-secondary leading-relaxed">
                    Verificamos que cada cuenta pertenezca a un barbero real para
                    mantener la plataforma libre de spam.
                  </p>
                </div>

                <form onSubmit={handleSubmitApplication} className="space-y-3.5">
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={websiteHoneypot}
                    onChange={(e) => setWebsiteHoneypot(e.target.value)}
                    className="hidden"
                  />

                  <div>
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Tu nombre artístico o estación *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={45}
                      value={applyName}
                      onChange={(e) => setApplyName(e.target.value)}
                      placeholder="Ej. Mateo Barber"
                      className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Tu celular de trabajo (9 dígitos) *
                    </label>
                    <div className="relative">
                      <Phone
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 k-text-muted"
                      />
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={9}
                        required
                        value={applyPhone}
                        onChange={(e) =>
                          setApplyPhone(
                            e.target.value.replace(/\D/g, "").slice(0, 9)
                          )
                        }
                        placeholder="987654321"
                        className="w-full rounded-xl k-input pl-10 pr-3.5 py-2.5 text-sm font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Correo electrónico (opcional, recomendado)
                    </label>
                    <div className="relative">
                      <Mail
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 k-text-muted"
                      />
                      <input
                        type="email"
                        maxLength={80}
                        value={applyEmail}
                        onChange={(e) => setApplyEmail(e.target.value)}
                        placeholder="tucorreo@gmail.com"
                        className="w-full rounded-xl k-input pl-10 pr-3.5 py-2.5 text-sm font-bold"
                      />
                    </div>
                    <p className="text-[11px] k-text-muted mt-1 leading-snug">
                      Importante si algún día olvidas tu PIN y necesitas recuperar
                      tu cuenta sin perder tus clientes.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Tu @Instagram / @TikTok de barbería (o referido) *
                    </label>
                    <div className="relative">
                      <AtSign
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 k-text-muted"
                      />
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={applySocial}
                        onChange={(e) => setApplySocial(e.target.value)}
                        placeholder="Ej. @mateobarber o recomendado por..."
                        className="w-full rounded-xl k-input pl-10 pr-3.5 py-2.5 text-sm font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold k-text-secondary mb-1">
                      Crea tu PIN secreto de 4 dígitos *
                    </label>
                    <div className="relative">
                      <KeyRound
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 k-text-muted"
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={applyPin}
                        onChange={(e) =>
                          setApplyPin(e.target.value.replace(/\D/g, "").slice(0, 4))
                        }
                        placeholder="••••"
                        className="w-full rounded-xl k-input pl-10 pr-3.5 py-2.5 text-sm font-bold tracking-widest"
                      />
                    </div>
                  </div>

                  {applyError && (
                    <div className="rounded-xl bg-red-500/10 border border-red-500/35 px-3.5 py-2.5 text-xs font-bold text-red-600 dark:text-red-300 flex items-center gap-2">
                      <AlertCircle size={14} className="shrink-0" />
                      <span>{applyError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={applying}
                    className="k-btn-shine w-full py-3.5 rounded-2xl font-black text-sm text-zinc-950 shadow-lg transition hover:brightness-105 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    style={{ backgroundColor: theme.color }}
                  >
                    {applying ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Registrando estación...
                      </>
                    ) : (
                      <>Enviar Solicitud y Reservar mi QR</>
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="text-center space-y-4 py-3">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto text-zinc-950 shadow-lg"
                  style={{ backgroundColor: theme.color }}
                >
                  <CheckCircle2 size={28} />
                </div>
                <h3 className="text-xl font-extrabold k-text-primary">
                  ¡Estación reservada en revisión!
                </h3>
                <p className="text-xs k-text-secondary leading-relaxed">
                  Tu enlace{" "}
                  <code className="font-bold k-text-primary">
                    /b/{applySuccessSlug}
                  </code>{" "}
                  quedó apartado. Nuestro equipo verificará tu perfil de barbería y
                  habilitará tu acceso para que ingreses en{" "}
                  <strong className="k-text-primary">/barbero</strong> con tu
                  celular y el PIN que elegiste.
                </p>
                {supportEmail && (
                  <a
                    href={`mailto:${supportEmail}?subject=${encodeURIComponent(
                      `Activación Estación KORTA: ${applyName}`
                    )}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold underline"
                    style={{ color: safeAccent }}
                  >
                    <Mail size={13} /> Contacto oficial: {supportEmail}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="w-full py-3 rounded-2xl k-elevated text-xs font-extrabold k-text-primary cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <BrandFooter accentColor={theme.color} />
    </div>
  );
}

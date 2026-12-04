"use client";

import { useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  BellRing,
  Check,
  Crown,
  Database,
  Flame,
  Plus,
  QrCode,
  Scissors,
  ShieldCheck,
  Sparkles,
  Smartphone,
  UserCheck,
} from "lucide-react";
import { BrandFooter, BrandMark } from "@/components/BrandMark";
import {
  readableAccentText,
  ThemeModeToggle,
  useColorMode,
} from "@/components/ThemeProvider";

const THEMES = [
  { id: "gold", name: "Oro Clásico", color: "#f59e0b", badge: "Elegante" },
  { id: "neon", name: "Neón Urbano", color: "#10b981", badge: "Callejero" },
  { id: "crimson", name: "Rojo Navaja", color: "#ef4444", badge: "Intenso" },
  { id: "ice", name: "Azul Hielo", color: "#06b6d4", badge: "Moderno" },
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

  const safeAccent = readableAccentText(theme.color, mode);

  const toggleExtra = (extra: string) => {
    setSelectedExtras((prev) =>
      prev.includes(extra) ? prev.filter((item) => item !== extra) : [...prev, extra]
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

  return (
    <div className="min-h-screen flex flex-col justify-between">
      {/* Top Navbar */}
      <header className="w-full k-header backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
          <BrandMark size="md" accentColor={theme.color} />

          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeModeToggle />

            <Link
              href="/b/mateo-barber"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-xl text-zinc-950 shadow-sm transition hover:brightness-105"
              style={{ backgroundColor: theme.color }}
            >
              <QrCode size={14} />
              <span className="hidden sm:inline">QR Cliente</span>
            </Link>

            <Link
              href="/barbero"
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl k-subtle k-text-primary hover:opacity-85 transition"
            >
              <Scissors size={14} style={{ color: safeAccent }} />
              <span>Barbero</span>
            </Link>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl k-subtle k-text-primary hover:opacity-85 transition"
            >
              <ShieldCheck size={14} style={{ color: safeAccent }} />
              <span className="hidden sm:inline">Admin CJTP</span>
            </Link>

            <Link
              href="/setup-db"
              className="hidden lg:inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl k-subtle k-text-primary hover:opacity-85 transition"
            >
              <Database size={14} style={{ color: safeAccent }} />
              <span>BD</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Brand Pitch + Live Barber Customizer */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <div
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border"
                style={{
                  borderColor: `${theme.color}55`,
                  backgroundColor: `${theme.color}18`,
                  color: safeAccent,
                }}
              >
                <Sparkles size={14} />
                Cero instalaciones • Solo escanea el QR
              </div>

              <h1
                className="text-4xl sm:text-5xl font-extrabold tracking-tight k-text-primary leading-[1.1]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Tu silla. Tu QR.{" "}
                <span style={{ color: safeAccent }}>
                  Tus clientes siempre de vuelta.
                </span>
              </h1>

              <p className="k-text-secondary text-base sm:text-lg leading-relaxed max-w-xl">
                Sistema inteligente de fidelización y recordatorios automáticos cada 14
                días pensado para barberos independientes. Sin apps pesadas ni cobros
                complicados.
              </p>

              {/* Direct Call to Action to test the real Supabase QR route */}
              <div className="pt-1">
                <Link
                  href="/b/mateo-barber"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-extrabold text-sm text-zinc-950 shadow-lg transition hover:brightness-105"
                  style={{ backgroundColor: theme.color }}
                >
                  Abrir QR Real conectado a Supabase (/b/mateo-barber)
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            {/* Interactive Customizer Box */}
            <div className="rounded-3xl k-card p-6 space-y-5 shadow-xl">
              <div className="flex items-center justify-between border-b k-border pb-4">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider k-text-primary">
                    Simulador en Vivo — Personaliza al Barbero
                  </h2>
                  <p className="text-xs k-text-muted mt-0.5">
                    Prueba cómo luce tanto en Modo Día ☀️ como en Modo Noche 🌙.
                  </p>
                </div>
                <QrCode size={20} style={{ color: safeAccent }} />
              </div>

              {/* Barber Name & Reward Switch */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold k-text-secondary mb-1.5">
                    Nombre artístico del barbero
                  </label>
                  <input
                    type="text"
                    value={barberName}
                    onChange={(e) => setBarberName(e.target.value)}
                    placeholder="Ej. Mateo Barber"
                    className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold k-text-secondary mb-1.5">
                    Tarjeta de premios (10 cortes)
                  </label>
                  <button
                    type="button"
                    onClick={() => setRewardsEnabled((v) => !v)}
                    className="w-full rounded-xl k-input px-3.5 py-2.5 text-sm font-semibold flex items-center justify-between cursor-pointer"
                  >
                    <span className="k-text-primary">
                      {rewardsEnabled
                        ? "Activada (Corte #11 Gratis)"
                        : "Desactivada (Solo Estilo)"}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-md text-[11px] font-bold text-zinc-950"
                      style={{
                        backgroundColor: rewardsEnabled ? theme.color : "#9ca3af",
                      }}
                    >
                      {rewardsEnabled ? "ON" : "OFF"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Theme Color Selector */}
              <div>
                <label className="block text-xs font-bold k-text-secondary mb-2">
                  Estilo visual del barbero (sin reimprimir el QR)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {THEMES.map((item) => {
                    const active = item.id === theme.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTheme(item)}
                        className={`p-3 rounded-2xl border text-left transition flex flex-col gap-1.5 cursor-pointer ${
                          active
                            ? "k-subtle ring-2 ring-current"
                            : "k-elevated hover:opacity-90"
                        }`}
                        style={active ? { color: safeAccent } : undefined}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="w-4 h-4 rounded-full shadow-sm"
                            style={{ backgroundColor: item.color }}
                          />
                          {active && <Check size={14} className="k-text-primary" />}
                        </div>
                        <span className="text-xs font-bold k-text-primary">
                          {item.name}
                        </span>
                        <span className="text-[10px] k-text-muted font-medium">
                          {item.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Printable QR Mini Preview */}
              <div className="rounded-2xl k-elevated p-4 flex flex-col sm:flex-row items-center gap-4">
                <div className="p-2.5 bg-white rounded-xl border border-zinc-200 shrink-0 shadow-sm">
                  <QRCodeSVG
                    value="http://localhost:3000/b/mateo-barber"
                    size={88}
                    bgColor="#ffffff"
                    fgColor="#09090b"
                    level="M"
                  />
                </div>
                <div className="text-center sm:text-left space-y-1 flex-1">
                  <div className="text-xs font-bold uppercase tracking-wider k-text-muted">
                    QR real de prueba local
                  </div>
                  <div className="text-base font-extrabold k-text-primary">
                    {barberName || "Mateo Barber"}
                  </div>
                  <Link
                    href="/b/mateo-barber"
                    className="text-xs font-mono font-bold underline block"
                    style={{ color: safeAccent }}
                  >
                    localhost:3000/b/mateo-barber
                  </Link>
                  <div className="text-[10px] uppercase tracking-[0.2em] k-text-muted font-semibold pt-1">
                    KORTA • By CJTP Systems
                  </div>
                </div>
              </div>
            </div>

            {/* Key Pillars Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="rounded-2xl k-card p-4 space-y-1.5 shadow-sm">
                <Smartphone size={18} style={{ color: safeAccent }} />
                <h3 className="text-sm font-bold k-text-primary">10 Segundos</h3>
                <p className="text-xs k-text-secondary leading-relaxed">
                  Celular de 9 dígitos, cinta rápida de variantes Fade y opción{" "}
                  <code className="font-bold k-text-primary">[+ Otro]</code> en vivo.
                </p>
              </div>
              <div className="rounded-2xl k-card p-4 space-y-1.5 shadow-sm">
                <BellRing size={18} style={{ color: safeAccent }} />
                <h3 className="text-sm font-bold k-text-primary">Reloj de 14 Días</h3>
                <p className="text-xs k-text-secondary leading-relaxed">
                  Notificación emergente en la barra del celular que se reinicia sola si
                  el cliente vuelve antes.
                </p>
              </div>
              <div className="rounded-2xl k-card p-4 space-y-1.5 shadow-sm">
                <ShieldCheck size={18} style={{ color: safeAccent }} />
                <h3 className="text-sm font-bold k-text-primary">Anti-Trampas</h3>
                <p className="text-xs k-text-secondary leading-relaxed">
                  Bloqueo de doble escaneo y botón en el celular del barbero para anular
                  sellos erróneos.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Mobile Client Mockup (Adapts to Day/Night!) */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-[380px] rounded-[2.6rem] p-3 bg-zinc-900 border-2 border-zinc-700/60 shadow-2xl">
              <div className="rounded-[2.1rem] k-card overflow-hidden flex flex-col min-h-[630px] justify-between">
                {/* Phone Notch / Status Bar */}
                <div>
                  <div className="px-6 pt-3 pb-2 flex items-center justify-between text-[11px] k-text-muted font-bold">
                    <span>9:41</span>
                    <div className="w-20 h-4 rounded-full bg-zinc-900/90" />
                    <span>5G • 100%</span>
                  </div>

                  {/* Barber Header inside Phone */}
                  <div
                    className="px-5 pt-4 pb-5 border-b k-border"
                    style={{
                      background: `radial-gradient(circle at 50% 0%, ${theme.color}28 0%, transparent 75%)`,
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
                      <div>
                        <span className="text-[10px] uppercase tracking-widest k-text-muted font-bold block">
                          Estación Verificada
                        </span>
                        <h3 className="text-lg font-extrabold k-text-primary leading-tight">
                          {barberName || "Tu Barbero"}
                        </h3>
                        <span
                          className="text-xs font-bold inline-flex items-center gap-1 mt-0.5"
                          style={{ color: safeAccent }}
                        >
                          <UserCheck size={13} /> Hola de nuevo, Carlos (987•••321)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Body inside Phone */}
                  {!previewDone ? (
                    <div className="p-5 space-y-4">
                      {/* 1-Tap Repeat */}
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
                            <Flame size={13} /> Repetir mi último corte (1 toque)
                          </div>
                          <div className="text-sm font-extrabold k-text-primary mt-0.5">
                            Low Fade + Cejas
                          </div>
                        </div>
                        <span
                          className="px-2.5 py-1 rounded-lg text-xs font-extrabold text-zinc-950"
                          style={{ backgroundColor: theme.color }}
                        >
                          Elegir
                        </span>
                      </button>

                      {/* Ribbon of Cuts */}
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
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                  active
                                    ? "text-zinc-950 border-transparent shadow-sm"
                                    : "k-elevated k-text-secondary hover:opacity-85"
                                }`}
                                style={active ? { backgroundColor: theme.color } : undefined}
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

                      {/* Extras */}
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
                                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 border-transparent"
                                    : "k-subtle k-text-secondary"
                                }`}
                                style={
                                  active
                                    ? {
                                        backgroundColor:
                                          mode === "light" ? "#09090b" : "#ffffff",
                                        color: mode === "light" ? "#ffffff" : "#09090b",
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

                      {/* Register Button */}
                      <button
                        type="button"
                        onClick={() => setPreviewDone(true)}
                        className="w-full py-3.5 rounded-2xl font-extrabold text-sm text-zinc-950 shadow-md transition transform active:scale-[0.99] mt-2 cursor-pointer"
                        style={{ backgroundColor: theme.color }}
                      >
                        Registrar mi Korte ✨
                      </button>
                    </div>
                  ) : (
                    /* Post-Registration View inside Phone */
                    <div className="p-5 space-y-4">
                      <div className="rounded-2xl k-elevated p-4 text-center space-y-2">
                        <span
                          className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full"
                          style={{
                            backgroundColor: `${theme.color}25`,
                            color: safeAccent,
                          }}
                        >
                          <Check size={14} /> Visita Registrada
                        </span>
                        <h4 className="text-base font-extrabold k-text-primary">
                          {selectedCut}{" "}
                          {selectedExtras.length > 0 && `(${selectedExtras.join(" ")})`}
                        </h4>
                        <p className="text-xs k-text-secondary">
                          Reloj reiniciado: te avisaremos en{" "}
                          <strong className="k-text-primary">14 días</strong>.
                        </p>
                      </div>

                      {rewardsEnabled ? (
                        <div className="rounded-2xl k-elevated p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold k-text-primary flex items-center gap-1.5">
                              <Crown size={15} style={{ color: safeAccent }} />
                              Tu Tarjeta de Fidelidad
                            </span>
                            <span
                              className="text-xs font-extrabold"
                              style={{ color: safeAccent }}
                            >
                              5 / 10 sellos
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
                                      ? "text-zinc-950 border-transparent shadow-sm"
                                      : "k-subtle k-text-muted"
                                  }`}
                                  style={
                                    filled ? { backgroundColor: theme.color } : undefined
                                  }
                                >
                                  {filled ? "✂️" : idx + 1}
                                </div>
                              );
                            })}
                          </div>
                          <p className="text-[11px] k-text-secondary text-center">
                            Premio al completar:{" "}
                            <strong className="k-text-primary">Corte #11 Gratis</strong>
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-2xl k-elevated p-4 space-y-1.5">
                          <span className="text-xs font-bold k-text-primary block">
                            Ficha de Estilo Personal Guardada
                          </span>
                          <p className="text-xs k-text-secondary">
                            En tu próxima visita con {barberName}, tu corte favorito
                            saldrá listo con un solo toque.
                          </p>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setPreviewDone(false)}
                        className="w-full py-2.5 rounded-xl k-subtle text-xs font-bold k-text-primary transition cursor-pointer"
                      >
                        ← Volver a probar selección de corte
                      </button>
                    </div>
                  )}
                </div>

                {/* Phone Footer Signature */}
                <div className="py-3 px-4 border-t k-border text-center k-elevated">
                  <span className="text-[10px] font-extrabold tracking-[0.24em] k-text-primary uppercase">
                    KORT<span style={{ color: safeAccent }}>A</span>
                  </span>
                  <span className="text-[9px] tracking-[0.2em] k-text-muted font-semibold uppercase block">
                    By CJTP Systems
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <BrandFooter accentColor={theme.color} />
    </div>
  );
}

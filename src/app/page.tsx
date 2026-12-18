"use client";

import { useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertCircle,
  ArrowRight,
  AtSign,
  Check,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  QrCode,
  Scissors,
  X,
} from "lucide-react";
import { BrandFooter, BrandMark } from "@/components/BrandMark";
import {
  readableAccentText,
  ThemeModeToggle,
  useColorMode,
} from "@/components/ThemeProvider";

const ACCENT_OPTIONS = [
  { id: "champagne", name: "Champagne", color: "#c8a45d" },
  { id: "ivory", name: "Marfil", color: "#e4e4e7" },
  { id: "crimson", name: "Navaja", color: "#dc2626" },
  { id: "emerald", name: "Esmeralda", color: "#10b981" },
];

const DEMO_CUTS = ["Low Fade", "Mid Fade", "Taper Fade", "Clásico"];

export default function HomePage() {
  const { mode } = useColorMode();
  const [accent, setAccent] = useState(ACCENT_OPTIONS[0]);
  const [barberName, setBarberName] = useState("Mateo Studio");
  const [selectedCut, setSelectedCut] = useState("Low Fade");
  const [stamps, setStamps] = useState(7);

  // Modal de Solicitud (15 seg)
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

  const safeAccent = readableAccentText(accent.color, mode);
  const supportEmail = (
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "korta.system@gmail.com"
  ).trim();

  const openOnboarding = () => {
    setApplyName(barberName === "Mateo Studio" ? "" : barberName);
    setApplyError(null);
    setApplySuccessSlug(null);
    setFormOpenedAt(Date.now());
    setShowApplyModal(true);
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
          themeColor: accent.color,
          rewardsEnabled: true,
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
    <div className="min-h-dvh flex flex-col justify-between">
      {/* Header Editorial Minimalista */}
      <header className="w-full k-header backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-3">
          <BrandMark size="sm" accentColor={accent.color} />

          <div className="flex items-center gap-2 shrink-0">
            <ThemeModeToggle />
            <Link
              href="/barbero"
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-lg k-subtle k-text-primary hover:opacity-85 transition whitespace-nowrap"
            >
              <Scissors size={13} className="-rotate-45" />
              <span>Acceso Barbero</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Editorial Grid */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-14 animate-korta-enter">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Typography-Driven Pitch */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] k-text-muted">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: accent.color }}
              />
              Plataforma para Barberos Independientes
            </div>

            <h1
              className="text-4xl sm:text-5xl lg:text-[3.5rem] font-black tracking-tight k-text-primary leading-[1.04]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Tu silla. Tu QR.
              <span className="block mt-1" style={{ color: safeAccent }}>
                Cero apps.
              </span>
            </h1>

            <p className="k-text-secondary text-sm sm:text-base leading-relaxed max-w-md">
              Tus clientes escanean el QR de tu espejo en 10 segundos, ven si tu
              silla está libre, acumulan sellos y reciben un recordatorio
              automático cada 14 días.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <button
                type="button"
                onClick={openOnboarding}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-extrabold text-sm text-zinc-950 transition hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: accent.color }}
              >
                <span>Solicitar mi Estación QR</span>
                <ArrowRight size={16} />
              </button>

              <Link
                href="/barbero"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl k-card font-bold text-sm k-text-primary hover:opacity-85 transition"
              >
                Ya tengo cuenta
              </Link>
            </div>

            {/* 3 Minimal Metrics / Features */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t k-border">
              <div>
                <div className="text-lg sm:text-xl font-black k-text-primary">
                  10 seg
                </div>
                <div className="text-[11px] k-text-muted mt-0.5">
                  Registro sin app
                </div>
              </div>
              <div>
                <div className="text-lg sm:text-xl font-black k-text-primary">
                  Cola en vivo
                </div>
                <div className="text-[11px] k-text-muted mt-0.5">
                  Cálculo por corte
                </div>
              </div>
              <div>
                <div
                  className="text-lg sm:text-xl font-black"
                  style={{ color: safeAccent }}
                >
                  14 días
                </div>
                <div className="text-[11px] k-text-muted mt-0.5">
                  Aviso automático
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Interactive Studio Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl k-card overflow-hidden">
              <div className="k-barber-pole" />

              <div className="p-5 sm:p-6 space-y-5">
                {/* Studio Header */}
                <div className="flex items-center justify-between gap-3 pb-4 border-b k-border">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] k-text-muted block">
                      Vista Previa en Vivo
                    </span>
                    <input
                      type="text"
                      value={barberName}
                      onChange={(e) => setBarberName(e.target.value)}
                      aria-label="Nombre de tu barbería"
                      className="mt-1 bg-transparent text-lg font-extrabold k-text-primary focus:outline-none border-b border-transparent focus:border-current w-full"
                    />
                  </div>
                  <div className="p-1.5 bg-white rounded-lg shrink-0">
                    <QRCodeSVG
                      value={`https://korta.korta-system.workers.dev/b/${previewSlug}`}
                      size={54}
                      bgColor="#ffffff"
                      fgColor="#050505"
                    />
                  </div>
                </div>

                {/* Live Chair Status Bar */}
                <div className="rounded-xl k-elevated px-4 py-3 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-bold k-text-primary">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Silla Libre ahora</span>
                  </div>
                  <span className="k-text-muted font-medium flex items-center gap-1">
                    <Clock size={12} /> 0 en fila
                  </span>
                </div>

                {/* Cut Selection */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider k-text-muted block">
                    Servicio realizado
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {DEMO_CUTS.map((cut) => {
                      const active = selectedCut === cut;
                      return (
                        <button
                          key={cut}
                          type="button"
                          onClick={() => setSelectedCut(cut)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                            active
                              ? "text-zinc-950 border-transparent"
                              : "k-elevated k-text-secondary hover:opacity-85"
                          }`}
                          style={
                            active
                              ? { backgroundColor: accent.color }
                              : undefined
                          }
                        >
                          {cut}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Stamp Card Preview */}
                <div className="rounded-xl k-elevated p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold k-text-primary">
                      Tarjeta de Fidelidad
                    </span>
                    <span
                      className="font-black"
                      style={{ color: safeAccent }}
                    >
                      {stamps} / 10
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {Array.from({ length: 10 }).map((_, idx) => {
                      const filled = idx < stamps;
                      return (
                        <div
                          key={idx}
                          className={`h-9 rounded-lg flex items-center justify-center text-xs font-black border transition ${
                            filled
                              ? "text-zinc-950 border-transparent animate-korta-stamp"
                              : "k-subtle k-text-muted"
                          }`}
                          style={
                            filled
                              ? { backgroundColor: accent.color }
                              : undefined
                          }
                        >
                          {filled ? <Check size={14} strokeWidth={3} /> : idx + 1}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setStamps((s) => (s >= 10 ? 1 : s + 1))
                      }
                      className="text-xs font-bold underline k-text-secondary hover:opacity-80 cursor-pointer"
                    >
                      Simular nuevo sello
                    </button>

                    <div className="flex items-center gap-1.5">
                      {ACCENT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAccent(opt)}
                          title={opt.name}
                          className={`w-4 h-4 rounded-full border transition cursor-pointer ${
                            accent.id === opt.id
                              ? "scale-125 border-white"
                              : "border-transparent opacity-70"
                          }`}
                          style={{ backgroundColor: opt.color }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Modal de Solicitud (15 seg) */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-2xl k-card p-5 sm:p-7 space-y-5 relative my-auto animate-korta-enter">
            <button
              type="button"
              onClick={() => setShowApplyModal(false)}
              className="absolute right-4 top-4 p-2 rounded-lg k-subtle k-text-secondary cursor-pointer"
            >
              <X size={16} />
            </button>

            {!applySuccessSlug ? (
              <>
                <div className="space-y-1 pr-8">
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: safeAccent }}
                  >
                    Activación Verificada
                  </span>
                  <h2
                    className="text-2xl font-black k-text-primary"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    Solicita tu Estación QR
                  </h2>
                  <p className="text-xs k-text-secondary leading-relaxed">
                    Verificamos que cada cuenta pertenezca a un barbero real.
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
                          setApplyPin(
                            e.target.value.replace(/\D/g, "").slice(0, 4)
                          )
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
                    className="w-full py-3.5 rounded-xl font-extrabold text-sm text-zinc-950 transition hover:opacity-90 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    style={{ backgroundColor: accent.color }}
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
                  className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto text-zinc-950"
                  style={{ backgroundColor: accent.color }}
                >
                  <CheckCircle2 size={24} />
                </div>
                <h3 className="text-xl font-extrabold k-text-primary">
                  Estación en revisión
                </h3>
                <p className="text-xs k-text-secondary leading-relaxed">
                  Tu enlace{" "}
                  <code className="font-bold k-text-primary">
                    /b/{applySuccessSlug}
                  </code>{" "}
                  quedó apartado. Apenas sea verificado podrás ingresar en{" "}
                  <strong className="k-text-primary">/barbero</strong> con tu
                  celular y tu PIN.
                </p>
                {supportEmail && (
                  <a
                    href={`mailto:${supportEmail}?subject=${encodeURIComponent(
                      `Activación Estación KORTA: ${applyName}`
                    )}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold underline"
                    style={{ color: safeAccent }}
                  >
                    <Mail size={13} /> {supportEmail}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="w-full py-3 rounded-xl k-elevated text-xs font-extrabold k-text-primary cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <BrandFooter accentColor={accent.color} />
    </div>
  );
}

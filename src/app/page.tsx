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
  Scissors,
  X,
} from "lucide-react";
import { BrandFooter, BrandMark } from "@/components/BrandMark";
import { ThemeModeToggle } from "@/components/ThemeProvider";

export default function HomePage() {
  const [barberName, setBarberName] = useState("Mateo Barber");
  const [chairBusy, setChairBusy] = useState(false);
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
          themeColor: "#9c5221",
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
      {/* Header Clásico */}
      <header className="w-full k-header backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 sm:h-20 flex items-center justify-between gap-3">
          <BrandMark size="sm" accentColor="#9c5221" />

          <div className="flex items-center gap-2 shrink-0">
            <ThemeModeToggle />
            <Link
              href="/barbero"
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl k-subtle k-text-primary hover:opacity-85 transition whitespace-nowrap"
            >
              <Scissors size={13} className="-rotate-45" />
              <span>Acceso Barbero</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-16 space-y-12 sm:space-y-16 animate-korta-enter">
        {/* 1. HERO CENTRADO CLÁSICO (Cero 2 columnas) */}
        <section className="max-w-3xl mx-auto text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full k-subtle text-[11px] font-bold uppercase tracking-[0.22em] k-text-secondary">
            <span>Est. 2026 • Vintage Gentleman Club</span>
          </div>

          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight k-text-primary leading-[1.08]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            El ritual del buen corte,{" "}
            <span className="italic" style={{ color: "var(--accent-primary)" }}>
              ahora en tu QR.
            </span>
          </h1>

          <p className="k-text-secondary text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl mx-auto">
            Tus clientes escanean en tu espejo en 10 segundos sin instalar nada:
            ven si tu silla está libre, acumulan sellos y reciben su
            recordatorio automático cada 14 días.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={openOnboarding}
              className="k-accent-btn inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl font-extrabold text-sm shadow-md transition hover:opacity-95 cursor-pointer"
            >
              <span>Solicitar mi Estación QR</span>
              <ArrowRight size={16} />
            </button>

            <Link
              href="/barbero"
              className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl k-card font-bold text-sm k-text-primary hover:opacity-85 transition"
            >
              Entrar a mi Silla
            </Link>
          </div>
        </section>

        {/* 2. BENTO GRID DE 3 BLOQUES (Móvil 1 col • Tablet/Laptop/TV 3 cols) */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6 items-stretch">
          {/* BLOQUE 1 (Verde Botella): Semáforo de Silla + Cola Virtual */}
          <div className="k-bottle rounded-2xl overflow-hidden flex flex-col justify-between shadow-lg">
            <div>
              <div className="k-barber-pole" />
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.18em] opacity-80">
                  <span>01 • Silla en Vivo</span>
                  <Clock size={14} />
                </div>

                <h2
                  className="text-2xl font-bold leading-snug"
                  style={{ fontFamily: "var(--font-serif)" }}
                >
                  Cola Virtual Inteligente
                </h2>

                <p className="text-xs opacity-85 leading-relaxed">
                  Si entra alguien de la calle sin QR, tocas un botón y el
                  sistema recalcula la espera según cada tipo de corte.
                </p>

                <div className="rounded-xl bg-black/25 border border-white/15 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          chairBusy ? "bg-amber-400" : "bg-emerald-400"
                        } animate-pulse`}
                      />
                      {chairBusy ? "Atendiendo (Sin QR)" : "Silla Libre ahora"}
                    </span>
                    <span className="opacity-80">
                      {chairBusy ? "~35 min" : "0 min"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setChairBusy((v) => !v)}
                    className="w-full py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold transition cursor-pointer"
                  >
                    {chairBusy
                      ? "Simular: Terminar corte"
                      : "Simular: Atender sin QR"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* BLOQUE 2 (Crema / Papel Fino): Tarjeta de Sellos del Caballero */}
          <div className="k-card rounded-2xl p-6 flex flex-col justify-between shadow-sm space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.18em] k-text-muted">
                <span>02 • Fidelidad</span>
                <span style={{ color: "var(--accent-primary)" }}>
                  {stamps} / 10 Sellos
                </span>
              </div>

              <h2
                className="text-2xl font-bold k-text-primary leading-snug"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                Tarjeta del Caballero
              </h2>

              <div className="grid grid-cols-5 gap-2 pt-1">
                {Array.from({ length: 10 }).map((_, idx) => {
                  const filled = idx < stamps;
                  return (
                    <div
                      key={idx}
                      className={`aspect-square rounded-lg flex items-center justify-center text-xs font-black border transition ${
                        filled
                          ? "k-accent-btn border-transparent animate-korta-stamp"
                          : "k-elevated k-text-muted"
                      }`}
                    >
                      {filled ? <Check size={14} strokeWidth={3} /> : idx + 1}
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStamps((s) => (s >= 10 ? 1 : s + 1))}
              className="w-full py-2.5 rounded-xl k-elevated text-xs font-bold k-text-primary hover:opacity-85 transition cursor-pointer"
            >
              Probar nuevo sello ({stamps}/10)
            </button>
          </div>

          {/* BLOQUE 3 (Crema): Tu Afiche QR Permanente */}
          <div className="k-card rounded-2xl p-6 flex flex-col justify-between shadow-sm space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.18em] k-text-muted">
                <span>03 • Tu Espejo</span>
                <span>14 días auto</span>
              </div>

              <h2
                className="text-2xl font-bold k-text-primary leading-snug"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                Afiche QR Dinámico
              </h2>

              <div className="flex items-center gap-4 k-elevated p-3.5 rounded-xl">
                <div className="p-2 bg-white rounded-lg border border-stone-300 shrink-0">
                  <QRCodeSVG
                    value={`https://korta.korta-system.workers.dev/b/${previewSlug}`}
                    size={72}
                    bgColor="#ffffff"
                    fgColor="#143628"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider k-text-muted">
                    Tu nombre artístico
                  </label>
                  <input
                    type="text"
                    value={barberName}
                    onChange={(e) => setBarberName(e.target.value)}
                    className="w-full bg-transparent text-sm font-extrabold k-text-primary border-b k-border focus:outline-none pb-0.5"
                  />
                  <div className="text-[11px] font-mono k-text-muted truncate">
                    /b/{previewSlug}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={openOnboarding}
              className="w-full py-2.5 rounded-xl k-accent-btn text-xs font-extrabold transition hover:opacity-95 cursor-pointer"
            >
              Apartar este QR ahora →
            </button>
          </div>
        </section>
      </main>

      {/* Modal de Solicitud (15 seg) */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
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
                    style={{ color: "var(--accent-primary)" }}
                  >
                    Activación Verificada
                  </span>
                  <h2
                    className="text-2xl font-bold k-text-primary"
                    style={{ fontFamily: "var(--font-serif)" }}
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
                    className="k-accent-btn w-full py-3.5 rounded-xl font-extrabold text-sm transition hover:opacity-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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
                <div className="k-accent-btn w-12 h-12 rounded-xl flex items-center justify-center mx-auto">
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
                    style={{ color: "var(--accent-primary)" }}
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

      <BrandFooter accentColor="#9c5221" />
    </div>
  );
}

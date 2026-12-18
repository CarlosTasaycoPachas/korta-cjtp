"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  Check,
  Crown,
  Flame,
  Gift,
  Loader2,
  MessageCircle,
  Phone,
  Plus,
  RefreshCcw,
  Scissors,
  Sparkles,
  User,
  UserCheck,
} from "lucide-react";
import { BrandFooter, BrandMark } from "@/components/BrandMark";
import { PushReminderButton } from "@/components/PushReminderButton";
import {
  readableAccentText,
  ThemeModeToggle,
  useColorMode,
} from "@/components/ThemeProvider";
import type { PublicBarber } from "@/lib/korta-store";
import type { ChairStatus, Client, QueueEntry } from "@/types/korta";

interface QueueSummaryState {
  chairStatus: ChairStatus;
  waitingCount: number;
  estimatedWaitMinutes: number;
  entries: QueueEntry[];
}

interface LookupState {
  checkedPhone: string;
  exists: boolean;
  client: Client | null;
  inCooldown: boolean;
  nextAllowedAt: string | null;
}

export function BarberQrClientView({ barber }: { barber: PublicBarber }) {
  const { mode } = useColorMode();
  const accent = barber.theme_color || "#f59e0b";
  const safeAccent = readableAccentText(accent, mode);

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [cutsList, setCutsList] = useState<string[]>(
    barber.cuts_catalog?.length ? barber.cuts_catalog : ["Low Fade", "Mid Fade", "High Fade"]
  );
  const [selectedCut, setSelectedCut] = useState<string>(
    barber.cuts_catalog?.[0] || "Low Fade"
  );
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [addingCustom, setAddingCustom] = useState(false);
  const [customCutInput, setCustomCutInput] = useState("");

  const [lookingUp, setLookingUp] = useState(false);
  const [lookup, setLookup] = useState<LookupState | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [completedClient, setCompletedClient] = useState<Client | null>(null);
  const [alreadyRegisteredMode, setAlreadyRegisteredMode] = useState(false);

  // Cola Virtual en Vivo
  const [queue, setQueue] = useState<QueueSummaryState | null>(null);
  const [queueBusy, setQueueBusy] = useState(false);
  const [queueMsg, setQueueMsg] = useState<string | null>(null);

  const fetchQueue = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/b/${encodeURIComponent(barber.slug)}/queue`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const q = (await res.json()) as QueueSummaryState;
        setQueue(q);
      }
    } catch {
      // Silencioso si no hay red
    }
  }, [barber.slug]);

  useEffect(() => {
    fetchQueue();
    const timer = setInterval(fetchQueue, 25000);
    return () => clearInterval(timer);
  }, [fetchQueue]);

  const lookupPhone = useCallback(
    async (cleanPhone: string) => {
      if (!/^9\d{8}$/.test(cleanPhone)) {
        setLookup(null);
        return;
      }
      setLookingUp(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/b/${encodeURIComponent(barber.slug)}/client?phone=${cleanPhone}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as {
          exists?: boolean;
          client?: Client;
          inCooldown?: boolean;
          nextAllowedAt?: string | null;
          error?: string;
        };

        if (!res.ok) {
          setErrorMsg(data.error || "Error al verificar el número.");
          return;
        }

        if (data.exists && data.client) {
          setLookup({
            checkedPhone: cleanPhone,
            exists: true,
            client: data.client,
            inCooldown: Boolean(data.inCooldown),
            nextAllowedAt: data.nextAllowedAt || null,
          });
          setName(data.client.name);
          if (data.client.last_cut) {
            setSelectedCut(data.client.last_cut);
            if (!cutsList.includes(data.client.last_cut)) {
              setCutsList((prev) => [...prev, data.client!.last_cut!]);
            }
          }
          if (Array.isArray(data.client.last_extras)) {
            setSelectedExtras(data.client.last_extras);
          }
          // Si ya escaneó recientemente, le mostramos directo su tarjeta sin duplicar
          if (data.inCooldown) {
            setCompletedClient(data.client);
            setAlreadyRegisteredMode(true);
          }
        } else {
          setLookup({
            checkedPhone: cleanPhone,
            exists: false,
            client: null,
            inCooldown: false,
            nextAllowedAt: null,
          });
          setName("");
        }
      } catch {
        setErrorMsg("No pudimos verificar tu número. Revisa tu conexión.");
      } finally {
        setLookingUp(false);
      }
    },
    [barber.slug, cutsList]
  );

  // Recordar celular en el navegador del cliente para futuras visitas
  useEffect(() => {
    const savedPhone = window.localStorage.getItem("korta-client-phone");
    if (savedPhone && /^9\d{8}$/.test(savedPhone)) {
      setPhone(savedPhone);
      lookupPhone(savedPhone);
    }
  }, [lookupPhone]);

  const handlePhoneChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, "").slice(0, 9);
    setPhone(digitsOnly);
    setErrorMsg(null);
    if (digitsOnly.length === 9) {
      lookupPhone(digitsOnly);
    } else {
      setLookup(null);
    }
  };

  const toggleExtra = (extra: string) => {
    setSelectedExtras((prev) =>
      prev.includes(extra) ? prev.filter((item) => item !== extra) : [...prev, extra]
    );
  };

  const handleAddCustomCut = () => {
    const trimmed = customCutInput.trim();
    if (!trimmed) return;
    if (!cutsList.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setCutsList((prev) => [...prev, trimmed]);
    }
    setSelectedCut(trimmed);
    setCustomCutInput("");
    setAddingCustom(false);
  };

  const submitVisit = async (overrideCut?: string, overrideExtras?: string[]) => {
    setErrorMsg(null);

    if (!/^9\d{8}$/.test(phone)) {
      setErrorMsg("Escribe tu número de celular de 9 dígitos (empezando en 9).");
      return;
    }

    const isExisting = lookup?.exists && lookup.checkedPhone === phone;
    if (!isExisting && name.trim().length < 2) {
      setErrorMsg("Escribe tu nombre o apodo para registrarte por primera vez.");
      return;
    }

    const finalCut = overrideCut ?? selectedCut;
    const finalExtras = overrideExtras ?? selectedExtras;

    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/b/${encodeURIComponent(barber.slug)}/visit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone,
            name: isExisting ? lookup.client?.name : name.trim(),
            cutName: finalCut,
            extras: finalExtras,
          }),
        }
      );

      const data = (await res.json()) as {
        status?: "registered" | "already_registered";
        client?: Client;
        error?: string;
      };

      if (!res.ok || !data.client) {
        setErrorMsg(data.error || "No se pudo registrar tu corte.");
        return;
      }

      window.localStorage.setItem("korta-client-phone", phone);
      setCompletedClient(data.client);
      setAlreadyRegisteredMode(data.status === "already_registered");
    } catch {
      setErrorMsg("Ocurrió un error de conexión al guardar tu visita.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchAccount = () => {
    window.localStorage.removeItem("korta-client-phone");
    setCompletedClient(null);
    setAlreadyRegisteredMode(false);
    setLookup(null);
    setPhone("");
    setName("");
    setErrorMsg(null);
  };

  if (!barber.is_active) {
    return (
      <div className="min-h-screen flex flex-col justify-between">
        <header className="w-full k-header px-4 h-16 flex items-center justify-between">
          <BrandMark size="sm" accentColor={accent} />
          <ThemeModeToggle />
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-sm w-full rounded-3xl k-card p-6 text-center space-y-3 shadow-xl">
            <AlertCircle size={32} className="mx-auto text-amber-500" />
            <h1 className="text-lg font-extrabold k-text-primary">
              Estación temporalmente en pausa
            </h1>
            <p className="text-xs k-text-secondary leading-relaxed">
              El perfil de <strong>{barber.name}</strong> no recibe registros en este
              momento. Consulta directamente con tu barbero.
            </p>
          </div>
        </main>
        <BrandFooter accentColor={accent} />
      </div>
    );
  }

  const whatsappMessage = encodeURIComponent(
    `¡Hola ${barber.name}! Te escribo desde mi tarjeta KORTA${
      completedClient ? ` (soy ${completedClient.name})` : ""
    }. ¿Tienes turno disponible? 💈`
  );
  const whatsappUrl = `https://wa.me/51${barber.phone.replace(/\D/g, "")}?text=${whatsappMessage}`;

  const stampsGoal = barber.rewards_goal || 10;
  const currentStamps = completedClient?.stamps_count ?? 0;
  const visualStamps = Math.min(currentStamps, stampsGoal);
  const rewardReady = barber.rewards_enabled && currentStamps >= stampsGoal;

  const formattedNextReminder = completedClient?.next_reminder_at
    ? new Date(completedClient.next_reminder_at).toLocaleDateString("es-PE", {
        day: "numeric",
        month: "short",
      })
    : `${barber.reminder_days} días`;

  return (
    <div className="min-h-dvh flex flex-col justify-between relative">
      {/* Ambient Spotlight in Barber's Brand Color */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[380px] -z-10"
        style={{
          background: `radial-gradient(ellipse 85% 55% at 50% -10%, ${accent}30, transparent 72%)`,
        }}
      />

      {/* Top Minimal Bar */}
      <header className="w-full k-header backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-lg mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <BrandMark size="sm" accentColor={accent} />
          <ThemeModeToggle />
        </div>
      </header>

      {/* Mobile-First & Tablet/Desktop Centered Experience */}
      <main className="flex-1 w-full max-w-lg mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-4 sm:space-y-5">
        {/* Personalized Barber Station VIP Header */}
        <section
          className="rounded-3xl k-card shadow-xl relative overflow-hidden border"
          style={{
            borderColor: `${accent}45`,
            backgroundImage: `radial-gradient(circle at 100% 0%, ${accent}28 0%, transparent 68%)`,
          }}
        >
          <div className="k-barber-pole" />
          <div className="p-4 sm:p-5">
          <div className="flex items-center gap-3 sm:gap-4">
            {barber.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={barber.logo_url}
                alt={barber.name}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 shadow-md shrink-0"
                style={{ borderColor: accent }}
              />
            ) : (
              <div
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center font-black text-lg sm:text-xl text-zinc-950 shadow-md shrink-0"
                style={{ backgroundColor: accent }}
              >
                {barber.name
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <span className="text-[10px] font-extrabold uppercase tracking-widest k-text-muted block">
                {barber.shop_name ? `Estación • ${barber.shop_name}` : "Estación Oficial"}
              </span>
              <h1
                className="text-2xl font-extrabold k-text-primary truncate leading-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {barber.name}
              </h1>

              {barber.rewards_enabled ? (
                <span
                  className="mt-1 inline-flex items-center gap-1 text-xs font-extrabold"
                  style={{ color: safeAccent }}
                >
                  <Gift size={13} /> {barber.rewards_goal} cortes ={" "}
                  {barber.reward_description}
                </span>
              ) : (
                <span
                  className="mt-1 inline-flex items-center gap-1 text-xs font-bold"
                  style={{ color: safeAccent }}
                >
                  <Sparkles size={13} /> Guarda tu estilo y próximo retoque
                </span>
              )}
            </div>
          </div>

          {/* Semáforo de Silla + Cola Virtual en Vivo */}
          {queue && (
            <div className="mt-4 pt-3.5 border-t k-border flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-extrabold k-text-primary">
                <span>
                  {queue.chairStatus === "free" && queue.waitingCount === 0
                    ? "🟢 Silla Libre ahora"
                    : queue.chairStatus === "break"
                    ? "☕ Barbero en pausa"
                    : "✂️ Atendiendo ahora"}
                </span>
                {queue.waitingCount > 0 && (
                  <span className="k-text-muted font-bold">
                    • {queue.waitingCount} en fila (~{queue.estimatedWaitMinutes} min)
                  </span>
                )}
                {queue.chairStatus === "busy" && queue.waitingCount === 0 && (
                  <span className="k-text-muted font-bold">
                    • ~{queue.estimatedWaitMinutes} min aprox.
                  </span>
                )}
              </div>

              {queue.chairStatus !== "break" && (
                <button
                  type="button"
                  disabled={queueBusy}
                  onClick={async () => {
                    setQueueMsg(null);
                    if (!/^9\d{8}$/.test(phone)) {
                      setQueueMsg("Pon tu celular abajo primero para anotarte en la fila.");
                      return;
                    }
                    const clientName = (name || lookup?.client?.name || "").trim();
                    if (clientName.length < 2) {
                      setQueueMsg("Escribe tu nombre abajo para anotarte en la fila.");
                      return;
                    }
                    setQueueBusy(true);
                    try {
                      const alreadyIn = queue.entries.some(
                        (e) => e.client_phone === phone
                      );
                      const res = await fetch(
                        `/api/b/${encodeURIComponent(barber.slug)}/queue${
                          alreadyIn ? `?phone=${phone}` : ""
                        }`,
                        {
                          method: alreadyIn ? "DELETE" : "POST",
                          headers: { "Content-Type": "application/json" },
                          body: alreadyIn
                            ? undefined
                            : JSON.stringify({
                                phone,
                                name: clientName,
                                cutName: selectedCut,
                              }),
                        }
                      );
                      const data = (await res.json()) as QueueSummaryState & {
                        error?: string;
                      };
                      if (!res.ok) {
                        setQueueMsg(data.error || "No se pudo actualizar la fila.");
                      } else {
                        setQueue(data);
                        setQueueMsg(
                          alreadyIn
                            ? "Saliste de la fila virtual."
                            : "✅ ¡Anotado en la fila! Te avisaremos cuando sea tu turno."
                        );
                      }
                    } finally {
                      setQueueBusy(false);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl font-extrabold text-[11px] k-subtle k-text-primary hover:opacity-85 cursor-pointer"
                >
                  {queue.entries.some((e) => e.client_phone === phone)
                    ? "Salir de la fila"
                    : "+ Anotarme en la fila"}
                </button>
              )}
            </div>
          )}

          {queueMsg && (
            <p className="mt-2 text-[11px] font-bold" style={{ color: safeAccent }}>
              {queueMsg}
            </p>
          )}
          </div>
        </section>

        {/* STEP 1 / FORM OR COMPLETED CARD */}
        {!completedClient ? (
          <section className="rounded-3xl k-card p-5 space-y-5 shadow-lg">
            {/* Phone Number Field */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider k-text-secondary mb-2">
                1. Tu número de celular
              </label>
              <div className="relative">
                <Phone
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 k-text-muted"
                />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={9}
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder="987 654 321"
                  className="w-full rounded-2xl k-input pl-10 pr-10 py-3.5 text-base font-extrabold tracking-wider"
                />
                {lookingUp && (
                  <Loader2
                    size={18}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin k-text-muted"
                  />
                )}
              </div>
              <p className="text-[11px] k-text-muted mt-1.5">
                Solo 9 dígitos. Si ya viniste antes, te reconoceremos al instante.
              </p>
            </div>

            {/* Returning Client Greeting + 1-Tap Repeat */}
            {lookup?.exists && lookup.client && (
              <div className="space-y-3">
                <div className="rounded-2xl k-elevated px-4 py-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold k-text-primary">
                    <UserCheck size={16} style={{ color: safeAccent }} />
                    <span>
                      ¡Hola de nuevo, <strong>{lookup.client.name}</strong>!
                    </span>
                  </div>
                  {barber.rewards_enabled && (
                    <span
                      className="text-xs font-extrabold px-2.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: `${accent}22`,
                        color: safeAccent,
                      }}
                    >
                      Llevas {lookup.client.stamps_count}/{stampsGoal}
                    </span>
                  )}
                </div>

                {lookup.client.last_cut && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      submitVisit(
                        lookup.client!.last_cut!,
                        lookup.client!.last_extras || []
                      )
                    }
                    className="w-full rounded-2xl p-4 border text-left flex items-center justify-between gap-3 transition hover:opacity-95 cursor-pointer disabled:opacity-60"
                    style={{
                      borderColor: `${accent}70`,
                      backgroundColor: `${accent}18`,
                    }}
                  >
                    <div>
                      <span
                        className="text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1"
                        style={{ color: safeAccent }}
                      >
                        <Flame size={14} /> Repetir en 1 toque
                      </span>
                      <span className="text-sm font-extrabold k-text-primary block mt-0.5">
                        {lookup.client.last_cut}
                        {lookup.client.last_extras?.length
                          ? ` (${lookup.client.last_extras.join(" ")})`
                          : ""}
                      </span>
                    </div>
                    <span
                      className="px-3 py-1.5 rounded-xl text-xs font-black text-zinc-950 shrink-0 shadow-sm"
                      style={{ backgroundColor: accent }}
                    >
                      Registrar ya
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* New Client Name Input (Only shown if new!) */}
            {phone.length === 9 && lookup && !lookup.exists && (
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider k-text-secondary mb-2">
                  Tu nombre o apodo (solo esta 1ra vez)
                </label>
                <div className="relative">
                  <User
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 k-text-muted"
                  />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Carlos"
                    maxLength={45}
                    className="w-full rounded-2xl k-input pl-10 pr-4 py-3 text-sm font-bold"
                  />
                </div>
              </div>
            )}

            {/* Cut Selector Ribbon */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider k-text-secondary mb-2.5">
                2. ¿Qué corte te hiciste hoy?
              </label>
              <div className="flex flex-wrap gap-2">
                {cutsList.map((cut) => {
                  const active = selectedCut === cut;
                  return (
                    <button
                      key={cut}
                      type="button"
                      onClick={() => setSelectedCut(cut)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                        active
                          ? "text-zinc-950 border-transparent shadow-sm"
                          : "k-elevated k-text-secondary hover:opacity-90"
                      }`}
                      style={active ? { backgroundColor: accent } : undefined}
                    >
                      {cut}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setAddingCustom((v) => !v)}
                  className="px-3.5 py-2 rounded-xl text-xs font-extrabold border border-dashed k-border k-text-secondary inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={14} /> Otro
                </button>
              </div>

              {/* Inline Custom Cut Input without leaving screen */}
              {addingCustom && (
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={customCutInput}
                    onChange={(e) => setCustomCutInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCustomCut();
                      }
                    }}
                    placeholder="Escribe el nombre del corte (ej. Carlos Fade)"
                    className="flex-1 rounded-xl k-input px-3.5 py-2 text-xs font-semibold"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomCut}
                    className="px-4 py-2 rounded-xl text-xs font-extrabold text-zinc-950 shrink-0 cursor-pointer"
                    style={{ backgroundColor: accent }}
                  >
                    Usar
                  </button>
                </div>
              )}
            </div>

            {/* Optional Extras */}
            {barber.extras_catalog?.length > 0 && (
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider k-text-secondary mb-2">
                  Adicionales (Opcional)
                </label>
                <div className="flex flex-wrap gap-2">
                  {barber.extras_catalog.map((extra) => {
                    const active = selectedExtras.includes(extra);
                    return (
                      <button
                        key={extra}
                        type="button"
                        onClick={() => toggleExtra(extra)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          active ? "border-transparent shadow-sm" : "k-subtle k-text-secondary"
                        }`}
                        style={
                          active
                            ? {
                                backgroundColor: mode === "light" ? "#09090b" : "#ffffff",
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
            )}

            {/* Error Alert */}
            {errorMsg && (
              <div className="rounded-2xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-xs font-bold text-red-600 dark:text-red-300 flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Main Submit Button */}
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitVisit()}
              className="k-btn-shine w-full py-4 rounded-2xl font-black text-sm text-zinc-950 shadow-xl transition transform active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: accent,
                boxShadow: `0 12px 28px -8px ${accent}66`,
              }}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Guardando tu Korte...
                </>
              ) : (
                <>
                  <Scissors size={17} className="-rotate-45" />
                  Registrar mi Korte
                </>
              )}
            </button>
          </section>
        ) : (
          /* COMPLETED / DIGITAL VIP CARD VIEW */
          <section className="space-y-4 animate-korta-pop">
            {/* Status Banner */}
            <div className="rounded-3xl k-card p-5 text-center space-y-2 shadow-lg">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider px-3.5 py-1 rounded-full"
                style={{
                  backgroundColor: `${accent}25`,
                  color: safeAccent,
                }}
              >
                <Check size={14} />
                {alreadyRegisteredMode
                  ? "Visita reciente ya registrada"
                  : "¡Korte registrado con éxito!"}
              </span>

              <h2 className="text-xl font-extrabold k-text-primary">
                ¡Gracias, {completedClient.name}!
              </h2>

              <p className="text-xs k-text-secondary">
                Último estilo guardado:{" "}
                <strong className="k-text-primary">
                  {completedClient.last_cut || selectedCut}
                  {completedClient.last_extras?.length
                    ? ` (${completedClient.last_extras.join(" ")})`
                    : ""}
                </strong>
              </p>

              {alreadyRegisteredMode && (
                <p className="text-[11px] k-text-muted pt-1">
                  Para evitar sellos duplicados por error, tu estación muestra tu
                  tarjeta actual al escanear nuevamente el mismo día.
                </p>
              )}
            </div>

            {/* Loyalty Stamp Card OR Personal Style Card */}
            {barber.rewards_enabled ? (
              <div
                className="rounded-3xl k-card p-5 space-y-4 shadow-xl border"
                style={{
                  borderColor: `${accent}50`,
                  backgroundImage: `linear-gradient(155deg, ${accent}14 0%, transparent 55%)`,
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="text-sm font-black uppercase tracking-wider k-text-primary flex items-center gap-1.5"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    <Crown size={17} style={{ color: safeAccent }} />
                    Pase VIP Fidelidad
                  </span>
                  <span
                    className="text-xs font-black px-3 py-1 rounded-full"
                    style={{
                      backgroundColor: `${accent}24`,
                      color: safeAccent,
                    }}
                  >
                    {currentStamps} / {stampsGoal}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-2 rounded-full k-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.round((visualStamps / stampsGoal) * 100))}%`,
                      backgroundColor: accent,
                    }}
                  />
                </div>

                {rewardReady && (
                  <div
                    className="k-btn-shine rounded-2xl p-3.5 text-center font-black text-xs text-zinc-950 shadow-md"
                    style={{ backgroundColor: accent }}
                  >
                    🎉 ¡FELICIDADES! Desbloqueaste: {barber.reward_description}.
                    Muéstrale esta pantalla a {barber.name}.
                  </div>
                )}

                <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
                  {Array.from({ length: stampsGoal }).map((_, idx) => {
                    const filled = idx < visualStamps;
                    return (
                      <div
                        key={idx}
                        className={`aspect-square sm:aspect-auto sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center text-xs font-black border transition ${
                          filled
                            ? "text-zinc-950 border-transparent shadow-md animate-korta-pop"
                            : "k-elevated k-text-muted"
                        }`}
                        style={filled ? { backgroundColor: accent } : undefined}
                      >
                        {filled ? "✂️" : idx + 1}
                      </div>
                    );
                  })}
                </div>

                <p className="text-xs k-text-secondary text-center">
                  Meta de fidelidad:{" "}
                  <strong className="k-text-primary">
                    {barber.reward_description}
                  </strong>
                </p>
              </div>
            ) : (
              <div className="rounded-3xl k-card p-5 space-y-2 shadow-lg">
                <span className="text-sm font-extrabold k-text-primary flex items-center gap-1.5">
                  <Sparkles size={16} style={{ color: safeAccent }} />
                  Ficha de Estilo Personal
                </span>
                <p className="text-xs k-text-secondary leading-relaxed">
                  Llevas <strong className="k-text-primary">{completedClient.total_visits}</strong>{" "}
                  visitas registradas con <strong>{barber.name}</strong>. En tu próximo
                  corte podrás repetir tu estilo en un solo toque.
                </p>
              </div>
            )}

            {/* 14-Day Smart Reminder & Free WhatsApp Direct Action */}
            <div className="rounded-3xl k-card p-5 space-y-4 shadow-lg">
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${accent}22`,
                    color: safeAccent,
                  }}
                >
                  <CalendarClock size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold k-text-primary">
                    Recordatorio inteligente de {barber.reminder_days} días
                  </h3>
                  <p className="text-xs k-text-secondary mt-0.5 leading-relaxed">
                    Tu próximo retoque sugerido es alrededor del{" "}
                    <strong className="k-text-primary">{formattedNextReminder}</strong>.
                    Si vuelves antes, este contador se reiniciará solo.
                  </p>
                </div>
              </div>

              <PushReminderButton
                barberSlug={barber.slug}
                barberName={barber.name}
                accentColor={accent}
                client={completedClient}
              />

              {barber.show_whatsapp !== false && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-md transition"
                >
                  <MessageCircle size={16} />
                  Escribir a {barber.name} por WhatsApp
                </a>
              )}
            </div>

            {/* Switch Phone Number helper */}
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={handleSwitchAccount}
                className="inline-flex items-center gap-1.5 text-xs font-bold k-text-muted hover:opacity-80 cursor-pointer"
              >
                <RefreshCcw size={12} /> ¿No eres {completedClient.name}? Usar otro
                número
              </button>
            </div>
          </section>
        )}
      </main>

      <BrandFooter accentColor={accent} />
    </div>
  );
}

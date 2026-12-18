"use client";

import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Clock, Scissors, Users } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import type { PublicBarber } from "@/lib/korta-store";
import type { ChairStatus, QueueEntry } from "@/types/korta";

interface QueueSummaryState {
  chairStatus: ChairStatus;
  waitingCount: number;
  estimatedWaitMinutes: number;
  entries: QueueEntry[];
}

export function BarberTvView({ barber }: { barber: PublicBarber }) {
  const [queue, setQueue] = useState<QueueSummaryState | null>(null);
  const [origin, setOrigin] = useState("https://korta.korta-system.workers.dev");
  const [nowText, setNowText] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
    const updateClock = () => {
      setNowText(
        new Date().toLocaleTimeString("es-PE", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    };
    updateClock();
    const clockTimer = setInterval(updateClock, 30000);
    return () => clearInterval(clockTimer);
  }, []);

  const fetchQueue = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/b/${encodeURIComponent(barber.slug)}/queue`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as QueueSummaryState;
        setQueue(data);
      }
    } catch {
      // Silencioso en TV si hay micro-corte de red
    }
  }, [barber.slug]);

  useEffect(() => {
    fetchQueue();
    const timer = setInterval(fetchQueue, 10000);
    return () => clearInterval(timer);
  }, [fetchQueue]);

  const qrUrl = `${origin}/b/${barber.slug}`;
  const chairStatus = queue?.chairStatus ?? "free";
  const waitingCount = queue?.waitingCount ?? 0;
  const estimatedWait = queue?.estimatedWaitMinutes ?? 0;
  const entries = queue?.entries ?? [];

  const statusConfig =
    chairStatus === "free" && waitingCount === 0
      ? {
          label: "SILLA LIBRE",
          sub: "Pasa directo al sillón",
          dotClass: "bg-emerald-400",
          badgeClass: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
        }
      : chairStatus === "break"
      ? {
          label: "EN PAUSA",
          sub: "Volvemos en unos minutos",
          dotClass: "bg-amber-400",
          badgeClass: "bg-amber-500/20 text-amber-200 border-amber-400/40",
        }
      : {
          label: "EN CORTE",
          sub:
            waitingCount > 0
              ? `${waitingCount} en espera • ~${estimatedWait} min`
              : "Atendiendo cliente actual",
          dotClass: "bg-amber-400",
          badgeClass: "bg-amber-500/20 text-amber-200 border-amber-400/40",
        };

  return (
    <div className="min-h-dvh flex flex-col justify-between p-6 lg:p-10 max-w-7xl mx-auto gap-6">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-4 border-b border-[var(--k-border)] pb-5">
        <div className="flex items-center gap-4">
          <BrandMark size="md" />
          <div className="h-8 w-px bg-[var(--k-border)] hidden sm:block" />
          <div className="hidden sm:block">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] k-text-muted">
              {barber.shop_name || "Estación Oficial"}
            </p>
            <h1 className="text-2xl lg:text-3xl font-bold font-serif k-text-primary leading-tight">
              {barber.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-extrabold uppercase tracking-widest k-text-muted hidden md:inline">
            Modo Vitrina en Vivo
          </span>
          {nowText && (
            <div className="px-4 py-2 rounded-xl k-card text-lg lg:text-xl font-bold font-serif k-text-primary flex items-center gap-2">
              <Clock size={18} className="text-[var(--k-accent)]" />
              {nowText}
            </div>
          )}
        </div>
      </header>

      {/* Main TV Bento Grid */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Estado + Cola */}
        <section className="lg:col-span-8 flex flex-col gap-6">
          {/* Estado de la silla */}
          <div className="k-bottle rounded-3xl p-7 lg:p-9 relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="k-barber-pole absolute top-0 left-0 right-0" />
            <div className="space-y-2 pt-2">
              <span
                className={`inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-[0.2em] border ${statusConfig.badgeClass}`}
              >
                <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${statusConfig.dotClass}`} />
                {statusConfig.label}
              </span>
              <h2 className="text-3xl lg:text-5xl font-bold font-serif leading-tight">
                {statusConfig.sub}
              </h2>
            </div>

            <div className="flex items-center gap-4 bg-white/10 rounded-2xl px-6 py-4 shrink-0">
              <Scissors size={32} className="text-amber-300 -rotate-45" />
              <div>
                <p className="text-xs uppercase tracking-widest opacity-75 font-bold">
                  En fila
                </p>
                <p className="text-3xl lg:text-4xl font-bold font-serif">
                  {waitingCount}
                </p>
              </div>
            </div>
          </div>

          {/* Lista de turnos */}
          <div className="flex-1 rounded-3xl k-card p-6 lg:p-8 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl lg:text-2xl font-bold font-serif k-text-primary flex items-center gap-2.5">
                <Users size={22} className="text-[var(--k-accent)]" />
                Próximos Turnos
              </h3>
              <span className="text-xs font-bold k-text-muted uppercase tracking-widest">
                Actualización automática
              </span>
            </div>

            {entries.length === 0 ? (
              <div className="flex-1 flex items-center justify-center py-10 text-center">
                <p className="text-lg lg:text-xl font-serif k-text-secondary">
                  No hay clientes en espera. Escanea el QR para tomar el primer turno.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {entries.slice(0, 6).map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl k-elevated p-4 flex items-center justify-between gap-3 border border-[var(--k-border)]"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-10 h-10 rounded-xl k-bottle flex items-center justify-center font-serif font-bold text-lg shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-base lg:text-lg k-text-primary truncate">
                          {entry.client_name}
                        </p>
                        <p className="text-xs k-text-muted truncate">
                          En espera
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right: QR Gigante para escanear desde el sillón o entrada */}
        <aside className="lg:col-span-4 rounded-3xl k-card p-7 lg:p-8 flex flex-col items-center justify-center text-center gap-5 relative overflow-hidden">
          <div className="k-barber-pole absolute top-0 left-0 right-0" />
          <div className="space-y-1.5 pt-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] k-text-muted">
              Club 1920 • Sin Apps
            </p>
            <h3 className="text-2xl lg:text-3xl font-bold font-serif k-text-primary">
              Escanea y Toma Turno
            </h3>
          </div>

          <div className="p-5 bg-white rounded-3xl shadow-lg border border-black/10">
            <QRCodeSVG
              value={qrUrl}
              size={220}
              level="M"
              bgColor="#ffffff"
              fgColor="#143628"
            />
          </div>

          <p className="text-sm k-text-secondary max-w-xs leading-relaxed">
            Apunta tu cámara al código QR para unirte a la fila y acumular sellos en tu{" "}
            <strong className="k-text-primary">Pasaporte Club 1920</strong>.
          </p>
        </aside>
      </main>
    </div>
  );
}

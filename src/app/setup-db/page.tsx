"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  HardDrive,
  RefreshCw,
  Terminal,
} from "lucide-react";
import { BrandFooter, BrandMark } from "@/components/BrandMark";
import {
  readableAccentText,
  ThemeModeToggle,
  useColorMode,
} from "@/components/ThemeProvider";

interface DbHealthResponse {
  mode: "supabase" | "local-fallback";
  configured: boolean;
  schemaReady: boolean;
  barberCount: number;
  sampleBarber: {
    id: string;
    slug: string;
    name: string;
    theme_color: string;
    is_active: boolean;
  } | null;
  error?: string;
  message: string;
  sqlScript: string;
}

export default function SetupDbPage() {
  const { mode } = useColorMode();
  const [status, setStatus] = useState<DbHealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const safeAmber = readableAccentText("#f59e0b", mode);
  const safeGreen = readableAccentText("#10b981", mode);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/health/db", { cache: "no-store" });
      const data = (await res.json()) as DbHealthResponse;
      setStatus(data);
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const handleCopySql = async () => {
    if (!status?.sqlScript) return;
    await navigator.clipboard.writeText(status.sqlScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const isCloudReady = status?.configured && status?.schemaReady;

  if (process.env.NODE_ENV === "production") {
    return (
      <div className="min-h-screen flex flex-col justify-between">
        <header className="w-full k-header px-4 h-16 flex items-center justify-between">
          <BrandMark size="sm" />
          <ThemeModeToggle />
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-sm w-full rounded-3xl k-card p-6 text-center space-y-4 shadow-xl">
            <Database size={30} className="mx-auto text-amber-500" />
            <h1 className="text-lg font-extrabold k-text-primary">
              Asistente solo disponible en modo local
            </h1>
            <p className="text-xs k-text-secondary">
              Por seguridad, el instalador de base de datos está oculto en
              producción.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-extrabold text-xs"
            >
              <ArrowLeft size={14} /> Volver a KORTA
            </Link>
          </div>
        </main>
        <BrandFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <header className="w-full k-header backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
          <BrandMark size="sm" />
          <div className="flex items-center gap-2">
            <ThemeModeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-bold px-3.5 py-2 rounded-xl k-subtle k-text-primary hover:opacity-85 transition"
            >
              <ArrowLeft size={14} /> Volver al inicio
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span
              className="text-xs font-extrabold uppercase tracking-widest"
              style={{ color: safeAmber }}
            >
              Fase 2 • Base de Datos Gratuita
            </span>
            <h1
              className="text-3xl font-extrabold k-text-primary mt-1"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Estado de Datos — KORTA
            </h1>
            <p className="text-sm k-text-secondary mt-1">
              Conexión verificada en tiempo real con tu servidor Supabase en la nube.
            </p>
          </div>

          <button
            type="button"
            onClick={checkHealth}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs transition shrink-0 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Verificar conexión ahora
          </button>
        </div>

        {/* Live Connection Banner */}
        <div
          className="rounded-3xl p-6 border"
          style={{
            backgroundColor: isCloudReady ? "#10b98118" : "#f59e0b18",
            borderColor: isCloudReady ? "#10b98155" : "#f59e0b55",
          }}
        >
          <div className="flex items-start gap-4">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                isCloudReady
                  ? "bg-emerald-500 text-zinc-950"
                  : "bg-amber-500 text-zinc-950"
              }`}
            >
              {isCloudReady ? <Database size={22} /> : <HardDrive size={22} />}
            </div>
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold k-text-primary">
                  {loading
                    ? "Comprobando estado..."
                    : isCloudReady
                    ? "🟢 Supabase en la Nube Conectado y Listo"
                    : status?.configured
                    ? "🟡 Conectado a Supabase (Falta correr el SQL)"
                    : "🟠 Modo Local de Respaldo Activo (Laptop)"}
                </h2>
                {status && (
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full k-elevated k-text-primary">
                    Barberos detectados: {status.barberCount}
                  </span>
                )}
              </div>
              <p className="text-sm k-text-secondary leading-relaxed">
                {status?.message || "Verificando archivos de configuración..."}
              </p>
              {status?.error && (
                <p className="text-xs font-mono text-red-600 dark:text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2 flex items-center gap-2">
                  <AlertCircle size={14} /> Detalle: {status.error}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 3 Simple Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl k-card p-5 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between">
              <span
                className="text-xs font-black uppercase tracking-wider"
                style={{ color: safeAmber }}
              >
                Paso 1
              </span>
              {status?.configured && (
                <CheckCircle2 size={16} style={{ color: safeGreen }} />
              )}
            </div>
            <h3 className="text-sm font-bold k-text-primary">Crear proyecto gratis</h3>
            <p className="text-xs k-text-secondary leading-relaxed">
              Proyecto creado en{" "}
              <a
                href="https://supabase.com"
                target="_blank"
                rel="noreferrer"
                className="underline inline-flex items-center gap-1 font-bold"
                style={{ color: safeAmber }}
              >
                supabase.com <ExternalLink size={11} />
              </a>
              .
            </p>
          </div>

          <div className="rounded-2xl k-card p-5 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between">
              <span
                className="text-xs font-black uppercase tracking-wider"
                style={{ color: safeAmber }}
              >
                Paso 2
              </span>
              {status?.configured && (
                <CheckCircle2 size={16} style={{ color: safeGreen }} />
              )}
            </div>
            <h3 className="text-sm font-bold k-text-primary">Llaves en .env.local</h3>
            <p className="text-xs k-text-secondary leading-relaxed">
              Credenciales configuradas en el archivo local{" "}
              <code className="font-bold k-text-primary">.env.local</code>.
            </p>
          </div>

          <div className="rounded-2xl k-card p-5 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between">
              <span
                className="text-xs font-black uppercase tracking-wider"
                style={{ color: safeAmber }}
              >
                Paso 3
              </span>
              {status?.schemaReady && (
                <CheckCircle2 size={16} style={{ color: safeGreen }} />
              )}
            </div>
            <h3 className="text-sm font-bold k-text-primary">Tablas SQL Creadas</h3>
            <p className="text-xs k-text-secondary leading-relaxed">
              Las 4 tablas y el barbero inicial están activos en la base de datos.
            </p>
          </div>
        </div>

        {/* Copyable SQL Box */}
        <div className="rounded-3xl k-card overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b k-border flex flex-wrap items-center justify-between gap-3 k-elevated">
            <div className="flex items-center gap-2 text-xs font-bold k-text-primary">
              <Terminal size={15} style={{ color: safeAmber }} />
              supabase/schema.sql (4 tablas: barbers, clients, visits, push_subscriptions)
            </div>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl k-subtle text-xs font-bold k-text-primary hover:opacity-85 transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check size={14} style={{ color: safeGreen }} /> ¡SQL Copiado!
                </>
              ) : (
                <>
                  <Copy size={14} /> Copiar SQL completo
                </>
              )}
            </button>
          </div>
          <pre className="p-5 text-xs font-mono bg-zinc-950 text-zinc-200 overflow-x-auto max-h-96 leading-relaxed">
            {status?.sqlScript || "Cargando script SQL..."}
          </pre>
        </div>
      </main>

      <BrandFooter />
    </div>
  );
}

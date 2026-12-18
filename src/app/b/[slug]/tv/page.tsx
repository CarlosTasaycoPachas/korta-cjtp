import { Suspense } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { BarberTvView } from "@/components/BarberTvView";
import { getBarberBySlug, toPublicBarber } from "@/lib/korta-store";

async function TvLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const { slug } = await paramsPromise;
  const barber = await getBarberBySlug(slug);

  if (!barber) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-sm w-full rounded-3xl k-card p-6 text-center space-y-4 shadow-xl">
          <AlertTriangle size={34} className="mx-auto text-[var(--k-accent)]" />
          <h1 className="text-xl font-bold font-serif k-text-primary">
            Estación no encontrada
          </h1>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl k-accent-btn font-bold text-xs"
          >
            <ArrowLeft size={14} /> Ir a KORTA
          </Link>
        </div>
      </div>
    );
  }

  return <BarberTvView barber={toPublicBarber(barber)} />;
}

export default function BarberTvPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-sm font-serif k-text-muted">
            Cargando Modo Vitrina...
          </p>
        </div>
      }
    >
      <TvLoader paramsPromise={params} />
    </Suspense>
  );
}

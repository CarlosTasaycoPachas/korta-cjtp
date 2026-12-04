import { Suspense } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { BarberQrClientView } from "@/components/BarberQrClientView";
import { BrandFooter, BrandMark } from "@/components/BrandMark";
import { getBarberBySlug, toPublicBarber } from "@/lib/korta-store";

async function BarberStationLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const { slug } = await paramsPromise;
  const barber = await getBarberBySlug(slug);

  if (!barber) {
    return (
      <div className="min-h-screen flex flex-col justify-between">
        <header className="w-full k-header px-4 h-16 flex items-center">
          <div className="max-w-md mx-auto w-full">
            <BrandMark size="sm" />
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-sm w-full rounded-3xl k-card p-6 text-center space-y-4 shadow-xl">
            <AlertTriangle size={34} className="mx-auto text-amber-500" />
            <h1 className="text-xl font-extrabold k-text-primary">
              Código QR no encontrado
            </h1>
            <p className="text-xs k-text-secondary leading-relaxed">
              No existe ninguna estación registrada bajo el enlace{" "}
              <code className="font-bold k-text-primary">/b/{slug}</code>.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-extrabold text-xs"
            >
              <ArrowLeft size={14} /> Ir a KORTA
            </Link>
          </div>
        </main>
        <BrandFooter />
      </div>
    );
  }

  return <BarberQrClientView barber={toPublicBarber(barber)} />;
}

export default function BarberQrPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center space-y-2">
            <div className="w-8 h-8 rounded-full border-2 border-amber-500 border-t-transparent animate-spin mx-auto" />
            <p className="text-xs font-bold k-text-muted">
              Cargando estación KORTA...
            </p>
          </div>
        </div>
      }
    >
      <BarberStationLoader paramsPromise={params} />
    </Suspense>
  );
}

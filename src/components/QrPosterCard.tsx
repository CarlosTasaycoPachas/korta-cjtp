"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Printer,
  Sparkles,
} from "lucide-react";
import type { Barber } from "@/types/korta";

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

export function QrPosterCard({ barber }: { barber: Barber }) {
  const [origin, setOrigin] = useState("https://korta-five.vercel.app");
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const qrUrl = `${origin}/b/${barber.slug}`;
  const accent = barber.theme_color || "#f59e0b";

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(qrUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPng = async () => {
    const svgElement = document.getElementById("korta-qr-poster-svg");
    if (!svgElement) return;

    setDownloading(true);
    try {
      const canvas = document.createElement("canvas");
      const W = 1200;
      const H = 1680;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, W, H);

      const grad = ctx.createRadialGradient(W / 2, 160, 40, W / 2, 260, 680);
      grad.addColorStop(0, `${accent}55`);
      grad.addColorStop(1, "rgba(9,9,11,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, 900);

      ctx.strokeStyle = `${accent}88`;
      ctx.lineWidth = 6;
      ctx.strokeRect(48, 48, W - 96, H - 96);

      ctx.fillStyle = accent;
      drawRoundedRectPath(ctx, W / 2 - 85, 120, 170, 170, 38);
      ctx.fill();

      const initials = barber.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
      ctx.fillStyle = "#09090b";
      ctx.font = "900 72px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(initials, W / 2, 208);

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 62px system-ui, sans-serif";
      ctx.fillText(barber.name.toUpperCase().slice(0, 24), W / 2, 365);

      if (barber.shop_name) {
        ctx.fillStyle = "#a1a1aa";
        ctx.font = "700 28px system-ui, sans-serif";
        ctx.fillText(barber.shop_name.toUpperCase().slice(0, 32), W / 2, 420);
      }

      ctx.fillStyle = accent;
      ctx.font = "800 32px system-ui, sans-serif";
      const hookText = barber.rewards_enabled
        ? `🎁 ${barber.rewards_goal} CORTES = ${barber.reward_description.toUpperCase()}`
        : "✨ ESCANEA Y GUARDA TU CORTE FAVORITO";
      ctx.fillText(hookText.slice(0, 42), W / 2, 495);

      const qrBoxSize = 640;
      const qrBoxX = (W - qrBoxSize) / 2;
      const qrBoxY = 555;
      ctx.fillStyle = "#ffffff";
      drawRoundedRectPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 44);
      ctx.fill();

      const serializer = new XMLSerializer();
      let svgString = serializer.serializeToString(svgElement);
      if (!svgString.includes("xmlns=")) {
        svgString = svgString.replace(
          "<svg",
          '<svg xmlns="http://www.w3.org/2000/svg"'
        );
      }
      const svgBlob = new Blob([svgString], {
        type: "image/svg+xml;charset=utf-8",
      });
      const url = URL.createObjectURL(svgBlob);

      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(
            img,
            qrBoxX + 50,
            qrBoxY + 50,
            qrBoxSize - 100,
            qrBoxSize - 100
          );
          URL.revokeObjectURL(url);
          resolve();
        };
        img.onerror = reject;
        img.src = url;
      });

      ctx.fillStyle = "#fafafa";
      ctx.font = "800 32px system-ui, sans-serif";
      ctx.fillText("ESCANEA CON TU CÁMARA • SIN INSTALAR APPS", W / 2, 1285);

      ctx.fillStyle = "#a1a1aa";
      ctx.font = "600 25px system-ui, sans-serif";
      ctx.fillText(
        "1. Pon tu celular   •   2. Elige tu corte   •   3. Suma y recibe aviso",
        W / 2,
        1345
      );

      await new Promise<void>((resolve) => {
        const logoImg = new Image();
        logoImg.crossOrigin = "anonymous";
        logoImg.onload = () => {
          ctx.drawImage(logoImg, W / 2 - 195, 1455, 76, 76);
          resolve();
        };
        logoImg.onerror = () => resolve();
        logoImg.src = "/korta-icon.png";
      });

      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 44px system-ui, sans-serif";
      ctx.fillText("K O R T A", W / 2 - 102, 1478);

      ctx.fillStyle = accent;
      ctx.font = "700 21px system-ui, sans-serif";
      ctx.fillText("BY CJTP SYSTEMS", W / 2 - 102, 1520);

      await new Promise<void>((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) {
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = blobUrl;
            a.download = `afiche-korta-${barber.slug}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
          }
          resolve();
        }, "image/png");
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Left: Controls & Permanent Link */}
      <div className="lg:col-span-5 space-y-5 print:hidden min-w-0">
        <div className="rounded-3xl k-card p-4 sm:p-6 space-y-4 shadow-md">
          <h3 className="text-base font-extrabold k-text-primary">
            Tu Afiche QR Inteligente (Nunca caduca)
          </h3>
          <p className="text-xs k-text-secondary leading-relaxed">
            Imprímelo y pégalo en tu espejo o estación. Si mañana cambias tu logo,
            colores, cortes o premios desde la pestaña <strong>Mi Estilo</strong>,{" "}
            <strong>no necesitas volver a imprimir el QR</strong>: se actualiza solo.
          </p>

          <div className="rounded-2xl k-elevated p-3.5 space-y-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider k-text-muted block">
              Enlace directo de tu estación
            </span>
            <div className="flex items-center justify-between gap-2 min-w-0">
              <code className="text-xs font-bold k-text-primary truncate">
                {qrUrl}
              </code>
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3 py-1.5 rounded-xl k-subtle text-xs font-bold k-text-primary inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? "Copiado" : "Copiar"}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={downloading}
              className="w-full py-3.5 rounded-2xl font-extrabold text-xs text-zinc-950 flex items-center justify-center gap-2 shadow-md transition hover:brightness-105 cursor-pointer"
              style={{ backgroundColor: accent }}
            >
              <Download size={16} />
              {downloading
                ? "Generando imagen HD..."
                : "Descargar Afiche PNG en Alta Calidad"}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="w-full py-3 rounded-2xl k-elevated font-extrabold text-xs k-text-primary flex items-center justify-center gap-2 hover:opacity-90 transition cursor-pointer"
            >
              <Printer size={16} />
              Imprimir / Guardar en PDF
            </button>

            <a
              href={`/b/${barber.slug}`}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 rounded-2xl k-subtle font-bold text-xs k-text-secondary flex items-center justify-center gap-1.5 hover:opacity-90 transition"
            >
              Abrir vista del cliente en nueva pestaña <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </div>

      {/* Right: Responsive Visual Poster Preview */}
      <div className="lg:col-span-7 flex justify-center w-full min-w-0">
        <div
          id="korta-printable-poster"
          className="w-full max-w-[420px] rounded-3xl sm:rounded-[2rem] bg-zinc-950 text-white p-5 sm:p-7 border-2 shadow-2xl text-center space-y-4 sm:space-y-5 relative overflow-hidden"
          style={{
            borderColor: `${accent}88`,
            backgroundImage: `radial-gradient(circle at 50% 0%, ${accent}38 0%, transparent 62%)`,
          }}
        >
          <div className="flex flex-col items-center space-y-2.5 pt-1">
            {barber.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={barber.logo_url}
                alt={barber.name}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl object-cover border-2 shadow-lg"
                style={{ borderColor: accent }}
              />
            ) : (
              <div
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl flex items-center justify-center font-black text-xl sm:text-2xl text-zinc-950 shadow-lg"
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

            <div className="max-w-full px-1">
              <h2
                className="text-xl sm:text-2xl font-black uppercase tracking-wide text-white break-words"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {barber.name}
              </h2>
              {barber.shop_name && (
                <p className="text-xs font-bold uppercase tracking-widest text-zinc-400 mt-0.5 break-words">
                  {barber.shop_name}
                </p>
              )}
            </div>

            <div
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-extrabold text-zinc-950 shadow max-w-full"
              style={{ backgroundColor: accent }}
            >
              {barber.rewards_enabled ? (
                <>
                  <Gift size={14} className="shrink-0" />
                  <span className="truncate">
                    {barber.rewards_goal} cortes = {barber.reward_description}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles size={14} className="shrink-0" />
                  <span className="truncate">Escanea y guarda tu estilo favorito</span>
                </>
              )}
            </div>
          </div>

          <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl inline-flex items-center justify-center mx-auto shadow-xl max-w-full">
            <QRCodeSVG
              id="korta-qr-poster-svg"
              value={qrUrl}
              size={220}
              bgColor="#ffffff"
              fgColor="#09090b"
              level="H"
              className="w-full max-w-[185px] sm:max-w-[220px] h-auto"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-white">
              Escanea con tu cámara • Sin instalar apps
            </p>
            <p className="text-[10px] sm:text-[11px] text-zinc-400 font-medium">
              1. Tu celular • 2. Elige tu corte • 3. Suma y recibe recordatorio
            </p>
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/korta-icon.png"
              alt="KORTA"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-contain shrink-0"
            />
            <div className="text-left">
              <div className="text-xs sm:text-sm font-black tracking-[0.26em] uppercase text-white leading-none">
                KORT<span style={{ color: accent }}>A</span>
              </div>
              <div className="text-[8px] sm:text-[9px] font-bold tracking-[0.22em] uppercase text-zinc-400 mt-1">
                By CJTP Systems
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

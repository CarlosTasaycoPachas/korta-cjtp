"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Frame,
  Gift,
  Palette,
  Printer,
  Sparkles,
  Sticker,
} from "lucide-react";
import type { Barber } from "@/types/korta";

const STICKERS = [
  { id: "none", label: "Sin calcomanía", src: "" },
  { id: "s1", label: "Calavera", src: "/stickers/sticker-1.png" },
  { id: "s2", label: "Barba 1920", src: "/stickers/sticker-2.png" },
  { id: "s3", label: "Tijeras", src: "/stickers/sticker-3.png" },
  { id: "s4", label: "Brocha", src: "/stickers/sticker-4.png" },
  { id: "s5", label: "Poste", src: "/stickers/sticker-5.png" },
  { id: "s6", label: "Corona", src: "/stickers/sticker-6.png" },
];

const FRAMES = [
  { id: "none", label: "Sin marco", src: "" },
  { id: "f1", label: "Clásico", src: "/frames/frame-1.png" },
  { id: "f2", label: "Art Déco", src: "/frames/frame-2.png" },
  { id: "f3", label: "Poste", src: "/frames/frame-3.png" },
  { id: "f4", label: "Filigrana", src: "/frames/frame-4.png" },
  { id: "f5", label: "Sello Real", src: "/frames/frame-5.png" },
  { id: "f6", label: "Geométrico", src: "/frames/frame-6.png" },
];

const TINT_COLORS = [
  { label: "Negro Tinta", hex: "#141414" },
  { label: "Verde Botella", hex: "#143628" },
  { label: "Cuero Cognac", hex: "#9c5221" },
  { label: "Rojo Navaja", hex: "#b91c1c" },
  { label: "Dorado 1920", hex: "#c88a4b" },
  { label: "Crema", hex: "#f5efe6" },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function isLightColor(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62;
}

async function tintMonochromeImage(src: string, hexColor: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || 512;
      canvas.height = img.naturalHeight || 512;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(src);
        return;
      }
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      const [tr, tg, tb] = hexToRgb(hexColor);

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > 220) {
          data[i + 3] = 0;
        } else {
          const strength = Math.min(1, (220 - lum) / 180);
          data[i] = tr;
          data[i + 1] = tg;
          data[i + 2] = tb;
          data[i + 3] = Math.round(strength * 255);
        }
      }
      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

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
  const [origin, setOrigin] = useState("https://korta.korta-system.workers.dev");
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Personalización en tiempo real del Afiche 1920
  const [selectedSticker, setSelectedSticker] = useState("s1");
  const [selectedFrame, setSelectedFrame] = useState("f1");
  const [tintColor, setTintColor] = useState("#143628");
  const [stickerPos, setStickerPos] = useState<"top" | "corner">("corner");

  const [tintedStickerUrl, setTintedStickerUrl] = useState<string | null>(null);
  const [tintedFrameUrl, setTintedFrameUrl] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    const st = STICKERS.find((s) => s.id === selectedSticker);
    if (!st || !st.src) {
      setTintedStickerUrl(null);
      return;
    }
    let active = true;
    tintMonochromeImage(st.src, tintColor).then((url) => {
      if (active) setTintedStickerUrl(url);
    });
    return () => {
      active = false;
    };
  }, [selectedSticker, tintColor]);

  useEffect(() => {
    const fr = FRAMES.find((f) => f.id === selectedFrame);
    if (!fr || !fr.src) {
      setTintedFrameUrl(null);
      return;
    }
    let active = true;
    tintMonochromeImage(fr.src, tintColor).then((url) => {
      if (active) setTintedFrameUrl(url);
    });
    return () => {
      active = false;
    };
  }, [selectedFrame, tintColor]);

  const qrUrl = `${origin}/b/${barber.slug}`;
  const badgeBg = tintColor;
  const badgeTextColor = isLightColor(tintColor) ? "#143628" : "#f5efe6";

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

      // Fondo Crema Vintage Gentleman 1920
      ctx.fillStyle = "#f5efe6";
      ctx.fillRect(0, 0, W, H);

      // Marco teñido si está seleccionado
      if (tintedFrameUrl) {
        const frameImg = new Image();
        await new Promise<void>((res) => {
          frameImg.onload = () => res();
          frameImg.onerror = () => res();
          frameImg.src = tintedFrameUrl;
        });
        ctx.drawImage(frameImg, 0, 0, W, H);
      } else {
        ctx.strokeStyle = "#143628";
        ctx.lineWidth = 8;
        ctx.strokeRect(48, 48, W - 96, H - 96);
      }

      // Logo o iniciales
      if (barber.logo_url) {
        const logoImg = new Image();
        logoImg.crossOrigin = "anonymous";
        await new Promise<void>((res) => {
          logoImg.onload = () => res();
          logoImg.onerror = () => res();
          logoImg.src = barber.logo_url!;
        });
        ctx.save();
        drawRoundedRectPath(ctx, W / 2 - 75, 195, 150, 150, 32);
        ctx.clip();
        ctx.drawImage(logoImg, W / 2 - 75, 195, 150, 150);
        ctx.restore();
      } else {
        ctx.fillStyle = "#143628";
        drawRoundedRectPath(ctx, W / 2 - 75, 195, 150, 150, 32);
        ctx.fill();
        const initials = barber.name
          .split(" ")
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase();
        ctx.fillStyle = "#f5efe6";
        ctx.font = "700 64px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(initials, W / 2, 270);
      }

      // Nombre del barbero
      ctx.fillStyle = "#143628";
      ctx.font = "700 62px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(barber.name.toUpperCase(), W / 2, 420);

      if (barber.shop_name) {
        ctx.fillStyle = "#5c5346";
        ctx.font = "700 26px system-ui, sans-serif";
        ctx.fillText(barber.shop_name.toUpperCase(), W / 2, 460);
      }

      // Píldora de premio (adaptada al color elegido por el barbero)
      ctx.fillStyle = badgeBg;
      drawRoundedRectPath(ctx, W / 2 - 320, 490, 640, 60, 30);
      ctx.fill();
      ctx.fillStyle = badgeTextColor;
      ctx.font = "700 26px system-ui, sans-serif";
      const badgeText = barber.rewards_enabled
        ? `${barber.rewards_goal} cortes = ${barber.reward_description}`
        : "Escanea y guarda tu estilo favorito";
      ctx.fillText(badgeText, W / 2, 529);

      // Cuadro blanco para el QR
      ctx.fillStyle = "#ffffff";
      drawRoundedRectPath(ctx, W / 2 - 280, 595, 560, 560, 40);
      ctx.fill();
      ctx.strokeStyle = "rgba(20,54,40,0.15)";
      ctx.lineWidth = 4;
      ctx.stroke();

      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svgElement);
      const svgBlob = new Blob([svgString], {
        type: "image/svg+xml;charset=utf-8",
      });
      const svgUrl = URL.createObjectURL(svgBlob);

      const qrImg = new Image();
      await new Promise<void>((res, rej) => {
        qrImg.onload = () => res();
        qrImg.onerror = () => rej();
        qrImg.src = svgUrl;
      });
      ctx.drawImage(qrImg, W / 2 - 235, 640, 470, 470);
      URL.revokeObjectURL(svgUrl);

      // Calcomanía teñida en zona segura (sin pisar marco ni QR)
      if (tintedStickerUrl) {
        const stickerImg = new Image();
        await new Promise<void>((res) => {
          stickerImg.onload = () => res();
          stickerImg.onerror = () => res();
          stickerImg.src = tintedStickerUrl;
        });
        if (stickerPos === "corner") {
          ctx.save();
          ctx.translate(W - 220, 1130);
          ctx.rotate(-0.12);
          ctx.drawImage(stickerImg, -70, -70, 140, 140);
          ctx.restore();
        } else {
          ctx.drawImage(stickerImg, W - 270, 200, 120, 120);
        }
      }

      // Instrucciones
      ctx.fillStyle = "#143628";
      ctx.font = "800 30px system-ui, sans-serif";
      ctx.fillText("ESCANEA CON TU CÁMARA • SIN APPS", W / 2, 1255);

      ctx.fillStyle = "#5c5346";
      ctx.font = "600 24px system-ui, sans-serif";
      ctx.fillText(
        "1. Apunta tu celular  •  2. Elige tu corte  •  3. Suma sellos",
        W / 2,
        1305
      );

      ctx.fillStyle = "#143628";
      ctx.font = "800 26px Georgia, serif";
      ctx.fillText("KORTA • BY CJTP SYSTEMS", W / 2, 1455);

      const pngUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `KORTA-Afiche-1920-${barber.slug}.png`;
      link.href = pngUrl;
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-korta-enter">
      {/* Left: Controls & Live Customizer */}
      <div className="lg:col-span-5 space-y-4">
        <div className="rounded-3xl k-card p-5 sm:p-6 space-y-5 relative overflow-hidden">
          <div className="k-barber-pole absolute top-0 left-0 right-0" />
          <div className="pt-1">
            <h3 className="text-xl font-bold font-serif k-text-primary">
              Tu Afiche QR Inteligente
            </h3>
            <p className="text-xs k-text-secondary mt-1 leading-relaxed">
              Personaliza tu afiche en tiempo real con marcos y calcomanías 1920,
              descárgalo en HD e imprímelo para tu espejo.
            </p>
          </div>

          {/* Enlace directo */}
          <div className="rounded-2xl k-elevated p-3.5 space-y-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider k-text-muted block">
              Enlace directo de tu estación
            </span>
            <div className="flex items-center gap-2">
              <code className="text-xs font-mono k-text-primary truncate flex-1">
                {qrUrl}
              </code>
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3 py-1.5 rounded-xl k-subtle text-xs font-bold k-text-primary flex items-center gap-1 hover:opacity-80 transition cursor-pointer shrink-0"
              >
                {copied ? (
                  <>
                    <Check size={13} className="text-emerald-600" /> Copiado
                  </>
                ) : (
                  <>
                    <Copy size={13} /> Copiar
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Selector de Marco */}
          <div className="space-y-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted flex items-center gap-1.5">
              <Frame size={13} /> Marco de Barbería
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {FRAMES.map((fr) => (
                <button
                  key={fr.id}
                  type="button"
                  onClick={() => setSelectedFrame(fr.id)}
                  className={`px-2 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer border ${
                    selectedFrame === fr.id
                      ? "k-bottle border-transparent shadow-sm"
                      : "k-elevated k-text-secondary border-[var(--k-border)] hover:opacity-85"
                  }`}
                >
                  {fr.label}
                </button>
              ))}
            </div>
          </div>

          {/* Selector de Calcomanía */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted flex items-center gap-1.5">
                <Sticker size={13} /> Calcomanía
              </span>
              {selectedSticker !== "none" && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setStickerPos("corner")}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                      stickerPos === "corner" ? "k-bottle" : "k-subtle k-text-muted"
                    }`}
                  >
                    Esquina
                  </button>
                  <button
                    type="button"
                    onClick={() => setStickerPos("top")}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                      stickerPos === "top" ? "k-bottle" : "k-subtle k-text-muted"
                    }`}
                  >
                    Superior
                  </button>
                </div>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {STICKERS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedSticker(st.id)}
                  className={`px-2 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer border ${
                    selectedSticker === st.id
                      ? "k-bottle border-transparent shadow-sm"
                      : "k-elevated k-text-secondary border-[var(--k-border)] hover:opacity-85"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Selector de Color en Tiempo Real */}
          <div className="space-y-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted flex items-center gap-1.5">
              <Palette size={13} /> Color de Marco y Calcomanía
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {TINT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setTintColor(c.hex)}
                  title={c.label}
                  className={`w-8 h-8 rounded-full border-2 transition cursor-pointer ${
                    tintColor === c.hex
                      ? "scale-110 ring-2 ring-offset-2 ring-[var(--k-accent)]"
                      : "border-black/20 hover:scale-105"
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
              <label
                title="Elegir color libre"
                className="w-8 h-8 rounded-full border-2 border-dashed border-[var(--k-border)] flex items-center justify-center cursor-pointer hover:scale-105 transition overflow-hidden relative"
                style={{ backgroundColor: tintColor }}
              >
                <input
                  type="color"
                  value={tintColor}
                  onChange={(e) => setTintColor(e.target.value)}
                  className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                />
                <span className="text-[10px] font-black mix-blend-difference text-white pointer-events-none">
                  +
                </span>
              </label>
            </div>
          </div>

          {/* Botones de Descarga / Impresión */}
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={downloading}
              className="w-full py-3.5 rounded-2xl k-accent-btn k-btn-shine font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Download size={16} />
              {downloading
                ? "Generando imagen HD..."
                : "Descargar Afiche PNG en Alta Calidad"}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="w-full py-3 rounded-2xl k-elevated font-bold text-xs k-text-primary flex items-center justify-center gap-2 hover:opacity-90 transition cursor-pointer"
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

      {/* Right: Responsive Visual Poster Preview (Vintage Gentleman 1920) */}
      <div className="lg:col-span-7 flex justify-center w-full min-w-0">
        <div
          id="korta-printable-poster"
          className="w-full max-w-[460px] aspect-[5/7] rounded-3xl bg-[#f5efe6] text-[#143628] px-12 py-14 sm:px-14 sm:py-16 shadow-2xl text-center flex flex-col items-center justify-between relative overflow-hidden border border-black/10"
        >
          {/* Marco Overlay Teñido en Tiempo Real */}
          {tintedFrameUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={tintedFrameUrl}
              alt="Marco de barbería"
              className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-10"
            />
          )}

          {/* Calcomanía Superior (zona segura) */}
          {tintedStickerUrl && stickerPos === "top" && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={tintedStickerUrl}
              alt="Calcomanía"
              className="absolute top-16 right-14 w-12 h-12 object-contain pointer-events-none select-none z-20 animate-korta-enter"
            />
          )}

          {/* Header del Afiche */}
          <div className="flex flex-col items-center space-y-2 pt-2 relative z-20">
            {barber.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={barber.logo_url}
                alt={barber.name}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-[#143628]/20 shadow-md"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#143628] text-[#f5efe6] flex items-center justify-center font-serif font-bold text-xl shadow-md">
                {barber.name
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
            )}

            <div>
              <h2 className="text-2xl font-bold font-serif uppercase tracking-tight text-[#143628]">
                {barber.name}
              </h2>
              {barber.shop_name && (
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#5c5346] mt-0.5">
                  {barber.shop_name}
                </p>
              )}
            </div>

            <div
              className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full text-[11px] font-bold shadow-sm transition-colors"
              style={{ backgroundColor: badgeBg, color: badgeTextColor }}
            >
              {barber.rewards_enabled ? (
                <>
                  <Gift size={13} className="shrink-0" />
                  <span>
                    {barber.rewards_goal} cortes = {barber.reward_description}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles size={13} className="shrink-0" />
                  <span>Escanea y guarda tu estilo favorito</span>
                </>
              )}
            </div>
          </div>

          {/* QR Central */}
          <div className="relative z-20 my-2">
            <div className="bg-white p-4 rounded-3xl shadow-lg border border-[#143628]/15 inline-flex items-center justify-center">
              <QRCodeSVG
                id="korta-qr-poster-svg"
                value={qrUrl}
                size={185}
                bgColor="#ffffff"
                fgColor="#143628"
                level="H"
                className="w-[160px] sm:w-[185px] h-auto"
              />
            </div>
          </div>

          {/* Calcomanía en Esquina Inferior (zona segura, sin pisar marco ni QR) */}
          {tintedStickerUrl && stickerPos === "corner" && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={tintedStickerUrl}
              alt="Calcomanía"
              className="absolute bottom-28 right-12 w-12 h-12 object-contain -rotate-12 pointer-events-none select-none drop-shadow-sm z-20 animate-korta-enter"
            />
          )}

          {/* Footer del Afiche */}
          <div className="space-y-2 pb-1 relative z-20">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#143628]">
                Escanea con tu cámara • Sin instalar apps
              </p>
              <p className="text-[10px] text-[#5c5346] font-medium mt-0.5">
                1. Tu celular • 2. Elige tu corte • 3. Suma y recibe recordatorio
              </p>
            </div>
            <div className="pt-2 border-t border-[#143628]/15 text-[10px] font-bold font-serif tracking-[0.25em] uppercase text-[#143628]">
              KORTA • BY CJTP SYSTEMS
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

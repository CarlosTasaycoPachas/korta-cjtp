"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Frame,
  Gift,
  MessageCircle,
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
  const [placedStickers, setPlacedStickers] = useState<
    Array<{ uid: string; stickerId: string; x: number; y: number; size: number }>
  >([{ uid: "init-1", stickerId: "s1", x: 80, y: 76, size: 64 }]);
  const [activeStickerUid, setActiveStickerUid] = useState<string | null>("init-1");
  const [selectedFrame, setSelectedFrame] = useState("f1");
  const [posterBg, setPosterBg] = useState<"cream" | "bottle">("cream");
  const [tintColor, setTintColor] = useState("#143628");
  const [draggingUid, setDraggingUid] = useState<string | null>(null);
  const dragPosRef = useRef<{ x: number; y: number } | null>(null);
  const posterRef = useRef<HTMLDivElement | null>(null);

  const [tintedStickersMap, setTintedStickersMap] = useState<Record<string, string>>({});
  const [tintedFrameUrl, setTintedFrameUrl] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const neededIds = Array.from(new Set(placedStickers.map((p) => p.stickerId)));
    Promise.all(
      neededIds.map(async (id) => {
        const st = STICKERS.find((s) => s.id === id);
        if (!st || !st.src) return [id, ""] as const;
        const url = await tintMonochromeImage(st.src, tintColor);
        return [id, url] as const;
      })
    ).then((entries) => {
      if (!active) return;
      const map: Record<string, string> = {};
      for (const [id, url] of entries) {
        if (url) map[id] = url;
      }
      setTintedStickersMap(map);
    });
    return () => {
      active = false;
    };
  }, [placedStickers, tintColor]);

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

      // Fondo Crema o Verde Botella Vintage Gentleman 1920
      const isBottleBg = posterBg === "bottle";
      const bgHex = isBottleBg ? "#143628" : "#f5efe6";
      const fgHex = isBottleBg ? "#f5efe6" : "#143628";
      const subHex = isBottleBg ? "#d6cfc2" : "#5c5346";

      ctx.fillStyle = bgHex;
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
      ctx.fillStyle = fgHex;
      ctx.font = "700 62px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(barber.name.toUpperCase(), W / 2, 420);

      if (barber.shop_name) {
        ctx.fillStyle = subHex;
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

      // Calcomanías teñidas en las posiciones y tamaños elegidos por el barbero
      for (const item of placedStickers) {
        const url = tintedStickersMap[item.stickerId];
        if (!url) continue;
        const stickerImg = new Image();
        await new Promise<void>((res) => {
          stickerImg.onload = () => res();
          stickerImg.onerror = () => res();
          stickerImg.src = url;
        });
        const sx = (item.x / 100) * W;
        const sy = (item.y / 100) * H;
        const pngStickerSize = Math.round((item.size / 64) * 150);
        ctx.drawImage(
          stickerImg,
          sx - pngStickerSize / 2,
          sy - pngStickerSize / 2,
          pngStickerSize,
          pngStickerSize
        );
      }

      // Instrucciones
      ctx.fillStyle = fgHex;
      ctx.font = "800 30px system-ui, sans-serif";
      ctx.fillText("ESCANEA CON TU CÁMARA • SIN APPS", W / 2, 1255);

      ctx.fillStyle = subHex;
      ctx.font = "600 24px system-ui, sans-serif";
      ctx.fillText(
        "1. Apunta tu celular  •  2. Elige tu corte  •  3. Suma sellos",
        W / 2,
        1305
      );

      ctx.fillStyle = fgHex;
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
    <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 items-start animate-korta-enter">
      {/* Left: Controls (order-1 on mobile) */}
      <div className="w-full lg:col-span-5 space-y-4 order-1">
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

          {/* Fondo del Afiche */}
          <div className="space-y-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted block">
              Fondo del Afiche
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setPosterBg("cream");
                  if (tintColor === "#f5efe6") setTintColor("#143628");
                }}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                  posterBg === "cream"
                    ? "k-bottle border-transparent shadow-sm"
                    : "k-elevated k-text-secondary border-[var(--k-border)]"
                }`}
              >
                Crema Clásico 1920
              </button>
              <button
                type="button"
                onClick={() => {
                  setPosterBg("bottle");
                  if (tintColor === "#143628" || tintColor === "#141414") {
                    setTintColor("#f5efe6");
                  }
                }}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                  posterBg === "bottle"
                    ? "k-bottle border-transparent shadow-sm"
                    : "k-elevated k-text-secondary border-[var(--k-border)]"
                }`}
              >
                Verde Botella Oscuro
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

          {/* Selector de Calcomanías (Agregar / Quitar / Tamaño) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider k-text-muted flex items-center gap-1.5">
                <Sticker size={13} /> Agregar Calcomanías ({placedStickers.length})
              </span>
              {placedStickers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPlacedStickers([]);
                    setActiveStickerUid(null);
                  }}
                  className="text-[10px] font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                >
                  ✕ Quitar todas
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {STICKERS.filter((s) => s.id !== "none").map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    const uid = `${st.id}-${Date.now()}`;
                    const offset = (placedStickers.length % 4) * 6;
                    setPlacedStickers((prev) => [
                      ...prev,
                      {
                        uid,
                        stickerId: st.id,
                        x: Math.min(82, 22 + offset * 2),
                        y: Math.min(82, 24 + offset * 2),
                        size: 64,
                      },
                    ]);
                    setActiveStickerUid(uid);
                  }}
                  className="px-2 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer border k-elevated k-text-primary border-[var(--k-border)] hover:opacity-85"
                >
                  + {st.label}
                </button>
              ))}
            </div>

            {activeStickerUid &&
              (() => {
                const activeItem = placedStickers.find(
                  (p) => p.uid === activeStickerUid
                );
                if (!activeItem) return null;
                return (
                  <div className="flex items-center gap-2 rounded-xl k-elevated px-3 py-2">
                    <span className="text-[10px] font-bold k-text-muted uppercase tracking-wider shrink-0">
                      Tamaño
                    </span>
                    <input
                      type="range"
                      min={36}
                      max={112}
                      defaultValue={activeItem.size}
                      key={activeItem.uid}
                      onInput={(e) => {
                        const newSize = Number((e.target as HTMLInputElement).value);
                        const el = posterRef.current?.querySelector<HTMLElement>(
                          `[data-sticker-uid="${activeStickerUid}"]`
                        );
                        if (el) {
                          el.style.width = `${newSize}px`;
                          el.style.height = `${newSize}px`;
                        }
                      }}
                      onChange={(e) => {
                        const newSize = Number(e.target.value);
                        setPlacedStickers((prev) =>
                          prev.map((p) =>
                            p.uid === activeStickerUid ? { ...p, size: newSize } : p
                          )
                        );
                      }}
                      style={{ accentColor: "#143628" }}
                      className="w-full cursor-pointer"
                    />
                    <span className="text-[10px] font-bold k-text-primary w-8 text-right">
                      {activeItem.size}px
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPlacedStickers((prev) =>
                          prev.filter((p) => p.uid !== activeStickerUid)
                        );
                        setActiveStickerUid(null);
                      }}
                      className="text-[10px] font-bold text-red-600 dark:text-red-400 px-1.5 py-0.5 rounded hover:bg-red-500/10 cursor-pointer"
                      title="Eliminar esta calcomanía"
                    >
                      ✕
                    </button>
                  </div>
                );
              })()}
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

          {/* Botones de Descarga / Impresión (solo desktop aquí; en móvil van al final) */}
          <div className="hidden lg:block space-y-2.5 pt-2">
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
              href={`https://wa.me/?text=${encodeURIComponent(
                `💈 Mi Afiche QR de ${barber.name} en KORTA:\n${qrUrl}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 rounded-2xl k-bottle font-bold text-xs flex items-center justify-center gap-2 hover:opacity-90 transition"
            >
              <MessageCircle size={15} />
              Enviar enlace a mi WhatsApp / Imprenta
            </a>

            <a
              href={`/b/${barber.slug}`}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 rounded-2xl k-subtle font-bold text-xs k-text-secondary flex items-center justify-center gap-1.5 hover:opacity-90 transition"
            >
              Abrir vista del cliente en nueva pestaña <ExternalLink size={13} />
            </a>

            <a
              href={`/b/${barber.slug}/tv`}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 rounded-2xl k-elevated font-bold text-xs k-text-primary flex items-center justify-center gap-1.5 hover:opacity-90 transition"
            >
              Abrir Modo TV / Vitrina en vivo <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </div>

      {/* Right: Responsive Visual Poster Preview (order-2 on mobile) */}
      <div className="w-full lg:col-span-7 flex justify-center min-w-0 order-2">
        <div
          ref={posterRef}
          id="korta-printable-poster"
          onPointerMove={(e) => {
            if (!draggingUid || !posterRef.current) return;
            const rect = posterRef.current.getBoundingClientRect();
            const x = Math.min(88, Math.max(12, ((e.clientX - rect.left) / rect.width) * 100));
            const y = Math.min(88, Math.max(12, ((e.clientY - rect.top) / rect.height) * 100));
            dragPosRef.current = { x, y };
            const el = posterRef.current.querySelector<HTMLElement>(
              `[data-sticker-uid="${draggingUid}"]`
            );
            if (el) {
              el.style.left = `${x}%`;
              el.style.top = `${y}%`;
            }
          }}
          onPointerUp={() => {
            if (draggingUid && dragPosRef.current) {
              const { x, y } = dragPosRef.current;
              setPlacedStickers((prev) =>
                prev.map((p) => (p.uid === draggingUid ? { ...p, x, y } : p))
              );
            }
            dragPosRef.current = null;
            setDraggingUid(null);
          }}
          onPointerLeave={() => {
            if (draggingUid && dragPosRef.current) {
              const { x, y } = dragPosRef.current;
              setPlacedStickers((prev) =>
                prev.map((p) => (p.uid === draggingUid ? { ...p, x, y } : p))
              );
            }
            dragPosRef.current = null;
            setDraggingUid(null);
          }}
          className={`w-full max-w-[460px] min-h-[540px] sm:aspect-[5/7] rounded-3xl px-9 py-12 sm:px-14 sm:py-16 shadow-2xl text-center flex flex-col items-center justify-between relative overflow-hidden border border-black/10 select-none transition-colors ${
            posterBg === "bottle"
              ? "bg-[#143628] text-[#f5efe6]"
              : "bg-[#f5efe6] text-[#143628]"
          }`}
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

          {/* Calcomanías Arrastrables Libremente */}
          {placedStickers.map((item) => {
            const url = tintedStickersMap[item.stickerId];
            if (!url) return null;
            const isActive = activeStickerUid === item.uid;
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={item.uid}
                data-sticker-uid={item.uid}
                src={url}
                alt="Calcomanía"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  if (e.button !== 0 && e.pointerType === "mouse") return;
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setActiveStickerUid(item.uid);
                  setDraggingUid(item.uid);
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  setDraggingUid(null);
                }}
                style={{
                  left: `${item.x}%`,
                  top: `${item.y}%`,
                  width: `${item.size}px`,
                  height: `${item.size}px`,
                  transform: "translate(-50%, -50%)",
                  touchAction: "none",
                }}
                className={`absolute object-contain select-none drop-shadow-md z-30 cursor-grab active:cursor-grabbing ${
                  isActive ? "ring-2 ring-dashed ring-[var(--k-accent)] rounded-xl" : ""
                }`}
              />
            );
          })}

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
              <h2
                className={`text-2xl font-bold font-serif uppercase tracking-tight ${
                  posterBg === "bottle" ? "text-[#f5efe6]" : "text-[#143628]"
                }`}
              >
                {barber.name}
              </h2>
              {barber.shop_name && (
                <p
                  className={`text-[11px] font-bold uppercase tracking-[0.2em] mt-0.5 ${
                    posterBg === "bottle" ? "text-[#d6cfc2]" : "text-[#5c5346]"
                  }`}
                >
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
          <div className="relative z-20 my-1">
            <div className="bg-white p-3 sm:p-4 rounded-3xl shadow-lg border border-[#143628]/15 inline-flex items-center justify-center">
              <QRCodeSVG
                id="korta-qr-poster-svg"
                value={qrUrl}
                size={185}
                bgColor="#ffffff"
                fgColor="#143628"
                level="H"
                className="w-[140px] sm:w-[185px] h-auto"
              />
            </div>
          </div>

          {/* Footer del Afiche */}
          <div className="space-y-2 pb-1 relative z-20">
            <div>
              <p
                className={`text-[11px] font-extrabold uppercase tracking-wider ${
                  posterBg === "bottle" ? "text-[#f5efe6]" : "text-[#143628]"
                }`}
              >
                Escanea con tu cámara • Sin instalar apps
              </p>
              <p
                className={`text-[10px] font-medium mt-0.5 ${
                  posterBg === "bottle" ? "text-[#d6cfc2]" : "text-[#5c5346]"
                }`}
              >
                1. Tu celular • 2. Elige tu corte • 3. Suma y recibe recordatorio
              </p>
            </div>
            <div
              className={`pt-2 border-t text-[10px] font-bold font-serif tracking-[0.25em] uppercase ${
                posterBg === "bottle"
                  ? "border-[#f5efe6]/20 text-[#f5efe6]"
                  : "border-[#143628]/15 text-[#143628]"
              }`}
            >
              KORTA • BY CJTP SYSTEMS
            </div>
          </div>
        </div>
      </div>

      {/* Mobile-only Action Buttons at the very bottom (order-3) */}
      <div className="w-full lg:hidden order-3 rounded-3xl k-card p-5 space-y-2.5">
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
          href={`https://wa.me/?text=${encodeURIComponent(
            `💈 Mi Afiche QR de ${barber.name} en KORTA:\n${qrUrl}`
          )}`}
          target="_blank"
          rel="noreferrer"
          className="w-full py-3 rounded-2xl k-bottle font-bold text-xs flex items-center justify-center gap-2 hover:opacity-90 transition"
        >
          <MessageCircle size={15} />
          Enviar enlace a mi WhatsApp / Imprenta
        </a>

        <a
          href={`/b/${barber.slug}`}
          target="_blank"
          rel="noreferrer"
          className="w-full py-3 rounded-2xl k-subtle font-bold text-xs k-text-secondary flex items-center justify-center gap-1.5 hover:opacity-90 transition"
        >
          Abrir vista del cliente en nueva pestaña <ExternalLink size={13} />
        </a>

        <a
          href={`/b/${barber.slug}/tv`}
          target="_blank"
          rel="noreferrer"
          className="w-full py-3 rounded-2xl k-elevated font-bold text-xs k-text-primary flex items-center justify-center gap-1.5 hover:opacity-90 transition"
        >
          Abrir Modo TV / Vitrina en vivo <ExternalLink size={13} />
        </a>
      </div>
    </div>
  );
}

"use client";

import { readableAccentText, useColorMode } from "@/components/ThemeProvider";

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  accentColor?: string;
  align?: "left" | "center";
}

export function BrandMark({
  size = "md",
  accentColor = "#f59e0b",
  align = "left",
}: BrandMarkProps) {
  const { mode } = useColorMode();
  const safeAccent = readableAccentText(accentColor, mode);

  const sizeMap = {
    sm: {
      img: "w-9 h-9 rounded-xl",
      title: "text-lg sm:text-xl tracking-[0.12em] sm:tracking-[0.16em]",
      sub: "text-[8px] sm:text-[9px] tracking-[0.14em] sm:tracking-[0.2em]",
    },
    md: {
      img: "w-10 h-10 sm:w-11 sm:h-11 rounded-xl",
      title: "text-xl sm:text-2xl md:text-3xl tracking-[0.13em] sm:tracking-[0.18em]",
      sub: "text-[8.5px] sm:text-[10px] tracking-[0.15em] sm:tracking-[0.22em]",
    },
    lg: {
      img: "w-14 h-14 sm:w-16 sm:h-16 rounded-2xl",
      title: "text-3xl sm:text-5xl tracking-[0.15em] sm:tracking-[0.2em]",
      sub: "text-[10px] sm:text-[11px] tracking-[0.2em] sm:tracking-[0.26em]",
    },
  }[size];

  return (
    <div
      className={`inline-flex items-center gap-2.5 sm:gap-3 shrink-0 ${
        align === "center" ? "justify-center text-center" : "text-left"
      } select-none`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/korta-icon.png"
        alt="KORTA Oficial"
        className={`${sizeMap.img} object-contain shrink-0`}
        style={{
          filter: `drop-shadow(0 4px 14px ${accentColor}38)`,
        }}
      />
      <div className="flex flex-col whitespace-nowrap">
        <span
          className={`font-black uppercase k-text-primary leading-none ${sizeMap.title}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          KORT<span style={{ color: safeAccent }}>A</span>
        </span>
        <span
          className={`mt-1 font-bold uppercase k-text-muted ${sizeMap.sub}`}
        >
          By CJTP Systems
        </span>
      </div>
    </div>
  );
}

export function BrandFooter({ accentColor = "#f59e0b" }: { accentColor?: string }) {
  const { mode } = useColorMode();
  const safeAccent = readableAccentText(accentColor, mode);
  const supportEmail = (
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "korta.system@gmail.com"
  ).trim();

  return (
    <footer className="w-full py-7 px-4 flex flex-col items-center justify-center gap-1.5 border-t k-border text-center">
      <div className="flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/korta-icon.png"
          alt="KORTA"
          className="w-6 h-6 rounded-md object-contain"
        />
        <span
          className="text-sm font-black tracking-[0.2em] k-text-primary uppercase"
          style={{ fontFamily: "var(--font-display)" }}
        >
          KORT<span style={{ color: safeAccent }}>A</span>
        </span>
      </div>
      <p className="text-[10px] tracking-[0.22em] uppercase k-text-muted font-bold">
        By CJTP Systems
      </p>
      {supportEmail && (
        <a
          href={`mailto:${supportEmail}`}
          className="text-[11px] font-medium k-text-muted hover:opacity-80 transition pt-0.5 break-all"
        >
          Soporte oficial: {supportEmail}
        </a>
      )}
    </footer>
  );
}

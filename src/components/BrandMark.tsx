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
      img: "w-8 h-8 sm:w-9 sm:h-9 rounded-xl",
      title: "text-base sm:text-xl tracking-[0.16em] sm:tracking-[0.2em]",
      sub: "text-[8px] sm:text-[9px] tracking-[0.16em] sm:tracking-[0.22em]",
    },
    md: {
      img: "w-9 h-9 sm:w-11 sm:h-11 rounded-xl",
      title: "text-lg sm:text-2xl md:text-3xl tracking-[0.16em] sm:tracking-[0.2em]",
      sub: "text-[8px] sm:text-[10px] tracking-[0.16em] sm:tracking-[0.24em]",
    },
    lg: {
      img: "w-12 h-12 sm:w-16 sm:h-16 rounded-2xl",
      title: "text-3xl sm:text-5xl tracking-[0.18em] sm:tracking-[0.22em]",
      sub: "text-[9px] sm:text-[11px] tracking-[0.2em] sm:tracking-[0.28em]",
    },
  }[size];

  return (
    <div
      className={`inline-flex items-center gap-2 sm:gap-3 min-w-0 ${
        align === "center" ? "justify-center text-center" : "text-left"
      } select-none`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/korta-icon.png"
        alt="KORTA Oficial"
        className={`${sizeMap.img} object-contain shadow-md shrink-0`}
      />
      <div className="flex flex-col min-w-0">
        <span
          className={`font-black uppercase k-text-primary leading-none truncate ${sizeMap.title}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          KORT<span style={{ color: safeAccent }}>A</span>
        </span>
        <span
          className={`mt-1 font-semibold uppercase k-text-muted truncate ${sizeMap.sub}`}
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
    <footer className="w-full py-6 px-4 flex flex-col items-center justify-center gap-1.5 border-t k-border text-center">
      <div className="flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/korta-icon.png"
          alt="KORTA"
          className="w-6 h-6 rounded-md object-contain"
        />
        <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-[0.26em] k-text-primary uppercase">
          <span>KORT</span>
          <span style={{ color: safeAccent }} className="-ml-1.5">
            A
          </span>
        </div>
      </div>
      <p className="text-[10px] tracking-[0.22em] uppercase k-text-muted font-semibold">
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

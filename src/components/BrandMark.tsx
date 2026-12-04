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
      title: "text-xl tracking-[0.2em]",
      sub: "text-[9px] tracking-[0.22em]",
    },
    md: {
      img: "w-11 h-11 sm:w-12 sm:h-12 rounded-xl",
      title: "text-2xl sm:text-3xl tracking-[0.2em]",
      sub: "text-[10px] tracking-[0.24em]",
    },
    lg: {
      img: "w-14 h-14 sm:w-16 sm:h-16 rounded-2xl",
      title: "text-4xl sm:text-5xl tracking-[0.22em]",
      sub: "text-[11px] tracking-[0.28em]",
    },
  }[size];

  return (
    <div
      className={`inline-flex items-center gap-3 ${
        align === "center" ? "justify-center text-center" : "text-left"
      } select-none`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/korta-icon.png"
        alt="KORTA Oficial"
        className={`${sizeMap.img} object-contain shadow-md shrink-0`}
      />
      <div className="flex flex-col">
        <span
          className={`font-black uppercase k-text-primary leading-none ${sizeMap.title}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          KORT<span style={{ color: safeAccent }}>A</span>
        </span>
        <span
          className={`mt-1 font-semibold uppercase k-text-muted ${sizeMap.sub}`}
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
      <p className="text-[10px] tracking-[0.24em] uppercase k-text-muted font-semibold">
        By CJTP Systems
      </p>
      {supportEmail && (
        <a
          href={`mailto:${supportEmail}`}
          className="text-[11px] font-medium k-text-muted hover:opacity-80 transition pt-0.5"
        >
          Soporte oficial: {supportEmail}
        </a>
      )}
    </footer>
  );
}

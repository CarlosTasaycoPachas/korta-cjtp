"use client";

import { Scissors } from "lucide-react";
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
      title: "text-xl tracking-[0.22em]",
      sub: "text-[9px] tracking-[0.26em]",
      iconBox: "w-7 h-7 rounded-lg",
      iconSize: 14,
    },
    md: {
      title: "text-2xl sm:text-3xl tracking-[0.24em]",
      sub: "text-[10px] tracking-[0.28em]",
      iconBox: "w-9 h-9 rounded-xl",
      iconSize: 18,
    },
    lg: {
      title: "text-4xl sm:text-5xl tracking-[0.25em]",
      sub: "text-[11px] tracking-[0.32em]",
      iconBox: "w-12 h-12 rounded-2xl",
      iconSize: 24,
    },
  }[size];

  return (
    <div
      className={`inline-flex flex-col ${
        align === "center" ? "items-center text-center" : "items-start text-left"
      } select-none`}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={`${sizeMap.iconBox} flex items-center justify-center border k-border shadow-md`}
          style={{
            background: `linear-gradient(135deg, ${accentColor}30, ${accentColor}10)`,
          }}
        >
          <Scissors
            size={sizeMap.iconSize}
            style={{ color: safeAccent }}
            className="-rotate-45"
          />
        </span>
        <span
          className={`font-black uppercase k-text-primary leading-none ${sizeMap.title}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          KORT<span style={{ color: safeAccent }}>A</span>
        </span>
      </div>
      <span
        className={`mt-1.5 font-semibold uppercase k-text-muted ${sizeMap.sub}`}
      >
        By CJTP Systems
      </span>
    </div>
  );
}

export function BrandFooter({ accentColor = "#f59e0b" }: { accentColor?: string }) {
  const { mode } = useColorMode();
  const safeAccent = readableAccentText(accentColor, mode);

  return (
    <footer className="w-full py-5 px-4 flex flex-col items-center justify-center gap-1 border-t k-border text-center">
      <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-[0.28em] k-text-primary uppercase">
        <span>KORT</span>
        <span style={{ color: safeAccent }} className="-ml-1.5">
          A
        </span>
      </div>
      <p className="text-[10px] tracking-[0.24em] uppercase k-text-muted font-semibold">
        By CJTP Systems
      </p>
    </footer>
  );
}

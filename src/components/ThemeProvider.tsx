"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Moon, Sun } from "lucide-react";

export type ColorMode = "dark" | "light";

interface ThemeContextValue {
  mode: ColorMode;
  toggleMode: () => void;
  setMode: (mode: ColorMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: "dark",
  toggleMode: () => {},
  setMode: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ColorMode>("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("korta-color-mode") as ColorMode | null;
    if (saved === "light" || saved === "dark") {
      setModeState(saved);
      document.documentElement.setAttribute("data-theme", saved);
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  }, []);

  const setMode = (next: ColorMode) => {
    setModeState(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("korta-color-mode", next);
  };

  const toggleMode = () => {
    setMode(mode === "dark" ? "light" : "dark");
  };

  return (
    <ThemeContext.Provider value={{ mode, toggleMode, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useColorMode() {
  return useContext(ThemeContext);
}

export function ThemeModeToggle({ compact = false }: { compact?: boolean }) {
  const { mode, toggleMode } = useColorMode();
  const isLight = mode === "light";

  return (
    <button
      type="button"
      onClick={toggleMode}
      title={isLight ? "Cambiar a Modo Noche" : "Cambiar a Modo Día"}
      aria-label={isLight ? "Cambiar a Modo Noche" : "Cambiar a Modo Día"}
      className="inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-2 text-xs font-bold k-subtle k-text-primary hover:opacity-90 transition cursor-pointer shrink-0"
    >
      {isLight ? (
        <>
          <Moon size={15} className="text-indigo-600" />
          {!compact && <span className="hidden sm:inline">Noche</span>}
        </>
      ) : (
        <>
          <Sun size={15} className="text-amber-400" />
          {!compact && <span className="hidden sm:inline">Día</span>}
        </>
      )}
    </button>
  );
}

/**
 * Ajusta colores brillantes (como amarillo/ámbar o neón) cuando se usan como TEXTO
 * sobre fondo blanco en Modo Día, garantizando lectura nítida 100% legible.
 */
export function readableAccentText(hexColor: string, mode: ColorMode): string {
  if (mode === "dark") return hexColor;
  const normalized = hexColor.toLowerCase();
  const lightSafeMap: Record<string, string> = {
    "#ff5e3a": "#9c5221",
    "#ff9500": "#9c5221",
    "#c8a45d": "#8c6d2f",
    "#f59e0b": "#9c5221",
    "#10b981": "#143628",
    "#ef4444": "#b91c1c",
    "#06b6d4": "#0e7490",
  };
  return lightSafeMap[normalized] || hexColor;
}

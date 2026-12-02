"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { soundEngine } from "@/lib/sound-engine";

function updateThemeColorMeta(isDark: boolean) {
  const color = isDark ? "#131622" : "#ffffff";
  let meta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]:not([media])'
  );
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = color;
}

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setDark(isDark);
    updateThemeColorMeta(isDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("ceti-theme", next ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
    updateThemeColorMeta(next);
    soundEngine.click();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      title={dark ? "Mudar para modo claro" : "Mudar para modo escuro"}
      aria-label={dark ? "Mudar para modo claro" : "Mudar para modo escuro"}
      className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-200 bg-white text-slate-700 transition active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

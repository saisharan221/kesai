import { Moon, Sun } from "lucide-react";
import { type CSSProperties, useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Kelpline's mark: three kelp strands rising from a line. */
export function KelplineLogo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-6 text-primary"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path d="M3 21h18" />
        <path d="M7 21c0-4 2.5-5 2.5-8.5S7 8 7 4" />
        <path d="M12 21c0-3.5-2.2-5.5-2.2-9S12 6.5 12 3" opacity=".55" />
        <path d="M17 21c0-5 2.5-6 2.5-9.5S17 7 17 5" />
      </svg>
      <span className="text-[15px] font-semibold tracking-tight">Kelpline</span>
    </span>
  );
}

/** A site's monogram: its initial on a tint of its own hue. */
export function SiteMark({
  name,
  hue,
  size = "md",
}: {
  name: string;
  hue: number;
  size?: "md" | "lg";
}) {
  return (
    <span
      aria-hidden="true"
      style={{ "--h": hue } as CSSProperties}
      className={cn(
        "grid shrink-0 place-items-center font-semibold",
        "bg-[oklch(0.93_0.045_var(--h))] text-[oklch(0.4_0.09_var(--h))]",
        "dark:bg-[oklch(0.33_0.05_var(--h))] dark:text-[oklch(0.9_0.06_var(--h))]",
        size === "lg" ? "size-9 rounded-md text-base" : "size-7 rounded-md text-[13px]",
      )}
    >
      {name.charAt(0)}
    </span>
  );
}

type Theme = "light" | "dark";

const STORAGE_KEY = "kelpline-theme";

function readStored(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

/** Light or dark: the viewer's choice if they made one, otherwise the system's. */
export function useTheme() {
  const system = () =>
    typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  const [stored, setStored] = useState<Theme | null>(readStored);
  const [sys, setSys] = useState<Theme>(system);
  const theme = stored ?? sys;

  useEffect(() => {
    const m = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!m) return;
    const on = () => setSys(m.matches ? "dark" : "light");
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggle = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setStored(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private mode: the choice lasts for this visit only.
    }
  }, [theme]);

  return { theme, toggle };
}

export function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const label = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className="-mr-1 grid size-11 cursor-pointer place-items-center rounded-md text-muted-foreground md:mr-0 md:size-9 outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

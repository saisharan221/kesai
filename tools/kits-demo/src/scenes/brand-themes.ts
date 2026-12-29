// What each made-up business in brands.ts puts in its stylesheet, and what it takes bookings for.
import type { BrandId } from "./brands";

type Tokens = Record<
  | "background"
  | "foreground"
  | "muted"
  | "muted-foreground"
  | "secondary"
  | "secondary-foreground"
  | "accent"
  | "border"
  | "primary"
  | "primary-foreground",
  string
>;

interface BrandTheme {
  /** Loaded by scenes.css. */
  font: string;
  light: Tokens;
  dark: Tokens;
  event: {
    title: string;
    description: string;
    durationMinutes: number;
    location: string;
    host: { name: string };
  };
}

export const THEMES: Record<BrandId, BrandTheme> = {
  fennel: {
    font: '"Figtree Variable", sans-serif',
    light: {
      background: "oklch(0.995 0.005 130)",
      foreground: "oklch(0.24 0.045 160)",
      muted: "oklch(0.955 0.018 140)",
      "muted-foreground": "oklch(0.48 0.045 158)",
      secondary: "oklch(0.93 0.035 145)",
      "secondary-foreground": "oklch(0.29 0.07 158)",
      accent: "oklch(0.955 0.025 143)",
      border: "oklch(0.905 0.02 145)",
      primary: "oklch(0.47 0.105 158)",
      "primary-foreground": "oklch(0.99 0.01 130)",
    },
    dark: {
      background: "oklch(0.205 0.028 162)",
      foreground: "oklch(0.95 0.018 140)",
      muted: "oklch(0.27 0.032 160)",
      "muted-foreground": "oklch(0.74 0.035 150)",
      secondary: "oklch(0.32 0.045 160)",
      "secondary-foreground": "oklch(0.95 0.02 140)",
      accent: "oklch(0.29 0.04 160)",
      border: "oklch(0.32 0.03 160)",
      primary: "oklch(0.82 0.15 150)",
      "primary-foreground": "oklch(0.2 0.05 160)",
    },
    event: {
      title: "First appointment",
      description: "Bring your last test results if you have them.",
      durationMinutes: 45,
      location: "12 Rye Lane, second floor",
      host: { name: "Dr Ines Varga" },
    },
  },
  voltline: {
    font: '"Bricolage Grotesque Variable", sans-serif',
    light: {
      background: "oklch(1 0 0)",
      foreground: "oklch(0.19 0.012 100)",
      muted: "oklch(0.96 0.008 100)",
      "muted-foreground": "oklch(0.47 0.015 100)",
      secondary: "oklch(0.95 0.055 102)",
      "secondary-foreground": "oklch(0.22 0.02 100)",
      accent: "oklch(0.965 0.03 102)",
      border: "oklch(0.9 0.008 100)",
      primary: "oklch(0.19 0.012 100)",
      "primary-foreground": "oklch(0.88 0.185 102)",
    },
    dark: {
      background: "oklch(0.18 0.008 100)",
      foreground: "oklch(0.96 0.008 100)",
      muted: "oklch(0.25 0.01 100)",
      "muted-foreground": "oklch(0.72 0.012 100)",
      secondary: "oklch(0.3 0.014 100)",
      "secondary-foreground": "oklch(0.96 0.01 100)",
      accent: "oklch(0.27 0.014 100)",
      border: "oklch(0.3 0.01 100)",
      primary: "oklch(0.88 0.185 102)",
      "primary-foreground": "oklch(0.19 0.02 100)",
    },
    event: {
      title: "Home charger survey",
      description: "We check your fuse box and where the cable will run.",
      durationMinutes: 30,
      location: "At your address",
      host: { name: "Tomas Reyes" },
    },
  },
  halden: {
    font: '"Source Serif 4 Variable", serif',
    light: {
      background: "oklch(0.985 0.008 75)",
      foreground: "oklch(0.27 0.035 40)",
      muted: "oklch(0.945 0.015 70)",
      "muted-foreground": "oklch(0.49 0.035 45)",
      secondary: "oklch(0.92 0.028 62)",
      "secondary-foreground": "oklch(0.31 0.05 38)",
      accent: "oklch(0.95 0.02 65)",
      border: "oklch(0.885 0.018 68)",
      primary: "oklch(0.44 0.095 32)",
      "primary-foreground": "oklch(0.98 0.012 75)",
    },
    dark: {
      background: "oklch(0.215 0.022 38)",
      foreground: "oklch(0.94 0.015 70)",
      muted: "oklch(0.28 0.026 38)",
      "muted-foreground": "oklch(0.75 0.03 60)",
      secondary: "oklch(0.335 0.036 38)",
      "secondary-foreground": "oklch(0.95 0.015 70)",
      accent: "oklch(0.305 0.032 38)",
      border: "oklch(0.33 0.026 38)",
      primary: "oklch(0.79 0.09 50)",
      "primary-foreground": "oklch(0.23 0.04 35)",
    },
    event: {
      title: "Kitchen consultation",
      description: "An hour with our timber, stone and hardware samples.",
      durationMinutes: 60,
      location: "The workshop, Harbury",
      host: { name: "Wren Hallowell" },
    },
  },
  osprey: {
    font: '"Instrument Sans Variable", sans-serif',
    light: {
      background: "oklch(0.995 0.003 240)",
      foreground: "oklch(0.24 0.045 255)",
      muted: "oklch(0.955 0.012 240)",
      "muted-foreground": "oklch(0.49 0.04 250)",
      secondary: "oklch(0.93 0.03 236)",
      "secondary-foreground": "oklch(0.29 0.07 252)",
      accent: "oklch(0.955 0.02 238)",
      border: "oklch(0.9 0.015 240)",
      primary: "oklch(0.36 0.095 250)",
      "primary-foreground": "oklch(0.99 0.005 240)",
    },
    dark: {
      background: "oklch(0.205 0.035 254)",
      foreground: "oklch(0.95 0.012 240)",
      muted: "oklch(0.27 0.04 252)",
      "muted-foreground": "oklch(0.75 0.035 244)",
      secondary: "oklch(0.33 0.05 251)",
      "secondary-foreground": "oklch(0.95 0.012 240)",
      accent: "oklch(0.295 0.045 252)",
      border: "oklch(0.325 0.04 252)",
      primary: "oklch(0.8 0.095 234)",
      "primary-foreground": "oklch(0.2 0.05 255)",
    },
    event: {
      title: "Sailing lesson",
      description: "Two hours on the water. We lend you the jacket.",
      durationMinutes: 120,
      location: "Pier 4, Lowhaven",
      host: { name: "Teodor Vask" },
    },
  },
};

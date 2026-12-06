// The few colours needed outside CSS (meta theme-color, OG images). Keep in sync with tokens.css.
export const THEME_COLOR = "#0a0b0f";

export const OG = {
  bg: "#0a0b0f",
  surface: "#141518",
  fg: "#f4f5f7",
  muted: "#b2b4b9",
  subtle: "#8a8e94",
  accent: "#3d63f0",
  accentInk: "#9fb6ff",
  indigo: "#4b2fd6",
  ice: "#dfeaff",
  line: "#232528",
} as const;

/**
 * Every text size the tokens declare, in px: Tailwind's xs–5xl plus the UI roles in tokens.css
 * (2xs 11, meta 13, caption 14, ui 15). Design checks read it as the declared type scale, so steps
 * like 14 / 15 / 16 count as roles, not near-duplicates. Keep in sync with tokens.css.
 */
export const TYPE_SCALE_PX = [11, 12, 13, 14, 15, 16, 18, 20, 24, 30, 36, 48] as const;

/**
 * Spacing the primitives use, in px: the 4px grid plus a 2px half-step kept on purpose inside
 * controls, where optical balance beats the grid. Pill padding scales with height (sm h-8 → 14,
 * md h-10 → 18, lg h-12 → 24, xl h-14 → 28) and icon-to-label gaps are 6 or 10 (gap-1.5 / 2.5 in
 * button(), chip(), toggle(), keycaps). Layout between blocks stays on the 4px grid. Design checks
 * read this as the declared spacing scale (--ui-tokens), so only values outside it count as strays.
 */
export const SPACING_SCALE_PX = [
  2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 56, 64, 80, 96, 128,
] as const;

import { contrastRatio } from "@cc/core/sites";

/**
 * Icon discovery from homepage HTML: apple-touch-icon (largest first), then rel=icon
 * (largest first), then /favicon.ico. Pure; no network.
 */
export function iconCandidates(html: string, base: string): string[] {
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  const pick = (re: RegExp) =>
    links
      .filter((l) => re.test(l.match(/rel=["']([^"']+)["']/i)?.[1] ?? ""))
      .map((l) => ({
        href: l.match(/href=["']([^"']+)["']/i)?.[1],
        size: Number(l.match(/sizes=["'](\d+)/i)?.[1] ?? 0),
      }))
      .filter((x): x is { href: string; size: number } => Boolean(x.href))
      .sort((a, b) => b.size - a.size)
      .flatMap((x) => {
        try {
          return [new URL(x.href, base).toString()];
        } catch {
          return [];
        }
      });
  let favicon: string[] = [];
  try {
    favicon = [new URL("/favicon.ico", base).toString()];
  } catch {
    // invalid base URL
  }
  return [...new Set([...pick(/apple-touch-icon/i), ...pick(/(^|\s)icon(\s|$)/i), ...favicon])];
}

/** SVGs with <text> (often emoji) can abort the SVG renderer; skip them. */
export function isSvgWithText(buf: Uint8Array): boolean {
  const head = Buffer.from(buf.subarray(0, 512)).toString();
  return /<svg/i.test(head) && /<text/i.test(Buffer.from(buf).toString());
}

/**
 * R2 object key (and stored `libraries.logo_url`, relative to PREVIEW_ORIGIN).
 * The `128/` segment is the pixel size and a cache-buster: older objects at `logos/<slug>.png`
 * are 64px and cached for a day on the preview origin.
 */
export const LOGO_DIR = "logos/128";
export const logoKey = (slug: string) => `${LOGO_DIR}/${slug}.png`;

/** The tile the site draws behind a mark (`--surface-2`) in the dark theme and in the light one. */
const TILE = { dark: "#1c1e23", light: "#eef0f4" };

/**
 * "black" for a mark drawn on nothing that can't be seen on the dark theme's tile, "white" for one
 * that can't on the light theme's, from its pixels (RGBA).
 */
export function vanishingMark(rgba: Uint8Array): "black" | "white" | null {
  let clear = 0;
  let drawn = 0;
  const seen = { dark: 0, light: 0 };
  for (let i = 0; i < rgba.length; i += 4) {
    const [r = 0, g = 0, b = 0, a = 0] = rgba.subarray(i, i + 4);
    if (a < 26) clear++;
    if (a < 128) continue;
    drawn++;
    const colour = `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
    if (contrastRatio(colour, TILE.dark) >= 2) seen.dark++;
    if (contrastRatio(colour, TILE.light) >= 1.5) seen.light++;
  }
  if (!drawn || clear < rgba.length / 4 / 4) return null;
  if (seen.dark < drawn * 0.15) return "black";
  return seen.light < drawn * 0.15 ? "white" : null;
}

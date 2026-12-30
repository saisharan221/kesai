// Links that fetch the picture a page opens on before the page itself has been read. A page carries
// that picture in both themes and CSS shows one, so its <img>s are lazy (the other theme's is never
// downloaded) and would only start once the styles are in. These start it at once, in the theme of
// the visitor's system.
import type { CompareEntry } from "@cc/core";
import { heldMode } from "./preview-theme.ts";

const image = (href: string, media?: string) => ({
  rel: "preload",
  as: "image",
  href,
  fetchPriority: "high" as const,
  ...(media && { media }),
});

const inTheme = (theme: "light" | "dark") => `(prefers-color-scheme: ${theme})`;

/** A picture made in both themes, or in one that stands in for both. */
export function preloadPicture({ light, dark }: { light: string; dark: string | null }) {
  if (light && dark) return [image(light, inTheme("light")), image(dark, inTheme("dark"))];
  const only = light || dark;
  return only ? [image(only)] : [];
}

/** A preview as a comparison and its own page show it: the whole capture. */
export function preloadPreview(entry: Pick<CompareEntry, "lib" | "thumbs">) {
  const held = heldMode(entry, undefined);
  return preloadPicture(held ? { light: entry.thumbs[held], dark: null } : entry.thumbs);
}

/** A story page's first screen: `<src>-{dark,light}.webp`, and a narrower `-phone` crop of each. */
export function preloadScreen(src: string) {
  return (["dark", "light"] as const).flatMap((theme) => [
    image(`${src}-${theme}.webp`, `(min-width: 40rem) and ${inTheme(theme)}`),
    image(`${src}-${theme}-phone.webp`, `(max-width: 39.99rem) and ${inTheme(theme)}`),
  ]);
}

/** Pictures only a phone opens on, where a larger screen draws the scene itself. */
export function preloadPhone(src: string, upTo: string) {
  return (["dark", "light"] as const).map((theme) =>
    image(`${src}-${theme}-phone.webp`, `(max-width: ${upTo}) and ${inTheme(theme)}`),
  );
}

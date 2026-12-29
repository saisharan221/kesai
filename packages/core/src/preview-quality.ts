// Which previews are worth showing. The build only knows that something rendered; many registries
// ship a component without a demo, and on its own a card is an empty box and a button an unlabelled
// pill. Those are left out of comparisons, collages, search and the sitemap when they are read, so a
// rebuild that captures them properly brings them back by itself.
import type { ContentBox, PreviewFrame } from "./types.ts";

/**
 * The smallest a component of a type can be and still show what it is, in the 1024px capture's CSS
 * px. Measured on the live catalogue: below these, every capture was an empty shell.
 */
const SMALLEST: Readonly<Record<string, readonly [width: number, height: number]>> = {
  accordion: [200, 50],
  avatar: [20, 20],
  background: [90, 24],
  badge: [28, 8],
  button: [56, 10],
  calendar: [150, 150],
  card: [150, 50],
  carousel: [100, 60],
  chart: [120, 80],
  chat: [200, 50],
  checkbox: [10, 10],
  "color-picker": [60, 20],
  combobox: [80, 10],
  "command-menu": [70, 10],
  "data-table": [240, 100],
  "date-picker": [70, 10],
  "date-range-picker": [70, 10],
  dialog: [40, 10],
  drawer: [40, 10],
  "dropdown-menu": [34, 10],
  "file-upload": [60, 20],
  footer: [280, 60],
  form: [150, 100],
  hero: [180, 100],
  input: [80, 10],
  kanban: [280, 100],
  loader: [10, 4],
  marquee: [100, 13],
  navbar: [150, 14],
  "otp-input": [90, 24],
  popover: [40, 10],
  pricing: [150, 150],
  rating: [56, 10],
  select: [40, 10],
  sidebar: [150, 180],
  slider: [70, 6],
  stepper: [60, 20],
  switch: [18, 10],
  tabs: [80, 10],
  "text-effect": [40, 10],
  textarea: [100, 30],
  timeline: [90, 90],
  toast: [56, 10],
  toolbar: [70, 14],
  tooltip: [28, 10],
};

/** Anything smaller than this shows nothing, whatever its type. */
const NOTHING: readonly [width: number, height: number] = [8, 4];

/**
 * Libraries whose previews can't be shown properly here: AI Canvas renders a sign-in notice in place
 * of each component, and Kashi's right-to-left dark theme breaks in a plain page.
 */
const UNSHOWABLE_LIBRARIES: ReadonlySet<string> = new Set(["aicanvas", "kashi"]);

/**
 * Libraries whose components ignore dark mode: on a dark page their text stays dark, or they bring
 * a white box along. Pictures of them are the light ones in both themes.
 */
const LIGHT_ONLY_LIBRARIES: ReadonlySet<string> = new Set(["astryx", "fancy", "microkit"]);

/** True when a library's dark captures can't be read. */
export function isLightOnly(librarySlug: string): boolean {
  return LIGHT_ONLY_LIBRARIES.has(librarySlug);
}

/**
 * Captures that rendered something other than the component: nothing at all, `NaN` or `undefined`
 * where the data goes, or a layout that fell apart. A box can't tell, so they are named.
 */
const BROKEN_CAPTURES: ReadonlySet<string> = new Set([
  "000h-cojeev/agent-chat",
  "bklit/pie-chart-example",
  "cubby-ui/badge",
  "data-table-filters/data-table-nuqs",
  "data-table-filters/data-table-query",
  "einui/glass-notification",
  "fancy-ui/approval-card",
  "glassyui/glass-header",
  "glint-ui/animated-button",
  "gpt-vis/liquid",
  "gpt-vis/treemap",
  "intentui/toolbar-example",
  "magicui/text-reveal-demo",
  "moduix-react/parallax-card",
  "motion-lexicon/dither-reveal-card",
  "motion-lexicon/scroll-velocity",
  "shadcnblocks/color-chip",
  "simple-ai/shell",
  "smoothui/text-morph",
  "uiarc/toast",
  "uploadcn/upload-table",
  "watermelon/activities-card",
  "wigggle-ui/separator",
]);

export interface PreviewCapture {
  id: string;
  librarySlug: string;
  componentType: string | null;
  autoOpen?: boolean | null;
  /** Content boxes measured from the thumbnails. Older captures have none, so none means unknown. */
  frame?: PreviewFrame | null;
}

/** The box of the capture a tile shows: the open state for overlays that open by themselves. */
export function shownBox(p: Pick<PreviewCapture, "autoOpen" | "frame">): ContentBox | null {
  return (p.autoOpen ? (p.frame?.open ?? p.frame?.closed) : p.frame?.closed) ?? null;
}

/** True when a preview's capture shows the component it is named after. */
export function showsComponent(p: PreviewCapture): boolean {
  if (UNSHOWABLE_LIBRARIES.has(p.librarySlug) || BROKEN_CAPTURES.has(p.id)) return false;
  const box = shownBox(p);
  if (!box) return true;
  const [width, height] = SMALLEST[p.componentType ?? ""] ?? NOTHING;
  return box.w >= width && box.h >= height;
}

/** The same rule as data, for `shownPreview()` in `@cc/db`, which applies it inside a query. */
export const PREVIEW_QUALITY = {
  smallest: SMALLEST,
  nothing: NOTHING,
  unshowableLibraries: [...UNSHOWABLE_LIBRARIES],
  brokenCaptures: [...BROKEN_CAPTURES],
} as const;

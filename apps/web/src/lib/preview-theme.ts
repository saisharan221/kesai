// Previews follow the page's theme until the reader picks one. The server can't know that theme, so
// until something is picked the page carries both captures and both colours, and CSS shows one.
import { type CompareEntry, type CompareView, followsSystemTheme, isLightOnly } from "@cc/core";
import type { CSSProperties } from "react";

export type PreviewMode = "light" | "dark";

/** The theme a preview is held to: the reader's choice, or light where a library has no dark. */
export function heldMode(
  entry: Pick<CompareEntry, "lib">,
  picked: PreviewMode | undefined,
): PreviewMode | undefined {
  if (followsSystemTheme(entry.lib)) return "light";
  return picked ?? (isLightOnly(entry.lib) ? "light" : undefined);
}

/** The theme to run a preview in, from the page's theme and the reader's system. */
export function liveMode(
  entry: Pick<CompareEntry, "lib">,
  picked: PreviewMode | undefined,
  page: PreviewMode,
  system: PreviewMode,
): PreviewMode {
  return followsSystemTheme(entry.lib) ? system : (heldMode(entry, picked) ?? page);
}

/** The captures to put on a stage, each with the class that shows it in its theme. */
export function stagePictures(
  { thumbs }: Pick<CompareEntry, "thumbs">,
  view: CompareView,
  held: PreviewMode | undefined,
): { src: string; className: string }[] {
  const pictures =
    view === "phone"
      ? [{ src: thumbs.phone, className: "" }]
      : held
        ? [{ src: thumbs[held], className: "" }]
        : [
            { src: thumbs.light, className: "dark:hidden" },
            { src: thumbs.dark, className: "hidden dark:block" },
          ];
  return pictures.filter((p) => p.src);
}

/** The preview's own page colour behind it, so the capture and the frame blend into the stage. */
export function stageTone(
  { tone }: Pick<CompareEntry, "tone">,
  held: PreviewMode | undefined,
): { className: string; style: CSSProperties } {
  // Previews nobody measured were captured on the theme's plain page colour.
  const { light, dark } = tone ?? { light: "#ffffff", dark: "#0a0a0a" };
  return held
    ? { className: "", style: { backgroundColor: held === "dark" ? dark : light } }
    : {
        className: "tone-stage",
        style: { "--tone-light": light, "--tone-dark": dark } as CSSProperties,
      };
}

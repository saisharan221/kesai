// The two pictures every Sites surface is built from: a real part cut out of its product, and the
// closest live component. Both are theme-aware (light page shows the light capture, dark page the
// dark one when the product has one).
import { cn } from "@cc/ui";
import type { CSSProperties, ReactNode } from "react";
import type { CropView, MatchEntry } from "../../lib/sites.server.ts";

/** Captures are taken at 1.5× device pixels: CSS size = image pixels / 1.5. */
export const CAPTURE_SCALE = 1.5;
/** Phone captures (390px viewport) are taken at 2× device pixels. */
export const PHONE_CAPTURE_SCALE = 2;
/** The soft edge of a framed picture: a light shadow on light pages, a hairline + depth on dark. */
const WINDOW_SHADOW =
  "shadow-[0_1px_2px_oklch(0_0_0/0.12),0_10px_28px_-14px_oklch(0_0_0/0.4)] dark:shadow-[0_0_0_1px_oklch(1_0_0/0.06),0_14px_36px_-16px_oklch(0_0_0/0.9)]";
/** Never show a part bigger than this many times its real on-screen size (keeps it crisp). */
export const MAX_REAL_SCALE = 1.25;

/**
 * The same breathing room round every part, whatever its crop's margin: a 12px mat in the crop's
 * own edge colour, on the image itself (padding + background), so a crop cut tight to its content
 * (Excalidraw's dialog) sits like one with a margin (Twenty's panel).
 */
export const MAT = "box-border bg-surface p-3";
/** The mat's two sides, added to a real-size width so the part itself stays at real size. */
export const MAT_PX = 24;
/**
 * A fitted part is never shown below this share of its real size: a tall part (a docked panel)
 * fitted whole would be unreadable, so it stays at this scale, top-anchored, clipped by the mat.
 */
export const MIN_FIT_SCALE = 0.45;
/** Marks a matted part shown as a specimen (whole or top-clipped on purpose), for the audit. */
export const SPECIMEN = { "data-kesai-specimen": "" } as const;
export function matStyle(tone: string | null | undefined): CSSProperties {
  return tone ? { backgroundColor: tone } : {};
}

/**
 * A real part as a framed window on a neutral stage: its own pixels with rounded corners and a
 * soft shadow, never wider than 1.25× its real size, so a tiny toggle and a whole dialog read at
 * a consistent scale and a light product's crop sits as a card on a dark page (not a white slab).
 */
export function CropStage({
  crop,
  alt,
  className,
  eager = false,
  pad = "p-5",
  fit = false,
}: {
  crop: CropView;
  alt: string;
  className?: string;
  eager?: boolean;
  pad?: string;
  /** Always the whole part, matted, fitted inside the stage (index cards: one treatment). */
  fit?: boolean;
}) {
  const maxWidth = Math.round((crop.width / CAPTURE_SCALE) * MAX_REAL_SCALE) + (fit ? MAT_PX : 0);
  // A tall part (a docked side panel) fitted whole is an unreadable sliver: fill the width
  // instead, show its top and fade the cut-off bottom into the stage. Not when asked to fit.
  const tall = !fit && crop.height > crop.width * 1.3;
  // Fitted: the whole part when that keeps it at ≥ MIN_FIT_SCALE of real size; otherwise that
  // scale, top-anchored, its bottom clipped at the stage's padding (container units = the box
  // inside the padding). Only a portrait part gets the floor: a wide one (a dialog) fitted whole
  // keeps its text a readable size, a narrow one (a docked panel) becomes a sliver.
  const realW = crop.width / CAPTURE_SCALE;
  const floor = crop.height > crop.width ? Math.round(realW * MIN_FIT_SCALE) + MAT_PX : 0;
  const fitWidth = `min(100cqw, ${maxWidth}px, max(calc((100cqh - ${MAT_PX}px) * ${(crop.width / crop.height).toFixed(4)} + ${MAT_PX}px), ${floor}px))`;
  const img = (src: string, cls: string, tone?: string | null) => (
    <img
      src={src}
      alt={alt}
      width={crop.width}
      height={crop.height}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      {...(fit ? SPECIMEN : {})}
      className={cn(
        tall
          ? "h-auto w-full min-w-0 rounded-[10px]"
          : fit
            ? `h-auto max-w-none shrink-0 rounded-[10px] ${WINDOW_SHADOW}`
            : `max-h-full w-auto min-w-0 rounded-[10px] object-contain ${WINDOW_SHADOW}`,
        cls,
      )}
      style={
        fit ? { width: fitWidth, ...matStyle(tone) } : { maxWidth: `min(100%, ${maxWidth}px)` }
      }
    />
  );
  const frame = (children: ReactNode) =>
    fit ? (
      <div
        className="flex size-full min-h-0 min-w-0 items-center-safe justify-center overflow-hidden"
        style={{ containerType: "size" }}
      >
        {children}
      </div>
    ) : tall ? (
      <div
        className="flex w-full max-w-full justify-center self-start"
        style={{ maskImage: "linear-gradient(to bottom, #000 70%, transparent)" }}
      >
        {children}
      </div>
    ) : (
      children
    );
  return (
    <div
      className={cn(
        "flex items-center justify-center overflow-hidden rounded-card bg-stage",
        pad,
        className,
      )}
    >
      {frame(
        crop.dark ? (
          <>
            {img(crop.light, cn("dark:hidden", fit && MAT), crop.tone.light)}
            {img(crop.dark, cn("hidden dark:block", fit && MAT), crop.tone.dark)}
          </>
        ) : (
          img(crop.light, fit ? MAT : "", crop.tone.light)
        ),
      )}
    </div>
  );
}

/** The closest component's 16:10 card image (the same framing the catalogue cards use). */
export function MatchThumb({
  entry: e,
  className,
  eager = false,
  window = false,
}: {
  entry: MatchEntry;
  className?: string;
  eager?: boolean;
  /** Framed like a crop (inset window on a neutral stage), for side-by-side pairs. */
  window?: boolean;
}) {
  const tone = e.tone
    ? ({ "--tone-dark": e.tone.dark, "--tone-light": e.tone.light } as CSSProperties)
    : undefined;
  const dark = e.card.dark && e.card.dark !== e.card.light ? e.card.dark : null;
  const img = (src: string, cls: string) => (
    <img
      src={src}
      alt={`${e.library} ${e.title}`}
      width={1280}
      height={800}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={cn(
        window
          ? `max-h-full w-auto min-w-0 rounded-[10px] object-contain text-transparent ${WINDOW_SHADOW}`
          : "absolute inset-0 size-full object-cover text-transparent",
        cls,
      )}
    />
  );
  if (window) {
    return (
      <div
        className={cn(
          "flex items-center justify-center overflow-hidden rounded-card bg-stage p-4",
          className,
        )}
      >
        {e.card.light &&
          (dark ? (
            <>
              {img(e.card.light, "dark:hidden")}
              {img(dark, "hidden dark:block")}
            </>
          ) : (
            img(e.card.light, "")
          ))}
      </div>
    );
  }
  return (
    <div
      style={tone}
      className={cn("tone-stage relative overflow-hidden rounded-card bg-stage", className)}
    >
      {e.card.light &&
        (dark ? (
          <>
            {img(e.card.light, "dark:hidden")}
            {img(dark, "hidden dark:block")}
          </>
        ) : (
          img(e.card.light, "")
        ))}
    </div>
  );
}

// "Check it" as one pane: the original part and its kit in the same box, at the same scale, with
// a divider to drag between them. Three ways to look: Slide (the divider), Difference (where the
// pixels differ, amplified) and Side by side (each one whole). Difference has to read pixels, so
// it falls back to Slide when the two images differ in size or their host won't allow it; Slide
// falls back to Side by side in a box too narrow to drag across. A tall part opens in a window,
// top-aligned, so the whole comparison fits a screen; "Show full height" lifts it. Nothing here
// animates (the divider follows the pointer), so reduced motion needs no fallback of its own.
import { button, cn, Icon, segment, segmented } from "@cc/ui";
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { CAPTURE_SCALE, MAT, MAT_PX, MAX_REAL_SCALE, matStyle, SPECIMEN } from "./Crop.tsx";
import { useDocumentTheme } from "./useDocumentTheme.ts";

export type CompareMode = "slide" | "difference" | "side";

export const COMPARE_MODES: readonly { value: CompareMode; label: string }[] = [
  { value: "slide", label: "Slide" },
  { value: "difference", label: "Difference" },
  { value: "side", label: "Side by side" },
];

export interface CompareImage {
  src: string;
  alt: string;
  /** Image pixels. Give both and the box is reserved before the image loads. */
  width?: number;
  height?: number;
  /** Colour at the image's edge, for its mat (the crop's `tone`). */
  tone?: string | null;
}

export interface CompareSliderProps {
  original: CompareImage;
  /** Null when the check couldn't get the kit to this state: the original shows alone. */
  kit: CompareImage | null;
  /** Why it couldn't, in the check's words: said after "Not reached." when `kit` is null. */
  notReached?: string | null;
  /** The original's label. */
  productName?: string;
  /** Image pixels per CSS pixel: 1.5 for desktop captures (the default), 2 for phone captures. */
  captureScale?: number;
  defaultMode?: CompareMode;
  /** Controls for the same row as the mode switch, before it (the state chips). */
  children?: ReactNode;
  className?: string;
}

// ---------------------------------------------------------------------------------------------
// The rules, as plain functions (CompareSlider.test.tsx reads them).

/** One arrow key. */
export const STEP = 2;
/** Shift + arrow, Page Up and Page Down. */
export const BIG_STEP = 10;
/** A box narrower than this (CSS px) is too small to drag a 44px handle across. */
export const MIN_SLIDE_WIDTH = 200;
/** A tall part opens in a window this tall (CSS px), as the pair this replaces did. */
export const WINDOW_H = 472;
/** Side by side, the two share a row from this container width (Tailwind's @2xl), this far apart. */
export const ROW_MIN = 672;
export const ROW_GAP = 32;
/** How much the difference is amplified: a 64-level gap is drawn at full strength. */
export const DIFF_GAIN = 4;
/** Differences this small are lossy-compression noise, not a difference in the part. */
export const DIFF_FLOOR = 6;

export function clampPosition(position: number): number {
  return Number.isFinite(position) ? Math.min(100, Math.max(0, position)) : 50;
}

/** Where a key moves the divider (0–100, the original's share), or null for a key it ignores. */
export function positionForKey(position: number, key: string, shiftKey = false): number | null {
  const from = Math.round(clampPosition(position));
  const step = shiftKey ? BIG_STEP : STEP;
  switch (key) {
    case "ArrowLeft":
    case "ArrowDown":
      return clampPosition(from - step);
    case "ArrowRight":
    case "ArrowUp":
      return clampPosition(from + step);
    case "PageDown":
      return clampPosition(from - BIG_STEP);
    case "PageUp":
      return clampPosition(from + BIG_STEP);
    case "Home":
      return 0;
    case "End":
      return 100;
    default:
      return null;
  }
}

/** The slider's value, as assistive tech hears it: "52% original". */
export function sliderAria(position: number) {
  const now = Math.round(clampPosition(position));
  return {
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-valuenow": now,
    "aria-valuetext": `${now}% original`,
  } as const;
}

export interface Size {
  width: number;
  height: number;
}

export function sameSize(a: Size, b: Size): boolean {
  return a.width === b.width && a.height === b.height;
}

/** Why there is no pixel difference to show. */
export type DiffBlock = "size" | "unreadable";

/**
 * The mode on screen for the mode asked for. Difference needs two readable images of one size,
 * else it's Slide; Slide needs a box wide enough to drag across, else it's Side by side.
 * `width` is the box's width in CSS px, null until it's known.
 */
export function resolveMode(
  wanted: CompareMode,
  facts: { diffBlock: DiffBlock | null; width: number | null },
): CompareMode {
  let mode = wanted;
  if (mode === "difference" && facts.diffBlock) mode = "slide";
  if (mode === "slide" && facts.width !== null && facts.width < MIN_SLIDE_WIDTH) mode = "side";
  return mode;
}

/** Said under the mode switch when the mode on screen isn't the one asked for. */
export function fallbackNote(
  wanted: CompareMode,
  mode: CompareMode,
  diffBlock: DiffBlock | null,
): string | null {
  if (wanted === mode) return null;
  if (wanted === "difference") {
    return diffBlock === "size"
      ? "Difference needs two same-size images."
      : "Difference can't read these images.";
  }
  return "Too narrow to slide here.";
}

/**
 * The widest the original is shown, mat included: its real on-screen size, small parts up to
 * 1.25× and tall ones at exactly 1× (the same rule as the stage in "See it").
 */
export function shownWidth(size: Size, captureScale: number): number {
  const real = size.width / captureScale;
  const tall = size.height > size.width * 1.3;
  return Math.round(real * (tall ? 1 : MAX_REAL_SCALE)) + MAT_PX;
}

/**
 * The original's width on screen (CSS px, mat included) in the room it has: never wider than
 * `shown`, and its share of the row when the kit (`beside` wide) sits next to it. Null until
 * either is known.
 */
export function paneWidth(
  room: number | null,
  shown: number | null,
  beside: number | null = null,
): number | null {
  if (room === null || shown === null) return shown ?? room;
  if (beside === null || room < ROW_MIN) return Math.min(room, shown);
  return Math.min(shown, (shown * (room - ROW_GAP)) / (shown + beside));
}

/** How tall an image `pixels` high is on screen, mat included, when the original is `width` wide. */
export function shownHeight(pixels: number, original: Size, width: number): number {
  return Math.round((pixels * (width - MAT_PX)) / original.width) + MAT_PX;
}

/** A box this tall opens in the window, unless the window would hide under a quarter of itself. */
export function isWindowed(height: number | null): boolean {
  return height !== null && height > WINDOW_H * 1.25;
}

/**
 * One byte per pixel: the largest channel's absolute difference between two RGBA buffers of the
 * same length, less the noise floor, amplified, capped at 255.
 */
export function differenceMap(
  a: Uint8ClampedArray,
  b: Uint8ClampedArray,
  gain = DIFF_GAIN,
  floor = DIFF_FLOOR,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(Math.floor(Math.min(a.length, b.length) / 4));
  for (let p = 0, i = 0; p < out.length; p++, i += 4) {
    const d = Math.max(
      Math.abs((a[i] ?? 0) - (b[i] ?? 0)),
      Math.abs((a[i + 1] ?? 0) - (b[i + 1] ?? 0)),
      Math.abs((a[i + 2] ?? 0) - (b[i + 2] ?? 0)),
    );
    out[p] = d > floor ? (d - floor) * gain : 0;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Reading pixels (browser only).

type DiffRead =
  | { status: "ready"; width: number; height: number; map: Uint8ClampedArray }
  | { status: "blocked"; reason: DiffBlock };

/**
 * An image's pixels. Another origin's image is asked for with CORS (as an image, so the page's
 * `img-src` covers it), under its own cache entry: the copy the page already shows was fetched
 * without CORS, and a browser may hand that one back and refuse to let it be read.
 */
async function readPixels(src: string): Promise<ImageData> {
  const url = new URL(src, window.location.href);
  const foreign = /^https?:$/.test(url.protocol) && url.origin !== window.location.origin;
  if (foreign) url.searchParams.set("cors", "1");
  const img = new Image();
  if (foreign) img.crossOrigin = "anonymous";
  img.decoding = "async";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("The image didn't load"));
    img.src = foreign ? url.href : src;
  });
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !canvas.width || !canvas.height) throw new Error("Nothing to read");
  ctx.drawImage(img, 0, 0);
  // Throws on a tainted canvas (an image from another origin that didn't allow reading).
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

async function readDifference(original: string, kit: string): Promise<DiffRead> {
  try {
    const [a, b] = await Promise.all([readPixels(original), readPixels(kit)]);
    if (!sameSize(a, b)) return { status: "blocked", reason: "size" };
    return {
      status: "ready",
      width: a.width,
      height: a.height,
      map: differenceMap(a.data, b.data),
    };
  } catch {
    return { status: "blocked", reason: "unreadable" };
  }
}

/** An element's text colour as sRGB bytes (the tokens are oklch; a canvas does the conversion). */
function inkOf(el: Element): [number, number, number] {
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [0, 0, 0];
  ctx.fillStyle = getComputedStyle(el).color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

// ---------------------------------------------------------------------------------------------
// The component.

const LABEL = "min-w-0 truncate text-meta font-medium text-fg-muted";
const BOX = "relative overflow-hidden rounded-item shadow-tile";
/** A box cut to the window: both images keep their scale and their top edge. */
const WINDOW = "max-h-(--window)";
/** A picture on its mat, filling the box: it takes the box's corners. */
const LAYER = "rounded-[inherit]";
/** The divider and its handle: the page's strongest neutral, edged so it shows on any capture. */
const EDGED = "bg-primary shadow-[0_0_0_1px_var(--primary-fg)]";

function Picture({
  image,
  style,
  onSize,
}: {
  image: CompareImage;
  style?: CSSProperties;
  /** The image's own pixel size, once it has loaded (for an image given without one). */
  onSize?: (src: string, size: Size) => void;
}) {
  return (
    <img
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      decoding="async"
      draggable={false}
      onLoad={(e) => {
        const { naturalWidth: width, naturalHeight: height } = e.currentTarget;
        if (width && height) onSize?.(image.src, { width, height });
      }}
      {...SPECIMEN}
      className="block h-auto w-full max-w-none"
      style={style}
    />
  );
}

/** One image whole, on its mat, under its label: a side of "Side by side", or the original alone. */
function Whole({
  label,
  image,
  tone,
  clip,
  className,
  onSize,
}: {
  label: string;
  image: CompareImage;
  tone: string | null | undefined;
  /** Cut to the window, top-aligned. */
  clip: boolean;
  className?: string;
  onSize?: (src: string, size: Size) => void;
}) {
  return (
    <figure className={cn("flex min-w-0 flex-col gap-3", className)}>
      <figcaption className={LABEL} title={label}>
        {label}
      </figcaption>
      <div className={cn(BOX, clip && WINDOW)}>
        <div className={cn(LAYER, MAT)} style={matStyle(tone)}>
          <Picture key={image.src} image={image} onSize={onSize} />
        </div>
      </div>
    </figure>
  );
}

export function CompareSlider({
  original,
  kit,
  notReached,
  productName = "Original",
  captureScale = CAPTURE_SCALE,
  defaultMode = "slide",
  children,
  className,
}: CompareSliderProps) {
  const [wanted, setWanted] = useState<CompareMode>(defaultMode);
  // A fallback explains itself only once the reader has asked for a mode.
  const [asked, setAsked] = useState(false);
  const [position, setPosition] = useState(50);
  const [fullHeight, setFullHeight] = useState(false);
  const [room, setRoom] = useState<number | null>(null);
  const [natural, setNatural] = useState<Record<string, Size>>({});
  const [read, setRead] = useState<{ pair: string; result: DiffRead } | null>(null);
  const theme = useDocumentTheme();

  const rootRef = useRef<HTMLElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; offset: number; x: number; y: number; on: boolean } | null>(
    null,
  );

  const sizeOf = (image: CompareImage | null): Size | null =>
    !image
      ? null
      : image.width && image.height
        ? { width: image.width, height: image.height }
        : (natural[image.src] ?? null);
  const size = sizeOf(original);
  const kitSize = sizeOf(kit);
  // Both at the same scale: the kit keeps its own pixel size beside the original's.
  const ratio = size && kitSize ? kitSize.width / size.width : 1;
  const shown = size ? shownWidth(size, captureScale) : null;
  const kitShown = shown === null ? null : Math.round((shown - MAT_PX) * ratio) + MAT_PX;
  const tone = original.tone;
  const kitTone = kit?.tone ?? tone;

  const pair = `${original.src}\n${kit?.src ?? ""}`;
  const result = read?.pair === pair ? read.result : null;
  const diffBlock: DiffBlock | null =
    size && kitSize && !sameSize(size, kitSize)
      ? "size"
      : result?.status === "blocked"
        ? result.reason
        : null;
  const width = paneWidth(room, shown);
  const mode = resolveMode(wanted, { diffBlock, width });
  // The taller of the two, at the size it's shown: past the window, both are cut to it.
  const onScreen = paneWidth(room, shown, kit && mode === "side" ? kitShown : null);
  const windowed = isWindowed(
    size && onScreen
      ? shownHeight(Math.max(size.height, kitSize?.height ?? 0), size, onScreen)
      : null,
  );
  const clip = windowed && !fullHeight;
  const difference = mode === "difference" && result?.status === "ready" ? result : null;
  const note = asked ? fallbackNote(wanted, mode, diffBlock) : null;
  const aria = sliderAria(position);

  // The room the box has: the stage's inner width.
  useEffect(() => {
    const el = roomRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setRoom(Math.round(entry.contentRect.width));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Read the two images the first time Difference is asked for, per pair.
  useEffect(() => {
    if (wanted !== "difference" || !kit || diffBlock || result) return;
    let live = true;
    readDifference(original.src, kit.src).then((next) => {
      if (live) setRead({ pair, result: next });
    });
    return () => {
      live = false;
    };
  }, [wanted, kit, original.src, pair, diffBlock, result]);

  // Paint the difference in the canvas's own text colour (the accent). `theme` is a dependency
  // because it changes that colour.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !difference) return;
    canvas.width = difference.width;
    canvas.height = difference.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const [r, g, b] = inkOf(canvas);
    const image = ctx.createImageData(difference.width, difference.height);
    for (let p = 0, i = 0; p < difference.map.length; p++, i += 4) {
      image.data[i] = r;
      image.data[i + 1] = g;
      image.data[i + 2] = b;
      image.data[i + 3] = difference.map[p] ?? 0;
    }
    ctx.putImageData(image, 0, 0);
  }, [difference, theme]);

  const positionAt = (clientX: number, offset: number) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect?.width) return position;
    return clampPosition(((clientX - offset - rect.left) / rect.width) * 100);
  };

  // A mouse moves the divider from anywhere on the box. A finger moves it from the handle, or
  // from anywhere once it's clearly going sideways, so scrolling the page over the box is left
  // alone.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const onHandle = (e.target as Element).closest("[data-compare-handle]") !== null;
    const start = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (onHandle) {
      const line = rect.left + (rect.width * position) / 100;
      drag.current = { ...start, offset: e.clientX - line, on: true };
    } else if (e.pointerType === "mouse") {
      drag.current = { ...start, offset: 0, on: true };
      setPosition(positionAt(e.clientX, 0));
    } else {
      drag.current = { ...start, offset: 0, on: false };
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    handleRef.current?.focus({ preventScroll: true });
    e.preventDefault();
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.on) {
      const dx = Math.abs(e.clientX - d.x);
      if (dx < 8 || dx <= Math.abs(e.clientY - d.y)) return;
      d.on = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setPosition(positionAt(e.clientX, d.offset));
  };
  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };

  const onSliderKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const next = positionForKey(position, e.key, e.shiftKey);
    if (next === null) return;
    e.preventDefault();
    setPosition(next);
  };

  const onSize = (src: string, next: Size) =>
    setNatural((prev) =>
      prev[src] && sameSize(prev[src], next) ? prev : { ...prev, [src]: next },
    );

  // The mode switch: a radio group with one tab stop; arrows move between the modes on offer.
  const blocked = (m: CompareMode) => resolveMode(m, { diffBlock, width }) !== m;
  const pick = (m: CompareMode) => {
    setWanted(m);
    setAsked(true);
  };
  const onModeKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const dir =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? 1
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? -1
          : 0;
    if (!dir) return;
    e.preventDefault();
    const open = COMPARE_MODES.filter((m) => m.value === mode || !blocked(m.value));
    const at = open.findIndex((m) => m.value === mode);
    const next = open[(at + dir + open.length) % open.length];
    if (!next) return;
    pick(next.value);
    e.currentTarget.querySelector<HTMLElement>(`[data-mode="${next.value}"]`)?.focus();
  };

  const vars = {
    "--w": shown ? `${shown}px` : "100%",
    "--kit-w": kitShown ? `${kitShown}px` : "100%",
    // Stacked, both still share one scale: the wider of the two fills the column.
    "--w-stacked": `${(100 / Math.max(1, ratio)).toFixed(3)}%`,
    "--kit-w-stacked": `${(100 * Math.min(1, ratio)).toFixed(3)}%`,
    "--pos": `${position}%`,
    "--window": `${WINDOW_H}px`,
  } as CSSProperties;

  const toggleHeight = () => {
    setFullHeight((full) => !full);
    // Folding a tall part away under the reader: bring what's left back into view.
    if (fullHeight)
      requestAnimationFrame(() => rootRef.current?.scrollIntoView({ block: "nearest" }));
  };

  return (
    <figure
      ref={rootRef}
      className={cn("flex min-w-0 max-w-5xl flex-col gap-4", className)}
      aria-label={`${productName} and its kit`}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
        {children}
        {kit ? (
          <div className="flex w-fit shrink-0 flex-col gap-2">
            <div
              role="radiogroup"
              aria-label="Comparison view"
              className={segmented}
              onKeyDown={onModeKey}
            >
              {COMPARE_MODES.map((m) => {
                const on = m.value === mode;
                const off = !on && blocked(m.value);
                return (
                  // biome-ignore lint/a11y/useSemanticElements: a styled button is the standard pill radio; native radios can't be styled this way.
                  <button
                    key={m.value}
                    type="button"
                    role="radio"
                    data-mode={m.value}
                    aria-checked={on}
                    aria-disabled={off || undefined}
                    tabIndex={on ? 0 : -1}
                    onClick={() => pick(m.value)}
                    className={cn(segment(on), off && "opacity-45")}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
            {/* Under the switch it explains, and no wider, wherever the row puts it. */}
            <p role="status" className="w-0 min-w-full px-1 text-meta text-fg-muted empty:hidden">
              {note}
            </p>
          </div>
        ) : (
          <p className="max-w-md self-center text-ui text-fg-muted">
            <span className="font-medium text-fg">Not reached.</span>{" "}
            {notReached || "The check couldn't get the kit to this state."}
          </p>
        )}
      </div>
      <div className="flex min-h-80 items-center justify-center rounded-card bg-stage p-6 shadow-tile sm:p-8">
        <div ref={roomRef} className="@container flex w-full min-w-0 justify-center" style={vars}>
          {!kit ? (
            <Whole
              label={productName}
              image={original}
              tone={tone}
              clip={clip}
              onSize={onSize}
              className="w-full max-w-(--w)"
            />
          ) : mode === "side" ? (
            <div className="flex w-full min-w-0 flex-col items-center gap-8 @2xl:flex-row @2xl:items-start @2xl:justify-center">
              <Whole
                label={productName}
                image={original}
                tone={tone}
                clip={clip}
                onSize={onSize}
                className="w-[min(var(--w),var(--w-stacked))] @2xl:w-auto @2xl:flex-[0_1_var(--w)]"
              />
              <Whole
                label="Kit"
                image={kit}
                tone={kitTone}
                clip={clip}
                onSize={onSize}
                className="w-[min(var(--kit-w),var(--kit-w-stacked))] @2xl:w-auto @2xl:flex-[0_1_var(--kit-w)]"
              />
            </div>
          ) : (
            <div className="flex w-full max-w-(--w) min-w-0 flex-col gap-3">
              <div
                className={cn(
                  "flex items-baseline justify-between gap-4",
                  difference && "invisible",
                )}
              >
                <span className={LABEL} title={productName}>
                  {productName}
                </span>
                <span className={cn(LABEL, "shrink-0")}>Kit</span>
              </div>
              {/* Dragging on the box is a pointer shortcut; the handle inside it is the control. */}
              <div
                ref={boxRef}
                className={cn(
                  "relative select-none",
                  !difference && "cursor-ew-resize touch-pan-y",
                )}
                onPointerDown={difference ? undefined : onPointerDown}
                onPointerMove={difference ? undefined : onPointerMove}
                onPointerUp={onPointerEnd}
                onPointerCancel={onPointerEnd}
              >
                <div className={cn(BOX, clip && WINDOW)}>
                  <div className={cn(LAYER, MAT)} style={matStyle(tone)}>
                    <Picture key={original.src} image={original} onSize={onSize} />
                  </div>
                  {/* Covered in Difference, so not painted or read out; kept mounted, already decoded. */}
                  <div
                    className={cn(
                      "absolute inset-0 overflow-hidden",
                      LAYER,
                      MAT,
                      difference && "invisible",
                    )}
                    style={{ ...matStyle(kitTone), clipPath: "inset(0 0 0 var(--pos))" }}
                  >
                    <Picture
                      key={kit.src}
                      image={kit}
                      onSize={onSize}
                      style={{ width: `${(ratio * 100).toFixed(3)}%` }}
                    />
                  </div>
                  {!difference && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-y-0 left-(--pos) w-0.5 -translate-x-1/2",
                        EDGED,
                      )}
                    />
                  )}
                  {difference && (
                    <div className={cn("absolute inset-0", LAYER, MAT)}>
                      <div className="relative">
                        <img
                          src={original.src}
                          alt=""
                          aria-hidden="true"
                          width={original.width}
                          height={original.height}
                          draggable={false}
                          className="block h-auto w-full opacity-20 grayscale"
                        />
                        <canvas
                          ref={canvasRef}
                          role="img"
                          aria-label={`Where the kit's pixels differ from ${productName}'s`}
                          className="absolute inset-0 block size-full text-accent-ink"
                        />
                      </div>
                    </div>
                  )}
                </div>
                {!difference && (
                  <div
                    data-compare-handle=""
                    className="absolute inset-y-0 left-(--pos) flex w-11 -translate-x-1/2 touch-pan-y flex-col items-center"
                  >
                    {/* The ARIA slider pattern: a range input can't step 2% and 10%. */}
                    <div
                      ref={handleRef}
                      role="slider"
                      tabIndex={0}
                      aria-label={`${productName} against its kit`}
                      aria-orientation="horizontal"
                      aria-valuemin={aria["aria-valuemin"]}
                      aria-valuemax={aria["aria-valuemax"]}
                      aria-valuenow={aria["aria-valuenow"]}
                      aria-valuetext={aria["aria-valuetext"]}
                      onKeyDown={onSliderKey}
                      className={cn(
                        "sticky top-[calc(var(--header-h)+1rem)] bottom-4 my-auto grid size-10 shrink-0 touch-none place-items-center rounded-full text-primary-fg",
                        EDGED,
                      )}
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.75}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <path d="m9 7-5 5 5 5m6-10 5 5-5 5" />
                      </svg>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      {windowed && (
        <button
          type="button"
          aria-expanded={fullHeight}
          onClick={toggleHeight}
          className={button("ghost", "sm", "self-start text-fg")}
        >
          <Icon name="chevronDown" size={14} className={fullHeight ? "rotate-180" : ""} />
          {fullHeight ? "Show less" : "Show full height"}
        </button>
      )}
    </figure>
  );
}

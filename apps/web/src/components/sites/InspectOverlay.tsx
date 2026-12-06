// Inspect mode: a part's measured values drawn on its capture. Every measured element is a hit
// area on the image; selecting one outlines its box, tints its padding and gaps with their
// dimensions, and lists its values (spacing, type, colour, shape, motion) with the design token
// each reads and a link to the source line that sets it. At rest the capture is clean except for
// faint dots on the innermost elements. Wide: the values sit beside the capture; narrow: they open
// as a sheet below it. Without element boxes (an older capture, a phone capture) it is the grouped
// value list alone. The data shaping and the redline geometry are in inspect.ts.
import { chip, cn, Icon, iconButton } from "@cc/ui";
import {
  type CSSProperties,
  Fragment,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { StateImage } from "../../lib/teardown.ts";
import {
  CAPTURE_SCALE,
  MAT,
  MAT_PX,
  MAX_REAL_SCALE,
  matStyle,
  PHONE_CAPTURE_SCALE,
} from "./Crop.tsx";
import {
  breakable,
  hitLabel,
  type InspectElement,
  type InspectMeasured,
  type InspectSource,
  inspectModel,
  labelSize,
  placeLabels,
  type Redline,
  redlineFor,
  sourceLabel,
  sourceUrl,
  stepTo,
  tagSpot,
  toPixels,
} from "./inspect.ts";
import { useRovingRow } from "./useRovingRow.ts";

export interface InspectOverlayProps {
  /**
   * The part's default-state capture, light or dark (`inspectCapture` picks it): element boxes
   * are measured on that image. Null, or a variant with no boxes, shows the value list alone.
   */
  image: StateImage | null;
  alt: string;
  /** `part.deep.measured` as the contract has it (`@cc/core/sites`). */
  measured: InspectMeasured;
  /** The product's repository at the captured commit; null leaves every value unlinked. */
  source: InspectSource | null;
  className?: string;
}

/** Stage padding (both sides), the gap to the values and the values column, in px. */
const SIDE_CHROME = 64 + 32 + 320;

/**
 * The values sit beside the capture once the container is wide enough for both, decided in CSS
 * (a container query) so the layout is right before any script runs. Tailwind needs the class
 * names whole, hence one set per breakpoint.
 */
const BESIDE = {
  "3xl": {
    min: 768,
    row: "@3xl:flex-row @3xl:items-start @3xl:gap-8",
    stage: "@3xl:flex-1",
    slot: "@3xl:sticky @3xl:top-[calc(var(--header-h)+1rem)] @3xl:bottom-auto @3xl:w-80 @3xl:shrink-0",
    sheet:
      "@3xl:max-h-[calc(100svh-var(--header-h)-2rem)] @3xl:rounded-none @3xl:bg-transparent @3xl:shadow-none",
    head: "@3xl:px-1 @3xl:pt-0",
    body: "@3xl:px-1 @3xl:pb-1",
    hit: "@3xl:scroll-mb-6",
  },
  "4xl": {
    min: 896,
    row: "@4xl:flex-row @4xl:items-start @4xl:gap-8",
    stage: "@4xl:flex-1",
    slot: "@4xl:sticky @4xl:top-[calc(var(--header-h)+1rem)] @4xl:bottom-auto @4xl:w-80 @4xl:shrink-0",
    sheet:
      "@4xl:max-h-[calc(100svh-var(--header-h)-2rem)] @4xl:rounded-none @4xl:bg-transparent @4xl:shadow-none",
    head: "@4xl:px-1 @4xl:pt-0",
    body: "@4xl:px-1 @4xl:pb-1",
    hit: "@4xl:scroll-mb-6",
  },
  "5xl": {
    min: 1024,
    row: "@5xl:flex-row @5xl:items-start @5xl:gap-8",
    stage: "@5xl:flex-1",
    slot: "@5xl:sticky @5xl:top-[calc(var(--header-h)+1rem)] @5xl:bottom-auto @5xl:w-80 @5xl:shrink-0",
    sheet:
      "@5xl:max-h-[calc(100svh-var(--header-h)-2rem)] @5xl:rounded-none @5xl:bg-transparent @5xl:shadow-none",
    head: "@5xl:px-1 @5xl:pt-0",
    body: "@5xl:px-1 @5xl:pb-1",
    hit: "@5xl:scroll-mb-6",
  },
} as const;
const STACKED = { row: "", stage: "", slot: "", sheet: "", head: "", body: "", hit: "" };

/** The narrowest breakpoint at which capture and values fit side by side; none for a wide part. */
export function besideAt(drawnWidth: number): keyof typeof BESIDE | null {
  const need = drawnWidth + SIDE_CHROME;
  return (
    (Object.keys(BESIDE) as (keyof typeof BESIDE)[]).find((k) => need <= BESIDE[k].min) ?? null
  );
}

/** The capture's width on the stage: real size, small parts up to 1.25×, as StateStage shows it. */
function drawnWidth(image: StateImage): number {
  const real = image.width / (image.variant === "phone" ? PHONE_CAPTURE_SCALE : CAPTURE_SCALE);
  const tall = image.height > image.width * 1.3;
  return Math.round(real * (tall ? 1 : MAX_REAL_SCALE)) + MAT_PX;
}

const pct = (n: number) => `${n * 100}%`;

// ---------------------------------------------------------------------------------------------
// Values

function SourceLink({ url, line }: { url: string; line: { path: string; line: number } }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer noopener"
      title={`${line.path}:${line.line}`}
      className="inline-block min-h-6 font-mono text-meta text-fg-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-fg hover:decoration-fg"
    >
      {breakable(sourceLabel(line)).map((piece, i) => (
        <Fragment key={i}>
          {i > 0 && <wbr />}
          {piece}
        </Fragment>
      ))}
    </a>
  );
}

/** A colour chip; a checker shows through a translucent colour. */
function Swatch({ colour }: { colour: string }) {
  return (
    <span
      aria-hidden="true"
      className="mt-1 size-3 shrink-0 rounded-[3px] shadow-[inset_0_0_0_1px_var(--line-strong)]"
      style={{
        backgroundImage: `linear-gradient(${colour}, ${colour}), repeating-conic-gradient(var(--surface-3) 0 25%, var(--surface) 0 50%)`,
        backgroundSize: "auto, 6px 6px",
      }}
    />
  );
}

function Values({ element, source }: { element: InspectElement; source: InspectSource | null }) {
  return (
    <div className="flex flex-col gap-5">
      {element.groups.map(({ group, rows }) => (
        <section key={group} aria-label={group}>
          <h4 className="text-meta font-semibold text-fg">{group}</h4>
          <dl className="mt-2 grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2">
            {rows.map((row) => {
              const url = sourceUrl(source, row.source);
              return (
                <div key={row.property} className="contents">
                  <dt className="text-caption text-fg-muted">{row.label}</dt>
                  <dd className="min-w-0">
                    <span className="flex items-start gap-2 font-mono text-meta text-fg">
                      {row.swatch && <Swatch colour={row.swatch} />}
                      <span className="min-w-0 [overflow-wrap:anywhere]">
                        {row.lines.map((line) => (
                          <span key={line} className="block">
                            {line}
                          </span>
                        ))}
                      </span>
                    </span>
                    {row.token && (
                      <span className="block font-mono text-meta text-fg-muted [overflow-wrap:anywhere]">
                        {row.token}
                      </span>
                    )}
                    {url && row.source && <SourceLink url={url} line={row.source} />}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Redlines on the capture

/** Halo, then ink: a line that holds on any pixel under it. */
const ring = (c: Redline, width: number) =>
  `0 0 0 ${width}px ${c.ink}, 0 0 0 ${width + 1}px ${c.halo}`;

function Marks({
  elements,
  selected,
  preview,
  size,
  colours: c,
}: {
  elements: readonly InspectElement[];
  selected: InspectElement | null;
  preview: InspectElement | null;
  size: { w: number; h: number };
  colours: Redline;
}) {
  const measured = size.w > 0 && size.h > 0;
  const chip: CSSProperties = {
    background: c.ink,
    color: c.on,
    boxShadow: `0 0 0 1px ${c.halo}`,
  };
  const box = selected?.rect ? toPixels(selected.rect, size.w, size.h) : null;
  const labels = selected && box && measured ? placeLabels(box, selected.bands, size) : [];
  const previewBox = preview?.rect ? toPixels(preview.rect, size.w, size.h) : null;
  const tag = preview ? labelSize(preview.name) : null;
  const tagAt = previewBox && tag && measured ? tagSpot(previewBox, tag, size) : null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-50">
      {/* At rest: a dot on each innermost element says the capture can be inspected. */}
      {elements.map(
        (el) =>
          el.leaf &&
          el.rect && (
            <span
              key={el.name}
              className={cn(
                "absolute size-1.5 -translate-1/2 rounded-full transition-opacity duration-150",
                selected ? "opacity-0" : "opacity-75",
              )}
              style={{
                left: `clamp(5px, ${pct(el.rect.x)}, calc(100% - 5px))`,
                top: `clamp(5px, ${pct(el.rect.y)}, calc(100% - 5px))`,
                background: c.ink,
                boxShadow: `0 0 0 1.5px ${c.halo}`,
              }}
            />
          ),
      )}

      {preview?.rect && (
        <span
          className="absolute"
          style={{
            left: pct(preview.rect.x),
            top: pct(preview.rect.y),
            width: pct(preview.rect.w),
            height: pct(preview.rect.h),
            borderRadius: previewBox ? preview.radius * previewBox.w : 0,
            background: `color-mix(in srgb, ${c.ink} 10%, transparent)`,
            boxShadow: ring(c, 1),
          }}
        />
      )}

      {selected?.rect && (
        <span
          className="absolute"
          style={{
            left: pct(selected.rect.x),
            top: pct(selected.rect.y),
            width: pct(selected.rect.w),
            height: pct(selected.rect.h),
            borderRadius: box ? selected.radius * box.w : 0,
            boxShadow: ring(c, 2),
          }}
        >
          {selected.bands.map((band) => (
            <span
              key={`${band.kind}-${band.side}-${band.x}-${band.y}`}
              className="absolute"
              style={{
                left: pct(band.x),
                top: pct(band.y),
                width: pct(band.w),
                height: pct(band.h),
                // Padding is a flat tint; a gap is hatched, so the two read apart without a
                // second colour.
                background:
                  band.kind === "padding"
                    ? `color-mix(in srgb, ${c.ink} 30%, transparent)`
                    : `repeating-linear-gradient(135deg, ${c.ink} 0 1px, transparent 1px 4px), color-mix(in srgb, ${c.ink} 14%, transparent)`,
              }}
            />
          ))}
        </span>
      )}

      {labels.map((l) => (
        <span
          key={`${l.text}-${l.x}-${l.y}`}
          className="absolute rounded-mini text-center font-mono text-meta leading-5 font-medium"
          style={{ left: l.x, top: l.y, width: l.w, height: l.h, ...chip }}
        >
          {l.text}
        </span>
      ))}

      {preview && tag && tagAt && (
        <span
          className="absolute rounded-mini text-center font-mono text-meta leading-5 font-medium whitespace-nowrap"
          style={{ left: tagAt.x, top: tagAt.y, width: tag.w, height: tag.h, ...chip }}
        >
          {preview.name}
        </span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// The value list alone (no element boxes)

function InspectList({
  elements,
  source,
  className,
}: {
  elements: readonly InspectElement[];
  source: InspectSource | null;
  className?: string;
}) {
  const names = elements.map((e) => e.name);
  const [picked, setPicked] = useState(names[0] ?? "");
  const current = elements.find((e) => e.name === picked) ?? elements[0];
  const { ref, onKeyDown } = useRovingRow<HTMLDivElement>(names, current?.name ?? "", setPicked);
  if (!current) return null;
  return (
    <div className={cn("min-w-0", className)}>
      <div
        ref={ref}
        role="toolbar"
        aria-label="Measured elements"
        onKeyDown={onKeyDown}
        className="flex flex-wrap gap-2"
      >
        {elements.map((el) => {
          const on = el.name === current.name;
          return (
            <button
              key={el.name}
              type="button"
              data-key={el.name}
              aria-pressed={on}
              aria-label={hitLabel(el)}
              tabIndex={on ? 0 : -1}
              onClick={() => setPicked(el.name)}
              className={chip(on)}
            >
              {el.name}
            </button>
          );
        })}
      </div>
      <div className="mt-6 max-w-md" aria-live="polite">
        {current.size && <p className="mb-5 font-mono text-meta text-fg-muted">{current.size}</p>}
        <Values element={current} source={source} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function InspectOverlay({ image, alt, measured, source, className }: InspectOverlayProps) {
  const model = useMemo(
    () => inspectModel(measured, image?.variant ?? "light", image ? image.width / image.height : 0),
    [measured, image],
  );
  if (!image || !model.geometry) {
    return <InspectList elements={model.elements} source={source} className={className} />;
  }
  return (
    <InspectCapture
      image={image}
      alt={alt}
      elements={model.elements}
      source={source}
      className={className}
    />
  );
}

function InspectCapture({
  image,
  alt,
  elements,
  source,
  className,
}: {
  image: StateImage;
  alt: string;
  elements: readonly InspectElement[];
  source: InspectSource | null;
  className?: string;
}) {
  const [selectedName, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const frame = useRef<HTMLDivElement>(null);
  const hits = useRef(new Map<string, HTMLButtonElement>());
  const panel = useRef<HTMLElement>(null);
  /** A focus we cause ourselves must not count as the user picking that element. */
  const quiet = useRef(false);
  const enterPanel = useRef(false);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setSize({ w: entry?.contentRect.width ?? 0, h: entry?.contentRect.height ?? 0 }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const selected = elements.find((e) => e.name === selectedName) ?? null;
  const onCapture = elements.filter((e) => e.rect);
  const hitNames = onCapture.map((e) => e.name);
  const previewName = hovered ?? focused;
  const preview =
    previewName && previewName !== selected?.name
      ? (elements.find((e) => e.name === previewName) ?? null)
      : null;

  // Enter on an element moves into its values; the panel exists only after this render.
  useEffect(() => {
    if (enterPanel.current && selected) panel.current?.focus();
    enterPanel.current = false;
  });

  const focusHit = (name: string | null, silently: boolean) => {
    const el = name ? hits.current.get(name) : null;
    if (!el) return;
    quiet.current = silently;
    el.focus();
    quiet.current = false;
  };

  /** Clear the selection; focus goes back to the element on the capture, never nowhere. */
  const clear = () => {
    const was = selected?.name ?? null;
    setSelected(null);
    if (panel.current?.contains(document.activeElement)) focusHit(was, true);
  };

  const pick = (name: string, event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail === 0) {
      // Enter or Space: focus has usually selected the element already; go to its values.
      if (selected?.name === name) panel.current?.focus();
      else {
        enterPanel.current = true;
        setSelected(name);
      }
      return;
    }
    // An element its children cover is never on top. Each click at the same spot steps out one
    // level, innermost first, then clears: every element under the pointer can be reached.
    const { clientX: x, clientY: y } = event;
    const under = onCapture
      .filter((e) => {
        const r = hits.current.get(e.name)?.getBoundingClientRect();
        return r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      })
      .sort((a, b) => b.depth - a.depth);
    const level = selected ? under.findIndex((e) => e.name === selected.name) : -1;
    const next = level === -1 ? name : (under[level + 1]?.name ?? null);
    setSelected(next);
    setHovered(null);
    if (next) {
      // Narrow layouts open the values as a sheet at the bottom: keep the element above it.
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      event.currentTarget.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
    }
  };

  const onKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      if (selected) {
        event.preventDefault();
        setSelected(null);
      }
      return;
    }
    const at = focused ?? selected?.name ?? null;
    const next = stepTo(hitNames, at && hitNames.includes(at) ? at : null, event.key);
    if (!next) return;
    event.preventDefault();
    setSelected(next);
    focusHit(next, true);
  };

  const step = (key: "ArrowUp" | "ArrowDown") => {
    const next = stepTo(
      elements.map((e) => e.name),
      selected?.name ?? null,
      key,
    );
    if (next) setSelected(next);
  };

  const beside = besideAt(drawnWidth(image));
  const layout = beside ? BESIDE[beside] : STACKED;
  const colours = redlineFor(image.variant);
  const at = selected ? elements.indexOf(selected) + 1 : 0;

  return (
    <div className={cn("@container min-w-0", className)}>
      <div className={cn("flex flex-col gap-4", layout.row)}>
        <div
          className={cn(
            "flex min-h-80 min-w-0 items-center justify-center overflow-hidden rounded-card bg-stage p-6 shadow-tile sm:p-8",
            layout.stage,
          )}
        >
          <div
            className={`min-w-0 rounded-item shadow-tile ${MAT}`}
            style={{ width: `min(100%, ${drawnWidth(image)}px)`, ...matStyle(image.tone) }}
          >
            <div ref={frame} className="relative isolate">
              <img
                src={image.image}
                alt={alt}
                width={image.width}
                height={image.height}
                decoding="async"
                draggable={false}
                className="block h-auto w-full select-none"
              />
              {/* biome-ignore lint/a11y/useSemanticElements: a labelled group of buttons, not a form fieldset */}
              <div
                role="group"
                aria-label="Measured elements"
                className="absolute inset-0"
                onKeyDown={onKeys}
                onPointerLeave={() => setHovered(null)}
              >
                {onCapture.map((el) => {
                  if (!el.rect) return null;
                  const on = el.name === selected?.name;
                  return (
                    <button
                      key={el.name}
                      ref={(node) => {
                        if (node) hits.current.set(el.name, node);
                        else hits.current.delete(el.name);
                      }}
                      type="button"
                      aria-label={hitLabel(el)}
                      aria-pressed={on}
                      onClick={(event) => pick(el.name, event)}
                      onPointerEnter={(event) => {
                        if (event.pointerType === "mouse") setHovered(el.name);
                      }}
                      onFocus={(event) => {
                        if (!event.currentTarget.matches(":focus-visible")) return;
                        setFocused(el.name);
                        if (!quiet.current) setSelected(el.name);
                      }}
                      onBlur={() => setFocused((name) => (name === el.name ? null : name))}
                      className={cn(
                        "absolute -translate-1/2 cursor-pointer scroll-mt-[calc(var(--header-h)+1rem)] scroll-mb-[56svh] outline-none",
                        layout.hit,
                      )}
                      style={{
                        // Never smaller than 24px, centred on the element; innermost on top.
                        left: pct(el.rect.x + el.rect.w / 2),
                        top: pct(el.rect.y + el.rect.h / 2),
                        width: `max(${pct(el.rect.w)}, 24px)`,
                        height: `max(${pct(el.rect.h)}, 24px)`,
                        zIndex: el.depth + 1,
                      }}
                    />
                  );
                })}
                <Marks
                  elements={onCapture}
                  selected={selected}
                  preview={preview}
                  size={size}
                  colours={colours}
                />
              </div>
            </div>
          </div>
        </div>

        <div className={cn("min-w-0", selected && "sticky bottom-3 z-10", layout.slot)}>
          {selected ? (
            <section
              ref={panel}
              tabIndex={-1}
              aria-label={`${selected.name}, measured values`}
              onKeyDown={(event) => {
                if (event.key !== "Escape") return;
                event.preventDefault();
                clear();
              }}
              className={cn(
                "flex max-h-[52svh] flex-col rounded-card bg-surface shadow-lift",
                layout.sheet,
              )}
            >
              <header
                className={cn("flex items-start justify-between gap-3 px-4 pt-4 pb-4", layout.head)}
              >
                <div className="min-w-0 pt-1">
                  <h3 className="text-ui font-semibold text-fg [overflow-wrap:anywhere]">
                    {selected.name}
                  </h3>
                  {selected.size && (
                    <p className="mt-1 font-mono text-meta text-fg-muted">{selected.size}</p>
                  )}
                </div>
                <div className="tips-below flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => step("ArrowUp")}
                    aria-label={`Previous element (${at} of ${elements.length})`}
                    data-tip="Previous element"
                    className={iconButton("ghost", "sm")}
                  >
                    <Icon name="chevronRight" size={15} className="rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step("ArrowDown")}
                    aria-label={`Next element (${at} of ${elements.length})`}
                    data-tip="Next element"
                    className={iconButton("ghost", "sm")}
                  >
                    <Icon name="chevronRight" size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={clear}
                    aria-label="Clear selection"
                    data-tip="Clear, Esc"
                    className={iconButton("ghost", "sm", "tip-end")}
                  >
                    <Icon name="x" size={15} />
                  </button>
                </div>
              </header>
              <div className={cn("min-h-0 overflow-y-auto px-4 pb-4", layout.body)}>
                <Values element={selected} source={source} />
              </div>
            </section>
          ) : (
            <p className="text-caption text-fg-muted">
              {onCapture.length} measured elements. Pick one on the capture; click again for the one
              around it.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

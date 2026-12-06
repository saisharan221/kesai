// The real part, state by state. One stage shows the selected state at its real size (never past
// 1.25×, so it stays crisp); the strip under it scrubs through every captured state, and "On
// screen" swaps the stage for the whole screenshot zoomed to the part. Dark and Phone pick the
// capture variant. v1 parts (no teardown) get "On screen" plus their one crop.
import { cn, Icon, toggle } from "@cc/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { PartView, ScreenView } from "../../lib/sites.server.ts";
import { pickVariant, type StateImage, type StateView, stateLabel } from "../../lib/teardown.ts";
import { CAPTURE_SCALE, MAX_REAL_SCALE } from "./Crop.tsx";
import { SpotlightViewer } from "./SpotlightViewer.tsx";
import { useDocumentTheme } from "./useDocumentTheme.ts";
import { useRovingRow } from "./useRovingRow.ts";

const SCREEN = "on-screen";
/** Thumbnails show the part at this share of its real size, cropped from its top-left corner:
 * close enough that a 1px border or a focus ring still reads, unlike the whole part shrunk. */
const THUMB_ZOOM = 0.75;

/** v1 crop as a one-state list, so both kinds of part scrub the same way. */
function statesOf(part: PartView): StateView[] {
  if (part.teardown?.states.length) return part.teardown.states;
  const c = part.crop;
  if (!c) return [];
  const variants: StateImage[] = [
    { variant: "light", image: c.light, width: c.width, height: c.height },
  ];
  if (c.dark) variants.push({ variant: "dark", image: c.dark, width: c.width, height: c.height });
  return [{ state: "default", variants, captured: variants.map((v) => v.variant) }];
}

function StageImage({ v, alt }: { v: StateImage; alt: string }) {
  const real = v.width / CAPTURE_SCALE;
  return (
    <img
      src={v.image}
      alt={alt}
      width={v.width}
      height={v.height}
      decoding="async"
      className="max-h-full w-auto min-w-0 rounded-[10px] object-contain shadow-tile"
      style={{ maxWidth: `min(100%, ${Math.round(real * MAX_REAL_SCALE)}px)` }}
    />
  );
}

export function StateStage({
  siteName,
  screen,
  screenParts,
  part,
  onSelectPart,
}: {
  siteName: string;
  screen: ScreenView;
  screenParts: readonly PartView[];
  part: PartView;
  onSelectPart: (key: string) => void;
}) {
  const list = useMemo(() => statesOf(part), [part]);
  const initial = list.find((s) => s.state === "open")?.state ?? list[0]?.state ?? SCREEN;
  const [current, setCurrent] = useState(initial);
  useEffect(() => setCurrent(initial), [initial]);

  const pageTheme = useDocumentTheme();
  const [darkPick, setDarkPick] = useState<boolean | null>(null);
  const [phone, setPhone] = useState(false);
  const dark = darkPick ?? pageTheme === "dark";

  const hasDark = list.some((s) => s.variants.some((v) => v.variant === "dark"));
  const hasPhone = list.some((s) => s.variants.some((v) => v.variant === "phone"));
  const keys = [SCREEN, ...list.map((s) => s.state)];
  const { ref, onKeyDown } = useRovingRow<HTMLDivElement>(keys, current, setCurrent);
  // Fade only the edges that hide more states, like the chip rails, so nothing ends mid-word.
  const [cut, setCut] = useState({ start: false, end: false });
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const start = el.scrollLeft > 1;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setCut((c) => (c.start === start && c.end === end ? c : { start, end }));
  }, [ref]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, measure]);
  const fade = (on: boolean) => (on ? "transparent" : "#000");
  const railMask = `linear-gradient(to right, ${fade(cut.start)}, #000 56px, #000 calc(100% - 56px), ${fade(cut.end)})`;

  const state = list.find((s) => s.state === current) ?? null;
  const shown = state ? pickVariant(state, { dark, phone }) : null;
  const want = (s: StateView) => pickVariant(s, { dark, phone });

  return (
    <figure className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <figcaption className="min-w-0 truncate text-meta text-fg-subtle">
          {current === SCREEN
            ? `${siteName}, ${screen.title.toLowerCase()}`
            : `${list.length} ${list.length === 1 ? "state" : "states"} captured`}
        </figcaption>
        <div className="flex shrink-0 items-center gap-2">
          {hasDark && current !== SCREEN && (
            <button
              type="button"
              className={toggle(dark, "sm")}
              aria-pressed={dark}
              onClick={() => setDarkPick(!dark)}
              data-tip={dark ? "Show the light capture" : "Show the dark capture"}
            >
              <Icon name="moon" size={13} />
              Dark
            </button>
          )}
          {hasPhone && current !== SCREEN && (
            <button
              type="button"
              className={toggle(phone, "sm", "tip-end")}
              aria-pressed={phone}
              onClick={() => setPhone(!phone)}
              data-tip={phone ? "Show the desktop capture" : "Show the 390px phone capture"}
            >
              <Icon name="phone" size={13} />
              Phone
            </button>
          )}
        </div>
      </div>

      {current === SCREEN ? (
        <SpotlightViewer
          siteName={siteName}
          screen={screen}
          parts={screenParts}
          selected={part}
          onSelect={onSelectPart}
        />
      ) : (
        <div
          className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-stage bg-stage p-6 shadow-tile sm:aspect-[16/10] sm:p-10"
          aria-live="polite"
        >
          {shown ? (
            <StageImage
              key={shown.image}
              v={shown}
              alt={`${siteName} ${part.label}, ${stateLabel(current).toLowerCase()} state${
                shown.variant === "phone" ? " on a phone" : shown.variant === "dark" ? ", dark" : ""
              }`}
            />
          ) : (
            <p className="text-meta text-fg-subtle">No capture for this state.</p>
          )}
        </div>
      )}

      <div
        ref={ref}
        role="toolbar"
        aria-label="States"
        onKeyDown={onKeyDown}
        onScroll={measure}
        className="mt-3 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]"
        style={{ maskImage: railMask }}
      >
        <button
          type="button"
          data-key={SCREEN}
          aria-pressed={current === SCREEN}
          tabIndex={current === SCREEN ? 0 : -1}
          onClick={() => setCurrent(SCREEN)}
          className="group flex w-36 shrink-0 flex-col gap-1.5 self-start rounded-item text-left -outline-offset-2"
          data-tip="Where it sits on the screen"
        >
          <span
            className={cn(
              "block h-24 w-full overflow-hidden rounded-item bg-stage transition-shadow duration-150",
              current === SCREEN
                ? "shadow-[inset_0_0_0_2px_var(--fg)]"
                : "shadow-tile group-hover:shadow-[0_0_0_1px_var(--line-strong)]",
            )}
          >
            <img
              src={dark && screen.imageDark ? screen.imageDark : screen.thumb || screen.imageLight}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover object-left-top"
            />
          </span>
          <span
            className={cn(
              "truncate px-0.5 text-meta",
              current === SCREEN ? "font-medium text-fg" : "text-fg-muted group-hover:text-fg",
            )}
          >
            On screen
          </span>
        </button>
        {list.map((s) => {
          const v = want(s);
          const on = s.state === current;
          return (
            <div key={s.state} className="flex w-36 shrink-0 flex-col gap-1.5">
              <button
                type="button"
                data-key={s.state}
                aria-pressed={on}
                aria-describedby={s.note ? `state-note-${s.state}` : undefined}
                tabIndex={on ? 0 : -1}
                onClick={() => setCurrent(s.state)}
                className="group flex flex-col gap-1.5 rounded-item text-left -outline-offset-2"
              >
                <span
                  className={cn(
                    "relative block h-24 w-full overflow-hidden rounded-item bg-stage transition-shadow duration-150",
                    on
                      ? "shadow-[inset_0_0_0_2px_var(--fg)]"
                      : "shadow-tile group-hover:shadow-[0_0_0_1px_var(--line-strong)]",
                  )}
                >
                  {v && (
                    <img
                      src={v.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="absolute top-2 left-2 max-w-none"
                      style={{ width: Math.round((v.width / CAPTURE_SCALE) * THUMB_ZOOM) }}
                    />
                  )}
                </span>
                <span
                  className={cn(
                    "truncate px-0.5 text-meta",
                    on ? "font-medium text-fg" : "text-fg-muted group-hover:text-fg",
                  )}
                >
                  {stateLabel(s.state)}
                </span>
              </button>
              {s.note && (
                <p
                  id={`state-note-${s.state}`}
                  className="line-clamp-2 px-0.5 text-meta text-fg-subtle"
                  title={s.note}
                >
                  {s.note}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </figure>
  );
}

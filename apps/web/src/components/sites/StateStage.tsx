// The real part, state by state. One stage shows the selected state at its real size (never past
// 1.25×, so it stays crisp); the strip under it scrubs through every captured state, and "On
// screen" swaps the stage for the whole screenshot zoomed to the part. Dark and Phone pick the
// capture variant. v1 parts (no teardown) get "On screen" plus their one crop.
import { cn, Icon, toggle } from "@cc/ui";
import { useEffect, useMemo, useState } from "react";
import type { PartView, ScreenView } from "../../lib/sites.server.ts";
import { pickVariant, type StateImage, type StateView, stateLabel } from "../../lib/teardown.ts";
import { CAPTURE_SCALE, MAX_REAL_SCALE } from "./Crop.tsx";
import { SpotlightViewer } from "./SpotlightViewer.tsx";
import { useDocumentTheme } from "./useDocumentTheme.ts";
import { useRovingRow } from "./useRovingRow.ts";

const SCREEN = "on-screen";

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
        className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pt-1 pb-2 [scrollbar-width:none]"
      >
        <button
          type="button"
          data-key={SCREEN}
          aria-pressed={current === SCREEN}
          tabIndex={current === SCREEN ? 0 : -1}
          onClick={() => setCurrent(SCREEN)}
          className="group flex w-20 shrink-0 flex-col gap-1.5 rounded-item text-left outline-offset-2"
          data-tip="Where it sits on the screen"
        >
          <span
            className={cn(
              "block h-16 w-full overflow-hidden rounded-item bg-stage transition-shadow duration-150",
              current === SCREEN
                ? "shadow-[0_0_0_2px_var(--fg)]"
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
            <button
              key={s.state}
              type="button"
              data-key={s.state}
              aria-pressed={on}
              tabIndex={on ? 0 : -1}
              onClick={() => setCurrent(s.state)}
              className="group flex w-20 shrink-0 flex-col gap-1.5 rounded-item text-left outline-offset-2"
            >
              <span
                className={cn(
                  "flex h-16 w-full items-center justify-center overflow-hidden rounded-item bg-stage p-2 transition-shadow duration-150",
                  on
                    ? "shadow-[0_0_0_2px_var(--fg)]"
                    : "shadow-tile group-hover:shadow-[0_0_0_1px_var(--line-strong)]",
                )}
              >
                {v && (
                  <img
                    src={v.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="max-h-full max-w-full rounded-[3px] object-contain"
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
          );
        })}
      </div>
      {state?.note && current !== SCREEN && (
        <p className="mt-1 max-w-prose text-meta text-fg-muted">{state.note}</p>
      )}
    </figure>
  );
}

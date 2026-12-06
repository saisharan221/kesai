// The real part, state by state: the largest thing on the page. One stage shows the selected
// state at real size (small parts up to 1.25× so they stay crisp, tall ones at exactly 1×) and
// grows to fit it, so a docked side panel reads as the tall panel it is. Plain tabs directly
// under it switch the state, and the selected state's caption is said once below them. "On
// screen" swaps the stage for the whole screenshot zoomed to the part. Dark and Phone pick the
// capture variant. v1 parts (no teardown) get "On screen" plus their one crop.
import { chip, Icon, toggle } from "@cc/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PartView, ScreenView } from "../../lib/sites.server.ts";
import {
  type PartRecording,
  pickVariant,
  type StateImage,
  type StateView,
  stateLabel,
} from "../../lib/teardown.ts";
import {
  CAPTURE_SCALE,
  MAT,
  MAT_PX,
  MAX_REAL_SCALE,
  matStyle,
  PHONE_CAPTURE_SCALE,
} from "./Crop.tsx";
import { SpotlightViewer } from "./SpotlightViewer.tsx";
import { useDocumentTheme } from "./useDocumentTheme.ts";
import { useRovingRow } from "./useRovingRow.ts";

export const SCREEN = "on-screen";
/** The keyboard recording, as a stage "state" beside the captured ones. */
export const KEYBOARD = "keyboard";

const KEY_GLYPH: Record<string, string> = {
  ArrowDown: "↓",
  ArrowUp: "↑",
  ArrowLeft: "←",
  ArrowRight: "→",
};

/** The keys the recording presses, in order, on one line. */
function keysLine(rec: PartRecording): string {
  return `Keys pressed: ${rec.steps.map((s) => KEY_GLYPH[s.key] ?? s.key).join(" ")}`;
}

/**
 * The recording, muted and looping in the same stage. It plays by itself only on a wide screen
 * without reduced motion; on a phone (or with reduced motion) it waits for its play control.
 * Controls always show: a 24s loop that moves by itself must be pausable (WCAG 2.2.2).
 */
function StageRecording({ rec, alt }: { rec: PartRecording; alt: string }) {
  const [auto, setAuto] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setAuto(wide && !calm);
  }, []);
  // React sets `muted` as a property, not the attribute autoplay looks for: start it ourselves.
  useEffect(() => {
    const v = video.current;
    if (!auto || !v) return;
    v.muted = true;
    v.play().catch(() => setAuto(false));
  }, [auto]);
  return (
    <video
      ref={video}
      key={rec.src}
      src={rec.src}
      aria-label={alt}
      muted
      loop
      playsInline
      autoPlay={auto}
      controls
      preload="metadata"
      className={`h-auto w-full max-w-3xl min-w-0 rounded-item shadow-tile ${MAT}`}
    />
  );
}

/** v1 crop as a one-state list, so both kinds of part switch the same way. */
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

/** The state the page opens on: "open" when captured (the part at work), else the first. */
export function initialState(part: PartView): string {
  const list = statesOf(part);
  return list.find((s) => s.state === "open")?.state ?? list[0]?.state ?? SCREEN;
}

function StageImage({ v, alt }: { v: StateImage; alt: string }) {
  const real = v.width / (v.variant === "phone" ? PHONE_CAPTURE_SCALE : CAPTURE_SCALE);
  // A tall part (a docked panel, a phone screen) already fills the stage at real size.
  const tall = v.height > v.width * 1.3;
  return (
    <img
      src={v.image}
      alt={alt}
      width={v.width}
      height={v.height}
      decoding="async"
      className={`h-auto min-w-0 rounded-item shadow-tile ${MAT}`}
      style={{
        width: `min(100%, ${Math.round(real * (tall ? 1 : MAX_REAL_SCALE)) + MAT_PX}px)`,
        ...matStyle(v.tone),
      }}
    />
  );
}

export function StateStage({
  siteName,
  screen,
  screenParts,
  part,
  onSelectPart,
  current,
  onCurrent: setCurrent,
}: {
  siteName: string;
  screen: ScreenView;
  screenParts: readonly PartView[];
  part: PartView;
  onSelectPart: (key: string) => void;
  /** The selected state, shared with "Check it" (the page owns it). */
  current: string;
  onCurrent: (state: string) => void;
}) {
  const list = useMemo(() => statesOf(part), [part]);

  const pageTheme = useDocumentTheme();
  const [darkPick, setDarkPick] = useState<boolean | null>(null);
  const [phone, setPhone] = useState(false);
  const dark = darkPick ?? pageTheme === "dark";

  const hasDark = list.some((s) => s.variants.some((v) => v.variant === "dark"));
  const hasPhone = list.some((s) => s.variants.some((v) => v.variant === "phone"));
  const recording = part.teardown?.deep?.recording ?? null;
  const keys = [SCREEN, ...list.map((s) => s.state), ...(recording ? [KEYBOARD] : [])];
  const { ref, onKeyDown } = useRovingRow<HTMLDivElement>(keys, current, setCurrent);

  const state = list.find((s) => s.state === current) ?? null;
  // The toggles say what's on the stage: Phone only where this state has a phone capture, and
  // Dark not on a phone capture (those are taken light only).
  const statePhone = Boolean(state?.variants.some((v) => v.variant === "phone"));
  const stateDark = Boolean(state?.variants.some((v) => v.variant === "dark"));
  const phoneOn = phone && statePhone;
  const darkOn = dark && stateDark && !phoneOn;
  const shown = state ? pickVariant(state, { dark: darkOn, phone: phoneOn }) : null;
  const caption =
    current === SCREEN
      ? `Where it sits on the ${screen.title.toLowerCase()} screen.`
      : current === KEYBOARD && recording
        ? keysLine(recording)
        : (state?.note ?? null);

  const tab = (key: string, label: string) => {
    const on = key === current;
    return (
      <button
        key={key}
        type="button"
        data-key={key}
        aria-pressed={on}
        tabIndex={on ? 0 : -1}
        onClick={() => setCurrent(key)}
        className={chip(on)}
      >
        {label}
      </button>
    );
  };

  return (
    <figure className="min-w-0 max-w-5xl">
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
          className="flex min-h-80 items-center justify-center overflow-hidden rounded-card bg-stage p-6 shadow-tile sm:p-8"
          aria-live="polite"
        >
          {current === KEYBOARD && recording ? (
            <StageRecording
              rec={recording}
              alt={`${siteName} ${part.label}, operated with the keyboard`}
            />
          ) : shown ? (
            <StageImage
              key={shown.image}
              v={shown}
              alt={`${siteName} ${part.label}, ${stateLabel(current).toLowerCase()} state${
                shown.variant === "phone" ? " on a phone" : shown.variant === "dark" ? ", dark" : ""
              }`}
            />
          ) : (
            <p className="text-ui text-fg-muted">No capture for this state.</p>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
        <div
          ref={ref}
          role="toolbar"
          aria-label="States"
          onKeyDown={onKeyDown}
          className="flex min-w-0 flex-wrap gap-2"
        >
          {list.map((s) => tab(s.state, stateLabel(s.state)))}
          {recording && tab(KEYBOARD, "Keyboard")}
          {tab(SCREEN, "On screen")}
        </div>
        {current !== SCREEN && current !== KEYBOARD && (hasDark || hasPhone) && (
          <div className="flex shrink-0 gap-2">
            {hasDark && (
              <button
                type="button"
                className={toggle(darkOn, "sm")}
                aria-pressed={darkOn}
                disabled={!stateDark || phoneOn}
                onClick={() => setDarkPick(!dark)}
                data-tip={
                  phoneOn
                    ? "Phone captures are light only"
                    : !stateDark
                      ? "No dark capture of this state"
                      : darkOn
                        ? "Show the light capture"
                        : "Show the dark capture"
                }
              >
                <Icon name="moon" size={13} />
                Dark
              </button>
            )}
            {hasPhone && (
              <button
                type="button"
                className={toggle(phoneOn, "sm", "tip-end")}
                aria-pressed={phoneOn}
                disabled={!statePhone}
                onClick={() => setPhone(!phone)}
                data-tip={
                  !statePhone
                    ? "No phone capture of this state"
                    : phoneOn
                      ? "Show the desktop capture"
                      : "Show the 390px phone capture"
                }
              >
                <Icon name="phone" size={13} />
                Phone
              </button>
            )}
          </div>
        )}
      </div>
      {caption && (
        <figcaption
          className="mt-3 max-w-prose truncate text-caption text-fg-muted"
          title={caption}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

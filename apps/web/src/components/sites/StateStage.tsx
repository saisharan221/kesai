// The real part, state by state: the largest thing on the page. The controls sit above the stage,
// so what they change is in view: state tabs on the left, one Light | Dark | Phone choice on the
// right. The stage shows the selected state at real size (small parts up to 1.25× so they stay
// crisp, tall ones at exactly 1×), and its caption is said once below it. "On screen" swaps the
// stage for the whole screenshot zoomed to the part. With the kit live, the same tabs drive the
// kit's running demo instead of the stills. "Keyboard" replays the recording key by key with what
// the screen reader said; "Inspect" draws the measured values over the default capture. v1 parts
// (no teardown) get "On screen" plus one crop.
import { chip, cn, segment, segmented } from "@cc/ui";
import { useId, useMemo, useState } from "react";
import type { PartView, ScreenView } from "../../lib/sites.server.ts";
import {
  type PartKit,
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
import { InspectOverlay } from "./InspectOverlay.tsx";
import { type InspectSource, inspectCapture } from "./inspect.ts";
import { KeyboardReplay } from "./KeyboardReplay.tsx";
import { SpotlightViewer } from "./SpotlightViewer.tsx";
import { useDocumentTheme } from "./useDocumentTheme.ts";
import { kitDemoUrl } from "./useKitDemo.ts";
import { useRovingRow } from "./useRovingRow.ts";

export const SCREEN = "on-screen";
/** The keyboard recording, as a stage "state" beside the captured ones. */
export const KEYBOARD = "keyboard";

type Look = "light" | "dark" | "phone";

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

/** One capture at real size on its mat. */
function StageImage({ v, alt }: { v: StateImage; alt: string }) {
  const real = v.width / (v.variant === "phone" ? PHONE_CAPTURE_SCALE : CAPTURE_SCALE);
  // A tall part (a docked panel, a phone screen) already fills the stage at real size.
  const tall = v.height > v.width * 1.3;
  return (
    <div
      className="relative min-w-0"
      style={{ width: `min(100%, ${Math.round(real * (tall ? 1 : MAX_REAL_SCALE)) + MAT_PX}px)` }}
    >
      <img
        src={v.image}
        alt={alt}
        width={v.width}
        height={v.height}
        decoding="async"
        className={`block h-auto w-full rounded-item shadow-tile ${MAT}`}
        style={matStyle(v.tone)}
      />
    </div>
  );
}

/** The kit's running demo in the stage, at the selected state and look. */
function KitLive({
  kit,
  state,
  look,
  label,
}: {
  kit: PartKit;
  state: string;
  look: Look;
  label: string;
}) {
  const src = kitDemoUrl(kit, { theme: look === "dark" ? "dark" : "light", state });
  const [loaded, setLoaded] = useState<string | null>(null);
  if (!src) return null;
  const phone = look === "phone";
  return (
    <div className="relative w-full" style={{ maxWidth: phone ? 390 : undefined }}>
      <iframe
        key={src}
        src={src}
        title={`The kit's ${label.toLowerCase()}, running`}
        sandbox="allow-scripts allow-same-origin allow-forms"
        onLoad={() => setLoaded(src)}
        className={cn(
          "block w-full rounded-item border-0 bg-surface shadow-tile transition-opacity duration-200",
          loaded === src ? "opacity-100" : "opacity-0",
        )}
        style={{ height: phone ? 720 : 640 }}
      />
      {loaded !== src && (
        <p className="absolute inset-0 flex items-center justify-center text-ui text-fg-muted">
          Starting the kit
        </p>
      )}
    </div>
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
  live,
  source,
}: {
  siteName: string;
  screen: ScreenView;
  screenParts: readonly PartView[];
  part: PartView;
  onSelectPart: (key: string) => void;
  /** The selected state, shared with "Check it" (the page owns it). */
  current: string;
  onCurrent: (state: string) => void;
  /** Show the kit running instead of the original's stills. */
  live?: PartKit | null;
  /** The product's repository at the captured commit, for Inspect's source links. */
  source?: InspectSource | null;
}) {
  const list = useMemo(() => statesOf(part), [part]);
  const stageId = useId();

  const pageTheme = useDocumentTheme();
  const [lookPick, setLookPick] = useState<Look | null>(null);
  const [inspecting, setInspecting] = useState(false);

  const hasDark = list.some((s) => s.variants.some((v) => v.variant === "dark"));
  const hasPhone = list.some((s) => s.variants.some((v) => v.variant === "phone"));
  const recording = part.teardown?.deep?.recording ?? null;
  // Live, the stage is the kit: only its states are tabs (no screenshot, no recording).
  const keys = live
    ? list.map((s) => s.state)
    : [...list.map((s) => s.state), ...(recording ? [KEYBOARD] : []), SCREEN];
  const shownKey = keys.includes(current) ? current : (keys[0] ?? current);
  const { ref, onKeyDown } = useRovingRow<HTMLDivElement>(keys, shownKey, setCurrent);

  const state = list.find((s) => s.state === shownKey) ?? null;
  // The look says what's on the stage: Phone only where this state has a phone capture, Dark
  // only where it has a dark one (phone captures are light only). Live, the kit can show any.
  const statePhone = live ? true : Boolean(state?.variants.some((v) => v.variant === "phone"));
  const stateDark = live ? true : Boolean(state?.variants.some((v) => v.variant === "dark"));
  const wanted: Look = lookPick ?? (pageTheme === "dark" ? "dark" : "light");
  const look: Look =
    wanted === "phone" && statePhone ? "phone" : wanted === "dark" && stateDark ? "dark" : "light";
  const shown = state
    ? pickVariant(state, { dark: look === "dark", phone: look === "phone" })
    : null;
  const caption = live
    ? null
    : shownKey === SCREEN
      ? `Where it sits on the ${screen.title.toLowerCase()} screen.`
      : shownKey === KEYBOARD
        ? null
        : (state?.note ?? null);
  const showLook = shownKey !== SCREEN && shownKey !== KEYBOARD && (live || hasDark || hasPhone);
  // Inspect draws the measured boxes, which were taken on the default state's light or dark
  // capture: turning it on goes there.
  const measured = part.teardown?.deep?.inspect ?? null;
  const canInspect = Boolean(!live && measured && list.some((s) => s.state === "default"));
  const inspectOn = canInspect && inspecting && shownKey === "default" && look !== "phone";
  const inspectImage =
    inspectOn && part.teardown ? inspectCapture(part.teardown.states, look === "dark") : null;
  const toggleInspect = () => {
    if (inspectOn) return setInspecting(false);
    setInspecting(true);
    if (shownKey !== "default") setCurrent("default");
    if (look === "phone") setLookPick(pageTheme === "dark" ? "dark" : "light");
  };

  const tab = (key: string, label: string) => {
    const on = key === shownKey;
    return (
      <button
        key={key}
        type="button"
        role="tab"
        data-key={key}
        aria-selected={on}
        aria-controls={stageId}
        tabIndex={on ? 0 : -1}
        onClick={() => setCurrent(key)}
        className={chip(on)}
      >
        {label}
      </button>
    );
  };
  const looks: { key: Look; label: string; on: boolean; tip: string }[] = [
    { key: "light", label: "Light", on: true, tip: "" },
    ...(live || hasDark
      ? [
          {
            key: "dark" as const,
            label: "Dark",
            on: stateDark,
            tip: "No dark capture of this state",
          },
        ]
      : []),
    ...(live || hasPhone
      ? [
          {
            key: "phone" as const,
            label: "Phone",
            on: statePhone,
            tip: "No phone capture of this state",
          },
        ]
      : []),
  ];

  return (
    <figure className="min-w-0 max-w-5xl">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-x-8">
        <div
          ref={ref}
          role="tablist"
          aria-label="States"
          onKeyDown={onKeyDown}
          className="-mx-(--frame-x) flex min-w-0 gap-2 overflow-x-auto px-(--frame-x) [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {list.map((s) => tab(s.state, stateLabel(s.state)))}
          {!live && recording && tab(KEYBOARD, "Keyboard")}
          {!live && tab(SCREEN, "On screen")}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3 self-start">
          {canInspect && shownKey !== SCREEN && shownKey !== KEYBOARD && (
            <button
              type="button"
              aria-pressed={inspectOn}
              onClick={toggleInspect}
              className={chip(inspectOn)}
            >
              Inspect
            </button>
          )}
          {showLook && looks.length > 1 && (
            <fieldset className={cn(segmented, "shrink-0")}>
              <legend className="sr-only">Look</legend>
              {looks.map((l) => (
                <label
                  key={l.key}
                  className={cn(
                    segment(look === l.key),
                    "cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg",
                    !l.on && "cursor-not-allowed opacity-40",
                  )}
                  data-tip={l.on ? undefined : l.tip}
                >
                  <input
                    type="radio"
                    name={`look-${stageId}`}
                    value={l.key}
                    checked={look === l.key}
                    disabled={!l.on}
                    onChange={() => setLookPick(l.key)}
                    className="sr-only"
                  />
                  {l.label}
                </label>
              ))}
            </fieldset>
          )}
        </div>
      </div>

      <div id={stageId} role="tabpanel" aria-label={stateLabel(shownKey)}>
        {!live && shownKey === SCREEN ? (
          <SpotlightViewer
            siteName={siteName}
            screen={screen}
            parts={screenParts}
            selected={part}
            onSelect={onSelectPart}
          />
        ) : !live && shownKey === KEYBOARD && recording ? (
          <KeyboardReplay
            label={`${siteName} ${part.label}`}
            recording={recording}
            screenReader={part.teardown?.a11y?.screenReader ?? null}
            autoPlay
          />
        ) : inspectOn && measured ? (
          <InspectOverlay
            image={inspectImage}
            alt={`${siteName} ${part.label}, default state${look === "dark" ? ", dark" : ""}`}
            measured={measured}
            source={source ?? null}
          />
        ) : (
          <div
            className="flex min-h-80 items-center justify-center overflow-hidden rounded-card bg-stage p-6 shadow-tile sm:p-8"
            aria-live="polite"
          >
            {live ? (
              <KitLive kit={live} state={shownKey} look={look} label={part.label} />
            ) : shown ? (
              <StageImage
                key={shown.image}
                v={shown}
                alt={`${siteName} ${part.label}, ${stateLabel(shownKey).toLowerCase()} state${
                  shown.variant === "phone"
                    ? " on a phone"
                    : shown.variant === "dark"
                      ? ", dark"
                      : ""
                }`}
              />
            ) : (
              <p className="text-ui text-fg-muted">No capture for this state.</p>
            )}
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-3 max-w-prose text-caption text-pretty text-fg-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

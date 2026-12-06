// A keyboard flow on a real part, one key at a time: the frame after each press beside the key,
// what it did and what a screen reader said. Silence is a row of its own ("Said nothing"), since
// a part that is silent where it should speak is the finding. With a kit transcript the two are
// set side by side. Stills when every step has one, else the webm with a scrubber split evenly
// between the steps, else the transcript alone. The stage is a fixed box, so frames of different
// sizes (an open panel, then the page once it closes) swap without moving anything.
import { button, cn, Icon, iconButton } from "@cc/ui";
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { CAPTURE_SCALE, PHONE_CAPTURE_SCALE } from "./Crop.tsx";
import {
  announcement,
  autoStarts,
  frameFit,
  type KeyTarget,
  keyAction,
  keyLabel,
  keyName,
  type ReplayAction,
  type ReplayRecording,
  type ReplayState,
  type ReplayStep,
  replayMedia,
  replayReducer,
  replaySteps,
  type ScreenReaderInput,
  SILENT,
  type Size,
  STEP_MS,
  stepAt,
  stepTime,
} from "./replay.ts";

export type { ReplayRecording, ScreenReaderInput } from "./replay.ts";
export { replayOf } from "./replay.ts";

export interface KeyboardReplayProps {
  /** What is being operated, e.g. "Twenty command menu": names the replay and its frames. */
  label: string;
  /** The recording with its keys resolved to URLs (`replayOf`). Without one: transcript only. */
  recording?: ReplayRecording | null;
  /** What a screen reader said on the original, per key (`part.a11y.screenReader`). */
  screenReader?: ScreenReaderInput | null;
  /** The same flow on the kit. When given, "Kit" is set beside "Original". */
  kitScreenReader?: ScreenReaderInput | null;
  /** Start playing once it is on screen. Never under reduced motion. */
  autoPlay?: boolean;
  /** How long each step stays up while playing, in milliseconds. */
  stepMs?: number;
  className?: string;
}

// ---------------------------------------------------------------------------------------------
// Marks: the same 24px stroke grid as @cc/ui's Icon, for the three it does not carry.

const PREVIOUS = "m15 6-6 6 6 6";
const PAUSE = "M7.5 5h2.5v14H7.5zM14 5h2.5v14H14z";
const MUTED = "M11 5 6 9H3v6h3l5 4V5Zm11 4-6 6m0-6 6 6";

function Mark({ d, size = 16, filled = false }: { d: string; size?: number; filled?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path d={d} />
    </svg>
  );
}

// ---------------------------------------------------------------------------------------------
// One step: the keycap, what the key did, and what was said (or that nothing was). In the player
// a row's button lies under its words (named "Step 2, ArrowDown", as short as a button should
// be), so the words stay plain list text and the whole row is still the press target.

/** Above the row's button, and transparent to the pointer so a press anywhere reaches it. */
const OVER = "pointer-events-none relative";

/** What a reader said after a key. Silence gets its own mark so it reads as a finding. */
function Said({
  who,
  spoken,
  first,
}: {
  who: string;
  spoken: readonly string[] | null;
  /** On the keycap's own line (a step with no note): centred on the keycap. */
  first: boolean;
}) {
  if (spoken === null) return <span />;
  const lines = spoken.map((s) => s.trim()).filter(Boolean);
  return (
    <span className={cn(OVER, "min-w-0 text-ui", first && "pt-[3px]")}>
      <span className="sr-only">{who}: </span>
      {lines.length ? (
        // Quoted output of another program: <samp>, one utterance to a line. Set in the reading
        // face: these are sentences to read, and monospace wraps them to a word a line on a phone.
        lines.map((line, i) => (
          <samp key={`${i}-${line}`} className="block font-sans break-words text-fg">
            {line}
          </samp>
        ))
      ) : (
        <span className="flex items-center gap-1.5 text-fg-subtle">
          <Mark d={MUTED} size={15} />
          {SILENT}
        </span>
      )}
    </span>
  );
}

function StepBody({
  step,
  on,
  voices,
  named,
}: {
  step: ReplayStep;
  on: boolean;
  /** The row's button already names the key: the keycap does not say it a second time. */
  named: boolean;
  /** "one": a single transcript. "two": original and kit. "none": no transcript at all. */
  voices: "none" | "one" | "two";
}) {
  const lines = (step.note ? 1 : 0) + (voices === "none" ? 0 : 1) || 1;
  return (
    <>
      <kbd
        style={{ gridRow: `span ${lines}` }}
        className={cn(
          OVER,
          "inline-flex h-7 min-w-9 items-center justify-center justify-self-start rounded-mini px-2 font-mono text-meta whitespace-nowrap transition-colors duration-150",
          on
            ? "bg-primary text-primary-fg"
            : "bg-surface-2 text-fg-muted peer-hover:bg-surface-3 peer-hover:text-fg",
        )}
      >
        <span aria-hidden="true">
          {keyLabel(step.key)
            .split(MODIFIER)
            .map((part, i) =>
              // Modifier glyphs come from a fallback font and sit small beside the letters.
              i % 2 ? (
                <span key={`${i}-${part}`} className="font-sans text-ui leading-none">
                  {part}
                </span>
              ) : (
                part
              ),
            )}
        </span>
        {!named && <span className="sr-only">{keyName(step.key)}</span>}
      </kbd>
      {step.note && (
        <span className={cn(OVER, "col-start-2 -col-end-1 min-w-0 pt-1 text-meta text-fg-muted")}>
          {step.note}
        </span>
      )}
      {voices !== "none" && (
        <Said
          who={voices === "two" ? "Original" : "Screen reader"}
          spoken={step.original}
          first={!step.note}
        />
      )}
      {voices === "two" && <Said who="Kit" spoken={step.kit} first={!step.note} />}
    </>
  );
}

const MODIFIER = /([⌘⇧⌥⌃⌫])/;
/** Past this many steps the list scrolls inside itself beside the stage. */
const LONG_FLOW = 10;
const ROW =
  "relative col-span-full grid min-h-11 grid-cols-subgrid items-start gap-y-1 px-3 py-3 text-left";

function voicesOf(steps: readonly ReplayStep[], kit: boolean): "none" | "one" | "two" {
  if (kit) return "two";
  return steps.some((s) => s.original !== null) ? "one" : "none";
}

/** The step list's frame: the column heads, then the rows on the same columns. */
function StepList({ voices, children }: { voices: "none" | "one" | "two"; children: ReactNode }) {
  return (
    <div
      className={cn(
        "grid min-w-0 content-start gap-x-4",
        voices === "two"
          ? "grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]"
          : "grid-cols-[auto_minmax(0,1fr)]",
      )}
    >
      {voices !== "none" && (
        <div
          aria-hidden="true"
          className="meta-label col-span-full grid grid-cols-subgrid px-3 pb-2"
        >
          <span className="col-start-2">{voices === "two" ? "Original" : "Screen reader"}</span>
          {voices === "two" && <span>Kit</span>}
        </div>
      )}
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// The stage

const STAGE =
  "relative overflow-hidden rounded-card bg-stage shadow-tile [--pad:1rem] @md:[--pad:2rem]";
/** A cut-off frame fades into the stage instead of ending in a hard edge. */
const FADE = "linear-gradient(to bottom, #000 calc(100% - 5rem), transparent)";
const DISSOLVE_MS = 200;
const LAYER =
  "absolute inset-0 flex justify-center px-(--pad) pt-(--pad) transition-opacity duration-200 ease-out motion-reduce:transition-none";

/** The size of the stage inside its padding, kept current as the layout changes. */
function useBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Size | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, box };
}

/**
 * The stills, stacked in one fixed box. The step's frame fades in once it has loaded (the one
 * before it stays up until then), and the next frame is already loading behind it.
 */
function Frames({
  frames,
  index,
  density,
  alt,
}: {
  frames: readonly string[];
  index: number;
  density: number;
  alt: string;
}) {
  const { ref, box } = useBox();
  const [pixels, setPixels] = useState<Record<number, Size>>({});
  const [shown, setShown] = useState(index);
  // The frame on its way out stays mounted for the length of the dissolve.
  const [leaving, setLeaving] = useState<number | null>(null);
  useEffect(() => {
    if (!pixels[index] || shown === index) return;
    setLeaving(shown);
    setShown(index);
  }, [index, pixels, shown]);
  useEffect(() => {
    if (leaving === null) return;
    const timer = window.setTimeout(() => setLeaving(null), DISSOLVE_MS + 50);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  const measure = useCallback((i: number, img: HTMLImageElement | null) => {
    if (!img?.complete || !img.naturalWidth) return;
    const size = { w: img.naturalWidth, h: img.naturalHeight };
    setPixels((all) => (all[i] ? all : { ...all, [i]: size }));
  }, []);

  const mounted = [...new Set([leaving ?? shown, shown, index, index + 1])]
    .filter((i) => i >= 0 && i < frames.length)
    .sort((a, b) => a - b);

  return (
    <>
      <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-(--pad)" />
      {mounted.map((i) => {
        const size = pixels[i];
        const fit = size && box ? frameFit(size, density, box) : null;
        const on = i === shown && fit !== null;
        return (
          <div
            key={i}
            aria-hidden={!on}
            className={cn(
              LAYER,
              on ? "opacity-100" : "opacity-0",
              fit?.clipped ? "items-start" : "items-center pb-(--pad)",
            )}
            style={fit?.clipped ? { maskImage: FADE } : undefined}
          >
            <img
              ref={(img) => measure(i, img)}
              onLoad={(event) => measure(i, event.currentTarget)}
              src={frames[i]}
              alt={on ? alt : ""}
              decoding="async"
              draggable={false}
              style={fit ? { width: fit.width } : undefined}
              className={cn(
                "h-auto shrink-0 rounded-item shadow-tile",
                !fit && "max-h-full max-w-full",
              )}
            />
          </div>
        );
      })}
    </>
  );
}

/**
 * The scrubber: a thin track drawn as the input's own background, filled up to the thumb and
 * notched where one step's share of the recording ends and the next begins. The background
 * spans the thumb's travel (inset by half a thumb each side), so fill and notches meet the thumb.
 */
const SCRUBBER = cn(
  "h-11 min-w-32 flex-1 cursor-pointer appearance-none bg-transparent bg-[length:calc(100%-1rem)_4px] bg-center bg-no-repeat",
  "[&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:bg-transparent",
  "[&::-webkit-slider-thumb]:-mt-1.5 [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-fg",
  "[&::-moz-range-track]:h-1 [&::-moz-range-track]:bg-transparent",
  "[&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-fg",
);

function scrubberTrack(share: number, count: number): string {
  const at = `${(share * 100).toFixed(2)}%`;
  const step = `calc(100% / ${count})`;
  return [
    `repeating-linear-gradient(to right, transparent 0 calc(${step} - 2px), var(--bg) calc(${step} - 2px) ${step})`,
    `linear-gradient(to right, var(--fg-muted) ${at}, var(--surface-3) ${at})`,
  ].join(", ");
}

// ---------------------------------------------------------------------------------------------
// The player: stage, controls and steps that move together.

function Player({
  label,
  recording,
  steps,
  media,
  kit,
  autoPlay,
  stepMs,
  className,
}: {
  label: string;
  recording: ReplayRecording;
  steps: readonly ReplayStep[];
  media: "frames" | "video";
  kit: boolean;
  autoPlay: boolean;
  stepMs: number;
  className?: string;
}) {
  const count = steps.length;
  const density = recording.variant === "phone" ? PHONE_CAPTURE_SCALE : CAPTURE_SCALE;
  const voices = voicesOf(steps, kit);

  const [state, setState] = useState<ReplayState>({ index: 0, playing: false });
  const current = useRef(state);
  // Playback that started by itself is not announced: nobody asked for it yet.
  const [quiet, setQuiet] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const followFocus = useRef(false);
  const hint = useId();

  // The recording's length: stated in the data, else read off the file once it is known.
  const [fileMs, setFileMs] = useState<number | null>(null);
  const durationMs = recording.durationMs || fileMs || 0;
  const [timeMs, setTimeMs] = useState(0);
  const [videoPixels, setVideoPixels] = useState<Size | null>(null);
  const stage = useBox();

  const apply = useCallback(
    (action: ReplayAction, by: "person" | "self" = "person") => {
      const before = current.current;
      const next = replayReducer(before, action, count);
      current.current = next;
      setState(next);
      if (by === "person") setQuiet(false);
      const v = video.current;
      if (!v) return;
      const moved = action.type === "select" || action.type === "step";
      if (durationMs && (moved || next.index !== before.index) && action.type !== "follow") {
        const ms = stepTime(next.index, durationMs, count, next.playing);
        v.currentTime = ms / 1000;
        setTimeMs(ms);
      }
      if (next.playing && v.paused) {
        v.muted = true;
        v.play().catch(() => apply({ type: "pause" }, "self"));
      } else if (!next.playing && !v.paused) {
        v.pause();
      }
    },
    [count, durationMs],
  );

  // Stills advance on a timer; the video advances itself and reports where it is.
  useEffect(() => {
    if (media !== "frames" || !state.playing) return;
    const timer = window.setTimeout(() => apply({ type: "tick" }, "self"), stepMs);
    return () => window.clearTimeout(timer);
  }, [media, state.playing, state.index, stepMs, apply]);

  useEffect(() => {
    const el = root.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!el || !autoStarts(autoPlay, calm, count)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        if (current.current.playing) return;
        setQuiet(true);
        apply({ type: "toggle" }, "self");
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [autoPlay, count, apply]);

  // Arrow keys pressed inside the list carry focus along with the selection.
  useEffect(() => {
    const rows = list.current;
    const row = rows?.querySelector<HTMLElement>(`[data-step="${state.index}"]`);
    if (!rows || !row) return;
    if (followFocus.current) {
      followFocus.current = false;
      row.focus();
      return;
    }
    // A long list scrolls inside itself (never the page) to keep the step in view. The list is
    // the rows' offset parent, so offsetTop is already measured from its top.
    if (rows.scrollHeight <= rows.clientHeight) return;
    const bottom = row.offsetTop + row.offsetHeight;
    if (row.offsetTop < rows.scrollTop) rows.scrollTop = row.offsetTop;
    else if (bottom > rows.scrollTop + rows.clientHeight)
      rows.scrollTop = bottom - rows.clientHeight;
  }, [state.index]);

  const targetOf = (el: HTMLElement): KeyTarget =>
    el.closest("[data-step]")
      ? "step"
      : el.closest("button")
        ? "button"
        : el.closest('input[type="range"]')
          ? "scrubber"
          : "replay";

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = targetOf(event.target as HTMLElement);
    const action = keyAction(event.key, target, count);
    if (!action) return;
    event.preventDefault();
    followFocus.current = target === "step" && action.type !== "toggle";
    apply(action);
  };
  // A button presses on key up: Space on a step row is play or pause, not a second press of it.
  const onKeyUp = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === " " && targetOf(event.target as HTMLElement) === "step") {
      event.preventDefault();
    }
  };

  const step = steps[state.index] ?? steps[0];
  if (!step) return null;
  const { index, playing } = state;
  const alt = `${label} after ${keyName(step.key)}${step.note ? `: ${step.note}` : ""}`;
  // The webm is the whole page scaled down, not a crop at capture density: never above its pixels.
  const videoFit = videoPixels && stage.box ? frameFit(videoPixels, 1, stage.box) : null;
  // At either end the button stays focusable (so the arrow keys keep working from it) and
  // only looks and reads as unavailable.
  const edge = iconButton(
    "secondary",
    "lg",
    "aria-disabled:cursor-default aria-disabled:opacity-45 aria-disabled:hover:bg-surface-2 aria-disabled:active:scale-100",
  );

  return (
    // biome-ignore lint/a11y/useSemanticElements: a named group of controls; a fieldset would bring form semantics a player does not have.
    <div
      ref={root}
      role="group"
      aria-label={`Keyboard replay: ${label}`}
      aria-describedby={hint}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      className={cn("@container min-w-0 outline-none", className)}
    >
      <p id={hint} className="sr-only">
        Left and Right arrows change step. Space plays or pauses.
      </p>
      <div
        className={cn(
          "grid gap-6",
          voices === "two"
            ? "@5xl:grid-cols-[minmax(0,1fr)_30rem] @5xl:gap-8"
            : "@4xl:grid-cols-[minmax(0,1fr)_24rem] @4xl:gap-8",
        )}
      >
        <div className="flex min-w-0 flex-col gap-4">
          <div
            className={cn(
              STAGE,
              "aspect-square @md:aspect-[4/3]",
              voices === "two"
                ? "@5xl:aspect-auto @5xl:min-h-[30rem] @5xl:flex-1"
                : "@4xl:aspect-auto @4xl:min-h-[30rem] @4xl:flex-1",
            )}
          >
            {media === "frames" ? (
              <Frames frames={recording.frames ?? []} index={index} density={density} alt={alt} />
            ) : (
              <>
                <div
                  ref={stage.ref}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-(--pad)"
                />
                <div
                  className={cn(
                    LAYER,
                    videoFit ? "opacity-100" : "opacity-0",
                    videoFit?.clipped ? "items-start" : "items-center pb-(--pad)",
                  )}
                  style={videoFit?.clipped ? { maskImage: FADE } : undefined}
                >
                  <video
                    ref={video}
                    src={recording.src ?? undefined}
                    aria-label={`${label}, operated with the keyboard`}
                    muted
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={(event) => {
                      const v = event.currentTarget;
                      setVideoPixels({ w: v.videoWidth, h: v.videoHeight });
                      if (Number.isFinite(v.duration) && v.duration > 0) {
                        setFileMs(v.duration * 1000);
                      }
                      const ms = stepTime(
                        current.current.index,
                        recording.durationMs || v.duration * 1000 || 0,
                        count,
                      );
                      if (Number.isFinite(ms)) v.currentTime = ms / 1000;
                    }}
                    onTimeUpdate={(event) => {
                      if (!durationMs) return;
                      const ms = event.currentTarget.currentTime * 1000;
                      setTimeMs(ms);
                      apply({ type: "follow", index: stepAt(ms, durationMs, count) }, "self");
                    }}
                    onEnded={() => apply({ type: "pause" }, "self")}
                    onPause={(event) => {
                      if (!event.currentTarget.ended) apply({ type: "pause" }, "self");
                    }}
                    style={videoFit ? { width: videoFit.width } : undefined}
                    className={cn(
                      "h-auto shrink-0 rounded-item shadow-tile",
                      !videoFit && "max-h-full max-w-full",
                    )}
                  />
                </div>
              </>
            )}
          </div>

          {count > 1 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <button
                type="button"
                aria-label="Previous step"
                aria-disabled={index === 0 || undefined}
                onClick={() => apply({ type: "step", by: -1 })}
                className={edge}
              >
                <Mark d={PREVIOUS} size={18} />
              </button>
              <button
                type="button"
                onClick={() => apply({ type: "toggle" })}
                className={button("secondary", "lg", "w-32")}
              >
                {playing ? <Mark d={PAUSE} filled /> : <Icon name="play" filled />}
                {playing ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                aria-label="Next step"
                aria-disabled={index === count - 1 || undefined}
                onClick={() => apply({ type: "step", by: 1 })}
                className={edge}
              >
                <Icon name="chevronRight" size={18} />
              </button>
              {media === "video" && durationMs > 0 && (
                <input
                  type="range"
                  aria-label="Position in the recording"
                  aria-valuetext={`Step ${index + 1} of ${count}`}
                  min={0}
                  max={Math.round(durationMs)}
                  step={50}
                  value={Math.round(Math.min(timeMs, durationMs))}
                  onChange={(event) => {
                    const ms = Number(event.currentTarget.value);
                    setTimeMs(ms);
                    setQuiet(false);
                    if (video.current) video.current.currentTime = ms / 1000;
                    apply({ type: "follow", index: stepAt(ms, durationMs, count) });
                  }}
                  style={{
                    backgroundImage: scrubberTrack(Math.min(timeMs / durationMs, 1), count),
                  }}
                  className={SCRUBBER}
                />
              )}
              <p className="ml-auto pl-1 text-meta text-fg-muted tabular-nums">
                Step {index + 1} of {count}
              </p>
            </div>
          )}
        </div>

        <StepList voices={voices}>
          <ol
            ref={list}
            aria-label="Steps"
            className={cn(
              "relative col-span-full grid grid-cols-subgrid content-start gap-y-1",
              // Only a long flow scrolls inside itself; a usual one shows every step at once.
              count > LONG_FLOW &&
                (voices === "two"
                  ? "@5xl:max-h-[44rem] @5xl:overflow-y-auto"
                  : "@4xl:max-h-[44rem] @4xl:overflow-y-auto"),
            )}
          >
            {steps.map((s, i) => {
              const on = i === index;
              return (
                <li key={`${i}-${s.key}`} className={ROW}>
                  <button
                    type="button"
                    data-step={i}
                    aria-label={`Step ${i + 1}, ${keyName(s.key)}`}
                    aria-current={on ? "step" : undefined}
                    tabIndex={on ? 0 : -1}
                    onClick={() => apply({ type: "select", index: i })}
                    className={cn(
                      "peer absolute inset-0 cursor-pointer rounded-item -outline-offset-2 transition-colors duration-150",
                      on ? "bg-surface shadow-tile" : "hover:bg-surface-2",
                    )}
                  />
                  <StepBody step={s} on={on} voices={voices} named />
                </li>
              );
            })}
          </ol>
        </StepList>
      </div>
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {quiet ? "" : announcement(step, index, count)}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export function KeyboardReplay({
  label,
  recording = null,
  screenReader = null,
  kitScreenReader = null,
  autoPlay = false,
  stepMs = STEP_MS,
  className,
}: KeyboardReplayProps) {
  const steps = useMemo(
    () => replaySteps(recording, screenReader, kitScreenReader),
    [recording, screenReader, kitScreenReader],
  );
  if (!steps.length) return null;
  const kit = Boolean(kitScreenReader) && steps.some((s) => s.kit !== null);
  const media = replayMedia(recording, steps.length);

  if (media === "none" || !recording) {
    // Nothing to show but the words: the transcript as a plain list, with nothing to operate.
    const voices = voicesOf(steps, kit);
    return (
      <div className={cn("max-w-2xl min-w-0", className)}>
        <StepList voices={voices}>
          <ol
            aria-label={`Keyboard steps: ${label}`}
            className="col-span-full grid grid-cols-subgrid gap-y-1"
          >
            {steps.map((s, i) => (
              <li key={`${i}-${s.key}`} className={ROW}>
                <StepBody step={s} on={false} voices={voices} named={false} />
              </li>
            ))}
          </ol>
        </StepList>
      </div>
    );
  }

  return (
    <Player
      label={label}
      recording={recording}
      steps={steps}
      media={media}
      kit={kit}
      autoPlay={autoPlay}
      stepMs={stepMs}
      className={className}
    />
  );
}

// The logic behind KeyboardReplay, kept free of React and the DOM so it can be tested directly:
// which steps there are and what was said at each, where playback is, what each key does, what
// the live region says, and how a step maps onto the recording's timeline.
import type { Recording, ScreenVariant } from "@cc/core/sites";

// ---------------------------------------------------------------------------------------------
// Shapes

/** One key press with what a screen reader said after it; an empty `spoken` means silence. */
export interface ReplaySpoken {
  key: string;
  spoken: readonly string[];
}

/** A screen-reader run (`part.a11y.screenReader`), or just its steps (`deep.screenReader`). */
export type ScreenReaderInput = readonly ReplaySpoken[] | { steps: readonly ReplaySpoken[] };

/** A recording with its storage keys already resolved to URLs. */
export interface ReplayRecording {
  /** The webm's URL; empty or absent when it did not resolve. */
  src?: string | null;
  /** One still per step, as URLs, in step order. */
  frames?: readonly string[];
  steps: readonly { key: string; note?: string }[];
  /** The capture variant: sets the stills' pixel density (phone 2×, otherwise 1.5×). */
  variant?: ScreenVariant;
  durationMs?: number;
}

/**
 * A contract `Recording` (storage keys) → what the component takes (URLs). `asset` is the same
 * resolver crops use; a key it cannot resolve comes back empty and counts as missing.
 */
export function replayOf(rec: Recording, asset: (key: string) => string): ReplayRecording {
  return {
    src: asset(rec.file) || null,
    frames: rec.frames.map(asset),
    steps: rec.steps,
    variant: rec.variant,
    ...(rec.durationMs === undefined ? {} : { durationMs: rec.durationMs }),
  };
}

/** One row of the replay. `null` speech means not captured, which is not the same as silence. */
export interface ReplayStep {
  key: string;
  note: string;
  original: readonly string[] | null;
  kit: readonly string[] | null;
}

const stepsIn = (input: ScreenReaderInput | null | undefined): readonly ReplaySpoken[] =>
  !input ? [] : "steps" in input ? input.steps : input;

/**
 * The recording's keys with what each reader said after them. The recording is the spine; with
 * no recording the original transcript is. Speech joins a step only when the transcript has the
 * same key at the same position, so a transcript of another flow never lands on the wrong key.
 */
export function replaySteps(
  recording: Pick<ReplayRecording, "steps"> | null | undefined,
  screenReader?: ScreenReaderInput | null,
  kitScreenReader?: ScreenReaderInput | null,
): ReplayStep[] {
  const original = stepsIn(screenReader);
  const kit = stepsIn(kitScreenReader);
  const spine = recording?.steps.length ? recording.steps : original;
  const said = (from: readonly ReplaySpoken[], key: string, i: number) =>
    from[i] && from[i].key.trim() === key ? from[i].spoken : null;
  return spine.map((s, i) => {
    const key = s.key.trim();
    return {
      key,
      note: ("note" in s ? s.note : undefined)?.trim() ?? "",
      original: said(original, key, i),
      kit: said(kit, key, i),
    };
  });
}

export type ReplayMedia = "frames" | "video" | "none";

/** Stills when every step has one, else the webm, else nothing (the transcript alone). */
export function replayMedia(
  recording: ReplayRecording | null | undefined,
  count: number,
): ReplayMedia {
  if (!recording || !count) return "none";
  const frames = recording.frames ?? [];
  if (frames.length >= count && frames.slice(0, count).every(Boolean)) return "frames";
  return recording.src ? "video" : "none";
}

// ---------------------------------------------------------------------------------------------
// Keys as people read and hear them

const KEY_LABEL: Record<string, string> = {
  ArrowDown: "↓",
  ArrowUp: "↑",
  ArrowLeft: "←",
  ArrowRight: "→",
  Escape: "Esc",
  PageDown: "PgDn",
  PageUp: "PgUp",
  Backspace: "⌫",
  Delete: "Del",
  Shift: "⇧",
  Meta: "⌘",
  Cmd: "⌘",
  Command: "⌘",
  Alt: "⌥",
  Option: "⌥",
  Control: "Ctrl",
  " ": "Space",
};

/** `ArrowDown` → `↓`, `Shift+Tab` → `⇧ Tab`, `Escape` → `Esc`: what goes on the keycap. */
export function keyLabel(key: string): string {
  if (KEY_LABEL[key]) return KEY_LABEL[key];
  // A literal "+" key, or a chord like "Control++", keeps its plus.
  const parts = key.split(/\+(?=.)/).map((p) => KEY_LABEL[p] ?? p);
  return parts.join(" ");
}

const KEY_SPOKEN: Record<string, string> = {
  "⌘": "Command",
  "⇧": "Shift",
  "⌥": "Option",
  "⌃": "Control",
  "?": "Question mark",
  "/": "Slash",
  " ": "Space",
};

/** The key in words a screen reader can say: `⌘K` → `Command K`; named keys stay as they are. */
export function keyName(key: string): string {
  if (KEY_SPOKEN[key]) return KEY_SPOKEN[key];
  return key
    .replace(/[⌘⇧⌥⌃]/g, (glyph) => `${KEY_SPOKEN[glyph]} `)
    .replace(/\+(?=.)/g, " ")
    .trim();
}

/** What silence is called, everywhere it shows. */
export const SILENT = "Said nothing";

/** Utterances as one line; `null` when silent, so a caller cannot print an empty string. */
export function spokenLine(spoken: readonly string[]): string | null {
  const said = spoken.map((s) => s.trim()).filter(Boolean);
  return said.length ? said.join("; ") : null;
}

/**
 * The live region's sentence: "Step 3 of 7: ArrowDown. Screen reader: said nothing." With a kit
 * transcript it names both: "Original: said nothing. Kit: option, Export View."
 */
export function announcement(step: ReplayStep, index: number, count: number): string {
  const say = (who: string, spoken: readonly string[] | null) => {
    if (spoken === null) return "";
    const line = spokenLine(spoken) ?? SILENT.toLowerCase();
    // "Type anything..." already ends its own sentence.
    return ` ${who}: ${line}${/[.!?…]$/.test(line) ? "" : "."}`;
  };
  const voices =
    step.kit === null
      ? say("Screen reader", step.original)
      : `${say("Original", step.original)}${say("Kit", step.kit)}`;
  return `Step ${index + 1} of ${count}: ${keyName(step.key)}.${voices}`;
}

// ---------------------------------------------------------------------------------------------
// Playback

export interface ReplayState {
  index: number;
  playing: boolean;
}

export type ReplayAction =
  /** Someone picked a step (a row, the scrubber): go there and stop auto-advancing. */
  | { type: "select"; index: number }
  /** Previous or next by hand: clamps at the ends and stops auto-advancing. */
  | { type: "step"; by: 1 | -1 }
  /** Play or pause. Play from the last step starts again from the first. */
  | { type: "toggle" }
  /** The play timer fired: advance, and stop on the last step. */
  | { type: "tick" }
  /** The recording moved by itself (video time): follow it without pausing. */
  | { type: "follow"; index: number }
  | { type: "pause" };

const clampIndex = (index: number, count: number) =>
  Math.min(Math.max(Math.trunc(index) || 0, 0), Math.max(count - 1, 0));

export function replayReducer(
  state: ReplayState,
  action: ReplayAction,
  count: number,
): ReplayState {
  const last = Math.max(count - 1, 0);
  switch (action.type) {
    case "select":
      return { index: clampIndex(action.index, count), playing: false };
    case "step":
      return { index: clampIndex(state.index + action.by, count), playing: false };
    case "toggle":
      if (state.playing) return { ...state, playing: false };
      if (count < 2) return state;
      return { index: state.index >= last ? 0 : state.index, playing: true };
    case "tick": {
      if (!state.playing) return state;
      const index = clampIndex(state.index + 1, count);
      return { index, playing: index < last };
    }
    case "follow": {
      const index = clampIndex(action.index, count);
      return index === state.index ? state : { ...state, index };
    }
    case "pause":
      return state.playing ? { ...state, playing: false } : state;
  }
}

/** Where a key was pressed: the replay itself, a step row, another button, or the scrubber. */
export type KeyTarget = "replay" | "step" | "button" | "scrubber";

/**
 * What a key does inside the replay. Left and Right step from anywhere; in the step list so do
 * Up and Down, and Home and End jump to the ends. Space plays or pauses, except on Previous,
 * Next and Play, where it stays that button's own press (for Play, the same thing).
 */
export function keyAction(key: string, target: KeyTarget, count: number): ReplayAction | null {
  if (key === "ArrowRight") return { type: "step", by: 1 };
  if (key === "ArrowLeft") return { type: "step", by: -1 };
  if (target === "step") {
    if (key === "ArrowDown") return { type: "step", by: 1 };
    if (key === "ArrowUp") return { type: "step", by: -1 };
    if (key === "Home") return { type: "select", index: 0 };
    if (key === "End") return { type: "select", index: count - 1 };
  }
  if ((key === " " || key === "Spacebar") && target !== "button") return { type: "toggle" };
  return null;
}

/** Playback starts by itself only when asked to, with more than one step, and never under reduced motion. */
export function autoStarts(autoPlay: boolean, reducedMotion: boolean, count: number): boolean {
  return autoPlay && !reducedMotion && count > 1;
}

/** A readable pace: long enough to read the key, its note and what was said. */
export const STEP_MS = 2400;

// ---------------------------------------------------------------------------------------------
// The recording's timeline, split evenly between the steps

/** The step on screen at `ms` into a recording of `durationMs`. */
export function stepAt(ms: number, durationMs: number, count: number): number {
  if (!(durationMs > 0) || count < 1) return 0;
  return clampIndex(Math.floor((ms / durationMs) * count), count);
}

/**
 * Where to put the recording for a step. Playing starts at the step's first moment; paused it
 * rests in the middle of the step's share, after the key has landed and before the next one.
 */
export function stepTime(index: number, durationMs: number, count: number, playing = false) {
  if (!(durationMs > 0) || count < 1) return 0;
  const share = durationMs / count;
  return (clampIndex(index, count) + (playing ? 0 : 0.5)) * share;
}

// ---------------------------------------------------------------------------------------------
// Fitting a frame into the stage

/**
 * A frame is never shown below this share of its real size: a tall part (a docked panel) fitted
 * whole would be an unreadable sliver, so it stays at this scale, top-anchored, its bottom cut.
 */
export const MIN_FRAME_SCALE = 0.75;

export interface Size {
  w: number;
  h: number;
}

/**
 * How wide to draw a frame of `pixels` (image pixels at `density`) inside `box` (CSS pixels):
 * whole and never above real size, unless that would shrink it below MIN_FRAME_SCALE, in which
 * case it keeps that scale (or the box's width, if narrower) and `clipped` says its bottom is cut.
 */
export function frameFit(
  pixels: Size,
  density: number,
  box: Size,
): { width: number; clipped: boolean } {
  const w = pixels.w / density;
  const h = pixels.h / density;
  if (!(w > 0) || !(h > 0) || !(box.w > 0) || !(box.h > 0)) return { width: 0, clipped: false };
  const byWidth = Math.min(box.w / w, 1);
  const whole = Math.min(byWidth, box.h / h);
  const scale = Math.max(whole, Math.min(MIN_FRAME_SCALE, byWidth));
  return { width: Math.round(w * scale), clipped: h * scale > box.h + 0.5 };
}

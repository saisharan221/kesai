import { describe, expect, it } from "bun:test";
import type { Recording } from "@cc/core/sites";
import {
  announcement,
  autoStarts,
  frameFit,
  keyAction,
  keyLabel,
  keyName,
  MIN_FRAME_SCALE,
  type ReplayState,
  replayMedia,
  replayOf,
  replayReducer,
  replaySteps,
  STEP_MS,
  spokenLine,
  stepAt,
  stepTime,
} from "./replay.ts";

// Twenty's command menu, as captured: the highlight moves and nothing is said.
const recording: Recording = {
  flow: "open-arrow-enter-escape",
  file: "recordings/menu.light.webm",
  frames: [
    "recordings/menu.01.light.webp",
    "recordings/menu.02.light.webp",
    "recordings/menu.03.light.webp",
  ],
  steps: [
    { key: "⌘K", note: "Open from the record table" },
    { key: "ArrowDown", note: "Highlight moves to the next row" },
    { key: "Escape", note: "Close" },
  ],
  variant: "light",
  durationMs: 24_000,
};
const reader = {
  tool: "@guidepup/virtual-screen-reader@0.33.0",
  flow: "open-arrow-enter-escape",
  steps: [
    { key: "⌘K", spoken: ["textbox, Search, placeholder Type anything..."] },
    { key: "ArrowDown", spoken: [] },
    { key: "Escape", spoken: [] },
  ],
  checkedAt: "2026-12-06T21:07:20.892Z",
};
const kit = [
  { key: "⌘K", spoken: ["dialog, Command menu", "combobox, Search"] },
  { key: "ArrowDown", spoken: ["option, See deleted Companies, 2 of 19"] },
  { key: "Escape", spoken: ["button, Filter"] },
];
const asset = (key: string) => `https://cdn.test/${key}`;

describe("replaySteps", () => {
  it("lines each key up with its note and what was said", () => {
    const steps = replaySteps(replayOf(recording, asset), reader);
    expect(steps).toEqual([
      {
        key: "⌘K",
        note: "Open from the record table",
        original: ["textbox, Search, placeholder Type anything..."],
        kit: null,
      },
      { key: "ArrowDown", note: "Highlight moves to the next row", original: [], kit: null },
      { key: "Escape", note: "Close", original: [], kit: null },
    ]);
  });

  it("takes a run or just its steps, and adds the kit beside the original", () => {
    const steps = replaySteps(recording, reader.steps, { steps: kit });
    expect(steps[1]?.original).toEqual([]);
    expect(steps[1]?.kit).toEqual(["option, See deleted Companies, 2 of 19"]);
  });

  it("keeps not captured apart from silent", () => {
    const steps = replaySteps(recording, null);
    expect(steps.map((s) => s.original)).toEqual([null, null, null]);
  });

  it("never puts speech on a different key", () => {
    const other = [
      { key: "⌘K", spoken: ["textbox, Search"] },
      { key: "Tab", spoken: ["button, Close"] },
    ];
    const steps = replaySteps(recording, other);
    expect(steps.map((s) => s.original)).toEqual([["textbox, Search"], null, null]);
  });

  it("uses the transcript as the steps when there is no recording", () => {
    const steps = replaySteps(null, reader);
    expect(steps.map((s) => s.key)).toEqual(["⌘K", "ArrowDown", "Escape"]);
    expect(steps.every((s) => s.note === "")).toBe(true);
    expect(replaySteps(null, null)).toEqual([]);
  });
});

describe("replayOf and replayMedia", () => {
  it("resolves storage keys to URLs", () => {
    const view = replayOf(recording, asset);
    expect(view.src).toBe("https://cdn.test/recordings/menu.light.webm");
    expect(view.frames?.[2]).toBe("https://cdn.test/recordings/menu.03.light.webp");
    expect(view.durationMs).toBe(24_000);
    expect(replayMedia(view, 3)).toBe("frames");
  });

  it("falls back to the webm when a step has no still", () => {
    const view = replayOf(recording, asset);
    expect(replayMedia({ ...view, frames: [] }, 3)).toBe("video");
    expect(replayMedia({ ...view, frames: view.frames?.slice(0, 2) }, 3)).toBe("video");
    // A key the resolver does not know comes back empty: that still is missing.
    const partly = replayOf(recording, (key) => (key.includes(".02.") ? "" : asset(key)));
    expect(replayMedia(partly, 3)).toBe("video");
  });

  it("is the transcript alone when neither resolves", () => {
    expect(
      replayMedia(
        replayOf(recording, () => ""),
        3,
      ),
    ).toBe("none");
    expect(replayMedia(null, 3)).toBe("none");
    expect(replayMedia(replayOf(recording, asset), 0)).toBe("none");
  });
});

describe("keys", () => {
  it("labels a keycap", () => {
    expect(keyLabel("⌘K")).toBe("⌘K");
    expect(keyLabel("ArrowDown")).toBe("↓");
    expect(keyLabel("Enter")).toBe("Enter");
    expect(keyLabel("Escape")).toBe("Esc");
    expect(keyLabel("Shift+Tab")).toBe("⇧ Tab");
    expect(keyLabel("PageDown")).toBe("PgDn");
    expect(keyLabel("Control+K")).toBe("Ctrl K");
    expect(keyLabel("?")).toBe("?");
    expect(keyLabel("+")).toBe("+");
  });

  it("names a key in words", () => {
    expect(keyName("ArrowDown")).toBe("ArrowDown");
    expect(keyName("⌘K")).toBe("Command K");
    expect(keyName("Shift+Tab")).toBe("Shift Tab");
    expect(keyName("?")).toBe("Question mark");
  });
});

describe("announcement", () => {
  const steps = replaySteps(recording, reader);
  const both = replaySteps(recording, reader, kit);

  it("says silence in words", () => {
    expect(announcement(steps[1] as (typeof steps)[number], 1, 3)).toBe(
      "Step 2 of 3: ArrowDown. Screen reader: said nothing.",
    );
  });

  it("says what was spoken, without doubling its full stop", () => {
    expect(announcement(steps[0] as (typeof steps)[number], 0, 3)).toBe(
      "Step 1 of 3: Command K. Screen reader: textbox, Search, placeholder Type anything...",
    );
  });

  it("names the original and the kit when both are there", () => {
    expect(announcement(both[1] as (typeof both)[number], 1, 3)).toBe(
      "Step 2 of 3: ArrowDown. Original: said nothing. Kit: option, See deleted Companies, 2 of 19.",
    );
    expect(announcement(both[0] as (typeof both)[number], 0, 3)).toContain(
      "Kit: dialog, Command menu; combobox, Search.",
    );
  });

  it("claims nothing when no transcript was captured", () => {
    const bare = replaySteps(recording, null);
    expect(announcement(bare[1] as (typeof bare)[number], 1, 3)).toBe("Step 2 of 3: ArrowDown.");
  });

  it("treats blank utterances as silence", () => {
    expect(spokenLine(["", "  "])).toBeNull();
    expect(spokenLine(["a", "b"])).toBe("a; b");
  });
});

describe("replayReducer", () => {
  const at = (index: number, playing = false): ReplayState => ({ index, playing });

  it("steps and stops at both ends", () => {
    expect(replayReducer(at(0), { type: "step", by: 1 }, 3)).toEqual(at(1));
    expect(replayReducer(at(2), { type: "step", by: 1 }, 3)).toEqual(at(2));
    expect(replayReducer(at(0), { type: "step", by: -1 }, 3)).toEqual(at(0));
  });

  it("stops playing when someone steps or picks a step", () => {
    expect(replayReducer(at(0, true), { type: "step", by: 1 }, 3)).toEqual(at(1));
    expect(replayReducer(at(0, true), { type: "select", index: 2 }, 3)).toEqual(at(2));
    expect(replayReducer(at(0), { type: "select", index: 99 }, 3)).toEqual(at(2));
    expect(replayReducer(at(1), { type: "select", index: -4 }, 3)).toEqual(at(0));
  });

  it("plays and pauses", () => {
    expect(replayReducer(at(1), { type: "toggle" }, 3)).toEqual(at(1, true));
    expect(replayReducer(at(1, true), { type: "toggle" }, 3)).toEqual(at(1));
    expect(replayReducer(at(1, true), { type: "pause" }, 3)).toEqual(at(1));
  });

  it("starts again from the first step when played from the last", () => {
    expect(replayReducer(at(2), { type: "toggle" }, 3)).toEqual(at(0, true));
  });

  it("has nothing to play with a single step", () => {
    expect(replayReducer(at(0), { type: "toggle" }, 1)).toEqual(at(0));
  });

  it("advances on each tick and stops on the last step", () => {
    let state = replayReducer(at(0), { type: "toggle" }, 3);
    state = replayReducer(state, { type: "tick" }, 3);
    expect(state).toEqual(at(1, true));
    state = replayReducer(state, { type: "tick" }, 3);
    expect(state).toEqual(at(2, false));
    expect(replayReducer(state, { type: "tick" }, 3)).toEqual(at(2, false));
  });

  it("follows the recording without pausing it", () => {
    expect(replayReducer(at(0, true), { type: "follow", index: 2 }, 3)).toEqual(at(2, true));
    const same = at(1, true);
    expect(replayReducer(same, { type: "follow", index: 1 }, 3)).toBe(same);
  });
});

describe("keyAction", () => {
  it("steps with Left and Right from anywhere in the replay", () => {
    for (const target of ["replay", "step", "button", "scrubber"] as const) {
      expect(keyAction("ArrowRight", target, 7)).toEqual({ type: "step", by: 1 });
      expect(keyAction("ArrowLeft", target, 7)).toEqual({ type: "step", by: -1 });
    }
  });

  it("plays or pauses with Space, except on a button with a press of its own", () => {
    expect(keyAction(" ", "replay", 7)).toEqual({ type: "toggle" });
    expect(keyAction(" ", "step", 7)).toEqual({ type: "toggle" });
    expect(keyAction(" ", "scrubber", 7)).toEqual({ type: "toggle" });
    expect(keyAction(" ", "button", 7)).toBeNull();
  });

  it("moves through the step list with Up, Down, Home and End", () => {
    expect(keyAction("ArrowDown", "step", 7)).toEqual({ type: "step", by: 1 });
    expect(keyAction("ArrowUp", "step", 7)).toEqual({ type: "step", by: -1 });
    expect(keyAction("Home", "step", 7)).toEqual({ type: "select", index: 0 });
    expect(keyAction("End", "step", 7)).toEqual({ type: "select", index: 6 });
  });

  it("leaves the page's own keys alone outside the list", () => {
    expect(keyAction("ArrowDown", "replay", 7)).toBeNull();
    expect(keyAction("Home", "button", 7)).toBeNull();
    expect(keyAction("Enter", "step", 7)).toBeNull();
    expect(keyAction("Tab", "replay", 7)).toBeNull();
  });
});

describe("reduced motion", () => {
  it("never starts by itself", () => {
    expect(autoStarts(true, false, 7)).toBe(true);
    expect(autoStarts(true, true, 7)).toBe(false);
    expect(autoStarts(false, false, 7)).toBe(false);
    expect(autoStarts(true, false, 1)).toBe(false);
  });

  it("plays at a pace that can be read", () => {
    expect(STEP_MS).toBeGreaterThanOrEqual(2000);
  });
});

describe("the recording's timeline", () => {
  // 24s over 7 steps: each step gets the same share.
  const share = 24_000 / 7;

  it("finds the step at a time", () => {
    expect(stepAt(0, 24_000, 7)).toBe(0);
    expect(stepAt(share - 1, 24_000, 7)).toBe(0);
    expect(stepAt(share + 1, 24_000, 7)).toBe(1);
    expect(stepAt(23_999, 24_000, 7)).toBe(6);
    expect(stepAt(24_000, 24_000, 7)).toBe(6);
    expect(stepAt(500, 0, 7)).toBe(0);
  });

  it("puts the recording at a step: its start when playing, its middle when paused", () => {
    expect(stepTime(3, 24_000, 7, true)).toBeCloseTo(3 * share);
    expect(stepTime(3, 24_000, 7)).toBeCloseTo(3.5 * share);
    expect(stepAt(stepTime(3, 24_000, 7), 24_000, 7)).toBe(3);
    expect(stepTime(99, 24_000, 7, true)).toBeCloseTo(6 * share);
    expect(stepTime(2, 0, 7)).toBe(0);
  });
});

describe("frameFit", () => {
  // Captures are 1.5× device pixels: a 960×825 still is a 640×550 part.
  it("shows a frame whole, and never above its real size", () => {
    expect(frameFit({ w: 960, h: 825 }, 1.5, { w: 1000, h: 800 })).toEqual({
      width: 640,
      clipped: false,
    });
    expect(frameFit({ w: 960, h: 825 }, 1.5, { w: 544, h: 480 })).toEqual({
      width: 544,
      clipped: false,
    });
  });

  it("keeps a tall panel readable and says its bottom is cut", () => {
    // Twenty's docked panel, 400×900: whole it would be a 0.46× sliver in this box.
    const fit = frameFit({ w: 600, h: 1350 }, 1.5, { w: 544, h: 416 });
    expect(fit).toEqual({ width: 400 * MIN_FRAME_SCALE, clipped: true });
  });

  it("never grows past a narrow box to hold that scale", () => {
    const fit = frameFit({ w: 960, h: 825 }, 1.5, { w: 318, h: 318 });
    expect(fit).toEqual({ width: 318, clipped: false });
  });

  it("has no size before either is known", () => {
    expect(frameFit({ w: 0, h: 0 }, 1.5, { w: 544, h: 416 })).toEqual({ width: 0, clipped: false });
    expect(frameFit({ w: 600, h: 1350 }, 1.5, { w: 0, h: 0 })).toEqual({
      width: 0,
      clipped: false,
    });
  });
});

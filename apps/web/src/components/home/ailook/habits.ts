// The habits with a switch on the home page, in the order they are switched off there. Each is one of
// the playbook's tells, so the words here and the check stay about the same things (habits.test.ts).

export const HABITS = [
  { id: "eyebrows", tell: "eyebrow", before: "", word: "Labels", after: " above headings" },
  { id: "subs", tell: "subtitle-stack", before: "A ", word: "subtitle", after: " on everything" },
  { id: "tiles", tell: "icon-tiles", before: "Icons in tinted ", word: "tiles", after: "" },
  { id: "stripes", tell: "accent-stripe", before: "Coloured ", word: "edges", after: "" },
  { id: "dots", tell: "dots", before: "", word: "Dots", after: " and tinted pills" },
  { id: "buttons", tell: "sentence-button", before: "Wordy ", word: "buttons", after: "" },
  { id: "frames", tell: "nested-frames", before: "", word: "Frames", after: " inside frames" },
  { id: "glow", tell: "glow", before: "Gradients and ", word: "glow", after: "" },
] as const;

export type Habit = (typeof HABITS)[number]["id"];

/** How many tells the full list has (@cc/core's TELLS is too heavy to load here for a number). */
export const TELL_COUNT = 30;

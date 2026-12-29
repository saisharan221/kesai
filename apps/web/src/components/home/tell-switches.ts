// The habits with a switch on the home page. Each is one of the playbook's tells, so the words here
// and the check stay about the same things (tell-switches.test.ts).

export const TELL_SWITCHES = [
  { id: "eyebrows", tell: "eyebrow", label: "Labels above headings" },
  { id: "glow", tell: "glow", label: "Gradients and glow" },
  { id: "tiles", tell: "icon-tiles", label: "Icons in tinted tiles" },
  { id: "stripes", tell: "accent-stripe", label: "Coloured edges" },
  { id: "dots", tell: "dots", label: "Dots and tinted pills" },
  { id: "frames", tell: "nested-frames", label: "Frames inside frames" },
  { id: "subs", tell: "subtitle-stack", label: "A subtitle on everything" },
  { id: "buttons", tell: "sentence-button", label: "Buttons that say too much" },
] as const;

export type TellSwitch = (typeof TELL_SWITCHES)[number];

/** How many tells the full list has (@cc/core's TELLS is too heavy to load here for a number). */
export const TELL_COUNT = 30;

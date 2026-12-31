// Content for /design and /design/tells that isn't in the playbook. The pictures of flagged builds
// come from tools/design/eval (the December 2026 benchmark runs and the calibration screens).

/**
 * Crops keyed by the tell they show (the "seen in the wild" evidence on /design/tells), each of something check_design flagged: from the prompt-only
 * benchmark builds, or from the calibration screens in tools/design/eval/screens (built to be
 * flagged, with invented companies), which the captions say.
 */
export const SPECIMENS: Record<
  string,
  { src: string; width: number; height: number; flagged: string }
> = {
  eyebrow: {
    src: "/media/design/tell-eyebrow-serif.webp",
    width: 1216,
    height: 316,
    flagged: "Prompt-only dashboard. Flagged: eyebrow, tasteful-default, gradient-text",
  },
  "accent-stripe": {
    src: "/media/design/tell-accent-stripe.webp",
    width: 1290,
    height: 262,
    flagged: "Prompt-only dashboard. Flagged: accent-stripe",
  },
  dots: {
    src: "/media/design/tell-dots.webp",
    width: 510,
    height: 161,
    flagged: "Prompt-only settings. Flagged: dots",
  },
  "fake-specificity": {
    src: "/media/design/tell-fake-specificity.webp",
    width: 1400,
    height: 201,
    flagged:
      "Calibration screen, built to be flagged. Flagged: fake-specificity, hype-copy, purple-gradient",
  },
  "icon-tiles": {
    src: "/media/design/tell-icon-tiles.webp",
    width: 1400,
    height: 230,
    flagged:
      "Calibration screen, built to be flagged. Flagged: icon-tiles, bare-delta, card-row, eyebrow",
  },
  glow: {
    src: "/media/design/tell-glow.webp",
    width: 1400,
    height: 566,
    flagged:
      "Calibration screen, built to be flagged. Flagged: glow, purple-gradient, gradient-text, hype-copy",
  },
  "hype-copy": {
    src: "/media/design/tell-em-dash.webp",
    width: 968,
    height: 94,
    flagged: "Prompt-only pricing. Flagged: hype-copy (38 em dashes per 1,000 words), dots",
  },
};

/**
 * /design checked by its own tool: the check CLI in tools/design against the local build, three
 * widths × two themes. Re-run it when the page changes.
 */
export const DOGFOOD = {
  date: "31 Dec 2026",
  command: [
    "bun run check https://kesai.dev/design \\",
    "  --page --mode website --pattern landing --theme-key cc:theme \\",
    "  --themes light,dark \\",
    "  --viewports desktop,768x1024,phone --ui-tokens \\",
    '  --exception "accent-count: each band takes the colour of the site it shows"',
  ].join("\n"),
  summary: { fail: 0, warn: 3 },
};

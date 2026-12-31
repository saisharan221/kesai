// The "seen in the wild" pictures on /design/tells, keyed by the tell each one shows. Every crop is of
// something check_design flagged: in a build made from the prompt alone (tools/design/eval/runs/
// 2026-12-04/baseline), or in a calibration screen that was built to be flagged, with invented
// companies (tools/design/eval/screens). The captions say which.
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

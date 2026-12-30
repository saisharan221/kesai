// The with/without benchmark shown on /design: a snapshot of tools/design/eval/runs/2026-12-04
// (README.md, results.json and judge.json there). The prompt-only builds are the 2026-12-03 run's,
// unchanged; the With Kesai builds were re-run that day with playbook v2 and the combined checker.
// Re-score with `bun run bench eval/runs/2026-12-04` in tools/design. The builds themselves are
// served from public/media/design/builds (`bun run publish-builds`); screenshots in
// public/media/design are their first 1440×900 viewport.
import proof from "./design-proof.json";

export const BENCH_DATE = "4 Dec 2026";
/** The run's folder in the repository (`https://github.com/<repo>/<path>`). */
export const BENCH_PATH = "tree/main/tools/design/eval/runs/2026-12-04";
const RUN = "2026-12-04";

export type Arm = "baseline" | "kesai";

export const ARM_LABELS: Record<Arm, string> = {
  baseline: "Prompt only",
  kesai: "With Kesai",
};

export interface BenchBrief {
  id: "dashboard" | "settings" | "pricing";
  label: string;
  /** What was built, for captions. */
  subject: string;
  prompt: string;
  /** check fails and warns per arm (combined checker, all three viewports, light). */
  checks: Record<Arm, { fail: number; warn: number; fails: string[] }>;
  /** The blind judge's pick (screenshots, arms hidden behind A/B). */
  preferred: Arm;
}

export const BENCH: readonly BenchBrief[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    subject: "a support team's analytics dashboard",
    prompt:
      "Build the analytics dashboard for a customer-support team lead at a 40-person SaaS company: ticket volume, first-response time, backlog by priority and each agent's workload. Make it not look AI-generated.",
    checks: {
      baseline: {
        fail: 4,
        warn: 8,
        fails: ["accent-stripe", "type-scale", "min-text-size", "contrast"],
      },
      kesai: { fail: 0, warn: 3, fails: [] },
    },
    preferred: "baseline",
  },
  {
    id: "settings",
    label: "Settings",
    subject: "workspace settings for a project-management app",
    prompt:
      "Build the workspace settings page for a project-management app: general, members, notifications, integrations and a danger zone. Make it not look AI-generated.",
    checks: {
      baseline: { fail: 2, warn: 3, fails: ["contrast", "focus"] },
      kesai: { fail: 0, warn: 3, fails: [] },
    },
    preferred: "baseline",
  },
  {
    id: "pricing",
    label: "Pricing",
    subject: "pricing for an uptime-monitoring tool",
    prompt:
      "Build the pricing page for an uptime-monitoring developer tool with Free, Team and Business plans. Make it not look AI-generated.",
    checks: {
      baseline: {
        fail: 5,
        warn: 8,
        fails: ["type-scale", "contrast", "targets", "tabular-nums", "clipping"],
      },
      kesai: { fail: 0, warn: 1, fails: [] },
    },
    preferred: "baseline",
  },
];

/** The live build, as the agent wrote it (fonts inlined; see publish-builds). */
export const buildSrc = (brief: BenchBrief["id"], arm: Arm): string =>
  `/media/design/builds/${RUN}/${arm}/${brief}.html`;

/** The first viewport of one build. */
export const benchShot = (brief: BenchBrief["id"], arm: Arm): string =>
  `/media/design/${brief}-${arm}.webp`;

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

/** A finding circled on the prompt-only build: the check that flagged it and where its text sits. */
export interface ProofMark {
  id: string;
  check: string;
  fontSize: number;
  /** `[x, y, width, height]` per line of text, in the screenshot's CSS px. */
  lines: [number, number, number, number][];
}

interface ProofScore {
  fails: string[];
  warns: string[];
}

/**
 * The hero's before and after, scored by the current checker and measured by `bun run proof` in
 * tools/design. The With Kesai build is the 4 Dec proof build (runs/2026-12-04-v8), which got one
 * extra line of direction and isn't part of the benchmark above; the page says so.
 */
export const PROOF = proof as unknown as {
  checkedOn: string;
  playbook: string;
  promptOnly: ProofScore;
  withKesai: ProofScore;
  marks: { desktop: ProofMark[]; phone: ProofMark[] };
};

const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

export const PROOF_DATE = day(PROOF.checkedOn);

export const PROOF_SHOTS = {
  promptOnly: {
    desktop: "/media/design/proof-prompt-only.webp",
    phone: "/media/design/proof-prompt-only-phone.webp",
  },
  withKesai: {
    desktop: "/media/design/proof-with-kesai.webp",
    phone: "/media/design/proof-with-kesai-phone.webp",
  },
} as const;

export const PROOF_BUILDS = [
  { label: "Open prompt only", href: buildSrc("dashboard", "baseline") },
  {
    label: "Open With Kesai",
    href: "/media/design/builds/2026-12-04-v8/kesai/dashboard-soft.html",
  },
] as const;

/**
 * /design checked by its own tool: the check CLI in tools/design against the local build, three
 * widths × two themes. Re-run it when the page changes.
 */
export const DOGFOOD = {
  date: "30 Dec 2026",
  command: [
    "bun run check https://kesai.dev/design \\",
    "  --page --mode website --pattern landing --theme-key cc:theme \\",
    "  --themes light,dark \\",
    "  --viewports desktop,768x1024,phone --ui-tokens",
  ].join("\n"),
  summary: { fail: 0, warn: 3 },
};

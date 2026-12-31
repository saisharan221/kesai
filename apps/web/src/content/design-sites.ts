// The six pages on /design: vibe coded by Claude Haiku 5.5 from four lazy prompts, then redesigned by
// Claude Opus 5.6 using the live Kesai MCP. How, with every prompt, page and check:
// tools/design/eval/runs/2026-12-31-slop. A test compares `prompt` and `failed` with that run.
export const SITES_DATE = "31 Dec 2026";
export const SITES_RUN = "tree/main/tools/design/eval/runs/2026-12-31-slop";

export interface DemoSite {
  id: string;
  kind: string;
  /** Words from the first prompt, as typed. */
  prompt: string;
  /** Checks failed when the agent first ran Kesai, and when it last did. */
  failed: [before: number, after: number];
  /** What Kesai counted on the vibe-coded page. */
  flagged: string;
  /** What the agent did about it. */
  changed: string;
  /** The band's colours, taken from the redesigned page. */
  band: string;
  ink: string;
}

export const SITES: readonly DemoSite[] = [
  {
    id: "deploy",
    kind: "Hosting landing page",
    prompt:
      "futuristic neon vibe, dark background, glowing purple and blue, gradient text, cool floating cards. make it look like a million dollar company",
    failed: [15, 0],
    flagged: "17 pieces of gradient text, 36 glowing boxes, 38 looping animations.",
    changed: "One command you can copy, and the site it puts online. The made-up reviews are gone.",
    band: "#fec627",
    ink: "#17181b",
  },
  {
    id: "sales",
    kind: "Sales dashboard",
    prompt:
      "dark mode, purple neon glow, glassmorphism cards, charts, make it look futuristic and premium",
    failed: [16, 0],
    flagged: "80 glowing boxes, 21 glass panels, 7 accent colours.",
    changed: "Revenue leads, then the orders still pending. The weather widget is gone.",
    band: "#174632",
    ink: "#ffffff",
  },
  {
    id: "budget",
    kind: "Budgeting app landing page",
    prompt:
      "modern gradient purple pink design, rounded cards, emojis, glow, lots of cool sections. make it beautiful and eye catching",
    failed: [15, 0],
    flagged: "23 emoji in labels, 41 glowing boxes, 22 different shadows.",
    changed:
      "The hero is a bill splitter that works, and each partner keeps one colour throughout.",
    band: "#b8164a",
    ink: "#ffffff",
  },
  {
    id: "support",
    kind: "Support dashboard",
    prompt:
      "sleek dark ui with gradients and glowing cards, animated, like a sci fi command center",
    failed: [17, 0],
    flagged: "118 glowing boxes, 37 badges, 16 looping animations.",
    changed: "Tickets about to miss their deadline come first, beside who is free to take them.",
    band: "#cfe3dc",
    ink: "#12352b",
  },
  {
    id: "notes",
    kind: "Meeting notes landing page",
    prompt:
      "super modern and sleek, dark mode, purple gradients, glowing effects, glassmorphism, animations. i want it to look premium like a real startup",
    failed: [17, 0],
    flagged: "50 glowing boxes, 36 glass panels, 39 looping animations.",
    changed: "The hero shows a sample conversation beside the notes it becomes.",
    band: "#d4eda7",
    ink: "#17352a",
  },
  {
    id: "servers",
    kind: "Server dashboard",
    prompt: "dark, purple and cyan glow, gradient stat cards, cool graphs, very modern and techy",
    failed: [18, 0],
    flagged: "123 glowing boxes, 34 badges, 9 accent colours.",
    changed: "One band says if anything is wrong. Every chart shares a time axis with the deploys.",
    band: "#1d5945",
    ink: "#ffffff",
  },
];

/** Fewest and most failed checks per page when we scored all 18 the same way, with no exceptions. */
export const RESCORED = { before: [14, 17], opus: [0, 2], haiku: [0, 5] } as const;

export const siteShots = (id: string, arm: "before" | "after") => ({
  desktop: `/media/design/sites/${id}-${arm}.webp`,
  phone: `/media/design/sites/${id}-${arm}-phone.webp`,
});

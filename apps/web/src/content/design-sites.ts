// The six pages on /design: vibe coded by Claude Haiku 5.5 from four lazy prompts, then rebuilt by
// Claude Opus 5.6 using the live Kesai MCP. How, with every prompt, page and check:
// tools/design/eval/runs/2026-12-31-slop. A test compares `prompt`, `failed` and `flagged` with that run.
export const SITES_DATE = "31 Dec 2026";
export const SITES_RUN = "tree/main/tools/design/eval/runs/2026-12-31-slop";

export interface DemoSite {
  id: string;
  kind: string;
  /** Words from the first prompt, as typed. */
  prompt: string;
  /** Checks each page fails when we score both the same way, with no exceptions. */
  failed: [before: number, after: number];
  /** What Kesai counted on the vibe-coded page. */
  flagged: string;
  /** The shipped product the agent picked in Kesai and worked from. */
  follows: { name: string; href: string };
  changed: string;
}

export const SITES: readonly DemoSite[] = [
  {
    id: "sales",
    kind: "Sales dashboard",
    prompt:
      "dark mode, purple neon glow, glassmorphism cards, charts, make it look futuristic and premium",
    failed: [16, 1],
    flagged: "80 glowing boxes, 32 dot separators and 7 accent colours.",
    follows: { name: "Umami", href: "https://umami.is" },
    changed:
      "Four glowing cards became one strip of figures. The weather, calendar and AI chat are gone.",
  },
  {
    id: "budget",
    kind: "Budgeting app landing page",
    prompt:
      "modern gradient purple pink design, rounded cards, emojis, glow, lots of cool sections. make it beautiful and eye catching",
    failed: [16, 4],
    flagged: "38 glowing boxes, 48 looping animations and 16 text sizes.",
    follows: { name: "Actual Budget", href: "https://actualbudget.org" },
    changed:
      "The hero shows the budget itself, with each partner's share. The emoji and made-up reviews are gone.",
  },
  {
    id: "support",
    kind: "Support dashboard",
    prompt:
      "sleek dark ui with gradients and glowing cards, animated, like a sci fi command center",
    failed: [17, 2],
    flagged: "114 glowing boxes, 37 badges and 7 accent colours.",
    follows: { name: "Plane", href: "https://plane.so" },
    changed:
      "The open tickets are the page now, grouped by priority, with whoever is on shift beside them.",
  },
  {
    id: "notes",
    kind: "Meeting notes landing page",
    prompt:
      "super modern and sleek, dark mode, purple gradients, glowing effects, glassmorphism, animations. i want it to look premium like a real startup",
    failed: [16, 2],
    flagged: "48 glowing boxes, 38 looping animations and 11 pieces of gradient text.",
    follows: { name: "Outline", href: "https://www.getoutline.com" },
    changed:
      "The hero shows a finished note from a sample meeting. The banner and pop-up are gone.",
  },
  {
    id: "servers",
    kind: "Server dashboard",
    prompt: "dark, purple and cyan glow, gradient stat cards, cool graphs, very modern and techy",
    failed: [17, 1],
    flagged: "128 glowing boxes, 36 badges and 9 accent colours.",
    follows: { name: "Helicone", href: "https://www.helicone.ai" },
    changed:
      "Traffic, errors and host health come first. The weather, calendar and gradient cards are gone.",
  },
  {
    id: "deploy",
    kind: "Hosting landing page",
    prompt:
      "futuristic neon vibe, dark background, glowing purple and blue, gradient text, cool floating cards. make it look like a million dollar company",
    failed: [14, 2],
    flagged: "34 glowing boxes, 37 looping animations and 17 pieces of gradient text.",
    follows: { name: "Dokploy", href: "https://dokploy.com" },
    changed:
      "A table of deployments replaced the floating cards. The made-up reviews and project counts are gone.",
  },
];

/** Fewest and most failed checks per page across all 18, scored the same way. */
export const RESCORED = { before: [14, 17], opus: [1, 4], haiku: [0, 10] } as const;

export const siteShots = (id: string, arm: "before" | "after") => ({
  desktop: `/media/design/sites/${id}-${arm}.webp`,
  phone: `/media/design/sites/${id}-${arm}-phone.webp`,
});

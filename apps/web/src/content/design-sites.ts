// The five sites on /design: made from free templates, then redesigned by an agent using the live
// Kesai MCP. How, with every prompt, result and check: tools/design/eval/runs/2026-12-31-sites.
// `failed` is Kesai's own count in that run, first check and last (a test compares them).
export const SITES_DATE = "31 Dec 2026";
export const SITES_RUN = "tree/main/tools/design/eval/runs/2026-12-31-sites";

export interface DemoSite {
  id: string;
  kind: string;
  template: string;
  failed: [before: number, after: number];
  /** What Kesai's check said about the template. */
  flagged: string;
  /** What the agent did about it. */
  changed: string;
  /** The band's colours, taken from the redesigned page. */
  band: string;
  ink: string;
}

export const SITES: readonly DemoSite[] = [
  {
    id: "saas",
    kind: "SaaS landing page",
    template: "Start Bootstrap New Age",
    failed: [4, 0],
    flagged:
      "Purple gradients, gradient icons, faint grey text, captions that repeat their headings.",
    changed: "The product became the hero: a week's rota, with a shift you can swap.",
    band: "#cde8b6",
    ink: "#14301f",
  },
  {
    id: "invoicing",
    kind: "Invoicing SaaS",
    template: "Start Bootstrap Landing Page",
    failed: [1, 0],
    flagged: "Faint footer links, uneven gaps between sections, and no picture of the product.",
    changed:
      "An invoice you can edit leads the page, and one tally stroke stands for each reminder.",
    band: "#141b41",
    ink: "#ffffff",
  },
  {
    id: "restaurant",
    kind: "Restaurant",
    template: "Start Bootstrap Business Casual",
    failed: [3, 0],
    flagged:
      "Today's hours at 1.6:1 contrast, a 12.8px booking button, dishes far from their prices on phones.",
    changed: "Each dish now runs to its price along a line drawn as that pasta.",
    band: "#f8cb45",
    ink: "#12352a",
  },
  {
    id: "docs",
    kind: "Developer docs",
    template: "MkDocs default theme",
    failed: [4, 0],
    flagged:
      "Pale sidebar links, 12px code, a page that scrolls sideways on phones, no Copy on the install command.",
    changed: "A diagram of the whole job up top, and yellow marks every value you replace.",
    band: "#113b34",
    ink: "#ffffff",
  },
  {
    id: "shop",
    kind: "Product page",
    template: "Start Bootstrap Shop Item",
    failed: [1, 0],
    flagged: "A 12px cart count, small tap targets, skipped heading levels.",
    changed: "The header became the bag's flap, and its size is drawn onto the photo.",
    band: "#da8a4a",
    ink: "#161b38",
  },
];

export const siteShots = (id: string, arm: "before" | "after") => ({
  desktop: `/media/design/sites/${id}-${arm}.webp`,
  phone: `/media/design/sites/${id}-${arm}-phone.webp`,
});

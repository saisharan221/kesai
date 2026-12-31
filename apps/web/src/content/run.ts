// The run /design tells: one real session, on 29 December 2026. Its prompt, results and every number
// below are kept in tools/design/eval/runs/2026-12-29 (README.md). The story is dated on purpose:
// nothing here follows later versions of the parts, the notes or the check.

export const RUN = {
  date: "29 December 2026",
  agent: "Claude Code",
  model: "Opus 5.5",
  /** 1,109,647 ms from the prompt to the last answer. */
  minutes: 18,
  /** At list price; a subscription covers it. */
  price: "$6.26",
  /** The app it built, as it built it, in one .html file (tools/design/src/publish-app.ts). */
  build: "/media/design/builds/2026-12-29/dashboard",
  /** The run's folder in the repository (`https://github.com/<repo>/<record>`). */
  record: "tree/main/tools/design/eval/runs/2026-12-29",
} as const;

/** What it was asked, in full. The page shows the first paragraph and copies all of it. */
export const RUN_PROMPT = [
  "Build the main dashboard for Kelpline, a web analytics product for documentation sites. A site owner opens it every morning to check that traffic is healthy and to see which pages people read.",
  "It needs: visitors, visits, page views, bounce rate and visit length, each against the previous period; the trend over the last 30 days; top pages; visitors by country; a way to switch between their sites; and a date range filter that works.",
  "Build it in this project (React, Tailwind, shadcn), as the app's only screen, with realistic sample data. It should work in light and dark and on a phone, and look like a product people pay for. Check your work in a browser before you finish.",
] as const;

/** A place on the picture of Umami's screen (public/media/run/umami-*.webp), in its own pixels. */
export type Box = readonly [x: number, y: number, width: number, height: number];
/** Where the camera stands: its top left corner and how much of the screen it takes in. Its sides
    never go through a line of text. */
export type View = readonly [x: number, y: number, width: number];

export interface RunNote {
  id: string;
  name: string;
  /** What Kesai's reference says about the screen, word for word as the agent read it. */
  note: string;
  box: Box;
  view: View;
  /** On a phone the camera is square and stands closer. */
  phone: View;
}

export const RUN_NOTES: readonly RunNote[] = [
  {
    id: "scale",
    name: "One jump in size",
    note: "KPI numbers at 36px against 14px everything else: one jump in scale, no in-between sizes.",
    box: [280, 221, 1136, 138],
    view: [249, 47, 1198],
    phone: [262, 213, 436],
  },
  {
    id: "direction",
    name: "Direction before number",
    note: "Deltas are small tinted pills, green up and red down, so direction reads before the number.",
    box: [295, 310, 538, 37],
    view: [272, 214, 580],
    phone: [286, 212, 316],
  },
  {
    id: "share",
    name: "Count, then share",
    note: "Tables pair a bold count with a muted percentage split by a hairline, both right-aligned.",
    box: [712, 1032, 112, 288],
    view: [226, 896, 640],
    phone: [566, 1016, 316],
  },
  {
    id: "icons",
    name: "Icons on items only",
    note: "Sidebar groups (Traffic, Behavior, Growth) use bold 14px labels with no icons, items carry the icons.",
    box: [18, 364, 222, 268],
    view: [0, 125, 718],
    phone: [0, 348, 300],
  },
];

export interface RunPart {
  /** `<site>/<part>`, as in tools/kits/items. */
  id: string;
  name: string;
  /** One thing Kesai fixed in it, in plain words, and the fix's `check` in kit.json. */
  fixed: string;
  check: string;
  /** The piece of it the list shows: a place on public/media/run/parts-*.webp, 1216 across, that
      cuts through no line of text. */
  detail: readonly [x: number, y: number, width: number];
}

/** In the order the agent named them in its one install command. */
export const RUN_PARTS: readonly RunPart[] = [
  {
    id: "umami/metrics-bar",
    name: "Metrics bar",
    fixed: "Each number is read out with its name",
    check: "metrics-grouped",
    detail: [41, 43, 180],
  },
  {
    id: "umami/pages-table",
    name: "Pages table",
    fixed: "Rows have headers a screen reader can use",
    check: "rows-are-a-table",
    detail: [593, 652, 150],
  },
  {
    id: "umami/world-map",
    name: "World map",
    fixed: "Tab no longer stops at 177 countries",
    check: "map-tab-stops",
    detail: [96, 684, 182],
  },
  {
    id: "umami/pageviews-chart",
    name: "Pageviews chart",
    fixed: "Its numbers are also a table for screen readers",
    check: "chart-data-reachable",
    detail: [136, 316, 182],
  },
  {
    id: "umami/date-filter",
    name: "Date filter",
    fixed: "The control and its list have names",
    check: "trigger-named",
    detail: [976, 73.4, 191],
  },
  {
    id: "umami/website-switcher",
    name: "Website switcher",
    fixed: "“No results” is read out as the list empties",
    check: "empty-announced",
    detail: [974, 584, 201],
  },
  {
    id: "umami/date-range",
    name: "Date range",
    fixed: "Escape closes it, and focus goes back",
    check: "escape-closes",
    detail: [757, 252.7, 190],
  },
];

/** What the first check measured, and what the last one did. */
export const RUN_FIXES: readonly { found: string; now: string }[] = [
  { found: "Page 136px too wide on a phone", now: "Fits" },
  { found: "10 buttons too small to tap", now: "44px or taller" },
  { found: "Only 36 of 156 numbers lined up", now: "All of them" },
  { found: "10px corners, planned as 8px", now: "8px" },
  { found: "The same comparison said 10 times", now: "Said once" },
  { found: "A status dot with no label", now: "Words beside it" },
];

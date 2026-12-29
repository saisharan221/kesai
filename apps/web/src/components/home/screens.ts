// The screens on the landing page's stage: each is a working app built from the kits in tools/kits
// (tools/kits-demo/src/scenes), in the light of its own time of day. Part names and facts must match
// the kits; screens.test.ts checks them.

/** What the build knows about a part (src/parts.gen.ts). */
export interface PartFacts {
  /** The product's own code, rather than a rebuild of how it behaves. */
  own: boolean;
  licence: string;
  /** Accessibility problems of the original that this version fixes. */
  fixes: number;
  /** The install command, once a person has approved the part. */
  install: string | null;
}

export interface ScreenPart {
  /** `<site>/<part>`, as in tools/kits/items. */
  id: string;
  name: string;
  /** What it does, in one short line. */
  line: string;
}

export interface Screen {
  /** The scene's name in tools/kits-demo. */
  id: string;
  label: string;
  product: string;
  site: string;
  /** The photo behind it: public/media/stage/<light>.webp. */
  light: string;
  /** What a screen reader hears for the picture of the screen. */
  alt: string;
  parts: readonly ScreenPart[];
}

export const SCREENS: readonly Screen[] = [
  {
    id: "analytics",
    label: "Analytics",
    product: "Umami",
    site: "umami",
    light: "blue-hour",
    alt: "A website's traffic overview: five numbers with their change, a bar chart of thirty days, top pages and a world map",
    parts: [
      {
        id: "umami/website-switcher",
        name: "Website switcher",
        line: "Search your sites and switch between them.",
      },
      {
        id: "umami/date-filter",
        name: "Date filter",
        line: "Twelve ranges, and a custom one last.",
      },
      {
        id: "umami/metrics-bar",
        name: "Metrics bar",
        line: "Five numbers, each with how it changed.",
      },
      {
        id: "umami/pageviews-chart",
        name: "Pageviews chart",
        line: "Visitors over views, with a legend that hides a series.",
      },
      {
        id: "umami/pages-table",
        name: "Pages table",
        line: "Top pages, with each one's share of visitors.",
      },
      { id: "umami/world-map", name: "World map", line: "Countries shaded by their visitors." },
    ],
  },
  {
    id: "crm",
    label: "CRM",
    product: "Twenty",
    site: "twenty",
    light: "dawn",
    alt: "A sales pipeline: a sidebar and a board of deals in columns by stage",
    parts: [
      {
        id: "twenty/kanban-board",
        name: "Deals board",
        line: "Move a deal between stages from the keyboard, each step read out.",
      },
      {
        id: "twenty/navigation-drawer",
        name: "Navigation drawer",
        line: "Workspace menu, search and folders that open in place.",
      },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    product: "Plane",
    site: "plane",
    light: "dusk",
    alt: "A sprint board: work items in columns by state, with priority, dates and assignees",
    parts: [
      {
        id: "plane/kanban-board",
        name: "Work items board",
        line: "Drag a card between states, or fold a column away.",
      },
    ],
  },
  {
    id: "scheduling",
    label: "Scheduling",
    product: "Cal.com",
    site: "calcom",
    light: "sunset",
    alt: "A host's working hours: a switch and two times for each day of the week",
    parts: [
      {
        id: "calcom/weekly-schedule",
        name: "Weekly hours",
        line: "Times for each day, copied to the others in one step.",
      },
      {
        id: "calcom/shell-sidebar",
        name: "App sidebar",
        line: "Main links, a count on Bookings, and groups that unfold.",
      },
    ],
  },
  {
    id: "orders",
    label: "Orders",
    product: "Medusa",
    site: "medusa",
    light: "overcast",
    alt: "One order in a shop's admin: its items and totals beside a timeline of what happened",
    parts: [
      {
        id: "medusa/order-summary",
        name: "Order summary",
        line: "Items, totals and what was paid, with the details folded.",
      },
      {
        id: "medusa/order-timeline",
        name: "Activity timeline",
        line: "What happened to the order, newest first.",
      },
      {
        id: "medusa/sidebar",
        name: "Admin sidebar",
        line: "Store menu, search and the pages of the current section.",
      },
    ],
  },
  {
    id: "docs",
    label: "Docs",
    product: "Docmost",
    site: "docmost",
    light: "noon",
    alt: "A page in a team wiki: a tree of pages, the text with a formatting toolbar, and comments",
    parts: [
      {
        id: "docmost/formatting-toolbar",
        name: "Formatting toolbar",
        line: "Floats over the selected text.",
      },
      {
        id: "docmost/comment-thread",
        name: "Comment thread",
        line: "Replies beside the page.",
      },
      {
        id: "docmost/page-tree",
        name: "Page tree",
        line: "Pages inside pages, one Tab stop, arrow keys to move.",
      },
      {
        id: "docmost/space-switcher",
        name: "Space switcher",
        line: "Search the team's spaces and switch.",
      },
    ],
  },
];

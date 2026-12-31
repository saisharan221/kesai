// The Kesai changelog. To publish an entry, add it to the TOP of `CHANGELOG` and merge: /changelog,
// /changelog/rss.xml and the admin "Draft email" picker all read this list. `details` is the small
// Markdown subset in `lib/markdown.ts` (lists, **bold**, `code`, [links](/path)).

export const CHANGELOG_TAGS = {
  mcp: "MCP",
  design: "Design workflow",
  teardowns: "Teardowns",
  catalog: "Catalog",
  fix: "Fix",
} as const;
export type ChangelogTag = keyof typeof CHANGELOG_TAGS;

export interface ChangelogEntry {
  /** Stable, URL-safe: `YYYY-MM-DD-short-name`. Used as the anchor and RSS guid. */
  id: string;
  /** ISO date (UTC) the change shipped. */
  date: string;
  tag: ChangelogTag;
  title: string;
  /** One sentence for the list, RSS and the email preview line. */
  summary: string;
  details: string;
}

export const CHANGELOG: readonly ChangelogEntry[] = [
  {
    id: "2026-12-31-components-by-size",
    date: "2026-12-31",
    tag: "catalog",
    title: "Every comparison, by size",
    summary:
      "Below the live previews, a table lists every component by its gzipped size, with what it is built on, the packages it adds and its licence.",
    details: [
      "- See it on [date pickers](/compare/date-picker#in-numbers) or [toasts](/compare/toast#in-numbers).",
      "- [Component search](/docs/component-search) shows how your agent finds one by size, licence or headless library.",
      "- [Libraries](/libraries) now lists every library from A to Z.",
    ].join("\n"),
  },
  {
    id: "2026-12-31-sections-by-kind",
    date: "2026-12-31",
    tag: "catalog",
    title: "Landing-page sections, by kind",
    summary:
      "333 sections of shipped open-source sites, each with how it is built and where its code is.",
    details: [
      "- [Sections](/sections) shows a few of each kind, in the order a landing page has them.",
      "- Every kind has a page of its own, such as [hero sections](/sections?kind=hero) and [bento grids](/sections?kind=bento).",
      "- Over MCP, `find_sections` finds the ones that suit a page, and `get_section` gives your agent the specs and source of one.",
    ].join("\n"),
  },
  {
    id: "2026-12-30-real-product-ui",
    date: "2026-12-30",
    tag: "design",
    title: "Kesai is now about real product UI",
    summary:
      "Your agent studies real screens, builds with their parts and checks the page it made. The site and the MCP server now start there.",
    details: [
      "- The [homepage](/) is new. Pick a day in one booking page and see it in the look of four made-up brands, carry a card across a board by keyboard, and switch eight AI habits on and off.",
      "- [How it works](/design) follows one run from its prompt to the finished dashboard, with the prompt, the code and what the check found.",
      "- `get_design_playbook` tells agents to install a real part before writing one, and `find_references` lists the parts of every screen it returns.",
      "- [The skill](/skill) has a page of its own, where you can read every file before you add it.",
      "- [30 signs of AI slop](/design/tells) draws each one next to its fix.",
      "- Comparing component libraries stays. It has its own section on the homepage, and every comparison is at [/compare](/compare).",
    ].join("\n"),
  },
  {
    id: "2026-12-30-parts-on-kesai",
    date: "2026-12-30",
    tag: "teardowns",
    title: "Product parts run on kesai.dev",
    summary:
      "A part's page can now run it, show its keyboard checks and give one command that installs it with its licence.",
    details: [
      "- Every part is compared with the original in each state, and driven by keyboard, before it is offered.",
      "- A person signs off each part. They open one by one at [Teardowns](/sites).",
      "- Parts of products under the AGPL are written from scratch and MIT-licensed, so they fit closed-source apps.",
    ].join("\n"),
  },
  {
    id: "2026-12-30-previews-that-show-something",
    date: "2026-12-30",
    tag: "catalog",
    title: "Comparisons without the empty previews",
    summary:
      "Previews that rendered an empty box, an error or no styles are out of the comparisons until they are rebuilt.",
    details: [
      "- Tiles are as tall as the component in them, and previews follow the page's light or dark theme.",
      "- On a phone a tile goes in close on its component, about as large as it really is. Try it, and the live preview lays itself out for a phone.",
      "- Hidden components keep their page and their install command.",
      "- The type cards on [/compare](/compare) and [/components](/components) use pictures that show the component.",
      "- [Search](/search) shows the components it finds instead of a list of names.",
    ].join("\n"),
  },
  {
    id: "2026-12-09-references-from-teardowns",
    date: "2026-12-09",
    tag: "design",
    title: "Design references now come only from open-source teardowns",
    summary:
      "`find_references` returns screens from products we've taken apart, each with measured specs and the components behind it.",
    details: [
      "- Every reference links to its teardown, so your agent can open the real part and the components it matches.",
      "- Public-page captures are gone; what's left is curated, sourced and licensed for study.",
      "- Ask for a pattern (`dashboard`, `settings`, `table`…) and pick 2–3 that differ, as the playbook says.",
    ].join("\n"),
  },
  {
    id: "2026-12-09-teardowns",
    date: "2026-12-09",
    tag: "teardowns",
    title: "Teardowns: 15 real products, taken apart",
    summary:
      "Umami, Cal.com, Plane, Twenty, Formbricks and ten more, each part matched to installable open-source components.",
    details: [
      "- Browse at [/sites](/sites): every screen is annotated part by part, with live kits you can play with.",
      "- Each part lists the closest components on Kesai and what the product actually builds it with, with sources.",
      "- Over MCP, `get_site` and `find_components_like` give your agent the same map.",
    ].join("\n"),
  },
  {
    id: "2026-12-08-faster-mcp",
    date: "2026-12-08",
    tag: "mcp",
    title: "Faster MCP responses from warm caches",
    summary:
      "Catalog and reference reads now hit a per-isolate cache, and `check_design` loads its inputs in parallel.",
    details: [
      "- Repeat calls skip the database round trip for five minutes.",
      "- `check_design` fetches references, the design session and a fresh upload token at the same time.",
    ].join("\n"),
  },
  {
    id: "2026-12-07-libraries-and-previews",
    date: "2026-12-07",
    tag: "catalog",
    title: "Steadier compare previews and three new libraries",
    summary:
      "Every library now appears in comparisons, and previews settle before they're measured.",
    details: [
      "- Previews wait for fonts and animations before the screenshot, so sizes stop jumping.",
      "- Three more libraries are in the catalog and on [/compare](/compare).",
    ].join("\n"),
  },
  {
    id: "2026-12-07-search-fixes",
    date: "2026-12-07",
    tag: "fix",
    title: "Search handles every word",
    summary:
      "`search_components` no longer trips on queries like `constructor` or `__proto__`; Open Graph images refresh on deploy.",
    details: [
      "- Words that collide with JavaScript object keys are treated as plain search terms.",
      "- Link previews pick up new Open Graph images straight away.",
    ].join("\n"),
  },
  {
    id: "2026-12-03-design-playbook",
    date: "2026-12-03",
    tag: "design",
    title: "Design playbook and check_design",
    summary:
      "Agents get a references-first design workflow, and `check_design` audits the rendered page for the tells of generated UI.",
    details: [
      "- `get_design_playbook` walks your agent through brief, references, specs, build and states.",
      "- `check_design` measures the page your agent built (contrast, truncation, overlap, spacing, the 30 tells) and says what to fix.",
      "- See the workflow at [/design](/design) and every tell at [/design/tells](/design/tells).",
    ].join("\n"),
  },
  {
    id: "2026-12-03-six-component-types",
    date: "2026-12-03",
    tag: "catalog",
    title: "Six new component types to compare",
    summary: "Sidebar, command menu, chart, date range picker, dropdown menu and toast.",
    details:
      "Each type renders live across libraries with measured size, primitives and licence. Start at [/components](/components).",
  },
];

export function changelogEntry(id: string): ChangelogEntry | undefined {
  return CHANGELOG.find((entry) => entry.id === id);
}

export function formatChangelogDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

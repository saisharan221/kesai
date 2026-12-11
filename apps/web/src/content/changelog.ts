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

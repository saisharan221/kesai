// The pages made of data, as Markdown. Coding agents ask for a page this way (their fetch tools send
// `Accept: text/markdown`), so /compare/date-picker answers with the comparison itself, not with a
// note about where to find it. Which page loads what is in page-markdown.server.ts.
import { type CompareEntry, midSentence, plural, repoUrl } from "@cc/core";
import type { SectionKind, SectionRecord, SectionSource } from "@cc/core/sections";
import type {
  ComparePageData,
  CompareSetSummary,
  ComponentDetail,
  ComponentTypePageData,
  ComponentTypeSummary,
  LibraryDetail,
  LibrarySummary,
} from "./catalog.server.ts";
import { comparisonFacts } from "./compare-metadata.ts";
import { componentAbout, componentName } from "./component-copy.ts";
import { EXTRACTABILITY_LABELS, fileLines, specLabel } from "./sections.ts";
import type { PartView, SitePage, SitesGallery } from "./sites.server.ts";
import { partSlug, sitePath } from "./sites.ts";

export interface PageMarkdown {
  title: string;
  body: string;
}

/** Where the site and its MCP server live, without a trailing slash. */
export interface MarkdownContext {
  siteUrl: string;
  mcpUrl: string;
}

/** Rows a table may have: a type page has up to 240, which no agent needs to read at once. */
const MAX_ROWS = 60;
/** Sections under each kind on /sections, which has more than three hundred. */
const MAX_OF_A_KIND = 12;

const cell = (text: string) => text.replace(/\s+/g, " ").replace(/[\\|]/g, "\\$&").trim();
const code = (text: string) => (text ? `\`${cell(text)}\`` : "");
const link = (text: string, url: string) => `[${cell(text)}](${url})`;
const kb = (size: number | null) => (size === null ? "" : `${size} KB`);
/** One text from its lines; a line that is null or false is left out, an empty one is a gap. */
const lines = (...parts: (string | null | false | undefined)[]) =>
  parts.filter((p) => p !== null && p !== false && p !== undefined).join("\n");
/** "- Label: value", or nothing when there is no value. */
const fact = (label: string, value: string | null | undefined) =>
  value ? `- ${label}: ${value}` : null;

function table(head: readonly string[], rows: readonly (readonly string[])[]): string {
  const row = (cells: readonly string[]) => `| ${cells.join(" | ")} |`;
  return [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");
}

/** "Radix UI + Vaul", "no JavaScript", or nothing for one written without a headless library. */
const base = (e: CompareEntry) =>
  e.facts.primitives.join(" + ") ||
  (e.adapter === "html" ? "no JavaScript" : "no headless library");

function entriesTable(entries: readonly CompareEntry[], { siteUrl }: MarkdownContext): string {
  return table(
    ["Component", "Library", "Built on", "Gzipped", "Licence", "Install"],
    entries
      .slice(0, MAX_ROWS)
      .map((e) => [
        link(e.title, `${siteUrl}${e.componentUrl}`),
        link(e.library, `${siteUrl}${e.libraryUrl}`),
        cell(base(e)),
        kb(e.sizeKB),
        cell(e.licence),
        code(e.install),
      ]),
  );
}

const rest = (shown: number, all: number, where: string) =>
  all > shown ? `\n${all - shown} more on ${where}.` : null;

export function comparisonPage(
  { type, label, libraryCount, entries, siblings }: ComparePageData,
  ctx: MarkdownContext,
): PageMarkdown {
  const page = `${ctx.siteUrl}/compare/${type}`;
  return {
    title: `${label}: ${plural(libraryCount, "library", "libraries")} compared`,
    body: lines(
      `# ${label}: ${plural(libraryCount, "library", "libraries")} compared`,
      "",
      comparisonFacts(label, entries).join(" "),
      "",
      entriesTable(entries, ctx),
      rest(MAX_ROWS, entries.length, page),
      "",
      `Every name links to a live preview with its source. Over MCP, \`compare_components\` with \`{ "type": "${type}" }\` on ${ctx.mcpUrl} adds pictures and packages.`,
      ...(siblings.length
        ? [
            "",
            "## Other comparisons",
            "",
            ...siblings.map(
              (s) =>
                `- ${link(s.label, `${ctx.siteUrl}/compare/${s.type}`)}, ${plural(s.libraryCount, "library", "libraries")}`,
            ),
          ]
        : []),
    ),
  };
}

export function typePage(
  { type, label, libraryCount, previewCount, compareCount, entries }: ComponentTypePageData,
  ctx: MarkdownContext,
): PageMarkdown {
  const title = `${label} components from ${plural(libraryCount, "library", "libraries")}`;
  return {
    title,
    body: lines(
      `# ${title}`,
      "",
      `${plural(previewCount, "live preview")}, the best-known libraries first.${
        compareCount ? ` One per library, side by side: ${ctx.siteUrl}/compare/${type}` : ""
      }`,
      "",
      entriesTable(entries, ctx),
      rest(Math.min(MAX_ROWS, entries.length), previewCount, `${ctx.siteUrl}/components/${type}`),
    ),
  };
}

export function libraryPage(
  { library: l, previews, items, compareTypes }: LibraryDetail,
  ctx: MarkdownContext,
): PageMarkdown {
  const shown = new Set(previews.map((p) => p.item));
  const others = items.filter((i) => !shown.has(i.name)).map((i) => i.name);
  return {
    title: `${l.name}: ${previews.length ? plural(previews.length, "component") : "component library"}`,
    body: lines(
      `# ${l.name}`,
      ...(l.description ? ["", l.description] : []),
      "",
      fact("Licence", l.licence),
      fact("Price", l.pricing),
      fact("Framework", l.framework),
      fact("Installs through", l.adapterLabel),
      fact(
        "Code",
        l.repo && `${repoUrl(l.repo)}${l.stars ? ` (${l.stars.toLocaleString("en")} stars)` : ""}`,
      ),
      fact("Website", l.homepage),
      l.archived && "- Its repository is archived.",
      ...(previews.length
        ? [
            "",
            "## Components with a live preview",
            "",
            table(
              ["Component", "Type", "Built on", "Gzipped", "Install"],
              previews
                .slice(0, MAX_ROWS)
                .map((e) => [
                  link(e.title, `${ctx.siteUrl}${e.componentUrl}`),
                  e.componentType && e.componentType !== "other" ? e.componentType : "",
                  cell(base(e)),
                  kb(e.sizeKB),
                  code(e.install),
                ]),
            ),
            rest(MAX_ROWS, previews.length, `${ctx.siteUrl}/libraries/${l.slug}`),
          ]
        : ["", "No live previews yet."]),
      ...(others.length ? ["", "## Also in this library", "", others.map(code).join(", ")] : []),
      ...(compareTypes.length
        ? [
            "",
            "## Compared with other libraries",
            "",
            ...compareTypes.map((t) => `- ${link(t.label, `${ctx.siteUrl}/compare/${t.type}`)}`),
          ]
        : []),
    ),
  };
}

export function componentPage(
  { entry: e, description, componentType, typeLabel, sameType, compareCount }: ComponentDetail,
  ctx: MarkdownContext,
): PageMarkdown {
  const type = componentType === "other" ? null : typeLabel;
  const title = componentName(e);
  return {
    title,
    body: lines(
      `# ${title}`,
      "",
      componentAbout({ title: e.title, library: e.library, type }, description),
      "",
      fact("Library", link(e.library, `${ctx.siteUrl}${e.libraryUrl}`)),
      fact("Licence", e.licence),
      fact("Install", code(e.install)),
      fact("Built on", base(e)),
      fact("Gzipped", kb(e.sizeKB)),
      fact("npm packages", e.facts.packages.join(", ")),
      fact("Running on its own", e.path),
      fact("Source files, as JSON", e.sourceFile),
      fact("Picture", e.thumbs.card || e.thumbs.light),
      fact("Credit", [e.author, e.homepage].filter(Boolean).join(", ")),
      ...(sameType.length
        ? [
            "",
            `## Other ${midSentence(typeLabel)} components`,
            "",
            entriesTable(sameType, ctx),
            compareCount > 0 &&
              `\nAll of them side by side: ${ctx.siteUrl}/compare/${componentType}`,
          ]
        : []),
    ),
  };
}

const partLine = (part: PartView, site: string, ctx: MarkdownContext) => {
  const kit = part.teardown?.kit;
  return lines(
    `- ${link(part.label, `${ctx.siteUrl}${sitePath(site, part.key)}`)}${part.summary ? `: ${part.summary}` : ""}`,
    kit && `  Install (${kit.licence}): ${code(kit.installCmd)}`,
  );
};

export function productPage({ site: s, parts }: SitePage, ctx: MarkdownContext): PageMarkdown {
  const t = s.teardown;
  return {
    title: `${s.name} teardown`,
    body: lines(
      `# ${s.name}, part by part`,
      "",
      s.summary,
      "",
      // "AGPL-3.0: copying binds…" follows a label here, so its own colon goes.
      fact("The product's licence", t?.copy.reason.replace(": ", ", ")),
      fact("Code", t && `${t.repo}, at ${t.version.tag}`),
      fact("Website", s.url),
      fact("Its design system", s.designMd ? `${ctx.siteUrl}${sitePath(s.slug)}/design.md` : null),
      "",
      "## Parts",
      "",
      ...parts.map((p) => partLine(p, s.slug, ctx)),
      "",
      `Over MCP, \`get_build_kit\` on ${ctx.mcpUrl} says how to wire each one.`,
    ),
  };
}

export function partPage(
  { site: s }: SitePage,
  part: PartView,
  ctx: MarkdownContext,
): PageMarkdown {
  const kit = part.teardown?.kit;
  const source = part.teardown?.source;
  const checks = part.teardown?.verification?.behaviour.checks ?? [];
  const failed = checks.filter((c) => !c.pass);
  const title = `${part.label} from ${s.name}`;
  return {
    title,
    body: lines(
      `# ${title}`,
      ...(part.summary ? ["", part.summary] : []),
      "",
      fact("Install", kit && code(kit.installCmd)),
      fact("Licence of the code you install", kit?.licence),
      fact("Credit to keep", kit?.credit),
      fact("The product's own licence", s.teardown?.licence),
      fact("In the product's source", source?.url),
      checks.length > 0 &&
        `- Keyboard and screen reader checks passed: ${checks.length - failed.length} of ${checks.length}`,
      ...(kit?.fixes.length
        ? ["", "## What it fixes", "", ...kit.fixes.map((f) => `- ${f.check}: ${f.note}`)]
        : []),
      ...(part.matches.length
        ? [
            "",
            "## Closest open-source components",
            "",
            ...part.matches.map(
              (m) => `- ${link(`${m.library} ${m.title}`, `${ctx.siteUrl}${m.componentUrl}`)}`,
            ),
          ]
        : []),
      "",
      `Over MCP: \`get_build_kit\` with \`{ "site": "${s.slug}", "part": "${part.key}" }\` has the wiring, \`get_part_dossier\` its states and measurements.`,
    ),
  };
}

export function teardownsPage({ sites, parts }: SitesGallery, ctx: MarkdownContext): PageMarkdown {
  return {
    title: "Teardowns",
    body: lines(
      "# Teardowns",
      "",
      "Real products taken apart into working parts, each with its licence and an install command.",
      "",
      ...(sites.length
        ? sites.map(
            (s) =>
              `- ${link(s.name, `${ctx.siteUrl}${sitePath(s.slug)}`)}, ${plural(s.partCount, "part")}: ${s.summary}`,
          )
        : [
            `None is open yet. Until then, \`find_references\` on ${ctx.mcpUrl} has the products' whole screens to study.`,
          ]),
      ...(parts.length
        ? [
            "",
            "## By type",
            "",
            ...[...new Map(parts.map((p) => [p.type, p.typeLabel]))].map(
              ([type, label]) => `- ${link(label, `${ctx.siteUrl}/sites/patterns/${type}`)}`,
            ),
          ]
        : []),
    ),
  };
}

/** One type across products; null when no product has it. */
export function patternPage(
  type: string,
  { parts }: SitesGallery,
  ctx: MarkdownContext,
): PageMarkdown | null {
  const rows = parts.filter((p) => p.type === type);
  const [first] = rows;
  if (!first) return null;
  const title = `${first.typeLabel} in real products`;
  return {
    title,
    body: lines(
      `# ${title}`,
      "",
      ...rows.map(
        (p) =>
          `- ${link(`${p.siteName}: ${p.label}`, `${ctx.siteUrl}${sitePath(p.site, partSlug(p.key))}`)}${p.teardown ? `, ${p.teardown.kit?.licence ?? p.teardown.licence}` : ""}`,
      ),
      "",
      `The open-source components of this type: ${ctx.siteUrl}/compare/${type}`,
    ),
  };
}

export interface SectionsOfKind {
  kind: SectionKind;
  label: string;
  sections: readonly SectionRecord[];
}

export function sectionsPage(kinds: readonly SectionsOfKind[], ctx: MarkdownContext): PageMarkdown {
  const page = `${ctx.siteUrl}/sections`;
  return {
    title: "Landing-page sections",
    body: lines(
      "# Landing-page sections",
      "",
      "Real sections from shipped open-source sites, each with how it is built, its measurements and its source lines.",
      "",
      `Over MCP, \`find_sections\` on ${ctx.mcpUrl} finds the ones that suit a page.`,
      ...kinds.flatMap(({ kind, label, sections }) => [
        "",
        `## ${label}`,
        "",
        ...sections
          .slice(0, MAX_OF_A_KIND)
          .map((s) => `- ${link(s.name, `${page}/${s.slug}`)}, ${s.site.name}`),
        rest(MAX_OF_A_KIND, sections.length, `${page}?kind=${kind}`),
      ]),
    ),
  };
}

export function sectionPage(
  s: SectionRecord,
  { kindLabel, source }: { kindLabel: string; source: SectionSource | null },
  ctx: MarkdownContext,
): PageMarkdown {
  const { site } = s;
  const needs = source ? [...source.deps, ...(source.tailwind ? ["Tailwind CSS"] : [])] : [];
  return {
    title: `${s.name}, from ${site.name}`,
    body: lines(
      `# ${s.name}`,
      "",
      fact("Site", link(site.name, site.url)),
      fact("Kind", kindLabel),
      fact("Reuse", EXTRACTABILITY_LABELS[s.extractability]),
      fact("Licence", `${site.licence}. Keep its notice when you reuse the code.`),
      fact("Code", `https://github.com/${site.repo}/tree/${site.sha}`),
      fact("Picture", `${ctx.siteUrl}${s.image}`),
      "",
      "## Why it works",
      "",
      s.whyItWorks,
      "",
      "## How it's built",
      "",
      s.technique,
      "",
      "## Specs",
      "",
      ...Object.entries(s.specs).map(([key, value]) => fact(specLabel(key), value)),
      "",
      "## Source files",
      "",
      ...s.files.map((f) => `- ${link(f.path, f.url)}, ${fileLines(f)}`),
      "",
      "## Dependencies",
      "",
      ...(s.deps.length
        ? s.deps.map((d) => `- ${d}`)
        : ["None beyond the framework it is written in."]),
      "",
      "## What to strip",
      "",
      s.extractabilityWhy,
      ...(s.strip.length ? ["", ...s.strip.map((item) => `- ${item}`)] : []),
      ...(source
        ? [
            "",
            "## Cleaned source",
            "",
            `The mechanism with the brand material removed.${needs.length ? ` Needs ${needs.join(", ")}.` : ""}`,
            ...source.files.flatMap((f) => [
              "",
              `### ${f.path}`,
              "",
              `\`\`\`${f.path.split(".").pop()}`,
              f.code.trimEnd(),
              "```",
            ]),
          ]
        : []),
    ),
  };
}

export function comparisonsPage(
  sets: readonly CompareSetSummary[],
  ctx: MarkdownContext,
): PageMarkdown {
  return {
    title: "Compare components",
    body: lines(
      "# Compare components",
      "",
      "One component type at a time, live from many open-source libraries, with size, base, licence and install command.",
      "",
      ...sets.map(
        (s) =>
          `- ${link(s.label, `${ctx.siteUrl}/compare/${s.type}`)}, ${plural(s.libraryCount, "library", "libraries")}`,
      ),
    ),
  };
}

export function typesPage(
  types: readonly ComponentTypeSummary[],
  ctx: MarkdownContext,
): PageMarkdown {
  return {
    title: "Components by type",
    body: lines(
      "# Components by type",
      "",
      ...types.map(
        (t) =>
          `- ${link(t.label, `${ctx.siteUrl}/components/${t.type}`)}, ${plural(t.previewCount, "live preview")} from ${plural(t.libraryCount, "library", "libraries")}`,
      ),
    ),
  };
}

export function librariesPage(
  libraries: readonly LibrarySummary[],
  ctx: MarkdownContext,
): PageMarkdown {
  const live = libraries.filter((l) => l.previewCount > 0);
  return {
    title: "Component libraries",
    body: lines(
      "# Component libraries",
      "",
      `${live.length} open-source libraries with live previews, out of ${libraries.length} in the index. Search all of them with \`${ctx.siteUrl}/.well-known/search?q={query}\`.`,
      "",
      table(
        ["Library", "Previews", "Framework", "Licence", "Stars"],
        live.map((l) => [
          link(l.name, `${ctx.siteUrl}/libraries/${l.slug}`),
          String(l.previewCount),
          cell(l.framework ?? ""),
          cell(l.licence),
          l.stars ? l.stars.toLocaleString("en") : "",
        ]),
      ),
    ),
  };
}

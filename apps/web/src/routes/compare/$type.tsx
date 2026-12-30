import {
  type CompareEntry,
  type CompareSearchParams,
  compareSearchSchema,
  LEAD_TYPES,
  TYPE_GROUPS,
  typeGroup,
  typeLabel,
} from "@cc/core";
import { avatar, button, chip, chipCount, cn, Icon } from "@cc/ui";
import { usePostHog } from "@posthog/react";
import {
  createFileRoute,
  Link,
  type SearchSchemaInput,
  stripSearchParams,
} from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Breadcrumbs,
  CompareGrid,
  type CompareState,
  crumbLink,
} from "../../components/CompareGrid.tsx";
import { SeenIn } from "../../components/sites/SeenIn.tsx";
import { compareAgentPrompt } from "../../lib/agent-prompts.ts";
import { fetchComparePage } from "../../lib/catalog.functions.ts";
import { comparisonMetadata } from "../../lib/compare-metadata.ts";
import { POSTHOG_ENABLED } from "../../lib/posthog.ts";
import {
  breadcrumbJsonLd,
  canonicalUrl,
  encodePathSegment,
  jsonLdScript,
  seo,
} from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { fetchSeenIn } from "../../lib/sites.functions.ts";
import { copyText } from "../../lib/store.ts";

// Keep canonical URLs clean: default-valued params are omitted from the URL.
const SEARCH_DEFAULTS = compareSearchSchema.parse({});

/** Every param is optional in links; invalid values fall back to defaults when parsed. */
type CompareSearchInput = Partial<CompareSearchParams> & SearchSchemaInput;

export const Route = createFileRoute("/compare/$type")({
  validateSearch: (search: CompareSearchInput) => compareSearchSchema.parse(search),
  search: { middlewares: [stripSearchParams(SEARCH_DEFAULTS)] },
  loader: async ({ params }) => {
    const [page, seenIn] = await Promise.all([
      fetchComparePage({ data: { type: params.type } }),
      // The strip is optional: a bad type or a database without sites just hides it.
      fetchSeenIn({ data: { type: params.type } }).catch(() => []),
    ]);
    return { ...page, seenIn };
  },
  head: ({ params, loaderData }) => {
    const page = loaderData?.page;
    const label = page?.label ?? typeLabel(params.type);
    const path = `/compare/${encodePathSegment(params.type)}`;
    const libCount = page?.libraryCount ?? 0;
    const { title, description } = comparisonMetadata({
      type: params.type,
      label,
      libraryCount: libCount,
      entries: page?.entries ?? [],
    });
    const scripts = [
      jsonLdScript(
        breadcrumbJsonLd(site.SITE_URL, [
          { name: "Compare", path: "/compare" },
          { name: label, path },
        ]),
      ),
    ];
    if (page?.entries.length) {
      scripts.push(jsonLdScript(itemListOf(title, page.entries)));
    }
    return {
      ...seo({ siteUrl: site.SITE_URL, siteName: site.SITE_NAME, title, description, path }),
      scripts,
    };
  },
  component: CompareType,
});

function itemListOf(name: string, entries: CompareEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: entries.length,
    itemListElement: entries.map((e, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "SoftwareSourceCode",
        name: `${e.library} ${e.title}`,
        url: canonicalUrl(site.SITE_URL, e.componentUrl),
        ...(e.homepage ? { codeRepository: e.homepage } : {}),
        license: e.licence,
        programmingLanguage: e.adapter === "html" ? "HTML" : "TypeScript",
        ...(e.author ? { author: { "@type": "Person", name: e.author } } : {}),
      },
    })),
  };
}

interface SwitcherType {
  type: string;
  label: string;
  libraryCount: number;
}

/** Every compared type in one stable order (most compared first), so pills don't jump around. */
function switcherTypes(
  type: string,
  label: string,
  libraryCount: number,
  siblings: SwitcherType[],
): SwitcherType[] {
  const lead = (t: string) => {
    const i = LEAD_TYPES.indexOf(t);
    return i === -1 ? Number.POSITIVE_INFINITY : i;
  };
  const all = siblings.some((s) => s.type === type)
    ? siblings
    : [...siblings, { type, label, libraryCount }];
  return [...all].sort(
    (a, b) =>
      lead(a.type) - lead(b.type) ||
      b.libraryCount - a.libraryCount ||
      a.label.localeCompare(b.label),
  );
}

/** One-click jump between compared types; the current one stays centred in view. */
function TypeSwitcher({ current, types }: { current: string; types: SwitcherType[] }) {
  const railRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rail = railRef.current;
    const pill = rail?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!rail || !pill) return;
    // Scroll the rail only (scrollIntoView would also move the page).
    rail.scrollLeft = pill.offsetLeft - rail.clientWidth / 2 + pill.offsetWidth / 2;
  }, [current]);
  return (
    <nav aria-label="Compared component types" className="-mx-[var(--frame-x)] mt-8 lg:hidden">
      <div
        ref={railRef}
        className="relative flex gap-2 overflow-x-auto px-[var(--frame-x)] pb-1 [mask-image:linear-gradient(to_right,transparent,#000_var(--frame-x),#000_calc(100%-var(--frame-x)),transparent)] [scrollbar-width:none]"
      >
        {types.map((t) => {
          const on = t.type === current;
          return (
            <Link
              key={t.type}
              to="/compare/$type"
              params={{ type: t.type }}
              aria-current={on ? "page" : undefined}
              className={chip(on)}
            >
              {t.label}
              <span className={chipCount(on)}>{t.libraryCount}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

interface Fact {
  label: string;
  value: string;
}

/** Measured facts about this field, each naming where it comes from. Shown as one quiet row under
 *  the title: they inform the choice but are not the thing being compared. */
function atAGlance(entries: CompareEntry[]): Fact[] {
  const sized = entries
    .filter(
      (e): e is CompareEntry & { sizeKB: number } => typeof e.sizeKB === "number" && e.sizeKB > 0,
    )
    .sort((a, b) => a.sizeKB - b.sizeKB);
  const lightest = sized[0];
  const tally = new Map<string, number>();
  for (const e of entries) {
    const bases = e.facts.primitives.length
      ? e.facts.primitives
      : [e.adapter === "html" ? "No JavaScript" : "Plain React"];
    for (const p of bases) tally.set(p, (tally.get(p) ?? 0) + 1);
  }
  const [base, baseCount] = [...tally].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  const open = entries.filter((e) => /MIT|Apache|BSD|ISC|MPL/i.test(e.licence)).length;
  const out: Fact[] = [];
  if (lightest)
    out.push({ label: "Lightest", value: `${lightest.library}, ${lightest.sizeKB} KB` });
  if (base) out.push({ label: "Most built on", value: `${base} (${baseCount})` });
  out.push({ label: "Open-source licence", value: `${open} of ${entries.length}` });
  return out;
}

function CompareType() {
  const { type } = Route.useParams();
  const { page, dbConfigured, seenIn } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const posthog = usePostHog();
  const label = page?.label ?? typeLabel(type);
  const entries = page?.entries ?? [];
  const libCount = page?.libraryCount ?? 0;
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const promptTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(promptTimer.current), []);

  const copyPrompt = () => {
    const prompt = compareAgentPrompt(type, label, {
      siteUrl: site.SITE_URL,
      mcpUrl: site.MCP_URL,
      githubRepo: site.GITHUB_REPO,
    });
    copyText(prompt, `Agent prompt copied for ${label}`);
    setCopiedPrompt(true);
    clearTimeout(promptTimer.current);
    promptTimer.current = setTimeout(() => setCopiedPrompt(false), 1800);
    if (POSTHOG_ENABLED) {
      posthog?.capture("agent_prompt_copied", {
        surface: "compare_page",
        component_type: type,
        library_count: libCount,
      });
    }
  };

  const state = useMemo<CompareState>(
    () => ({
      view: search.view,
      mode: search.mode,
      filter: search.filter,
      only: search.only,
      pick: search.pick ? search.pick.split(",").filter(Boolean) : [],
    }),
    [search.view, search.mode, search.filter, search.only, search.pick],
  );
  const onStateChange = useCallback(
    (patch: Partial<CompareState>) => {
      const { pick, ...rest } = patch;
      navigate({
        search: (prev) => ({
          ...prev,
          ...rest,
          ...(pick ? { pick: pick.length ? pick.join(",") : undefined } : {}),
        }),
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );

  const marks = [...new Map(entries.filter((e) => e.logo).map((e) => [e.lib, e])).values()].slice(
    0,
    5,
  );
  const group = TYPE_GROUPS.find((g) => g.id === typeGroup(type));
  const siblings = (page?.siblings ?? []).filter((s) => group && typeGroup(s.type) === group.id);
  const switcher = useMemo(
    () => switcherTypes(type, label, libCount, page?.siblings ?? []),
    [type, label, libCount, page?.siblings],
  );

  return (
    <>
      <section className="frame pt-10 pb-10 sm:pt-14 lg:pt-10 lg:pb-8">
        <Breadcrumbs
          className="mb-5 lg:hidden"
          trail={[
            <Link key="compare" to="/compare" className={crumbLink}>
              Compare
            </Link>,
          ]}
          current={label}
        />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-4xl leading-none font-medium tracking-[-0.035em] sm:text-5xl lg:text-4xl">
            {label}
          </h1>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={copyPrompt}
              className={button("secondary", "md")}
              data-tip="Paste into Claude Code, Cursor or any coding agent"
            >
              <Icon name={copiedPrompt ? "check" : "sparkle"} size={15} />
              {copiedPrompt ? "Prompt copied" : "Copy agent prompt"}
            </button>
          )}
        </div>
        {libCount > 0 && (
          <dl className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3 text-meta">
            <div className="flex items-center gap-2.5">
              <span className="flex -space-x-2" aria-hidden="true">
                {marks.map((e) => (
                  <img
                    key={e.lib}
                    src={e.logo ?? ""}
                    alt=""
                    width={24}
                    height={24}
                    className={cn(avatar, "size-6")}
                    title={e.library}
                  />
                ))}
              </span>
              <dt className="sr-only">Libraries</dt>
              <dd className="text-fg-muted">
                <span className="font-medium text-fg tabular-nums">{libCount}</span> libraries
              </dd>
            </div>
            {atAGlance(entries).map((f) => (
              <div key={f.label} className="flex items-baseline gap-2">
                <dt className="text-fg-subtle">{f.label}</dt>
                <dd className="text-fg tabular-nums">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {switcher.length > 1 && <TypeSwitcher current={type} types={switcher} />}
      </section>

      {entries.length === 0 ? (
        <>
          <section className="frame">
            <div className="hairline flex flex-col items-start gap-4 rounded-stage p-8 sm:p-12">
              <h2 className="text-2xl font-semibold tracking-[-0.03em]">
                No live {label.toLowerCase()} previews yet
              </h2>
              <p className="max-w-2xl text-fg-muted">
                {dbConfigured
                  ? "If you maintain a library that has one, submit it: it appears here after its first build."
                  : "This deployment has no database configured, so there's nothing to compare yet."}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link to="/compare" className={button("secondary", "md")}>
                  All comparisons
                </Link>
                <Link to="/submit" className={button("ghost", "md")}>
                  Submit a library
                </Link>
              </div>
            </div>
          </section>
          <SeenIn parts={seenIn} typeLabel={label} />
        </>
      ) : (
        <>
          <div className="frame relative">
            <CompareGrid
              entries={entries}
              typeLabel={label}
              variant="page"
              state={state}
              onStateChange={onStateChange}
            />
          </div>
          <SeenIn parts={seenIn} typeLabel={label} />
          <section
            className="frame mt-24 grid gap-x-12 gap-y-6 md:grid-cols-[14rem_1fr]"
            aria-labelledby="about"
          >
            <h2 id="about" className="text-xl font-semibold tracking-[-0.025em]">
              About this comparison
            </h2>
            <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-fg-muted">
              <p>
                {entries.length} {label.toLowerCase()} entries from {libCount} libraries, each
                rendered from its own source in its own default styling.
              </p>
              <p>
                Entries are ordered featured first, then by registry ranking, then by name, with
                retro and novelty styles after the rest. We never rank by taste. Copied code always
                keeps a header with the library, author, licence and source.
              </p>
            </div>
          </section>
          {type === "chart" && (
            <section
              className="frame mt-24 grid gap-x-12 gap-y-6 md:grid-cols-[14rem_1fr]"
              aria-labelledby="chart-selection"
            >
              <h2 id="chart-selection" className="text-xl font-semibold tracking-[-0.025em]">
                How to choose a React chart component
              </h2>
              <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-fg-muted">
                <p>
                  Choose a chart component by the data you need to explain, the interactions your
                  users need and the dependencies already in your app. Use the live comparisons to
                  inspect presentation, then open each entry’s details to compare its engine,
                  packages, files, licence and install command.
                </p>
                <ul className="list-disc space-y-3 pl-5">
                  <li>
                    <b className="font-medium text-fg">For an existing Recharts app:</b> compare the
                    shadcn/ui, Hexta UI and Ballmac entries. Their listed packages include Recharts;
                    check the package versions against your project before installing.
                  </li>
                  <li>
                    <b className="font-medium text-fg">For a simpler visual:</b> inspect entries such
                    as Evil Charts or Panelo, whose details list no additional packages. Read the
                    source to check that the chart supports your actual data and interaction
                    requirements.
                  </li>
                  <li>
                    <b className="font-medium text-fg">For a dashboard:</b> test labels, tooltips,
                    resizing and empty states with realistic data. Provide a text summary or a{" "}
                    <a
                      href="/compare/data-table"
                      className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent"
                    >
                      data table
                    </a>{" "}
                    so the chart is not the only way to understand the result.
                  </li>
                </ul>
                <h3 className="mb-3 font-semibold text-fg">
                  Read size and dependency details together
                </h3>
                <p>
                  The displayed gzipped size is a comparison input, not a prediction of your app’s
                  final bundle. Check the listed packages and source files, then measure a
                  production build in your own project. A small demo and a full charting integration
                  may serve different purposes.
                </p>
                <p>
                  Before adopting an entry, follow its source link, review its licence and confirm
                  the data formats and interactions you need. The comparison order is not a
                  recommendation that the first entry is the best chart for your project.
                </p>
              </div>
            </section>
          )}
        </>
      )}

      {group && siblings.length > 0 && (
        <nav
          className="frame mt-20 grid gap-x-12 gap-y-6 md:grid-cols-[14rem_1fr]"
          aria-labelledby="more"
        >
          <h2 id="more" className="text-xl font-semibold tracking-[-0.025em]">
            More {group.label.toLowerCase()}
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {siblings.map((s) => (
              <Link
                key={s.type}
                to="/compare/$type"
                params={{ type: s.type }}
                className={chip(false)}
              >
                {s.label}
                <Icon name="arrowRight" size={13} className="text-fg-subtle" />
              </Link>
            ))}
            <Link to="/compare" className={chip(false, "text-fg")}>
              All comparisons
            </Link>
          </div>
        </nav>
      )}
    </>
  );
}

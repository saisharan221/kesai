import { typeLabel } from "@cc/core";
import { patternLabel, SCREEN_PATTERNS } from "@cc/core/sites";
import { button, chip, chipCount, Icon } from "@cc/ui";
import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router";
import { useMemo } from "react";
import { PairCard } from "../../components/sites/PairCard.tsx";
import { darkPartFor, TeardownCard } from "../../components/sites/TeardownCard.tsx";
import { breadcrumbJsonLd, itemListJsonLd, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { fetchSites } from "../../lib/sites.functions.ts";
import type { GalleryPart, SiteSummary } from "../../lib/sites.server.ts";
import { isVerified, teardownTotals } from "../../lib/teardown.ts";

interface SitesSearch {
  /** A component type: browse real parts of that type instead of products. */
  type?: string;
  /** A screen pattern: products with a reviewed screen of that kind. */
  pattern?: string;
}

const DESCRIPTION =
  "Open-source product UI taken apart, part by part: Twenty's command menu, Excalidraw's help dialog and more, each with its source, states and behaviour checks, and a licence-safe kit you can install.";

export const Route = createFileRoute("/sites/")({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput): SitesSearch =>
    typeof search.type === "string" && /^[a-z0-9-]{1,40}$/.test(search.type)
      ? { type: search.type }
      : typeof search.pattern === "string" &&
          (SCREEN_PATTERNS as readonly string[]).includes(search.pattern)
        ? { pattern: search.pattern }
        : {},
  loader: () => fetchSites(),
  head: ({ loaderData }) => {
    const list = loaderData?.sites ?? [];
    return {
      ...seo({
        siteUrl: site.SITE_URL,
        siteName: site.SITE_NAME,
        title: "Teardowns: real product UI, part by part",
        description: DESCRIPTION,
        path: "/sites",
      }),
      scripts: [
        jsonLdScript(breadcrumbJsonLd(site.SITE_URL, [{ name: "Teardowns", path: "/sites" }])),
        ...(list.length
          ? [
              jsonLdScript(
                itemListJsonLd(
                  site.SITE_URL,
                  "Product UI, part by part",
                  list.map((s) => ({ name: s.name, path: `/sites/${s.slug}` })),
                ),
              ),
            ]
          : []),
      ],
    };
  },
  component: SitesIndex,
});

/** Component types with a teardown, each linking to its pattern page (every product's version). */
function TypeLinks({ types }: { types: { type: string; count: number }[] }) {
  // Chips of "1" add nothing: they wait until a component has two or more products.
  if (!types.some((t) => t.count >= 2)) return null;
  return (
    <nav aria-labelledby="by-component" className="mt-16">
      <h2 id="by-component" className="text-xl font-semibold tracking-[-0.025em]">
        Parts by component
      </h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {types.map((t) => (
          <li key={t.type}>
            <Link to="/sites/patterns/$type" params={{ type: t.type }} className={chip(false)}>
              {typeLabel(t.type)}
              <span className={chipCount(false)}>{t.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * A product's card lines, counted over its teardown parts:
 * "3 parts, 1 kit ready" and, muted, "23 of 29 keyboard checks pass". Zero counts are left out.
 */
function cardLines(
  s: SiteSummary,
  parts: readonly GalleryPart[],
): { lead: string; detail: string | null } {
  const t = teardownTotals(parts);
  const kits = parts.filter((p) => p.teardown?.kit).length;
  const count = t.parts === 1 && s.hero ? s.hero.label : `${t.parts} parts`;
  const lead = kits ? `${count}, ${kits} ${kits === 1 ? "kit" : "kits"} ready` : count;
  const detail = t.keyboard
    ? `${t.keyboard.pass} of ${t.keyboard.total} keyboard checks pass`
    : null;
  return { lead, detail };
}

function SitesIndex() {
  const { sites, parts, dbConfigured } = Route.useLoaderData();
  const { type, pattern } = Route.useSearch();
  // Only component types with a teardown; the count is how many products show one.
  const types = useMemo(() => {
    const counts = new Map<string, Set<string>>();
    for (const p of parts) {
      counts.set(p.type, (counts.get(p.type) ?? new Set()).add(p.site));
    }
    return [...counts]
      .map(([t, sites]) => ({ type: t, count: sites.size }))
      .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));
  }, [parts]);
  // Reviewed first, then in review.
  const deep = sites
    .filter((s) => s.hero)
    .sort((a, b) => Number(isVerified(b.teardown?.gate)) - Number(isVerified(a.teardown?.gate)));
  // ?type= and ?pattern= still work as links (search, screen notes): a flat list of real parts.
  const filter = type
    ? { label: `${typeLabel(type)} in real products`, parts: parts.filter((p) => p.type === type) }
    : pattern
      ? {
          label: `${patternLabel(pattern)} screens`,
          parts: sites.filter((s) => s.patterns.includes(pattern)).flatMap((s) => s.hero ?? []),
        }
      : null;

  return (
    <div className="frame pt-14 pb-16 lg:pt-10 [&_:focus-visible]:outline-fg">
      <h1 className="text-5xl leading-none font-medium tracking-[-0.045em] sm:text-6xl lg:text-4xl lg:tracking-[-0.035em]">
        Teardowns
      </h1>
      <p className="mt-4 text-lg text-fg-muted lg:mt-3 lg:text-ui">
        Real product UI, part by part, with a kit to install.
      </p>

      {sites.length === 0 ? (
        <div className="hairline mt-12 flex flex-col items-start gap-4 rounded-stage p-8 sm:p-12">
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">No sites published yet</h2>
          <p className="max-w-2xl text-fg-muted">
            {dbConfigured
              ? "Sites appear here once their screenshots and reviewed parts are published."
              : "This deployment has no database configured, so there are no sites to show."}
          </p>
          <Link to="/compare" className={button("secondary", "md")}>
            Compare components
          </Link>
        </div>
      ) : (
        <>
          {filter ? (
            <>
              <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-xl font-semibold tracking-[-0.025em]">{filter.label}</h2>
                <Link
                  to="/sites"
                  search={{}}
                  className="inline-flex items-center gap-2 text-meta font-medium text-fg-muted hover:text-fg"
                >
                  All products
                  <Icon name="arrowRight" size={13} />
                </Link>
              </div>
              {filter.parts.length ? (
                <ul className="mt-6 grid gap-x-8 gap-y-14 md:grid-cols-2">
                  {filter.parts.map((p, i) => (
                    <li key={`${p.site}/${p.key}`} className="min-w-0">
                      <PairCard part={p} title={p.siteName} eager={i < 2} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-6 text-fg-muted">Nothing reviewed here yet.</p>
              )}
            </>
          ) : (
            <>
              {deep.length > 0 && (
                <ul aria-label="Teardowns" className="mt-12 grid gap-x-5 gap-y-12 md:grid-cols-2">
                  {deep.map((s, i) => {
                    const own = parts.filter((p) => p.site === s.slug);
                    return s.hero && s.teardown ? (
                      <li key={s.slug} className="min-w-0">
                        <TeardownCard
                          slug={s.slug}
                          name={s.name}
                          logo={s.logo}
                          part={s.hero}
                          darkPart={darkPartFor(s.hero, own)}
                          reviewed={isVerified(s.teardown.gate)}
                          {...cardLines(s, own)}
                          eager={i === 0}
                          heading="h2"
                        />
                      </li>
                    ) : null;
                  })}
                </ul>
              )}
              <TypeLinks types={types} />
            </>
          )}

          <p className="mt-20">
            <Link
              to="/about/methodology"
              className="inline-flex min-h-11 items-center gap-2 text-ui text-fg-muted transition-colors hover:text-fg"
            >
              How we capture and credit
              <Icon name="arrowRight" size={13} />
            </Link>
          </p>
        </>
      )}
    </div>
  );
}

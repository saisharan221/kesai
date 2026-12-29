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

/** For search results: names the first products, so the line stays true as more are published. */
function describe(list: readonly SiteSummary[]): string {
  if (!list.length)
    return "Working UI parts from real open-source products, each with its code and licence. The first ones are in review; try them on the homepage.";
  const names = list.slice(0, 3).map((s) => s.name);
  const last = names.pop();
  const products = names.length ? `${names.join(", ")} and ${last}` : last;
  return `Working UI parts from ${products}. See each one running, then install its code with one command. Every part names its licence.`;
}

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
        title: "Teardowns: UI parts from real products, with the code",
        description: describe(list),
        path: "/sites",
        noindex: Boolean(loaderData) && list.length === 0,
      }),
      scripts: [
        jsonLdScript(breadcrumbJsonLd(site.SITE_URL, [{ name: "Teardowns", path: "/sites" }])),
        ...(list.length
          ? [
              jsonLdScript(
                itemListJsonLd(
                  site.SITE_URL,
                  "UI parts from real products",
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

/** A product's card line: "9 parts to install", "12 parts, 7 to install", or its one part's name. */
function cardLine(s: SiteSummary, parts: readonly GalleryPart[]): string {
  const total = teardownTotals(parts).parts;
  const ready = parts.filter((p) => p.teardown?.kit).length;
  if (total === 1 && s.hero) return s.hero.label;
  if (!ready) return `${total} parts`;
  return ready === total ? `${total} parts to install` : `${total} parts, ${ready} to install`;
}

function SitesIndex() {
  const { sites, parts } = Route.useLoaderData();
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
        Real open-source products, taken apart into parts your agent can install.
      </p>

      {sites.length === 0 ? (
        <section className="mt-16 flex max-w-xl flex-col items-start">
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">
            The first parts are in review
          </h2>
          <p className="mt-3 mb-8 text-fg-muted">
            A person signs off every part before you can install it. Until then, try them running on
            the homepage.
          </p>
          <Link to="/" className={button("primary", "md")}>
            Try them
          </Link>
        </section>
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
                          lead={cardLine(s, own)}
                          eager={i === 0}
                          heading="span"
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

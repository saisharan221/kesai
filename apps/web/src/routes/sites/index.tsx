import { typeLabel } from "@cc/core";
import { patternLabel, SCREEN_PATTERNS } from "@cc/core/sites";
import { button, chip, chipCount, Icon } from "@cc/ui";
import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router";
import { useMemo } from "react";
import { CropStage } from "../../components/sites/Crop.tsx";
import { EarlierToggle } from "../../components/sites/EarlierToggle.tsx";
import { PairCard } from "../../components/sites/PairCard.tsx";
import { SiteLogo } from "../../components/sites/SiteLogo.tsx";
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
  /** Also list earlier (legacy) captures, which are hidden by default. */
  earlier?: true;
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
        : search.earlier === true || search.earlier === 1 || search.earlier === "1"
          ? { earlier: true }
          : {},
  loader: () => fetchSites(),
  head: ({ loaderData }) => {
    const list = loaderData?.sites ?? [];
    return {
      ...seo({
        siteUrl: site.SITE_URL,
        siteName: site.SITE_NAME,
        title: "Sites: real product UI, part by part",
        description: DESCRIPTION,
        path: "/sites",
      }),
      scripts: [
        jsonLdScript(breadcrumbJsonLd(site.SITE_URL, [{ name: "Sites", path: "/sites" }])),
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
  if (!types.length) return null;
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
 * "Command menu: 1 kit, source traced, 6 states, keyboard checks 7 of 9, 3 graded matches."
 * Counted over teardowns only (legacy parts are hidden); zero counts are left out.
 */
function totalsLine(s: SiteSummary, parts: readonly GalleryPart[]): string {
  const shown = parts.filter((p) => !p.legacy);
  const t = teardownTotals(shown);
  const kits = shown.filter((p) => p.teardown?.kit).length;
  const lead = t.parts === 1 && s.hero ? s.hero.label : `${t.parts} parts`;
  const facts = [
    kits ? `${kits} ${kits === 1 ? "kit" : "kits"}` : null,
    t.traced === t.parts ? "source traced" : `source traced for ${t.traced} of ${t.parts}`,
    t.states ? `${t.states} ${t.states === 1 ? "state" : "states"}` : null,
    t.keyboard ? `keyboard checks ${t.keyboard.pass} of ${t.keyboard.total}` : null,
    t.graded ? `${t.graded} graded ${t.graded === 1 ? "match" : "matches"}` : null,
  ].filter(Boolean);
  return `${lead}: ${facts.join(", ")}.`;
}

/**
 * A teardown on the index: the product's lead part, large, and one line of what's inside,
 * counted from its parts. "In review" until the stored gate passes.
 */
function TeardownCard({
  site: s,
  parts,
  eager,
}: {
  site: SiteSummary;
  parts: readonly GalleryPart[];
  eager: boolean;
}) {
  const t = s.teardown;
  if (!t || !s.hero) return null;
  return (
    <Link
      to="/sites/$slug"
      params={{ slug: s.slug }}
      search={{ part: s.hero.key }}
      className="group flex min-w-0 flex-col gap-3 rounded-card outline-offset-4"
    >
      <CropStage
        crop={s.hero.crop}
        alt={`${s.name}: ${s.hero.label}`}
        eager={eager}
        pad="p-6"
        className="aspect-[16/10] shadow-tile transition-shadow duration-200 group-hover:shadow-lift"
      />
      <span className="min-w-0 px-1">
        <span className="flex min-w-0 items-center gap-2">
          <SiteLogo name={s.name} logo={s.logo} size={16} />
          <span className="truncate text-ui font-medium text-fg">{s.name}</span>
          <span className="shrink-0 text-meta text-fg-muted">
            {isVerified(t.gate) ? "Reviewed" : "In review"}
          </span>
        </span>
        <span className="mt-1 block text-ui text-fg-muted">{totalsLine(s, parts)}</span>
      </span>
    </Link>
  );
}

/** A site captured before teardowns: public pages, one representative part. */
function EarlierCapture({ site: s }: { site: SiteSummary }) {
  if (!s.hero) return null;
  return (
    <Link
      to="/sites/$slug"
      params={{ slug: s.slug }}
      search={{ part: s.hero.key }}
      className="group flex min-w-0 flex-col gap-3 rounded-card outline-offset-4"
    >
      <CropStage
        crop={s.hero.crop}
        alt={`${s.name}: ${s.hero.label}`}
        pad="p-3"
        className="aspect-[4/3] shadow-tile transition-shadow duration-200 group-hover:shadow-lift"
      />
      <span className="min-w-0 px-1">
        <span className="flex min-w-0 items-center gap-2">
          <SiteLogo name={s.name} logo={s.logo} size={16} />
          <span className="truncate text-sm font-medium text-fg">{s.name}</span>
        </span>
        <span className="block truncate text-meta text-fg-muted">
          {s.partCount} {s.partCount === 1 ? "part" : "parts"},{" "}
          {s.teardown ? "in review" : "public pages"}
        </span>
      </span>
    </Link>
  );
}

function SitesIndex() {
  const { sites, parts, dbConfigured } = Route.useLoaderData();
  const { type, pattern, earlier: showEarlier } = Route.useSearch();
  // Only component types with a teardown; the count is how many products show one.
  const types = useMemo(() => {
    const counts = new Map<string, Set<string>>();
    for (const p of parts) {
      if (!p.legacy) counts.set(p.type, (counts.get(p.type) ?? new Set()).add(p.site));
    }
    return [...counts]
      .map(([t, sites]) => ({ type: t, count: sites.size }))
      .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));
  }, [parts]);
  // Teardowns only (reviewed first, then in review); legacy captures wait behind a link.
  const deep = sites
    .filter((s) => !s.legacy && s.hero)
    .sort((a, b) => Number(isVerified(b.teardown?.gate)) - Number(isVerified(a.teardown?.gate)));
  const earlier = sites.filter((s) => !deep.includes(s));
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
        Sites
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-fg-muted lg:mt-2 lg:text-ui">
        Open-source products taken apart: each part's source, states and behaviour, next to the
        component you can install to build it.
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
                  className="inline-flex items-center gap-1.5 text-meta font-medium text-fg-muted hover:text-fg"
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
                <section aria-labelledby="teardowns" className="mt-12">
                  <h2 id="teardowns" className="text-xl font-semibold tracking-[-0.025em]">
                    Teardowns
                  </h2>
                  <ul className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
                    {deep.map((s, i) => (
                      <li key={s.slug} className="col-span-2 min-w-0">
                        <TeardownCard
                          site={s}
                          parts={parts.filter((p) => p.site === s.slug)}
                          eager={i === 0}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <TypeLinks types={types} />
              {earlier.length > 0 && (
                <div className="mt-16">
                  <EarlierToggle shown={Boolean(showEarlier)} count={earlier.length} />
                </div>
              )}
              {showEarlier && earlier.length > 0 && (
                <section aria-labelledby="earlier" className="mt-8">
                  <h2 id="earlier" className="text-xl font-semibold tracking-[-0.025em]">
                    Earlier captures
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm text-fg-muted">
                    Public-page captures from before teardowns: no source links, states or graded
                    matches yet.
                  </p>
                  <ul className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
                    {earlier.map((s) => (
                      <li key={s.slug} className="min-w-0">
                        <EarlierCapture site={s} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}

          <p className="mt-20 max-w-xl text-meta text-fg-muted">
            Teardowns are captured from a self-hosted build of each product's own source at a pinned
            commit; earlier captures from public pages. Every product is credited and linked, with
            personal details blurred. Every Confirmed or Likely claim links to its source. Products
            can ask for removal through{" "}
            <Link to="/submit" className="underline decoration-line-strong underline-offset-4">
              Submit
            </Link>
            .
          </p>
        </>
      )}
    </div>
  );
}

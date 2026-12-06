import { typeLabel } from "@cc/core";
import { patternLabel, SCREEN_PATTERNS } from "@cc/core/sites";
import { button, chip, chipCount, Icon } from "@cc/ui";
import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router";
import { useMemo } from "react";
import { CropStage } from "../../components/sites/Crop.tsx";
import { PairCard } from "../../components/sites/PairCard.tsx";
import { SiteLogo } from "../../components/sites/SiteLogo.tsx";
import { GradeBadge, LicenceNote } from "../../components/sites/Teardown.tsx";
import { breadcrumbJsonLd, itemListJsonLd, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { fetchSites } from "../../lib/sites.functions.ts";
import type { GalleryPart, SiteSummary } from "../../lib/sites.server.ts";
import { isVerified } from "../../lib/teardown.ts";

interface SitesSearch {
  /** A component type: browse real parts of that type instead of products. */
  type?: string;
  /** A screen pattern: products with a reviewed screen of that kind. */
  pattern?: string;
}

const DESCRIPTION =
  "Real product UI, part by part: Grafana's time range picker, Plausible's range calendar and more, each next to the closest open-source component you can install, with what the product builds it with.";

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

/** Component types with enough real parts to be worth browsing (3 or more). */
const MIN_TYPE_PARTS = 3;

function TypeLinks({ types }: { types: { type: string; count: number }[] }) {
  if (!types.length) return null;
  return (
    <nav aria-labelledby="by-component" className="mt-20">
      <h2 id="by-component" className="text-xl font-semibold tracking-[-0.025em]">
        Parts by component
      </h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {types.map((t) => (
          <li key={t.type}>
            <Link to="/sites" search={{ type: t.type }} className={chip(false)}>
              {typeLabel(t.type)}
              <span className={chipCount(false)}>{t.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** One real part on the index: its crop, its name and how well the catalogue covers it. */
function PartTile({ part, eager }: { part: GalleryPart; eager: boolean }) {
  const grade = part.teardown?.grade ?? null;
  return (
    <Link
      to="/sites/$slug"
      params={{ slug: part.site }}
      search={{ part: part.key }}
      className="group flex min-w-0 flex-col gap-2.5 rounded-card outline-offset-4"
    >
      <CropStage
        crop={part.crop}
        alt={`${part.siteName}: ${part.label}`}
        eager={eager}
        pad="p-5"
        className="aspect-[4/3] shadow-tile transition-shadow duration-200 group-hover:shadow-lift"
      />
      <span className="flex min-w-0 items-start justify-between gap-3 px-1">
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-fg">{part.label}</span>
          <span
            className="block truncate text-meta text-fg-subtle"
            title={part.match ? `Closest: ${part.match.library} ${part.match.title}` : undefined}
          >
            {part.match
              ? `${part.typeLabel}, closest: ${part.match.library}`
              : `${part.typeLabel}, no match`}
          </span>
        </span>
        {grade && <GradeBadge grade={grade} className="mt-0.5" />}
      </span>
    </Link>
  );
}

/** A teardown: the product, what was captured and under which licence, then its parts. */
function Teardown({ site: s, first }: { site: SiteSummary; first: boolean }) {
  const t = s.teardown;
  if (!t) return null;
  return (
    <article aria-labelledby={`site-${s.slug}`} className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div className="min-w-0 max-w-2xl">
          <h2 id={`site-${s.slug}`} className="flex items-center gap-2.5">
            <SiteLogo name={s.name} logo={s.logo} size={24} />
            <Link
              to="/sites/$slug"
              params={{ slug: s.slug }}
              search={{}}
              className="text-2xl font-medium tracking-[-0.03em] text-fg hover:underline hover:decoration-line-strong hover:underline-offset-4"
            >
              {s.name}
            </Link>
          </h2>
          <p className="mt-2 text-sm text-fg-muted">{s.summary}</p>
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <div>
            <dt className="text-meta text-fg-subtle">Captured</dt>
            <dd className="text-fg tabular-nums">
              {t.version.tag}, {t.captureMethod === "self-hosted" ? "self-hosted" : "public"}
            </dd>
          </div>
          <div>
            <dt className="text-meta text-fg-subtle">Depth</dt>
            <dd className="text-fg tabular-nums">
              {s.partCount} parts, {s.stateCount} states
            </dd>
          </div>
          <div>
            <dt className="text-meta text-fg-subtle">Licence</dt>
            <dd>
              <LicenceNote licence={t.licence} copy={t.copy} />
            </dd>
          </div>
        </dl>
      </div>
      <ul className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {s.showcase.map((p, i) => (
          <li key={p.key} className="min-w-0">
            <PartTile part={p} eager={first && i < 3} />
          </li>
        ))}
      </ul>
    </article>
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
      className="group flex min-w-0 flex-col gap-2.5 rounded-card outline-offset-4"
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
        <span className="block truncate text-meta text-fg-subtle">
          {s.partCount} {s.partCount === 1 ? "part" : "parts"},{" "}
          {s.teardown ? "in review" : "public pages"}
        </span>
      </span>
    </Link>
  );
}

function SitesIndex() {
  const { sites, parts, dbConfigured } = Route.useLoaderData();
  const { type, pattern } = Route.useSearch();
  const types = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of parts) counts.set(p.type, (counts.get(p.type) ?? 0) + 1);
    return [...counts]
      .map(([t, count]) => ({ type: t, count }))
      .filter((t) => t.count >= MIN_TYPE_PARTS)
      .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));
  }, [parts]);
  // Verified teardowns (stored gate passed) lead; everything else follows, compact.
  const deep = sites.filter((s) => isVerified(s.teardown?.gate));
  const earlier = sites.filter((s) => !isVerified(s.teardown?.gate));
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
                <div className="mt-12 flex flex-col gap-20">
                  {deep.map((s, i) => (
                    <Teardown key={s.slug} site={s} first={i === 0} />
                  ))}
                </div>
              )}
              {earlier.length > 0 && (
                <section aria-labelledby="earlier" className={deep.length ? "mt-24" : "mt-12"}>
                  <h2 id="earlier" className="text-xl font-semibold tracking-[-0.025em]">
                    Earlier captures
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm text-fg-muted">
                    Public-page captures from before teardowns, and teardowns still in review. None
                    pass the teardown gate yet, so source links, states or graded matches may be
                    missing.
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
              <TypeLinks types={types} />
            </>
          )}

          <p className="mt-20 max-w-2xl text-meta text-fg-subtle">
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

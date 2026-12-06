import { humanizeSlug } from "@cc/core";
import { button, buttonRow, chip, cn, Icon } from "@cc/ui";
import { createFileRoute, Link, notFound, type SearchSchemaInput } from "@tanstack/react-router";
import { type ReactNode, useCallback } from "react";
import { Breadcrumbs, crumbLink } from "../../components/CompareGrid.tsx";
import { CropStage } from "../../components/sites/Crop.tsx";
import { Claim, MatchSection, PartDetails } from "../../components/sites/Inspector.tsx";
import { SiteLogo } from "../../components/sites/SiteLogo.tsx";
import { StateStage } from "../../components/sites/StateStage.tsx";
import { LicenceNote } from "../../components/sites/Teardown.tsx";
import { useRovingRow } from "../../components/sites/useRovingRow.ts";
import { breadcrumbJsonLd, canonicalUrl, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { fetchSitePage } from "../../lib/sites.functions.ts";
import type { PartView, SitePage, SiteSummary } from "../../lib/sites.server.ts";
import { captureDate, shortUrl, sitePath } from "../../lib/sites.ts";
import { captureLine, isVerified, repoLabel } from "../../lib/teardown.ts";

interface SiteSearch {
  /** `<screen>/<part>`: the selected part, shareable. */
  part?: string;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const KEY = /^[a-z0-9-]{1,60}\/[a-z0-9-]{1,60}$/;

export const Route = createFileRoute("/sites/$slug")({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput): SiteSearch =>
    typeof search.part === "string" && KEY.test(search.part) ? { part: search.part } : {},
  loader: async ({ params }) => {
    if (!SLUG.test(params.slug)) throw notFound();
    const result = await fetchSitePage({ data: { slug: params.slug } });
    if (result.dbConfigured && !result.page) throw notFound();
    return result;
  },
  head: ({ params, loaderData }) => {
    const page = loaderData?.page;
    const name = page?.site.name ?? humanizeSlug(params.slug);
    const path = sitePath(params.slug);
    const lead =
      page?.parts.find((p) => `${params.slug}/${p.key}` === page.site.hero) ?? page?.parts[0];
    const description = page
      ? `${page.site.summary} ${page.parts.length} parts of ${name}, each next to the closest open-source component to build it.`
      : undefined;
    const image = lead?.crop ?? null;
    return {
      ...seo({
        siteUrl: site.SITE_URL,
        siteName: site.SITE_NAME,
        title: `${name} UI, part by part`,
        description,
        path,
        ...(image
          ? { image: image.light, imageWidth: image.width, imageHeight: image.height }
          : {}),
      }),
      scripts: [
        jsonLdScript(
          breadcrumbJsonLd(site.SITE_URL, [
            { name: "Sites", path: "/sites" },
            { name, path },
          ]),
        ),
        ...(page
          ? [
              jsonLdScript({
                "@context": "https://schema.org",
                "@type": "CollectionPage",
                name: `${name} UI, part by part`,
                url: canonicalUrl(site.SITE_URL, path),
                ...(description ? { description } : {}),
                about: { "@type": "SoftwareApplication", name, url: page.site.url },
                image: page.screens.map((s) => s.imageLight),
              }),
            ]
          : []),
      ],
    };
  },
  component: SitePageView,
});

/** Every part of the site as a chip (name, then type): one row, arrow keys move between them. */
function PartChips({
  parts,
  selected,
  onSelect,
}: {
  parts: readonly PartView[];
  selected: string;
  onSelect: (key: string) => void;
}) {
  const { ref, onKeyDown } = useRovingRow<HTMLDivElement>(
    parts.map((p) => p.key),
    selected,
    onSelect,
  );
  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label="Parts"
      onKeyDown={onKeyDown}
      className="-mx-[var(--frame-x)] flex gap-2 overflow-x-auto px-[var(--frame-x)] pb-1 [mask-image:linear-gradient(to_right,transparent,#000_var(--frame-x),#000_calc(100%-var(--frame-x)),transparent)] [scrollbar-width:none]"
    >
      {parts.map((p) => {
        const on = p.key === selected;
        return (
          <button
            key={p.key}
            type="button"
            data-key={p.key}
            aria-pressed={on}
            title={p.typeLabel}
            tabIndex={on ? 0 : -1}
            onClick={() => onSelect(p.key)}
            className={chip(on)}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

/** One fact in the product header: a quiet label over its value. */
function Fact({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={cn("min-w-0", wide && "col-span-2 lg:col-span-1")}>
      <dt className="text-meta text-fg-subtle">{label}</dt>
      <dd className="mt-1 min-w-0 text-sm text-fg">{children}</dd>
    </div>
  );
}

/**
 * Product, version, licence, how it was captured and what it's built with: the facts that decide
 * how far you can trust and reuse what's below, as one calm row instead of a wall of badges.
 */
function ProductHeader({ page }: { page: SitePage }) {
  const { site: s, parts, screens } = page;
  const t = s.teardown;
  const states = parts.reduce((n, p) => n + (p.teardown?.states.length ?? 0), 0);
  const firstCapture = screens
    .map((x) => x.capturedAt)
    .sort()
    .at(0);
  return (
    <header>
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 max-w-3xl">
          <div className="flex items-center gap-3">
            <SiteLogo name={s.name} logo={s.logo} size={24} />
            <h1 className="text-4xl leading-none font-medium tracking-[-0.04em] sm:text-6xl lg:text-4xl lg:tracking-[-0.035em]">
              {s.name}
            </h1>
          </div>
          <p className="mt-3 text-ui text-fg-muted sm:text-lg lg:text-ui">{s.summary}</p>
        </div>
        <div className={buttonRow}>
          {t && (
            <a
              href={t.repo}
              target="_blank"
              rel="noreferrer noopener"
              className={button("secondary", "sm")}
              data-tip="The source this teardown was read from"
            >
              <Icon name="github" size={14} />
              {repoLabel(t.repo)}
            </a>
          )}
          <a
            href={s.url}
            target="_blank"
            rel="noreferrer noopener"
            className={button("secondary", "sm", "tip-end")}
            data-tip={`Open ${s.name} in a new tab`}
          >
            {shortUrl(s.url)}
            <Icon name="arrowUpRight" size={13} />
          </a>
        </div>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:gap-x-10 lg:mt-7 lg:grid-cols-[auto_auto_minmax(0,1fr)]">
        <Fact label="Captured">
          {t ? (
            <a
              href={`${t.repo}/tree/${t.version.commit}`}
              target="_blank"
              rel="noreferrer noopener"
              className="underline decoration-line-strong underline-offset-4 hover:decoration-fg"
            >
              {captureLine(t)}
            </a>
          ) : (
            <>Public pages{firstCapture ? `, ${captureDate(firstCapture)}` : ""}</>
          )}
          <span className="block text-meta text-fg-subtle">
            {parts.length} {parts.length === 1 ? "part" : "parts"}
            {t ? `, ${states} states` : ", not traced to source yet"}
            {t && !isVerified(t.gate) && ", in review"}
            {t?.seed && (
              <span title={t.seed.description} className="cursor-help">
                , fictional data
              </span>
            )}
          </span>
        </Fact>
        {t && (
          <Fact label="Licence">
            <LicenceNote licence={t.licence} copy={t.copy} />
          </Fact>
        )}
        {s.builtWith.length > 0 && (
          <Fact label="Built with" wide>
            <span className="flex flex-wrap gap-x-5 gap-y-1">
              {s.builtWith.map((c) => (
                <Claim key={c.name} claim={c} />
              ))}
            </span>
          </Fact>
        )}
      </dl>
    </header>
  );
}

/** Other sites as a light row: each one's hero part and name. */
function MoreSites({ sites }: { sites: readonly SiteSummary[] }) {
  if (!sites.length) return null;
  return (
    <section aria-labelledby="more-sites" className="mt-24">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="more-sites" className="text-xl font-semibold tracking-[-0.025em]">
          More sites
        </h2>
        <Link
          to="/sites"
          search={{}}
          className="inline-flex min-h-6 items-center text-meta font-medium text-fg-muted hover:text-fg"
        >
          All sites
        </Link>
      </div>
      <ul className="-mx-[var(--frame-x)] mt-5 flex gap-4 overflow-x-auto px-[var(--frame-x)] pb-2 [scrollbar-width:none]">
        {sites.map((s) =>
          s.hero ? (
            <li key={s.slug} className="w-44 shrink-0 sm:w-48">
              <Link
                to="/sites/$slug"
                params={{ slug: s.slug }}
                search={{ part: s.hero.key }}
                className="group flex flex-col gap-2 rounded-card outline-none"
              >
                <CropStage
                  crop={s.hero.crop}
                  alt={`${s.name}: ${s.hero.label}`}
                  pad="p-3"
                  className="aspect-[4/3] shadow-tile transition-shadow duration-200 group-hover:shadow-lift group-focus-visible:shadow-[0_0_0_2px_var(--bg),0_0_0_4px_var(--fg)]"
                />
                <span className="px-1">
                  <span className="flex min-w-0 items-center gap-2">
                    <SiteLogo name={s.name} logo={s.logo} size={16} />
                    <span className="truncate text-ui font-medium text-fg">{s.name}</span>
                  </span>
                  <span className="block truncate text-meta text-fg-subtle">{s.hero.label}</span>
                </span>
              </Link>
            </li>
          ) : null,
        )}
      </ul>
    </section>
  );
}

function SitePageView() {
  const { slug } = Route.useParams();
  const { page, dbConfigured } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const parts = page?.parts ?? [];
  const hero = parts.find((p) => `${slug}/${p.key}` === page?.site.hero);
  // Something is always selected, so the answer is on screen before any click.
  const selected = parts.find((p) => p.key === search.part) ?? hero ?? parts[0] ?? null;
  const screen = page?.screens.find((s) => s.slug === selected?.screen) ?? page?.screens[0] ?? null;

  const select = useCallback(
    (key: string) => navigate({ search: { part: key }, replace: true, resetScroll: false }),
    [navigate],
  );

  if (!page || !screen) {
    return (
      <div className="frame pt-14 pb-16 lg:pt-10 [&_:focus-visible]:outline-fg">
        <h1 className="text-4xl font-medium tracking-[-0.035em]">{humanizeSlug(slug)}</h1>
        <div className="hairline mt-10 flex flex-col items-start gap-4 rounded-stage p-8">
          <p className="max-w-2xl text-fg-muted">
            {dbConfigured
              ? "This site isn't published."
              : "This deployment has no database configured, so there are no sites to show."}
          </p>
          <Link to="/sites" search={{}} className={button("secondary", "md")}>
            All sites
          </Link>
        </div>
      </div>
    );
  }

  const { site: s } = page;
  const screenParts = parts.filter((p) => p.screen === screen.slug);

  return (
    <div className="frame pt-10 pb-16 lg:pt-8 [&_:focus-visible]:outline-fg">
      <Breadcrumbs
        className="mb-5"
        trail={[
          <Link key="sites" to="/sites" search={{}} className={crumbLink}>
            Sites
          </Link>,
        ]}
        current={s.name}
      />
      <ProductHeader page={page} />

      {parts.length === 0 || !selected ? (
        <p className="mt-10 text-fg-muted">No reviewed parts yet.</p>
      ) : (
        <>
          {parts.length > 1 && (
            <div className="mt-10">
              <PartChips parts={parts} selected={selected.key} onSelect={select} />
            </div>
          )}

          <div className="mt-6 grid items-start gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(20rem,1fr)]">
            <PartDetails
              key={selected.key}
              siteSlug={s.slug}
              siteName={s.name}
              siteUrl={s.url}
              site={s.teardown}
              part={selected}
            />
            <div className="min-w-0 lg:sticky lg:top-6 lg:order-first">
              <StateStage
                key={selected.key}
                siteName={s.name}
                screen={screen}
                screenParts={screenParts}
                part={selected}
                onSelectPart={select}
              />
            </div>
          </div>

          <div className="mt-16">
            <MatchSection key={selected.key} siteName={s.name} part={selected} />
          </div>
        </>
      )}

      <MoreSites sites={page.more} />
    </div>
  );
}

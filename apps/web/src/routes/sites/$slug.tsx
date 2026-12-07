import { humanizeSlug } from "@cc/core";
import { button, buttonRow, cn, Icon } from "@cc/ui";
import { createFileRoute, Link, notFound, type SearchSchemaInput } from "@tanstack/react-router";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { Breadcrumbs, crumbLink } from "../../components/CompareGrid.tsx";
import {
  MatchSection,
  matchHeading,
  partPrompt,
  Row,
  Rows,
  SourceRows,
} from "../../components/sites/Inspector.tsx";
import { PartFacts } from "../../components/sites/PartFacts.tsx";
import { PartHero } from "../../components/sites/PartHero.tsx";
import { SiteLogo } from "../../components/sites/SiteLogo.tsx";
import { initialState, StateStage } from "../../components/sites/StateStage.tsx";
import { CheckIt, KitRows } from "../../components/sites/Steps.tsx";
import { breadcrumbJsonLd, canonicalUrl, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { fetchSitePage } from "../../lib/sites.functions.ts";
import type { PartView, SitePage } from "../../lib/sites.server.ts";
import { captureDate, shortUrl, sitePath } from "../../lib/sites.ts";
import { copyText } from "../../lib/store.ts";
import { repoLabel } from "../../lib/teardown.ts";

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
            { name: "Teardowns", path: "/sites" },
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

/**
 * The part's name as the page body's heading. With several parts, the names are links, one per
 * part's own URL (so each opens in a new tab), and the selected one is marked as the current page.
 */
function PartTabs({
  slug,
  parts,
  selected,
}: {
  slug: string;
  parts: readonly PartView[];
  selected: PartView;
}) {
  const name = "text-2xl leading-tight font-medium tracking-[-0.03em]";
  if (parts.length < 2) return <h2 className={cn(name, "text-fg")}>{selected.label}</h2>;
  return (
    <div>
      <nav aria-label="Parts">
        <ul className="-mx-(--frame-x) flex gap-x-8 overflow-x-auto px-(--frame-x) [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:gap-y-3 sm:overflow-visible sm:px-0">
          {parts.map((p) => {
            const on = p.key === selected.key;
            return (
              <li key={p.key} className="shrink-0">
                <Link
                  to="/sites/$slug"
                  params={{ slug }}
                  search={{ part: p.key }}
                  replace
                  resetScroll={false}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    name,
                    "inline-flex min-h-11 items-center rounded-mini whitespace-nowrap underline-offset-8 outline-offset-4 transition-colors max-sm:text-lg",
                    on
                      ? "text-fg underline decoration-fg decoration-2"
                      : "text-fg-muted hover:text-fg",
                  )}
                >
                  {p.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/** A titled block inside Details: a plain heading above its content. */
function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <h3 className="text-lg font-semibold tracking-[-0.02em] text-fg">{title}</h3>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** A match, or a reviewed "no match" (an empty search isn't "no match"). */
function hasMatchSection(part: PartView): boolean {
  return part.matches.length > 0 || Boolean(part.teardown?.noMatch);
}

/** "Reviewed 6 Dec 2026" or "In review": whether a person signed the part off. */
function reviewLine(part: PartView): string | null {
  const t = part.teardown;
  if (!t) return null;
  return t.gate?.pass ? `Reviewed ${captureDate(t.review?.at ?? t.gate.checkedAt)}` : "In review";
}

/** What Details holds, in a few words: "Source, states and 12 checks". */
function detailsLine(part: PartView): string {
  const t = part.teardown;
  const checks = t?.verification?.behaviour.checks.length ?? t?.a11y?.keyboard.length ?? 0;
  return checks ? `Source, states and ${checks} checks` : "Source and states";
}

/** The first sentence of the product's summary: what it is, in one line. */
function oneLine(text: string): string {
  return (text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text).trim();
}

/** Product name, its links and one line on what it is. */
function ProductHeader({ page }: { page: SitePage }) {
  const { site: s } = page;
  const t = s.teardown;
  return (
    <header>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <div className="flex min-w-0 items-center gap-3">
          <SiteLogo name={s.name} logo={s.logo} size={24} />
          <h1 className="text-4xl leading-none font-medium tracking-[-0.035em]">{s.name}</h1>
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
              <span className="max-sm:sr-only">{repoLabel(t.repo)}</span>
            </a>
          )}
          {s.designMd && (
            <a
              href={`${sitePath(s.slug)}/design.md`}
              target="_blank"
              rel="noreferrer noopener"
              className={button("secondary", "sm")}
              data-tip={`${s.name}'s design system, generated from its source`}
            >
              DESIGN.md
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
      <p className="mt-4 max-w-3xl text-ui text-fg-muted">{oneLine(s.summary)}</p>
    </header>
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

  // One selected state for the part, shared by States and the kit comparison in Details.
  const first = selected ? initialState(selected) : "";
  const [state, setState] = useState(first);
  useEffect(() => setState(first), [first]);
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
            All teardowns
          </Link>
        </div>
      </div>
    );
  }

  const { site: s } = page;
  const screenParts = parts.filter((p) => p.screen === screen.slug);
  const t = selected?.teardown ?? null;
  const review = selected ? reviewLine(selected) : null;

  return (
    <div className="frame pt-10 pb-24 lg:pt-8 [&_:focus-visible]:outline-fg">
      <Breadcrumbs
        className="mb-5"
        trail={[
          <Link key="sites" to="/sites" search={{}} className={crumbLink}>
            Teardowns
          </Link>,
        ]}
        current={s.name}
      />
      <ProductHeader page={page} />

      {!selected ? (
        <p className="mt-16 text-ui text-fg-muted">No reviewed parts yet.</p>
      ) : (
        <div className="mt-10 flex max-w-5xl min-w-0 flex-col gap-8 sm:mt-12">
          <PartTabs slug={slug} parts={parts} selected={selected} />
          {/* With several parts the names above are links; the selected one heads what follows. */}
          {parts.length > 1 && <h2 className="sr-only">{selected.label}</h2>}
          <PartHero key={selected.key} part={selected} screen={screen} siteName={s.name} />
          <PartFacts
            key={`facts-${selected.key}`}
            part={selected}
            siteName={s.name}
            site={s.teardown}
            onCopyPrompt={() =>
              copyText(
                partPrompt({
                  siteSlug: s.slug,
                  siteName: s.name,
                  siteUrl: s.url,
                  site: s.teardown,
                  part: selected,
                }),
                "Prompt copied",
              )
            }
          />
          <details className="group/details mt-4 border-t border-line pt-2">
            <summary className="-mx-3 flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-item px-3 text-ui font-medium text-fg transition-colors hover:bg-surface [&::-webkit-details-marker]:hidden">
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
                Details
                <span className="font-normal text-fg-muted">{detailsLine(selected)}</span>
              </span>
              <Icon
                name="chevronDown"
                size={18}
                className="shrink-0 text-fg-muted transition-transform duration-150 group-open/details:rotate-180"
              />
            </summary>
            <div className="flex flex-col gap-14 pt-8">
              <Block title="Source">
                <div className="flex flex-col gap-3">
                  <SourceRows site={s.teardown} part={selected} screen={screen} />
                  {t?.kit && <KitRows siteName={s.name} site={s.teardown} part={selected} />}
                  {review && (
                    <Rows>
                      <Row label="Review">{review}</Row>
                    </Rows>
                  )}
                </div>
              </Block>
              <Block title="States">
                <StateStage
                  key={selected.key}
                  siteName={s.name}
                  screen={screen}
                  screenParts={screenParts}
                  part={selected}
                  onSelectPart={select}
                  current={state}
                  onCurrent={setState}
                  source={
                    s.teardown?.version.commit
                      ? { repo: s.teardown.repo, commit: s.teardown.version.commit }
                      : null
                  }
                />
              </Block>
              {t?.kit && t.verification ? (
                <Block title="Kit against the original">
                  <CheckIt siteName={s.name} part={selected} current={state} onCurrent={setState} />
                </Block>
              ) : (
                hasMatchSection(selected) && (
                  <Block title={matchHeading(selected)}>
                    <MatchSection key={selected.key} siteName={s.name} part={selected} />
                  </Block>
                )
              )}
            </div>
          </details>
        </div>
      )}
    </div>
  );
}

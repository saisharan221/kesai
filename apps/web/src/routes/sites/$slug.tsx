import { humanizeSlug } from "@cc/core";
import { button, buttonRow, cn, Icon } from "@cc/ui";
import { createFileRoute, Link, notFound, type SearchSchemaInput } from "@tanstack/react-router";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { Breadcrumbs, crumbLink } from "../../components/CompareGrid.tsx";
import {
  Claim,
  MatchSection,
  matchHeading,
  PartIntro,
  SourceRows,
} from "../../components/sites/Inspector.tsx";
import { SiteLogo } from "../../components/sites/SiteLogo.tsx";
import { initialState, StateStage } from "../../components/sites/StateStage.tsx";
import { CheckIt, GetIt } from "../../components/sites/Steps.tsx";
import { useRovingRow } from "../../components/sites/useRovingRow.ts";
import { breadcrumbJsonLd, canonicalUrl, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { fetchSitePage } from "../../lib/sites.functions.ts";
import type { PartView, SitePage } from "../../lib/sites.server.ts";
import { captureDate, shortUrl, sitePath } from "../../lib/sites.ts";
import { isVerified, repoLabel } from "../../lib/teardown.ts";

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

/** The parts as large name tabs heading the page body: the name is said once, and it's the
 * switch. One tab stop; arrow keys move between them. */
function PartTabs({
  parts,
  selected,
  onSelect,
}: {
  parts: readonly PartView[];
  selected: PartView;
  onSelect: (key: string) => void;
}) {
  const { ref, onKeyDown } = useRovingRow<HTMLDivElement>(
    parts.map((p) => p.key),
    selected.key,
    onSelect,
  );
  const name = "text-2xl leading-tight font-medium tracking-[-0.03em]";
  if (parts.length < 2) return <p className={cn(name, "text-fg")}>{selected.label}</p>;
  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label="Parts"
      onKeyDown={onKeyDown}
      className="flex flex-wrap gap-x-8 gap-y-3"
    >
      {parts.map((p) => {
        const on = p.key === selected.key;
        return (
          <button
            key={p.key}
            type="button"
            data-key={p.key}
            aria-pressed={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onSelect(p.key)}
            className={cn(
              name,
              "rounded-mini text-left underline-offset-8 outline-offset-4 transition-colors",
              on ? "text-fg underline decoration-fg decoration-2" : "text-fg-muted hover:text-fg",
            )}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * One section of the part: a plain heading directly above its content (16px), so the label is
 * read with what it labels at any width. Sections are 64px apart, no dividers.
 */
function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="text-ui font-semibold text-fg">
        {title}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** "twenty-ui and React and Emotion", each name linked to its evidence. */
function ClaimList({ claims }: { claims: SitePage["site"]["builtWith"] }) {
  return (
    <>
      {claims.map((c, i) => (
        <span key={c.name}>
          {i > 0 && (i === claims.length - 1 ? " and " : ", ")}
          <Claim claim={c} />
        </span>
      ))}
    </>
  );
}

/**
 * Product name, one sentence, and one quiet line of facts. The repo and site links sit together
 * beside the name; version and licence belong to the source, so they're said there, once.
 */
function ProductHeader({ page }: { page: SitePage }) {
  const { site: s, screens } = page;
  const t = s.teardown;
  const firstCapture = screens
    .map((x) => x.capturedAt)
    .sort()
    .at(0);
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
              {repoLabel(t.repo)}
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
      <p className="mt-6 max-w-3xl text-ui leading-relaxed text-fg">{s.summary}</p>
      <p className="mt-2 max-w-3xl text-ui leading-relaxed text-fg-muted">
        {t ? (
          <>
            {t.captureMethod === "self-hosted" ? "Self-hosted from source" : "Public pages"}
            {t.seed && (
              <>
                {", "}
                <span
                  title={t.seed.description}
                  className="cursor-help underline decoration-line-strong decoration-dotted underline-offset-4"
                >
                  fictional data
                </span>
              </>
            )}
            {!isVerified(t.gate) && ", in review"}.
          </>
        ) : page.parts.every((p) => p.legacy) ? (
          "Earlier capture: not traced to source, no kit."
        ) : (
          <>
            Public pages{firstCapture ? `, captured ${captureDate(firstCapture)}` : ""}, not traced
            to source yet.
          </>
        )}
        {s.builtWith.length > 0 && (
          <>
            {" "}
            Built with <ClaimList claims={s.builtWith} />.
          </>
        )}
      </p>
    </header>
  );
}

function SitePageView() {
  const { slug } = Route.useParams();
  const { page, dbConfigured } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const all = page?.parts ?? [];
  // On a site with teardowns, legacy parts stay out of the tabs (a direct ?part= link still
  // opens one, and then it's listed so the tab row shows what's on screen).
  const linked = all.find((p) => p.key === search.part);
  const parts = all.some((p) => !p.legacy) ? all.filter((p) => !p.legacy || p === linked) : all;
  const hero = parts.find((p) => `${slug}/${p.key}` === page?.site.hero);
  // Something is always selected, so the answer is on screen before any click.
  const selected = parts.find((p) => p.key === search.part) ?? hero ?? parts[0] ?? null;
  const screen = page?.screens.find((s) => s.slug === selected?.screen) ?? page?.screens[0] ?? null;

  const select = useCallback(
    (key: string) => navigate({ search: { part: key }, replace: true, resetScroll: false }),
    [navigate],
  );
  // One selected state for the part, shared by "See it" and "Check it".
  const first = selected ? initialState(selected) : "";
  const [state, setState] = useState(first);
  useEffect(() => setState(first), [first]);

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
        <p className="mt-16 text-ui text-fg-muted">No reviewed parts yet.</p>
      ) : (
        <div className="mt-16 flex flex-col gap-16">
          {/* The part's name and one line, then its story in four steps: see it, how it's
              built, get it, check it. A part without a kit keeps its closest match instead. */}
          <div className="flex flex-col gap-6">
            <PartTabs parts={parts} selected={selected} onSelect={select} />
            <PartIntro
              key={selected.key}
              siteSlug={s.slug}
              siteName={s.name}
              siteUrl={s.url}
              site={s.teardown}
              part={selected}
            />
          </div>
          <Section id="see-it" title="See it">
            <StateStage
              key={selected.key}
              siteName={s.name}
              screen={screen}
              screenParts={screenParts}
              part={selected}
              onSelectPart={select}
              current={state}
              onCurrent={setState}
            />
          </Section>
          {(selected.teardown || selected.builtWith) && (
            <Section id="how-its-built" title="How it's built">
              <SourceRows site={s.teardown} part={selected} screen={screen} />
            </Section>
          )}
          {selected.teardown?.kit ? (
            <Section id="get-it" title="Get it">
              <GetIt key={selected.key} siteName={s.name} site={s.teardown} part={selected} />
            </Section>
          ) : selected.teardown && !selected.legacy ? (
            // A teardown without a kit keeps its "Get it" step and says so in one line; the
            // closest match follows only when there is one or a reviewed no-match.
            <Section id="get-it" title="Get it">
              <p className="text-ui text-fg-muted">
                {selected.matches.length > 0
                  ? "No kit for this part yet: start from the closest open-source match."
                  : "No kit for this part yet."}
              </p>
              {(selected.matches.length > 0 || selected.teardown.noMatch) && (
                <div className="mt-4">
                  <MatchSection key={selected.key} siteName={s.name} part={selected} />
                </div>
              )}
            </Section>
          ) : (
            // No unreviewed claims: a legacy capture makes none, and a part shows this only
            // with a match or a reviewed no-match (an empty search isn't "no match").
            !selected.legacy &&
            (selected.matches.length > 0 || selected.teardown?.noMatch) && (
              <Section id="match" title={matchHeading(selected)}>
                <MatchSection key={selected.key} siteName={s.name} part={selected} />
              </Section>
            )
          )}
          {selected.teardown?.kit && selected.teardown.verification && (
            <Section id="check-it" title="Check it">
              <CheckIt
                siteSlug={s.slug}
                siteName={s.name}
                part={selected}
                current={state}
                onCurrent={setState}
              />
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

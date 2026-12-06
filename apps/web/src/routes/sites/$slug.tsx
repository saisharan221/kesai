import { humanizeSlug } from "@cc/core";
import { button, buttonRow, chip, cn, Icon, SegmentedControl } from "@cc/ui";
import { createFileRoute, Link, notFound, type SearchSchemaInput } from "@tanstack/react-router";
import { type MouseEvent, type ReactNode, useCallback, useEffect, useState } from "react";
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
import { useKitDemo } from "../../components/sites/useKitDemo.ts";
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
                  {/* The selected part's name is the page body's heading, inside its own link. */}
                  {on ? <h2>{p.label}</h2> : p.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/**
 * One step of the part: a 20px heading directly above its content, so where you are on a long
 * page is clear at a glance. The heading takes focus when a step link jumps to it. `aside` sits at
 * the heading's right (the See it source switch).
 */
function Section({
  id,
  title,
  aside,
  children,
}: {
  id: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-5">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h3
          id={id}
          tabIndex={-1}
          className="scroll-mt-16 text-xl font-semibold tracking-[-0.02em] text-fg outline-offset-4 xl:scroll-mt-0"
        >
          {title}
        </h3>
        {aside}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** A match, or a reviewed "no match" (an empty search isn't "no match"). */
function hasMatchSection(part: PartView): boolean {
  return part.matches.length > 0 || Boolean(part.teardown?.noMatch);
}

/** "Get it" shows for a kit, or for a reviewed teardown with somewhere to start from. */
function getIt(part: PartView): boolean {
  return Boolean(part.teardown?.kit || (part.teardown && !part.legacy && hasMatchSection(part)));
}

interface Step {
  id: string;
  title: string;
}

/** Scroll to a step's heading and move focus there, so the next Tab continues from it. */
function goToStep(id: string) {
  const heading = document.getElementById(id);
  if (!heading) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  heading.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  heading.focus({ preventScroll: true });
  window.history.replaceState(window.history.state, "", `#${id}`);
}

/** The step whose heading was last passed (30% down the viewport). */
function useActiveStep(steps: readonly Step[]): string | null {
  const ids = steps.map((s) => s.id).join(" ");
  const [active, setActive] = useState<string | null>(steps[0]?.id ?? null);
  useEffect(() => {
    const list = ids.split(" ");
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let current = list[0] ?? null;
      for (const id of list) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ids]);
  return active;
}

/**
 * The part's steps as a rail that follows the reader down the page: a column in the right
 * margin from 1280px, a pinned row of chips under the site header below that.
 */
function StepRail({
  steps,
  active,
  wide,
}: {
  steps: readonly Step[];
  active: string | null;
  wide?: boolean;
}) {
  const link = (s: Step) => ({
    href: `#${s.id}`,
    "aria-current": s.id === active ? ("location" as const) : undefined,
    onClick: (e: MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      goToStep(s.id);
    },
  });
  if (wide) {
    return (
      <nav aria-label="Steps" className="sticky top-[calc(var(--header-h)+2rem)]">
        <ul className="flex flex-col gap-1">
          {steps.map((s) => (
            <li key={s.id}>
              <a
                {...link(s)}
                className={cn(
                  "flex min-h-9 items-center rounded-mini text-ui transition-colors",
                  s.id === active ? "font-medium text-fg" : "text-fg-muted hover:text-fg",
                )}
              >
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    );
  }
  return (
    <nav
      aria-label="Steps"
      className="sticky top-[var(--header-h)] z-30 -mx-(--frame-x) bg-bg/90 px-(--frame-x) py-2 backdrop-blur-xl"
    >
      <ul className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {steps.map((s) => (
          <li key={s.id} className="shrink-0">
            <a {...link(s)} className={chip(s.id === active)}>
              {s.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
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
      <p className="mt-6 max-w-3xl text-ui leading-relaxed text-fg">{s.summary}</p>
      {/* On a phone the part comes first: these facts wait for a wider screen. */}
      <p className="mt-2 hidden max-w-3xl text-ui leading-relaxed text-fg-muted sm:block">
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

  // One selected state for the part, shared by "See it" and "Check it".
  const first = selected ? initialState(selected) : "";
  const [state, setState] = useState(first);
  useEffect(() => setState(first), [first]);
  // "See it" can show the kit running instead of the stills, when its demo can load here.
  const kit = selected?.teardown?.kit ?? null;
  const demo = useKitDemo(kit);
  const [source, setSource] = useState<"original" | "kit">("original");
  useEffect(() => setSource("original"), [selected?.key]);
  const select = useCallback(
    (key: string) => navigate({ search: { part: key }, replace: true, resetScroll: false }),
    [navigate],
  );

  const steps: Step[] = !selected
    ? []
    : [
        { id: "see-it", title: "See it" },
        ...(selected.teardown || selected.builtWith
          ? [{ id: "how-its-built", title: "How it's built" }]
          : []),
        ...(getIt(selected) ? [{ id: "get-it", title: "Get it" }] : []),
        ...(!selected.teardown && !selected.legacy && hasMatchSection(selected)
          ? [{ id: "match", title: matchHeading(selected) }]
          : []),
        ...(selected.teardown?.kit && selected.teardown.verification
          ? [{ id: "check-it", title: "Check it" }]
          : []),
      ];
  const active = useActiveStep(steps);
  const rail = steps.length >= 3;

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

  return (
    <div className="frame pt-10 pb-16 lg:pt-8 [&_:focus-visible]:outline-fg">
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

      {parts.length === 0 || !selected ? (
        <p className="mt-16 text-ui text-fg-muted">No reviewed parts yet.</p>
      ) : (
        <div className="mt-10 sm:mt-16 xl:grid xl:grid-cols-[minmax(0,1fr)_9rem] xl:gap-x-12">
          <div className="flex min-w-0 flex-col gap-10">
            {/* The part's name, one line, its verdict and the primary action; then its story in
                four steps: see it, how it's built, get it, check it. */}
            <div className="flex flex-col gap-6">
              <PartTabs slug={slug} parts={parts} selected={selected} />
              <PartIntro
                key={selected.key}
                siteSlug={s.slug}
                siteName={s.name}
                siteUrl={s.url}
                site={s.teardown}
                part={selected}
                demo={demo}
              />
            </div>
            <div className="flex flex-col gap-6">
              {rail && (
                <div className="xl:hidden">
                  <StepRail steps={steps} active={active} />
                </div>
              )}
              <div className="flex flex-col gap-16">
                <Section
                  id="see-it"
                  title="See it"
                  aside={
                    kit && demo ? (
                      <div className="hidden md:block">
                        <SegmentedControl
                          label="Show"
                          value={source}
                          onChange={setSource}
                          options={[
                            { value: "original", label: s.name },
                            { value: "kit", label: "Kit, live" },
                          ]}
                        />
                      </div>
                    ) : null
                  }
                >
                  <StateStage
                    key={selected.key}
                    siteName={s.name}
                    screen={screen}
                    screenParts={screenParts}
                    part={selected}
                    onSelectPart={select}
                    current={state}
                    onCurrent={setState}
                    live={kit && demo && source === "kit" ? kit : null}
                    source={
                      s.teardown?.version.commit
                        ? { repo: s.teardown.repo, commit: s.teardown.version.commit }
                        : null
                    }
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
                ) : getIt(selected) ? (
                  // No kit (the verdict line above says so): start from the closest match.
                  <Section id="get-it" title="Get it">
                    <MatchSection key={selected.key} siteName={s.name} part={selected} />
                  </Section>
                ) : (
                  // No unreviewed claims: a legacy capture makes none, and a part shows this only
                  // with a match or a reviewed no-match (an empty search isn't "no match").
                  !selected.legacy &&
                  hasMatchSection(selected) && (
                    <Section id="match" title={matchHeading(selected)}>
                      <MatchSection key={selected.key} siteName={s.name} part={selected} />
                    </Section>
                  )
                )}
                {selected.teardown?.kit && selected.teardown.verification && (
                  <Section id="check-it" title="Check it">
                    <CheckIt
                      siteName={s.name}
                      part={selected}
                      current={state}
                      onCurrent={setState}
                    />
                  </Section>
                )}
              </div>
            </div>
          </div>
          {rail && (
            <aside className="hidden xl:block">
              <StepRail steps={steps} active={active} wide />
            </aside>
          )}
        </div>
      )}
    </div>
  );
}

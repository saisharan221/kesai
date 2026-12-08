import { button, chip, chipCount } from "@cc/ui";
import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { SectionCard } from "../../components/sections/SectionCard.tsx";
import { fetchSections } from "../../lib/sections.functions.ts";
import { breadcrumbJsonLd, itemListJsonLd, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";

interface SectionsSearch {
  /** A section kind (hero, bento, footer…). */
  kind?: string;
}

const DESCRIPTION =
  "Landing-page sections from shipped open-source websites: heroes, bento grids, code showcases, footers and more, each traced to the exact source lines, with how it is built and what to change before reusing it.";

export const Route = createFileRoute("/sections/")({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput): SectionsSearch =>
    typeof search.kind === "string" && /^[a-z-]{1,24}$/.test(search.kind)
      ? { kind: search.kind }
      : {},
  loader: () => fetchSections(),
  head: ({ loaderData }) => {
    const list = loaderData?.sections ?? [];
    return {
      ...seo({
        siteUrl: site.SITE_URL,
        siteName: site.SITE_NAME,
        title: "Sections: real landing-page sections, traced to source",
        description: DESCRIPTION,
        path: "/sections",
      }),
      scripts: [
        jsonLdScript(breadcrumbJsonLd(site.SITE_URL, [{ name: "Sections", path: "/sections" }])),
        ...(list.length
          ? [
              jsonLdScript(
                itemListJsonLd(
                  site.SITE_URL,
                  "Landing-page sections from open-source websites",
                  list.map((s) => ({ name: s.name, path: `/sections/${s.slug}` })),
                ),
              ),
            ]
          : []),
      ],
    };
  },
  component: SectionsIndex,
});

/** One row of kinds; scrolls sideways when it doesn't fit, and keeps the active one in view. */
function KindFilter({
  current,
  kinds,
  total,
}: {
  current?: string;
  kinds: { kind: string; label: string; count: number }[];
  total: number;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const rail = ref.current;
    const on = rail?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!rail || !on) return;
    rail.scrollLeft = on.offsetLeft - rail.clientWidth / 2 + on.offsetWidth / 2;
  }, [current]);
  return (
    <nav
      ref={ref}
      aria-label="Kind of section"
      className="-mx-[var(--frame-x)] mt-8 flex gap-2 overflow-x-auto px-[var(--frame-x)] pb-1 [mask-image:linear-gradient(to_right,transparent,#000_var(--frame-x),#000_calc(100%-var(--frame-x)),transparent)] [scrollbar-width:none]"
    >
      <Link
        to="/sections"
        search={{}}
        replace
        resetScroll={false}
        aria-current={!current ? "page" : undefined}
        className={chip(!current)}
      >
        All
        <span className={chipCount(!current)}>{total}</span>
      </Link>
      {kinds.map((k) => {
        const on = k.kind === current;
        return (
          <Link
            key={k.kind}
            to="/sections"
            search={{ kind: k.kind }}
            replace
            resetScroll={false}
            aria-current={on ? "page" : undefined}
            className={chip(on)}
          >
            {k.label}
            <span className={chipCount(on)}>{k.count}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function SectionsIndex() {
  const { sections, kinds } = Route.useLoaderData();
  const { kind } = Route.useSearch();
  const shown = kind ? sections.filter((s) => s.kind === kind) : sections;

  return (
    <div className="frame pt-14 pb-16 lg:pt-10 [&_:focus-visible]:outline-fg">
      <h1 className="text-5xl leading-none font-medium tracking-[-0.045em] sm:text-6xl lg:text-4xl lg:tracking-[-0.035em]">
        Sections
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-fg-muted lg:mt-2 lg:text-ui">
        Real sections from shipped open-source sites, each traced to the exact source lines.
      </p>

      <KindFilter current={kind} kinds={kinds} total={sections.length} />

      {shown.length ? (
        <ul className="mt-8 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((s, i) => (
            <li key={s.slug} className="min-w-0">
              <SectionCard section={s} showKind={!kind} eager={i < 3} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-10 flex flex-col items-start gap-3">
          <p className="text-fg-muted">No sections of that kind yet.</p>
          <Link to="/sections" search={{}} className={button("secondary", "sm")}>
            All sections
          </Link>
        </div>
      )}
    </div>
  );
}

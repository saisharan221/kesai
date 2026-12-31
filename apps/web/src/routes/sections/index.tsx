// `/sections`: a few landing-page sections of every kind. `/sections?kind=hero` is a page of its
// own, with all of that kind.
import { button, chip, chipCount, cn } from "@cc/ui";
import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router";
import { useRef } from "react";
import { GroupHeading } from "../../components/GroupHeading.tsx";
import { ShowMore, useProgressive } from "../../components/ShowMore.tsx";
import { SectionCard } from "../../components/sections/SectionCard.tsx";
import { Unbroken } from "../../components/Unbroken.tsx";
import { useKeepInView } from "../../lib/keep-in-view.ts";
import { fetchSections, type SectionGroup } from "../../lib/sections.functions.ts";
import { KIND_NAMES, sectionsPath } from "../../lib/sections.ts";
import { breadcrumbJsonLd, itemListJsonLd, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";

interface SectionsSearch {
  /** A section kind (hero, bento, footer…). */
  kind?: string;
}

const GRID = "grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3";

export const Route = createFileRoute("/sections/")({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput): SectionsSearch =>
    typeof search.kind === "string" && /^[a-z-]{1,24}$/.test(search.kind)
      ? { kind: search.kind }
      : {},
  loaderDeps: ({ search }) => ({ kind: search.kind }),
  loader: ({ deps }) => fetchSections({ data: deps }),
  head: ({ match, loaderData }) => {
    const groups = loaderData?.groups ?? [];
    const one = match.search.kind ? groups[0] : undefined;
    const base = { siteUrl: site.SITE_URL, siteName: site.SITE_NAME };
    if (one) {
      const { title, many } = KIND_NAMES[one.kind];
      const path = sectionsPath(one.kind);
      return {
        ...seo({
          ...base,
          title: `${title}: ${one.count} real examples, with source`,
          description: `${one.count} ${many} from shipped open-source websites, each with how it is built, its measurements, the exact source lines and what to change before reusing it.`,
          path,
        }),
        scripts: [
          jsonLdScript(
            breadcrumbJsonLd(site.SITE_URL, [
              { name: "Sections", path: sectionsPath() },
              { name: title, path },
            ]),
          ),
          jsonLdScript(
            itemListJsonLd(
              site.SITE_URL,
              title,
              one.sections.map((s) => ({ name: s.name, path: `/sections/${s.slug}` })),
            ),
          ),
        ],
      };
    }
    return {
      ...seo({
        ...base,
        title: "Sections: real landing-page sections, traced to source",
        description:
          "Landing-page sections from shipped open-source websites: heroes, bento grids, code showcases, footers and more, each traced to the exact source lines, with how it is built and what to change before reusing it.",
        path: sectionsPath(),
        noindex: Boolean(match.search.kind),
      }),
      scripts: [
        jsonLdScript(breadcrumbJsonLd(site.SITE_URL, [{ name: "Sections", path: sectionsPath() }])),
        ...(groups.length
          ? [
              jsonLdScript(
                itemListJsonLd(
                  site.SITE_URL,
                  "Landing-page sections by kind",
                  groups.map((g) => ({
                    name: KIND_NAMES[g.kind].title,
                    path: sectionsPath(g.kind),
                  })),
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
  useKeepInView(ref, current);
  return (
    <nav ref={ref} aria-label="Kind of section" className="chip-row mt-7">
      <Link
        to="/sections"
        search={{}}
        activeOptions={{ exact: true }}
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

/** A few of one kind: whole rows on every window, so two on a phone, four on a tablet, else three. */
function FrontGroup({ group, eager }: { group: SectionGroup; eager: boolean }) {
  const id = `kind-${group.kind}`;
  return (
    <section aria-labelledby={id}>
      <GroupHeading
        id={id}
        more={
          <Link
            to="/sections"
            search={{ kind: group.kind }}
            aria-label={`See all ${group.count} ${KIND_NAMES[group.kind].many}`}
            className="tap shrink-0 text-ui text-fg-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-fg hover:decoration-fg"
          >
            See all {group.count}
          </Link>
        }
      >
        {KIND_NAMES[group.kind].title}
      </GroupHeading>
      <ul className={GRID}>
        {group.sections.map((s, i) => (
          <li
            key={s.slug}
            className={cn("min-w-0", i > 1 && "max-sm:hidden", i > 2 && "lg:hidden")}
          >
            <SectionCard section={s} eager={eager} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function AllOfAKind({ group }: { group: SectionGroup }) {
  const pages = useProgressive(group.kind);
  const shown = group.sections.slice(0, pages.limit);
  return (
    <>
      <ul className={cn(GRID, "mt-8")}>
        {shown.map((s, i) => (
          <li key={s.slug} className="min-w-0">
            <SectionCard section={s} eager={i < 3} />
          </li>
        ))}
      </ul>
      <ShowMore
        shown={shown.length}
        total={group.count}
        noun={KIND_NAMES[group.kind].many}
        onMore={pages.more}
        onAll={pages.all}
      />
    </>
  );
}

function SectionsIndex() {
  const { total, kinds, groups } = Route.useLoaderData();
  const { kind } = Route.useSearch();
  const one = kind ? groups[0] : undefined;

  return (
    <div className="frame pt-14 pb-16 lg:pt-10 [&_:focus-visible]:outline-fg">
      <h1 className="list-title">{one ? KIND_NAMES[one.kind].title : "Sections"}</h1>
      <p className="mt-4 max-w-2xl text-lg text-fg-muted lg:mt-2 lg:text-ui">
        <Unbroken>
          Real sections from shipped open-source sites, each traced to the exact source lines.
        </Unbroken>
      </p>

      <KindFilter current={kind} kinds={kinds} total={total} />

      {one ? (
        <AllOfAKind group={one} />
      ) : kind ? (
        <div className="mt-10 flex flex-col items-start gap-3">
          <p className="text-fg-muted">No sections of that kind yet.</p>
          <Link to="/sections" search={{}} className={button("secondary", "sm")}>
            All sections
          </Link>
        </div>
      ) : (
        <div className="mt-14 space-y-20 lg:mt-12">
          {groups.map((g, i) => (
            <FrontGroup key={g.kind} group={g} eager={i === 0} />
          ))}
        </div>
      )}
    </div>
  );
}

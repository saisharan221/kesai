import { groupTypes, LEAD_TYPES, TYPE_GROUPS, typeLabel } from "@cc/core";
import { chip } from "@cc/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { TypeCard } from "../../components/TypeCard.tsx";
import { fetchCatalogNav, fetchCompareHub } from "../../lib/catalog.functions.ts";
import { itemListJsonLd, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";

export const Route = createFileRoute("/compare/")({
  // The hub's ranked sets, plus every type that has a compare page (a set, or live previews the
  // page builds from), so the count here matches what /compare/<type> actually shows.
  loader: async () => {
    const [hub, nav] = await Promise.all([
      fetchCompareHub(),
      fetchCatalogNav().catch(() => ({ types: [] })),
    ]);
    const comparable = nav.types.filter((t) => t.compareCount > 0 || t.previewCount > 0);
    return { ...hub, comparable };
  },
  head: ({ loaderData }) => {
    const sets = loaderData?.sets ?? [];
    return {
      ...seo({
        siteUrl: site.SITE_URL,
        siteName: site.SITE_NAME,
        title: "Compare UI components beyond your agent's defaults",
        description:
          "Your agent has defaults. You have options. Compare live UI components side by side across libraries and choose what fits your product's visual direction.",
        path: "/compare",
      }),
      scripts: sets.length
        ? [
            jsonLdScript(
              itemListJsonLd(
                site.SITE_URL,
                "Component comparisons",
                sets.map((s) => ({
                  name: s.label,
                  path: `/compare/${encodeURIComponent(s.type)}`,
                })),
              ),
            ),
          ]
        : [],
    };
  },
  component: CompareIndex,
});

// Beside the sidebar: three across, four on very wide screens, so each collage stays readable.
const GRID = "grid gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4";

function CompareIndex() {
  const { sets, comparable } = Route.useLoaderData();
  const lead = LEAD_TYPES.flatMap((type) => sets.filter((s) => s.type === type));
  const leadTypes = new Set(lead.map((s) => s.type));
  const groups = groupTypes(sets.filter((s) => !leadTypes.has(s.type)));
  const libraryTotal = sets.reduce((max, s) => Math.max(max, s.libraryCount), 0);
  // One count for the stat and the empty state: every type with a compare page.
  const pageTypes = new Set([...sets.map((s) => s.type), ...comparable.map((t) => t.type)]);
  const comparisons = pageTypes.size;
  // Without ranked sets, the types that do have a page, grouped, as links.
  const pageGroups = groupTypes(comparable);

  return (
    <div className="frame pt-14 pb-10 lg:pt-10">
      <p className="meta-label lg:hidden">Compare</p>
      <h1 className="mt-3 text-5xl leading-none font-medium tracking-[-0.045em] sm:text-6xl lg:mt-0 lg:text-4xl lg:tracking-[-0.035em]">
        Compare components
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-fg-muted lg:mt-2 lg:text-ui">
        One component type, every library, live and side by side.
      </p>
      {comparisons > 0 && (
        <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-caption text-fg-subtle">
          <span>
            <span className="text-fg tabular-nums">{comparisons}</span>{" "}
            {comparisons === 1 ? "comparison" : "comparisons"}
          </span>
          {libraryTotal > 0 && (
            <span>
              up to <span className="text-fg tabular-nums">{libraryTotal}</span> libraries each
            </span>
          )}
        </p>
      )}

      {comparisons === 0 ? (
        <section className="mt-12 space-y-12">
          <div className="hairline rounded-stage p-8">
            <h2 className="text-xl font-semibold tracking-[-0.025em]">
              No comparisons published yet
            </h2>
            <p className="mt-2 max-w-2xl text-fg-muted">
              Comparisons appear here once previews are built and loaded into the database. These
              are the types we compare:
            </p>
          </div>
          {TYPE_GROUPS.map((group) => (
            <div key={group.id}>
              <h2 className="meta-label mb-3">{group.label}</h2>
              <div className="flex flex-wrap gap-2">
                {group.types.map((type) => (
                  <Link key={type} to="/compare/$type" params={{ type }} className={chip(false)}>
                    {typeLabel(type)}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </section>
      ) : sets.length === 0 ? (
        <div className="mt-14 space-y-12 lg:mt-12">
          {pageGroups.map(({ group, items }) => (
            <section key={group.id} aria-labelledby={`group-${group.id}`}>
              <h2
                id={`group-${group.id}`}
                className="mb-4 text-xl font-semibold tracking-[-0.025em]"
              >
                {group.label}
              </h2>
              <div className="flex flex-wrap gap-2">
                {items.map((t) => (
                  <Link
                    key={t.type}
                    to="/compare/$type"
                    params={{ type: t.type }}
                    className={chip(false)}
                  >
                    {t.label}
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="mt-14 space-y-16 lg:mt-12">
          {lead.length > 0 && (
            <section aria-labelledby="lead">
              <h2
                id="lead"
                className="mb-10 flex items-baseline gap-3 text-3xl font-semibold tracking-[-0.04em] lg:mb-6 lg:text-xl lg:tracking-[-0.02em]"
              >
                Most compared
                <span className="font-mono text-meta font-normal tracking-normal text-fg-subtle tabular-nums">
                  {lead.length}
                </span>
              </h2>
              <div className={GRID}>
                {lead.map((s, i) => (
                  <TypeCard
                    key={s.type}
                    type={s.type}
                    label={s.label}
                    count={s.libraryCount}
                    tiles={s.tiles}
                    eager={i < 4}
                  />
                ))}
              </div>
            </section>
          )}
          {groups.map(({ group, items }) => (
            <section key={group.id} aria-labelledby={`group-${group.id}`}>
              <h2
                id={`group-${group.id}`}
                className="mb-10 flex items-baseline gap-3 text-3xl font-semibold tracking-[-0.04em] lg:mb-6 lg:text-xl lg:tracking-[-0.02em]"
              >
                {group.label}
                <span className="font-mono text-meta font-normal tracking-normal text-fg-subtle tabular-nums">
                  {items.length}
                </span>
              </h2>
              <div className={GRID}>
                {items.map((s) => (
                  <TypeCard
                    key={s.type}
                    type={s.type}
                    label={s.label}
                    count={s.libraryCount}
                    tiles={s.tiles}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

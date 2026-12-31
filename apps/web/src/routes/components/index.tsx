// Browse hub: component types grouped the way people look for them, most-searched first, each a
// visual collage of real previews. The group chip for the section in view stays lit.
import { groupTypes, plural, TYPE_GROUPS, typeLabel } from "@cc/core";
import { chip, chipCount } from "@cc/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef } from "react";
import { GroupHeading } from "../../components/GroupHeading.tsx";
import { TypeCard } from "../../components/TypeCard.tsx";
import { fetchComponentTypes } from "../../lib/catalog.functions.ts";
import { useKeepInView } from "../../lib/keep-in-view.ts";
import {
  breadcrumbJsonLd,
  encodePathSegment,
  itemListJsonLd,
  jsonLdScript,
  seo,
} from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { useActiveId } from "../../lib/use-active-id.ts";

export const Route = createFileRoute("/components/")({
  loader: () => fetchComponentTypes(),
  head: ({ loaderData }) => {
    const types = loaderData?.types ?? [];
    const previews = types.reduce((n, t) => n + t.previewCount, 0);
    return {
      ...seo({
        siteUrl: site.SITE_URL,
        siteName: site.SITE_NAME,
        title: "Components",
        description: previews
          ? `${previews.toLocaleString("en")} live UI component previews across ${types.length} types, grouped by what they do.`
          : "Live UI component previews from open-source libraries, grouped by type.",
        path: "/components",
      }),
      scripts: [
        jsonLdScript(
          breadcrumbJsonLd(site.SITE_URL, [{ name: "Components", path: "/components" }]),
        ),
        ...(types.length
          ? [
              jsonLdScript(
                itemListJsonLd(
                  site.SITE_URL,
                  "Component types",
                  types.map((t) => ({
                    name: t.label,
                    path: `/components/${encodePathSegment(t.type)}`,
                  })),
                ),
              ),
            ]
          : []),
      ],
    };
  },
  component: ComponentsHub,
});

function ComponentsHub() {
  const { types } = Route.useLoaderData();
  // `types` arrives most-searched first; groupTypes keeps group order, so re-sort within groups.
  const order = new Map(types.map((t, i) => [t.type, i]));
  const grouped = groupTypes(types).map((g) => ({
    ...g,
    items: [...g.items].sort((a, b) => (order.get(a.type) ?? 0) - (order.get(b.type) ?? 0)),
  }));
  const previewTotal = types.reduce((n, t) => n + t.previewCount, 0);
  const active = useActiveId(
    grouped.map(({ group }) => group.id),
    "-30% 0px -60% 0px",
  );
  const groups = useRef<HTMLDivElement>(null);
  useKeepInView(groups, active, "smooth");

  return (
    <>
      <div className="frame pt-12 lg:pt-10">
        <h1 className="list-title">Components</h1>
        {types.length > 0 && (
          <p className="mt-4 max-w-2xl text-lg text-fg-muted lg:mt-2 lg:text-ui">
            {previewTotal.toLocaleString("en")} live previews of {types.length} component types,
            each built from its library&apos;s own code.
          </p>
        )}
      </div>

      {types.length === 0 ? (
        <section className="frame mt-12 space-y-10">
          <div className="hairline rounded-stage p-8">
            <h2 className="text-xl font-semibold tracking-[-0.025em]">No previews published yet</h2>
            <p className="mt-2 max-w-2xl text-fg-muted">
              Component types appear here once previews are built and loaded into the database.
              These are the types we classify:
            </p>
          </div>
          {TYPE_GROUPS.map((group) => (
            <div key={group.id}>
              <h2 className="meta-label mb-3">{group.label}</h2>
              <div className="flex flex-wrap gap-2.5">
                {group.types.map((type) => (
                  <span key={type} className={chip(false)}>
                    {typeLabel(type)}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </section>
      ) : (
        <>
          <nav
            className="pinned sticky top-(--header-h) z-30 mt-8 py-3 lg:hidden"
            aria-label="Component groups"
          >
            <div className="frame">
              <div ref={groups} className="chip-row">
                {grouped.map(({ group, items }) => {
                  const on = group.id === active;
                  return (
                    <a
                      key={group.id}
                      href={`#${group.id}`}
                      className={chip(on)}
                      aria-current={on ? "true" : undefined}
                    >
                      {group.label}
                      <span className={chipCount(on)}>{items.length}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          </nav>
          <div className="frame mt-10 space-y-24">
            {grouped.map(({ group, items }, gi) => (
              <section
                key={group.id}
                id={group.id}
                className="scroll-mt-[calc(var(--header-h)+5rem)]"
                aria-labelledby={`g-${group.id}`}
              >
                <GroupHeading id={`g-${group.id}`} count={items.length}>
                  {group.label}
                </GroupHeading>
                <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
                  {items.map((t, ti) => (
                    <div key={t.type} className="flex min-w-0 flex-col gap-1.5">
                      <TypeCard
                        type={t.type}
                        label={t.label}
                        fact={plural(t.previewCount, "preview")}
                        collage={t.collage}
                        to="components"
                        eager={gi === 0 && ti < 3}
                      />
                      {t.hasCompare && (
                        <Link
                          to="/compare/$type"
                          params={{ type: t.type }}
                          className="tap ml-1 self-start text-meta text-fg-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-fg hover:decoration-fg"
                        >
                          Compare {plural(t.libraryCount, "library", "libraries")}
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}

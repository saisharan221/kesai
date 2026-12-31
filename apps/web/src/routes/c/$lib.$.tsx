import { factsLine, humanizeSlug, midSentence } from "@cc/core";
import { button, card, cn, Icon, quietLink } from "@cc/ui";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Breadcrumbs, crumbLink } from "../../components/CompareGrid.tsx";
import { ComponentActions } from "../../components/ComponentActions.tsx";
import { ComponentView } from "../../components/ComponentView.tsx";
import { GroupHeading } from "../../components/GroupHeading.tsx";
import { LibMark } from "../../components/LibMark.tsx";
import { PreviewCard } from "../../components/PreviewCard.tsx";
import { fetchComponentDetail } from "../../lib/catalog.functions.ts";
import type { ComponentDetail } from "../../lib/catalog.server.ts";
import {
  type ComponentFacts,
  componentAbout,
  componentDescription,
  componentName,
  componentTitle,
} from "../../lib/component-copy.ts";
import { preloadPreview } from "../../lib/preload.ts";
import {
  breadcrumbJsonLd,
  encodePathSegment,
  encodeSplatPath,
  jsonLdScript,
  seo,
  softwareSourceCodeJsonLd,
} from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";

function factsOf(detail: ComponentDetail) {
  const { entry: e, library, componentType, typeLabel, shown, compareCount } = detail;
  return {
    title: e.title,
    library: e.library,
    licence: library?.licenceClass === "not-stated" ? null : e.licence,
    type: componentType === "other" ? null : typeLabel,
    shown,
    installable: Boolean(e.install),
    hasSource: Boolean(e.sourceFile),
    others: compareCount,
  } satisfies ComponentFacts;
}

/** `/c/<lib>/<item>` — item names may be nested (e.g. `/c/lib/forms/date-picker`). */
export const Route = createFileRoute("/c/$lib/$")({
  loader: async ({ params }) => {
    const item = params._splat ?? "";
    if (!item) throw notFound();
    const result = await fetchComponentDetail({ data: { lib: params.lib, item } });
    if (result.dbConfigured && !result.detail) throw notFound();
    return result;
  },
  head: ({ params, loaderData }) => {
    const item = params._splat ?? "";
    const detail = loaderData?.detail;
    const name = detail?.entry.title ?? humanizeSlug(item.split("/").pop() ?? item);
    const libraryName = detail?.entry.library ?? humanizeSlug(params.lib);
    const encodedItem = encodeSplatPath(item);
    const libPath = `/libraries/${encodePathSegment(params.lib)}`;
    const path = encodedItem
      ? `/c/${encodePathSegment(params.lib)}/${encodedItem}`
      : `/c/${encodePathSegment(params.lib)}`;
    const e = detail?.entry;
    const description = detail ? componentDescription(factsOf(detail)) : undefined;
    const head = seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: detail ? componentTitle(factsOf(detail)) : `${libraryName} ${name}`,
      description,
      path,
      noindex: detail ? !detail.indexable : false,
    });
    return {
      ...head,
      links: [...head.links, ...(detail?.shown ? preloadPreview(detail.entry) : [])],
      scripts: [
        jsonLdScript(
          breadcrumbJsonLd(
            site.SITE_URL,
            // Mirrors the visible trail: comparable types sit under Compare, the rest under Libraries.
            detail && detail.compareCount > 0 && detail.componentType !== "other"
              ? [
                  { name: "Compare", path: "/compare" },
                  {
                    name: detail.typeLabel,
                    path: `/compare/${encodePathSegment(detail.componentType)}`,
                  },
                  { name: `${libraryName} ${name}`, path },
                ]
              : [
                  { name: "Libraries", path: "/libraries" },
                  { name: libraryName, path: libPath },
                  { name, path },
                ],
          ),
        ),
        jsonLdScript(
          softwareSourceCodeJsonLd(site.SITE_URL, {
            name: componentName({ title: name, library: libraryName }),
            path,
            description,
            codeRepository: e?.homepage ?? undefined,
            license: e?.licence,
            programmingLanguage: e?.adapter === "html" ? "HTML" : "TypeScript",
            author: e?.author ?? undefined,
          }),
        ),
      ],
    };
  },
  component: ComponentDetailPage,
});

function ComponentDetailPage() {
  const { lib, _splat } = Route.useParams();
  const { detail } = Route.useLoaderData();
  const item = _splat ?? "";

  if (!detail) {
    return (
      <div className="frame pt-12">
        <Breadcrumbs
          className="mb-8"
          trail={[
            <Link key="libraries" to="/libraries" className={crumbLink}>
              Libraries
            </Link>,
            <Link key="library" to="/libraries/$slug" params={{ slug: lib }} className={crumbLink}>
              {humanizeSlug(lib)}
            </Link>,
          ]}
          current={humanizeSlug(item.split("/").pop() ?? item)}
        />
        <h1 className="list-title">{humanizeSlug(item.split("/").pop() ?? item)}</h1>
        <div className="hairline mt-10 rounded-stage p-8">
          <p className="max-w-2xl text-fg-muted">
            The preview, install command and credits for{" "}
            <code className="font-mono text-sm">{`${lib}/${item}`}</code> aren&apos;t available on
            this deployment (no database configured).
          </p>
        </div>
      </div>
    );
  }

  const {
    entry: e,
    library,
    sameType,
    others,
    componentType,
    typeLabel: label,
    compareCount,
  } = detail;
  const packages = e.facts.packages.length
    ? e.facts.packages
        .map((x) => `${x}${e.facts.versions[x] ? `@${e.facts.versions[x]}` : ""}`)
        .join(", ")
    : null;
  // What the line under the name says already (licence, base, files) isn't said here again.
  const meta: [string, ReactNode][] = [
    [
      "Type",
      componentType === "other" ? (
        label
      ) : (
        <Link to="/components/$type" params={{ type: componentType }} className={quietLink}>
          {label}
        </Link>
      ),
    ],
    ["Author", e.author],
    ["Source", e.adapterLabel],
    ["Registry item", e.item],
    ["Packages", packages],
    ["Engine", e.facts.engines.join(", ")],
    ["Preview size", e.sizeKB ? `${e.sizeKB} KB gzipped` : null],
  ];
  const comparable = compareCount > 0 && componentType !== "other";

  return (
    <div className="frame pt-12">
      {comparable ? (
        <Breadcrumbs
          className="mb-8"
          trail={[
            <Link key="compare" to="/compare" className={crumbLink}>
              Compare
            </Link>,
            <Link
              key="type"
              to="/compare/$type"
              params={{ type: componentType }}
              className={crumbLink}
            >
              {label}
            </Link>,
          ]}
          current={`${e.library} ${e.title}`}
        />
      ) : (
        <Breadcrumbs
          className="mb-8"
          trail={[
            <Link key="libraries" to="/libraries" className={crumbLink}>
              Libraries
            </Link>,
            <Link
              key="library"
              to="/libraries/$slug"
              params={{ slug: e.lib }}
              className={crumbLink}
            >
              {e.library}
            </Link>,
          ]}
          current={e.title}
        />
      )}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[18rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)] xl:gap-12">
        <div className="flex min-w-0 flex-col gap-7 lg:pt-1">
          <div>
            <Link
              to="/libraries/$slug"
              params={{ slug: e.lib }}
              className="inline-flex items-center gap-2.5 text-sm font-medium text-fg-muted transition-colors hover:text-fg"
            >
              <LibMark name={e.library} logo={e.logo} size="sm" />
              {e.library}
            </Link>
            <h1 className="list-title mt-3">{e.title}</h1>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg-muted">
              {[e.licence, ...factsLine(e)].map((part) => (
                <span key={part}>{part}</span>
              ))}
            </p>
          </div>
          <ComponentActions entry={e} />
          {comparable && (
            <Link
              to="/compare/$type"
              params={{ type: componentType }}
              search={{ pick: e.id }}
              // The same page as without the pick: nothing more for a crawler.
              rel="nofollow"
              data-tip={`Side by side: ${midSentence(label)} in every library`}
              className={button("secondary", "md", "w-full")}
            >
              <Icon name="expand" size={15} />
              Compare with {compareCount} {compareCount === 1 ? "other" : "others"}
            </Link>
          )}
        </div>
        <ComponentView key={e.id} entry={e} opensOn={detail.shown ? "preview" : "code"} />
      </div>

      <section
        className="mt-24 grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,1fr)_24rem]"
        aria-labelledby="about"
      >
        <div>
          <GroupHeading id="about">About</GroupHeading>
          <p className="max-w-2xl text-ui leading-relaxed text-fg-muted">
            {componentAbout(factsOf(detail), detail.description)}
            {detail.shown && ` Rendered from ${e.library}'s own source in its default styling.`}{" "}
            Copied code keeps a header with the library, author, licence and source.
          </p>
          {library?.homepage && (
            <a
              href={library.homepage}
              target="_blank"
              rel="noopener noreferrer"
              className={button("ghost", "md", "mt-5 -ml-4")}
            >
              {e.library} docs
              <Icon name="arrowUpRight" size={14} />
            </a>
          )}
        </div>
        <dl
          className={card(
            false,
            "grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 p-6 text-sm",
          )}
        >
          {meta
            .filter(([, v]) => Boolean(v))
            .map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-fg-subtle">{k}</dt>
                <dd className="break-words text-fg">{v}</dd>
              </div>
            ))}
        </dl>
      </section>

      {sameType.length > 0 && (
        <section className="mt-24" aria-labelledby="same-type">
          <GroupHeading
            id="same-type"
            more={
              comparable && (
                <Link
                  to="/compare/$type"
                  params={{ type: componentType }}
                  search={{ pick: e.id }}
                  rel="nofollow"
                  className={cn(quietLink, "shrink-0 text-ui")}
                >
                  Compare all
                </Link>
              )
            }
          >
            Same type from other libraries
          </GroupHeading>
          <div className="grid gap-x-5 gap-y-9 sm:grid-cols-3">
            {sameType.map((o) => (
              <PreviewCard key={o.id} entry={o} />
            ))}
          </div>
        </section>
      )}
      {others.length > 0 && (
        <section className="mt-20" aria-labelledby="more">
          <GroupHeading
            id="more"
            more={
              <Link
                to="/libraries/$slug"
                params={{ slug: e.lib }}
                className={cn(quietLink, "shrink-0 text-ui")}
              >
                See all
              </Link>
            }
          >
            More from {e.library}
          </GroupHeading>
          <div className="grid gap-x-5 gap-y-9 sm:grid-cols-3">
            {others.map((o) => (
              <PreviewCard key={o.id} entry={o} showLibrary={false} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

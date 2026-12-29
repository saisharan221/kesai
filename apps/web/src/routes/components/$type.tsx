import { plural, typeLabel } from "@cc/core";
import { button, buttonRow, chip, chipCount, Icon } from "@cc/ui";
import { usePostHog } from "@posthog/react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { BadgeSelectionGuide } from "../../components/BadgeSelectionGuide.tsx";
import { Breadcrumbs, crumbLink, ShowMore, useProgressive } from "../../components/CompareGrid.tsx";
import { PreviewCard } from "../../components/PreviewCard.tsx";
import { compareAgentPrompt } from "../../lib/agent-prompts.ts";
import { fetchComponentTypePage } from "../../lib/catalog.functions.ts";
import { pictureOf } from "../../lib/collage.ts";
import { componentTypeMetadata } from "../../lib/compare-metadata.ts";
import { componentName } from "../../lib/component-copy.ts";
import { MIN_INDEXABLE_TYPE_PREVIEWS } from "../../lib/indexing.ts";
import { POSTHOG_ENABLED } from "../../lib/posthog.ts";
import { preloadPicture } from "../../lib/preload.ts";
import {
  breadcrumbJsonLd,
  encodePathSegment,
  itemListJsonLd,
  jsonLdScript,
  seo,
} from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { copyText } from "../../lib/store.ts";
import { track } from "../../lib/track.ts";

const TYPE_PATTERN = /^[a-z0-9-]{1,80}$/;

export const Route = createFileRoute("/components/$type")({
  loader: async ({ params }) => {
    if (!TYPE_PATTERN.test(params.type) || params.type === "other") throw notFound();
    const result = await fetchComponentTypePage({ data: { type: params.type } });
    // Only a configured catalog can say a type has nothing in it.
    if (result.dbConfigured && !result.page) throw notFound();
    return result;
  },
  head: ({ params, loaderData }) => {
    const page = loaderData?.page;
    const label = page?.label ?? typeLabel(params.type);
    const path = `/components/${encodePathSegment(params.type)}`;
    const head = seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      ...componentTypeMetadata({
        type: params.type,
        label,
        previewCount: page?.previewCount ?? 0,
        libraryCount: page?.libraryCount ?? 0,
        entries: page?.entries ?? [],
      }),
      path,
    });
    return {
      ...head,
      links: [
        ...head.links,
        ...(page?.entries ?? []).slice(0, 2).flatMap((e) => preloadPicture(pictureOf(e))),
      ],
      // Thin pages stay out of the index until there's enough to compare.
      meta: [
        ...head.meta,
        ...(!page || page.previewCount < MIN_INDEXABLE_TYPE_PREVIEWS
          ? [{ name: "robots", content: "noindex" }]
          : []),
      ],
      scripts: [
        jsonLdScript(
          breadcrumbJsonLd(site.SITE_URL, [
            { name: "Components", path: "/components" },
            { name: label, path },
          ]),
        ),
        ...(page?.entries.length
          ? [
              jsonLdScript(
                itemListJsonLd(
                  site.SITE_URL,
                  `${label} components`,
                  page.entries.map((e) => ({
                    name: componentName(e),
                    path: e.componentUrl,
                  })),
                ),
              ),
            ]
          : []),
      ],
    };
  },
  component: ComponentTypePage,
});

function ComponentTypePage() {
  const { type } = Route.useParams();
  const { page } = Route.useLoaderData();
  const posthog = usePostHog();
  const [adapter, setAdapter] = useState<string>("all");
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const promptTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(promptTimer.current), []);
  const pages = useProgressive(`${type}|${adapter}`);
  const label = page?.label ?? typeLabel(type);

  const copyPrompt = () => {
    const prompt = compareAgentPrompt(type, label, {
      siteUrl: site.SITE_URL,
      mcpUrl: site.MCP_URL,
      githubRepo: site.GITHUB_REPO,
    });
    copyText(prompt, `Agent prompt copied for ${label}`);
    track("copy_part", { part: type, placement: "component" });
    setCopiedPrompt(true);
    clearTimeout(promptTimer.current);
    promptTimer.current = setTimeout(() => setCopiedPrompt(false), 1800);
    if (POSTHOG_ENABLED) {
      posthog?.capture("agent_prompt_copied", {
        surface: "components_type_page",
        component_type: type,
      });
    }
  };

  if (!page) {
    return (
      <div className="frame pt-12 lg:pt-10">
        <Breadcrumb label={label} />
        <h1 className="text-4xl font-medium tracking-[-0.04em] sm:text-5xl">{label}</h1>
        <div className="hairline mt-10 rounded-stage p-8">
          <h2 className="text-xl font-semibold tracking-[-0.025em]">No previews yet</h2>
          <p className="mt-2 max-w-2xl text-fg-muted">
            {label} previews appear here once they're built and loaded into the database.
          </p>
        </div>
      </div>
    );
  }

  const activeAdapter =
    adapter !== "all" && page.adapters.some((a) => a.adapter === adapter) ? adapter : "all";
  const shown =
    activeAdapter === "all"
      ? page.entries
      : page.entries.filter((e) => e.adapter === activeAdapter);
  const primitives = page.primitives.slice(0, 4);

  return (
    <>
      <div className="frame pt-12 lg:pt-10">
        <Breadcrumb label={label} />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <h1 className="text-4xl font-medium tracking-[-0.04em] sm:text-5xl">{label}</h1>
            <p className="mt-3 max-w-xl text-ui text-fg-muted lg:hidden">
              Every live {label.toLowerCase()} preview in the catalog.
              {page.compareCount > 0 && (
                <>
                  {" "}
                  You can also{" "}
                  <Link
                    to="/compare/$type"
                    params={{ type: page.type }}
                    className="text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent"
                  >
                    line them up side by side
                  </Link>
                  .
                </>
              )}
            </p>
            <p className="mt-3 flex flex-wrap gap-x-5 text-sm text-fg-subtle">
              <span>
                <span className="text-fg tabular-nums">{page.previewCount}</span>{" "}
                {page.previewCount === 1 ? "live preview" : "live previews"}
              </span>
              <span>
                <span className="text-fg tabular-nums">{page.libraryCount}</span>{" "}
                {page.libraryCount === 1 ? "library" : "libraries"}
              </span>
            </p>
          </div>
          <div className={buttonRow}>
            {page.compareCount > 0 && (
              <Link
                to="/compare/$type"
                params={{ type: page.type }}
                className={button("accent", "lg", "lg:h-10 lg:px-[1.125rem] lg:text-sm")}
                data-tip="Side by side, live"
              >
                <Icon name="expand" size={16} />
                Compare {page.compareCount}
              </Link>
            )}
            <button
              type="button"
              onClick={copyPrompt}
              className={button("secondary", "lg", "lg:h-10 lg:px-[1.125rem] lg:text-sm")}
              data-tip="Paste into Claude Code, Cursor or any coding agent"
            >
              <Icon name={copiedPrompt ? "check" : "copy"} size={15} />
              {copiedPrompt ? "Prompt copied" : "Copy agent prompt"}
            </button>
          </div>
        </div>
        {page.adapters.length > 1 && (
          <fieldset className="m-0 mt-8 flex flex-wrap gap-2 border-0 p-0">
            <legend className="sr-only">Filter by source</legend>
            <button
              type="button"
              aria-pressed={activeAdapter === "all"}
              className={chip(activeAdapter === "all")}
              onClick={() => setAdapter("all")}
            >
              All
              <span className={chipCount(activeAdapter === "all")}>{page.entries.length}</span>
            </button>
            {page.adapters.map((a) => (
              <button
                key={a.adapter}
                type="button"
                aria-pressed={activeAdapter === a.adapter}
                className={chip(activeAdapter === a.adapter)}
                onClick={() => setAdapter(a.adapter)}
              >
                {a.label}
                <span className={chipCount(activeAdapter === a.adapter)}>{a.count}</span>
              </button>
            ))}
          </fieldset>
        )}
      </div>

      <div className="frame mt-10 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {shown.slice(0, pages.limit).map((e, i) => (
          <div
            key={e.id}
            className="min-w-0 [contain-intrinsic-size:auto_280px] [content-visibility:auto]"
          >
            <PreviewCard entry={e} eager={i < 8} />
          </div>
        ))}
      </div>
      <div className="frame">
        <ShowMore
          shown={Math.min(pages.limit, shown.length)}
          total={shown.length}
          noun="previews"
          onMore={pages.more}
          onAll={pages.all}
        />
      </div>
      {page.previewCount > page.entries.length && (
        <p className="frame mt-10 text-meta text-fg-subtle">
          Showing the top {page.entries.length} of {page.previewCount}.{" "}
          {page.compareCount > 0 ? "The compare page lines them up side by side." : null}
        </p>
      )}

      <section className="frame mt-28 max-w-3xl text-sm leading-relaxed text-fg-muted">
        <h2 className="mb-3 text-lg font-semibold tracking-[-0.02em] text-fg">
          About {label.toLowerCase()} components
        </h2>
        <p>
          {plural(page.previewCount, `${label.toLowerCase()} component`)} from{" "}
          {plural(page.libraryCount, "library", "libraries")}, each rendered from its own source in
          its default styling.
          {primitives.length
            ? ` ${primitives.map((p) => `${p.count} build on ${p.name}`).join(", ")}.`
            : ""}{" "}
          {page.compareCount > 0 && (
            <>
              See them{" "}
              <Link
                to="/compare/$type"
                params={{ type: page.type }}
                className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent"
              >
                side by side on the compare page
              </Link>
              .
            </>
          )}
        </p>
        {type === "badge" && <BadgeSelectionGuide />}
      </section>
    </>
  );
}

function Breadcrumb({ label }: { label: string }) {
  return (
    <Breadcrumbs
      className="mb-8 lg:hidden"
      trail={[
        <Link key="components" to="/components" className={crumbLink}>
          Components
        </Link>,
      ]}
      current={label}
    />
  );
}

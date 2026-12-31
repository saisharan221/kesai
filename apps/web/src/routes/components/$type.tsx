import { midSentence, plural, typeLabel } from "@cc/core";
import { button, buttonRow, chip, chipCount, Icon } from "@cc/ui";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { BadgeSelectionGuide } from "../../components/BadgeSelectionGuide.tsx";
import { Breadcrumbs, crumbLink } from "../../components/CompareGrid.tsx";
import { GroupHeading } from "../../components/GroupHeading.tsx";
import { useCopied } from "../../components/mcp-ui.ts";
import { PreviewCard } from "../../components/PreviewCard.tsx";
import { ShowMore, useProgressive } from "../../components/ShowMore.tsx";
import { compareAgentPrompt } from "../../lib/agent-prompts.ts";
import { fetchComponentTypePage } from "../../lib/catalog.functions.ts";
import { pictureOf } from "../../lib/collage.ts";
import { builtOn, componentTypeMetadata } from "../../lib/compare-metadata.ts";
import { componentName } from "../../lib/component-copy.ts";
import { MIN_INDEXABLE_TYPE_PREVIEWS } from "../../lib/indexing.ts";
import { POSTHOG_ENABLED, posthog } from "../../lib/posthog.ts";
import { preloadPicture } from "../../lib/preload.ts";
import {
  breadcrumbJsonLd,
  encodePathSegment,
  itemListJsonLd,
  jsonLdScript,
  seo,
} from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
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
  const [adapter, setAdapter] = useState<string>("all");
  const { copied, copy } = useCopied();
  const pages = useProgressive(`${type}|${adapter}`);
  const label = page?.label ?? typeLabel(type);

  const copyPrompt = async () => {
    const prompt = compareAgentPrompt(type, label, {
      siteUrl: site.SITE_URL,
      mcpUrl: site.MCP_URL,
      githubRepo: site.GITHUB_REPO,
    });
    if (!(await copy("prompt", prompt, `Agent prompt copied for ${label}`))) return;
    track("copy_part", { part: type, placement: "component" });
    if (POSTHOG_ENABLED) {
      posthog.capture("agent_prompt_copied", {
        surface: "components_type_page",
        component_type: type,
      });
    }
  };

  if (!page) {
    return (
      <div className="frame pt-12 lg:pt-10">
        <Breadcrumb label={label} />
        <h1 className="list-title">{label}</h1>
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
            <h1 className="list-title">{label} components</h1>
            <p className="mt-3 text-ui text-fg-muted lg:mt-2">
              {plural(page.previewCount, "live preview")} from{" "}
              {plural(page.libraryCount, "library", "libraries")}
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
              className={button("secondary", "lg", "tip-end lg:h-10 lg:px-[1.125rem] lg:text-sm")}
              data-tip="Paste into Claude Code, Cursor or any coding agent"
            >
              <Icon name={copied ? "check" : "copy"} size={15} />
              {copied ? "Prompt copied" : "Copy agent prompt"}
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

      <h2 className="sr-only">Live previews</h2>
      <div className="frame mt-10 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {shown.slice(0, pages.limit).map((e, i) => (
          <div key={e.id} className="lazy-cell [contain-intrinsic-size:auto_280px]">
            <PreviewCard entry={e} opening={i === 0} />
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

      <section className="frame mt-24" aria-labelledby="about">
        <GroupHeading id="about">About {midSentence(label)} components</GroupHeading>
        <div className="max-w-2xl text-ui leading-relaxed text-fg-muted">
          <p>
            {plural(page.previewCount, `${midSentence(label)} component`)} from{" "}
            {plural(page.libraryCount, "library", "libraries")},
            {page.previewCount === 1 ? " " : " each "}rendered from its own source in its default
            styling.
            {primitives.length ? ` ${builtOn(primitives)}` : ""}{" "}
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
        </div>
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

import { humanizeSlug } from "@cc/core";
import type { SectionSource } from "@cc/core/sections";
import { button, cn, Icon, iconButton, quietLink } from "@cc/ui";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Breadcrumbs, crumbLink } from "../../components/CompareGrid.tsx";
import { GroupHeading } from "../../components/GroupHeading.tsx";
import { SectionCard } from "../../components/sections/SectionCard.tsx";
import { Unbroken } from "../../components/Unbroken.tsx";
import { sectionDescription, sectionTitle } from "../../lib/section-copy.ts";
import { fetchSection } from "../../lib/sections.functions.ts";
import { EXTRACTABILITY_LABELS, fileLines, KIND_NAMES, specLabel } from "../../lib/sections.ts";
import { breadcrumbJsonLd, canonicalUrl, jsonLdScript, seo, webPageJsonLd } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { shortUrl } from "../../lib/sites.ts";
import { copyText } from "../../lib/store.ts";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const Route = createFileRoute("/sections/$slug")({
  loader: async ({ params }) => {
    if (!SLUG.test(params.slug)) throw notFound();
    const page = await fetchSection({ data: { slug: params.slug } });
    if (!page) throw notFound();
    return page;
  },
  head: ({ params, loaderData }) => {
    const s = loaderData?.section;
    const name = s?.name ?? humanizeSlug(params.slug);
    const path = `/sections/${params.slug}`;
    const description = s && sectionDescription(s);
    return {
      ...seo({
        siteUrl: site.SITE_URL,
        siteName: site.SITE_NAME,
        title: s ? sectionTitle(s) : name,
        description,
        path,
      }),
      scripts: [
        ...(s
          ? [
              jsonLdScript(
                webPageJsonLd(site.SITE_URL, {
                  type: "TechArticle",
                  name,
                  path,
                  description,
                  image: canonicalUrl(site.SITE_URL, s.image),
                  about: { "@type": "WebSite", name: s.site.name, url: s.site.url },
                }),
              ),
            ]
          : []),
        jsonLdScript(
          breadcrumbJsonLd(site.SITE_URL, [
            { name: "Sections", path: "/sections" },
            { name, path },
          ]),
        ),
      ],
    };
  },
  component: SectionPage,
});

const link = "text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg";
const prose = "text-base leading-relaxed text-fg-muted";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="text-xl font-semibold tracking-[-0.025em]">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Research notes mark identifiers with backticks; show those as inline code. */
function Inline({ text }: { text: string }) {
  return text.split("`").map((part, i) =>
    i % 2 ? (
      <code key={i} className="font-mono text-[0.875em] [overflow-wrap:anywhere] text-fg">
        {part}
      </code>
    ) : (
      part
    ),
  );
}

/** The cleaned extraction: each file in its own block, with a copy button. */
function CleanedSource({ source }: { source: SectionSource }) {
  const needs = [...source.deps, ...(source.tailwind ? ["Tailwind CSS"] : [])];
  return (
    <Block title="Cleaned source">
      <p className={prose}>
        The mechanism with the brand material removed, checked against the original.
        {needs.length > 0 && ` Needs ${needs.join(", ")}.`}
      </p>
      <div className="mt-6 flex flex-col gap-6">
        {source.files.map((f) => (
          <figure
            key={f.path}
            className="min-w-0 overflow-hidden rounded-card bg-surface shadow-tile"
          >
            <figcaption className="flex items-center justify-between gap-3 py-2 pr-2 pl-5">
              <span className="min-w-0 truncate font-mono text-meta text-fg-muted">{f.path}</span>
              <button
                type="button"
                className={iconButton("secondary", "sm")}
                aria-label={`Copy ${f.path}`}
                title="Copy this file"
                onClick={() => copyText(f.code, "File copied")}
              >
                <Icon name="copy" size={15} />
              </button>
            </figcaption>
            <pre className="max-h-[560px] overflow-auto px-5 pt-1 pb-5 font-mono text-meta leading-relaxed text-fg">
              <code>{f.code}</code>
            </pre>
          </figure>
        ))}
      </div>
    </Block>
  );
}

function SectionPage() {
  const { section: s, kindLabel, source, more } = Route.useLoaderData();
  const repoUrl = `https://github.com/${s.site.repo}/tree/${s.site.sha}`;

  return (
    <div className="frame pt-10 pb-16 lg:pt-8 [&_:focus-visible]:outline-fg">
      <article className="max-w-3xl">
        <Breadcrumbs
          className="mb-5"
          trail={[
            <Link key="sections" to="/sections" search={{}} className={crumbLink}>
              Sections
            </Link>,
            <Link key="kind" to="/sections" search={{ kind: s.kind }} className={crumbLink}>
              {kindLabel}
            </Link>,
          ]}
          current={s.site.name}
        />
        <h1 className="list-title">
          <Unbroken>{s.name}</Unbroken>
        </h1>
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
          <a
            href={s.site.url}
            target="_blank"
            rel="noreferrer noopener"
            className={button("secondary", "sm")}
            title={`Open ${s.site.name} in a new tab`}
          >
            {shortUrl(s.site.url)}
            <Icon name="arrowUpRight" size={13} />
          </a>
          <span className="text-caption text-fg-muted">
            {EXTRACTABILITY_LABELS[s.extractability]}
          </span>
        </div>

        <img
          src={s.image}
          alt={`${s.name}, as shipped on ${s.site.name}`}
          width={s.imageWidth}
          height={s.imageHeight}
          fetchPriority="high"
          decoding="async"
          className="mt-8 h-auto w-full rounded-card bg-stage shadow-tile"
        />

        <Block title="Why it works">
          <p className="text-lg leading-relaxed text-fg">
            <Inline text={s.whyItWorks} />
          </p>
        </Block>

        <Block title="How it's built">
          <p className={prose}>
            <Inline text={s.technique} />
          </p>
        </Block>

        <Block title="Specs">
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-[7rem_1fr]">
            {Object.entries(s.specs).map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="text-meta font-medium text-fg sm:pt-0.5">{specLabel(key)}</dt>
                <dd className={`${prose} max-sm:-mt-4`}>
                  <Inline text={value} />
                </dd>
              </div>
            ))}
          </dl>
        </Block>

        <Block title="Source files">
          <ul className="flex flex-col gap-3">
            {s.files.map((f) => (
              <li key={f.url}>
                <a
                  href={f.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="group flex flex-wrap items-baseline gap-x-3 gap-y-0.5"
                >
                  <span className="font-mono text-meta break-all text-fg underline decoration-line-strong underline-offset-4 group-hover:decoration-fg">
                    {f.path}
                  </span>
                  <span className="shrink-0 text-meta text-fg-subtle">{fileLines(f)}</span>
                </a>
              </li>
            ))}
          </ul>
        </Block>

        <Block title="Dependencies">
          {s.deps.length ? (
            <ul className="flex flex-col gap-2 font-mono text-meta text-fg">
              {s.deps.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          ) : (
            <p className={prose}>None beyond the framework it is written in.</p>
          )}
        </Block>

        <Block title="What to strip">
          <p className={prose}>
            <Inline text={s.extractabilityWhy} />
          </p>
          {s.strip.length > 0 && (
            <ul className={`${prose} mt-4 list-disc space-y-1.5 pl-5 marker:text-fg-subtle`}>
              {s.strip.map((item) => (
                <li key={item}>
                  <Inline text={item.charAt(0).toUpperCase() + item.slice(1)} />
                </li>
              ))}
            </ul>
          )}
        </Block>

        <Block title="Licence and credit">
          <p className={prose}>
            {s.site.licence} licensed. The section belongs to {s.site.name}; these notes were
            written against{" "}
            <a href={repoUrl} target="_blank" rel="noreferrer noopener" className={link}>
              {s.site.repo}
            </a>{" "}
            at commit <span className="font-mono text-meta text-fg">{s.site.sha}</span>. Keep the
            licence notice when you reuse the code.
          </p>
        </Block>

        {source && <CleanedSource source={source} />}

        {more.length > 0 && (
          <section aria-labelledby="more-sections" className="mt-24">
            <GroupHeading
              id="more-sections"
              more={
                <Link
                  to="/sections"
                  search={{ kind: s.kind }}
                  className={cn(quietLink, "shrink-0 text-ui")}
                >
                  See all
                </Link>
              }
            >
              More {KIND_NAMES[s.kind].many}
            </GroupHeading>
            <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-3">
              {more.map((m) => (
                <li key={m.slug} className="min-w-0">
                  <SectionCard section={m} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </div>
  );
}

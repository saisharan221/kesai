import { humanizeSlug, isComponentType, typeLabel } from "@cc/core";
import { button, Icon } from "@cc/ui";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Breadcrumbs, crumbLink } from "../../components/CompareGrid.tsx";
import { ScreenCard } from "../../components/screens/ScreenCard.tsx";
import { fetchScreen } from "../../lib/screens.functions.ts";
import { breadcrumbJsonLd, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { shortUrl } from "../../lib/sites.ts";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const Route = createFileRoute("/screens/$slug")({
  loader: async ({ params }) => {
    if (!SLUG.test(params.slug)) throw notFound();
    const page = await fetchScreen({ data: { slug: params.slug } });
    if (!page) throw notFound();
    return page;
  },
  head: ({ params, loaderData }) => {
    const s = loaderData?.screen;
    const name = s?.name ?? humanizeSlug(params.slug);
    const path = `/screens/${params.slug}`;
    return {
      ...seo({
        siteUrl: site.SITE_URL,
        siteName: site.SITE_NAME,
        title: s ? `${name}, from ${s.product.name}` : name,
        description: s?.whyItWorks,
        path,
      }),
      scripts: [
        jsonLdScript(
          breadcrumbJsonLd(site.SITE_URL, [
            { name: "App screens", path: "/screens" },
            { name, path },
          ]),
        ),
      ],
    };
  },
  component: ScreenPage,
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

function sentenceCase(key: string): string {
  const words = key.replace(/[-_]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2");
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
}

function ScreenPage() {
  const { screen: s, patternLabel, uxRules, more } = Route.useLoaderData();
  const repoUrl = `https://github.com/${s.product.repo}/tree/${s.product.sha}`;

  return (
    <div className="frame pt-10 pb-16 lg:pt-8 [&_:focus-visible]:outline-fg">
      <article className="mx-auto max-w-3xl">
        <Breadcrumbs
          className="mb-5"
          trail={[
            <Link key="screens" to="/screens" search={{}} className={crumbLink}>
              App screens
            </Link>,
            <Link key="pattern" to="/screens" search={{ pattern: s.pattern }} className={crumbLink}>
              {patternLabel}
            </Link>,
          ]}
          current={s.product.name}
        />
        <h1 className="text-4xl leading-[1.05] font-medium tracking-[-0.035em] text-balance sm:text-5xl sm:tracking-[-0.04em]">
          {s.name}
        </h1>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href={s.product.url}
            target="_blank"
            rel="noreferrer noopener"
            className={button("secondary", "sm")}
            title={`Open ${s.product.name} in a new tab`}
          >
            {shortUrl(s.product.url)}
            <Icon name="arrowUpRight" size={13} />
          </a>
          <span className="inline-flex h-8 items-center rounded-full bg-surface-2 px-3.5 text-meta font-medium text-fg-muted capitalize">
            {s.theme} · {s.density}
          </span>
          <span className="inline-flex h-8 items-center rounded-full bg-surface-2 px-3.5 text-meta font-medium text-fg-muted capitalize">
            {s.mode}
          </span>
        </div>

        <img
          src={s.image}
          alt={`${s.name}, as shipped in ${s.product.name}`}
          width={s.imageWidth}
          height={s.imageHeight}
          decoding="async"
          className="mt-8 h-auto w-full rounded-card bg-stage shadow-tile"
        />

        <Block title="Why it works">
          <p className="text-lg leading-relaxed text-fg">
            <Inline text={s.whyItWorks} />
          </p>
        </Block>

        {s.uxMechanics.length > 0 && (
          <Block title="UX interaction mechanics">
            <ul className={`${prose} list-disc space-y-2.5 pl-5 marker:text-fg-subtle`}>
              {s.uxMechanics.map((m) => (
                <li key={m}>
                  <Inline text={m} />
                </li>
              ))}
            </ul>
          </Block>
        )}

        <Block title="Specs">
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-[7.5rem_1fr]">
            {Object.entries(s.specs).map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="text-meta font-medium text-fg sm:pt-0.5">{sentenceCase(key)}</dt>
                <dd className={`${prose} max-sm:-mt-4`}>
                  <Inline text={value} />
                </dd>
              </div>
            ))}
          </dl>
        </Block>

        {s.components.length > 0 && (
          <Block title="Components on this screen">
            <p className={prose}>
              Compare real open-source implementations of the components used in this screen:
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {s.components.map((comp) =>
                isComponentType(comp) ? (
                  <Link
                    key={comp}
                    to="/compare/$type"
                    params={{ type: comp }}
                    className={button("secondary", "sm")}
                  >
                    {typeLabel(comp)}
                    <Icon name="arrowRight" size={13} />
                  </Link>
                ) : (
                  <span
                    key={comp}
                    className="inline-flex h-8 items-center rounded-full bg-surface-2 px-3.5 text-meta font-medium text-fg-muted"
                  >
                    {typeLabel(comp)}
                  </span>
                ),
              )}
            </div>
          </Block>
        )}

        {uxRules.length > 0 && (
          <Block title={`${patternLabel} UX craft rules`}>
            <ul className="flex flex-col gap-4">
              {uxRules.map((rule) => (
                <li key={rule.id} className="rounded-card bg-surface p-5 shadow-tile">
                  <p className="text-ui font-medium text-fg">{rule.title}</p>
                  <p className={`${prose} mt-1.5`}>
                    <Inline text={rule.rule} />
                  </p>
                  <p className="mt-2 text-meta text-fg-subtle">
                    <span className="font-medium text-fg-muted">Avoid: </span>
                    <Inline text={rule.avoid} />
                  </p>
                </li>
              ))}
            </ul>
          </Block>
        )}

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
                  <span className="shrink-0 text-meta text-fg-subtle">
                    {f.lines
                      ? `${f.lines.includes("-") ? "lines" : "line"} ${f.lines.replace("-", " to ")}`
                      : "whole file"}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Block>

        {s.strip.length > 0 && (
          <Block title="What to strip">
            <ul className={`${prose} list-disc space-y-1.5 pl-5 marker:text-fg-subtle`}>
              {s.strip.map((item) => (
                <li key={item}>
                  <Inline text={item.charAt(0).toUpperCase() + item.slice(1)} />
                </li>
              ))}
            </ul>
          </Block>
        )}

        <Block title="Licence and credit">
          <p className={prose}>
            {s.product.licence} licensed. The screen belongs to {s.product.name}; these notes were
            written against{" "}
            <a href={repoUrl} target="_blank" rel="noreferrer noopener" className={link}>
              {s.product.repo}
            </a>{" "}
            at commit <span className="font-mono text-meta text-fg">{s.product.sha}</span>. Keep the
            licence notice when reusing any code.
          </p>
        </Block>

        {more.length > 0 && (
          <section aria-labelledby="more-screens" className="mt-24">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="more-screens" className="text-xl font-semibold tracking-[-0.025em]">
                More {patternLabel.toLowerCase()} screens
              </h2>
              <Link
                to="/screens"
                search={{ pattern: s.pattern }}
                className="text-meta font-medium text-fg-muted hover:text-fg"
              >
                See all
              </Link>
            </div>
            <ul className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-3">
              {more.map((m) => (
                <li key={m.slug} className="min-w-0">
                  <ScreenCard screen={m} showPattern={false} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </div>
  );
}

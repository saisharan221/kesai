// A product's page (/sites/excalidraw): its name and links, then every component as a card. Each
// card opens that component's own page (/sites/<slug>/<part>).
import { humanizeSlug, plural } from "@cc/core";
import { button, buttonRow, Icon } from "@cc/ui";
import {
  createFileRoute,
  Link,
  notFound,
  redirect,
  type SearchSchemaInput,
} from "@tanstack/react-router";
import { Breadcrumbs, crumbLink } from "../../components/CompareGrid.tsx";
import { CropStage } from "../../components/sites/Crop.tsx";
import { SiteLogo } from "../../components/sites/SiteLogo.tsx";
import { breadcrumbJsonLd, canonicalUrl, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { fetchSitePage } from "../../lib/sites.functions.ts";
import type { PartView, SitePage } from "../../lib/sites.server.ts";
import { partSlug, shortUrl, sitePath } from "../../lib/sites.ts";
import { repoLabel } from "../../lib/teardown.ts";

interface SiteSearch {
  /** `<screen>/<part>`: an old part link, redirected to `/sites/<slug>/<part>`. */
  part?: string;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const KEY = /^[a-z0-9-]{1,60}\/[a-z0-9-]{1,60}$/;

export const Route = createFileRoute("/sites/$slug")({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput): SiteSearch =>
    typeof search.part === "string" && KEY.test(search.part) ? { part: search.part } : {},
  // Old part links (?part=<screen>/<part>) moved to the component's own page.
  beforeLoad: ({ params, search }) => {
    if (search.part && SLUG.test(params.slug)) {
      throw redirect({
        to: "/sites/$slug/$part",
        params: { slug: params.slug, part: partSlug(search.part) },
        statusCode: 301,
      });
    }
  },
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
    const ready = page?.parts.filter((p) => p.teardown?.kit).length ?? 0;
    const description = page
      ? `${oneLine(page.site.summary)} ${
          ready
            ? `${plural(ready, "part")} to install, each with its code and licence.`
            : `${plural(page.parts.length, "part")}, each with its source and how it behaves.`
        }`
      : undefined;
    const image = lead?.crop ?? null;
    return {
      ...seo({
        siteUrl: site.SITE_URL,
        siteName: site.SITE_NAME,
        title: `${name} UI parts, with the code`,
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
                name: `${name} UI parts`,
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

/** One component as a card: what it looks like and its name. */
function PartCard({
  slug,
  part,
  eager,
  mark,
}: {
  slug: string;
  part: PartView;
  eager: boolean;
  /** Say which parts can be installed: only worth it on a page where some can't. */
  mark: boolean;
}) {
  return (
    <Link
      to="/sites/$slug/$part"
      params={{ slug, part: partSlug(part.key) }}
      className="group flex min-w-0 flex-col gap-4 rounded-card outline-offset-4"
    >
      {part.crop ? (
        <CropStage
          crop={part.crop}
          alt=""
          eager={eager}
          pad="p-6"
          fit
          className="aspect-[16/10] shadow-tile transition-shadow duration-200 group-hover:shadow-lift"
        />
      ) : (
        <span className="aspect-[16/10] rounded-stage bg-stage shadow-tile" />
      )}
      <span className="flex min-w-0 items-baseline gap-3 px-1">
        <span className="truncate text-ui font-medium text-fg">{part.label}</span>
        {mark && part.teardown?.kit && (
          <span className="shrink-0 text-meta text-fg-muted">To install</span>
        )}
      </span>
    </Link>
  );
}

/** The first sentence of the product's summary: what it is, in one line. */
function oneLine(text: string): string {
  return (text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text).trim();
}

/** Product name, its links and one line on what it is. */
function ProductHeader({ page }: { page: SitePage }) {
  const { site: s } = page;
  const t = s.teardown;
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
      <p className="mt-4 max-w-3xl text-ui text-fg-muted">{oneLine(s.summary)}</p>
    </header>
  );
}

function SitePageView() {
  const { slug } = Route.useParams();
  const { page, dbConfigured } = Route.useLoaderData();

  if (!page) {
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

  return (
    <div className="frame pt-10 pb-24 lg:pt-8 [&_:focus-visible]:outline-fg">
      <Breadcrumbs
        className="mb-5"
        trail={[
          <Link key="sites" to="/sites" search={{}} className={crumbLink}>
            Teardowns
          </Link>,
        ]}
        current={page.site.name}
      />
      <ProductHeader page={page} />
      {page.parts.length ? (
        <ul
          aria-label="Components"
          className="mt-12 grid gap-x-6 gap-y-12 sm:mt-16 sm:grid-cols-2 lg:grid-cols-3"
        >
          {page.parts.map((p, i) => (
            <li key={p.key} className="min-w-0">
              <PartCard
                slug={slug}
                part={p}
                eager={i < 3}
                mark={page.parts.some((x) => !x.teardown?.kit)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-16 text-ui text-fg-muted">No reviewed parts yet.</p>
      )}
    </div>
  );
}

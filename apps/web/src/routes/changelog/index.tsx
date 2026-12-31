import { Badge } from "@cc/ui";
import { createFileRoute } from "@tanstack/react-router";
import { Markdown } from "../../components/docs/DocArticle.tsx";
import { CHANGELOG, CHANGELOG_TAGS, formatChangelogDate } from "../../content/changelog.ts";
import { renderMarkdown } from "../../lib/markdown.ts";
import { breadcrumbJsonLd, jsonLdScript, seo, webPageJsonLd } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import blogStylesheet from "../../styles/blog.css?url";

const DESCRIPTION = `What's new in ${site.SITE_NAME}: the MCP server, the design workflow, teardowns and the catalog.`;

export const Route = createFileRoute("/changelog/")({
  head: () => {
    const head = seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: "Changelog",
      description: DESCRIPTION,
      path: "/changelog",
    });
    return {
      ...head,
      links: [
        ...head.links,
        { rel: "stylesheet", href: blogStylesheet },
        {
          rel: "alternate",
          type: "application/rss+xml",
          title: `${site.SITE_NAME} changelog`,
          href: "/changelog/rss.xml",
        },
      ],
      scripts: [
        jsonLdScript([
          webPageJsonLd(site.SITE_URL, {
            type: "CollectionPage",
            name: `${site.SITE_NAME} changelog`,
            path: "/changelog",
            description: DESCRIPTION,
          }),
          breadcrumbJsonLd(site.SITE_URL, [{ name: "Changelog", path: "/changelog" }]),
        ]),
      ],
    };
  },
  component: ChangelogPage,
});

/** Entries grouped by month, so the date column reads as a timeline rather than repeated labels. */
function byMonth() {
  const groups = new Map<string, typeof CHANGELOG>();
  for (const entry of CHANGELOG) {
    const month = new Date(`${entry.date}T00:00:00Z`).toLocaleDateString("en", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    groups.set(month, [...(groups.get(month) ?? []), entry]);
  }
  return [...groups];
}

function ChangelogPage() {
  return (
    <div className="frame pt-16 pb-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="section-title text-fg">Changelog</h1>
        <a href="/changelog/rss.xml" className="text-caption text-fg-muted hover:text-fg">
          RSS feed
        </a>
      </div>

      {byMonth().map(([month, entries]) => (
        <section key={month} className="mt-14" aria-labelledby={`m-${month}`}>
          <h2 id={`m-${month}`} className="text-2xl font-semibold tracking-[-0.03em] text-fg">
            {month}
          </h2>
          <ol className="mt-4 divide-y divide-line border-t border-line">
            {entries.map((entry) => (
              <li
                key={entry.id}
                id={entry.id}
                className="grid scroll-mt-24 gap-x-10 gap-y-3 py-8 md:grid-cols-[10rem_minmax(0,42rem)]"
              >
                <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-start">
                  <time dateTime={entry.date} className="font-mono text-meta text-fg-muted">
                    {formatChangelogDate(entry.date)}
                  </time>
                  <Badge>{CHANGELOG_TAGS[entry.tag]}</Badge>
                </div>
                <div className="min-w-0">
                  <h3 className="text-xl font-semibold tracking-[-0.02em] text-fg">
                    <a href={`#${entry.id}`} className="hover:text-accent-ink">
                      {entry.title}
                    </a>
                  </h3>
                  <p
                    className="mt-2 text-base text-fg"
                    dangerouslySetInnerHTML={{
                      __html: renderMarkdown(entry.summary).replace(/^<p>|<\/p>$/g, ""),
                    }}
                  />
                  <div className="mt-4 text-[0.9375rem]">
                    <Markdown source={entry.details} siteUrl={site.SITE_URL} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

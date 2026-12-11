import { createFileRoute } from "@tanstack/react-router";
import { CHANGELOG, CHANGELOG_TAGS } from "../../content/changelog.ts";
import { PUBLIC_CACHE_CONTROL } from "../../lib/http-policy.ts";
import { escapeHtml, renderMarkdown } from "../../lib/markdown.ts";
import { canonicalUrl } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";

const rfc822 = (date: string) => new Date(`${date}T12:00:00Z`).toUTCString();

/** `/changelog/rss.xml`: RSS 2.0 of every changelog entry, newest first. */
export const Route = createFileRoute("/changelog/rss.xml")({
  server: {
    handlers: {
      GET: () => {
        const pageUrl = canonicalUrl(site.SITE_URL, "/changelog");
        const items = CHANGELOG.map((entry) => {
          const link = `${pageUrl}#${entry.id}`;
          const html = `<p>${escapeHtml(entry.summary)}</p>${renderMarkdown(entry.details, { siteUrl: site.SITE_URL })}`;
          return [
            "    <item>",
            `      <title>${escapeHtml(entry.title)}</title>`,
            `      <link>${escapeHtml(link)}</link>`,
            `      <guid isPermaLink="false">kesai-changelog-${entry.id}</guid>`,
            `      <pubDate>${rfc822(entry.date)}</pubDate>`,
            `      <category>${escapeHtml(CHANGELOG_TAGS[entry.tag])}</category>`,
            `      <description>${escapeHtml(html)}</description>`,
            "    </item>",
          ].join("\n");
        });
        const body = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
          "  <channel>",
          `    <title>${escapeHtml(site.SITE_NAME)} changelog</title>`,
          `    <link>${escapeHtml(pageUrl)}</link>`,
          `    <description>What's new in ${escapeHtml(site.SITE_NAME)}.</description>`,
          "    <language>en</language>",
          `    <atom:link href="${escapeHtml(`${pageUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />`,
          ...(CHANGELOG[0]
            ? [`    <lastBuildDate>${rfc822(CHANGELOG[0].date)}</lastBuildDate>`]
            : []),
          ...items,
          "  </channel>",
          "</rss>",
          "",
        ].join("\n");
        return new Response(body, {
          headers: {
            "content-type": "application/rss+xml; charset=utf-8",
            "cache-control": PUBLIC_CACHE_CONTROL,
          },
        });
      },
    },
  },
});

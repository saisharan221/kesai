import { createFileRoute, notFound } from "@tanstack/react-router";
import { DocPageView } from "../../components/docs/DocPageView.tsx";
import { docPage } from "../../content/docs.ts";
import { seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";

export const Route = createFileRoute("/docs/$slug")({
  loader: ({ params }) => {
    const page = docPage(params.slug);
    if (!page || page.slug === "quickstart") throw notFound();
    return { slug: page.slug };
  },
  head: ({ loaderData }) => {
    const page = loaderData ? docPage(loaderData.slug) : undefined;
    return page
      ? seo({
          siteUrl: site.SITE_URL,
          siteName: site.SITE_NAME,
          title: `${page.title}, Kesai MCP docs`,
          description: page.summary,
          path: `/docs/${page.slug}`,
        })
      : {};
  },
  component: DocRoute,
});

function DocRoute() {
  const { slug } = Route.useLoaderData();
  const page = docPage(slug);
  return page ? <DocPageView page={page} /> : null;
}

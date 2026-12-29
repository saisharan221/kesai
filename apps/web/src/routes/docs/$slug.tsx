import { createFileRoute, notFound } from "@tanstack/react-router";
import { DocPageView } from "../../components/docs/DocPageView.tsx";
import { docMeta, docPage } from "../../content/docs.ts";
import { breadcrumbJsonLd, jsonLdScript, seo, webPageJsonLd } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";

export const Route = createFileRoute("/docs/$slug")({
  loader: ({ params }) => {
    const page = docPage(params.slug);
    if (!page || page.slug === "quickstart") throw notFound();
    return { slug: page.slug };
  },
  head: ({ loaderData }) => {
    const page = loaderData ? docPage(loaderData.slug) : undefined;
    if (!page) return {};
    const { title, description } = docMeta(page);
    const path = `/docs/${page.slug}`;
    return {
      ...seo({ siteUrl: site.SITE_URL, siteName: site.SITE_NAME, title, description, path }),
      scripts: [
        jsonLdScript([
          webPageJsonLd(site.SITE_URL, { type: "TechArticle", name: title, path, description }),
          breadcrumbJsonLd(site.SITE_URL, [
            { name: "Docs", path: "/docs" },
            { name: page.title, path },
          ]),
        ]),
      ],
    };
  },
  component: DocRoute,
});

function DocRoute() {
  const { slug } = Route.useLoaderData();
  const page = docPage(slug);
  return page ? <DocPageView page={page} /> : null;
}

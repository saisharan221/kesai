// /design: the launch page for Kesai's design workflow on the MCP. Four beats: the claim shown on
// real output, the benchmark (and that the judge disagreed), a game made from the tells, and the
// one action. Every number comes from the sources agents get: the playbook, the approved
// references, and the scored builds in tools/design.
import { CHECK_COUNT } from "@cc/core/design-playbook";
import { createFileRoute } from "@tanstack/react-router";
import { AgentGets, Closing } from "../components/design/Closing.tsx";
import { DesignHero } from "../components/design/DesignHero.tsx";
import { SpotTheTells } from "../components/design/SpotTheTells.tsx";
import { ThreeBriefs } from "../components/design/ThreeBriefs.tsx";
import { OG_IMAGES } from "../lib/og-images.ts";
import { breadcrumbJsonLd, jsonLdScript, seo } from "../lib/seo.ts";
import { site } from "../lib/site.ts";
import { fetchDesignPage } from "../lib/sites.functions.ts";
import designStylesheet from "../styles/design.css?url";

const TITLE = "Design from real products, not the model's defaults";
const DESCRIPTION = `Kesai's MCP gives Claude Code, Cursor and Codex a design workflow: real product screens as references, matched components, and ${CHECK_COUNT} checks on the rendered page for the tells of AI-generated UI. Free.`;

export const Route = createFileRoute("/design")({
  loader: () => fetchDesignPage(),
  head: () => {
    const head = seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: TITLE,
      description: DESCRIPTION,
      path: "/design",
      image: `${site.SITE_URL.replace(/\/+$/, "")}${OG_IMAGES.design}`,
      imageWidth: 1200,
      imageHeight: 630,
    });
    return {
      ...head,
      links: [...head.links, { rel: "stylesheet", href: designStylesheet }],
      scripts: [
        jsonLdScript(breadcrumbJsonLd(site.SITE_URL, [{ name: "Design", path: "/design" }])),
      ],
    };
  },
  component: DesignPage,
});

function DesignPage() {
  const { byPattern, total, githubRepo } = Route.useLoaderData();
  // Three different products: dashboards first, then settings.
  const products = new Set<string>();
  const refs = [...(byPattern.dashboard ?? []), ...(byPattern.settings ?? [])]
    .filter((r) => !products.has(r.site.slug) && products.add(r.site.slug))
    .slice(0, 3);
  return (
    <>
      <DesignHero />
      <ThreeBriefs githubRepo={githubRepo} />
      <SpotTheTells />
      <AgentGets refs={refs} total={total} />
      <Closing githubRepo={githubRepo} />
    </>
  );
}

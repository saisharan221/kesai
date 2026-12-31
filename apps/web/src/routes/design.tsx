// /design: what the Kesai MCP does to a site, shown on real redesigns, then a game made from the
// tells, how it was done, and the one action.
import { CHECK_COUNT } from "@cc/core/design-playbook";
import { createFileRoute } from "@tanstack/react-router";
import { Closing, HowItWorked } from "../components/design/Closing.tsx";
import { DesignHero } from "../components/design/DesignHero.tsx";
import { SitePairs } from "../components/design/SitePairs.tsx";
import { SpotTheTells } from "../components/design/SpotTheTells.tsx";
import { OG_IMAGES } from "../lib/og-images.ts";
import { breadcrumbJsonLd, jsonLdScript, seo } from "../lib/seo.ts";
import { site } from "../lib/site.ts";
import designStylesheet from "../styles/design.css?url";

const TITLE = "Design from real products, not the model's defaults";
const DESCRIPTION = `Kesai's MCP gives Claude Code, Cursor and Codex a design workflow: real product screens as references, matched components, and ${CHECK_COUNT} checks on the rendered page for the tells of AI-generated UI. Free.`;

export const Route = createFileRoute("/design")({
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
  return (
    <>
      <DesignHero />
      <SitePairs />
      <SpotTheTells />
      <HowItWorked />
      <Closing />
    </>
  );
}

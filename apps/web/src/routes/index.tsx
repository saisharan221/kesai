import { createFileRoute } from "@tanstack/react-router";
import {
  AiLook,
  Brands,
  Compare,
  Connect,
  Hero,
  homeStylesheet,
  Keys,
  Questions,
} from "../components/home/index.ts";
import { FAQ } from "../content/faq.ts";
import { faqPageJsonLd, jsonLdScript, seo, webSiteJsonLd } from "../lib/seo.ts";
import { site } from "../lib/site.ts";
import { PARTS } from "../parts.gen.ts";

const TITLE = "Real product UI for your coding agent";
const DESCRIPTION =
  "Kesai gives Claude Code, Cursor and Codex real product UI to build with: screens to learn from, code to install and a check for the AI look. Free MCP and skill.";

export const Route = createFileRoute("/")({
  head: () => {
    const meta = seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: TITLE,
      description: DESCRIPTION,
    });
    return {
      ...meta,
      links: [...meta.links, { rel: "stylesheet", href: homeStylesheet }],
      scripts: [
        jsonLdScript([
          webSiteJsonLd(site.SITE_URL, site.SITE_NAME, DESCRIPTION),
          faqPageJsonLd(FAQ),
        ]),
      ],
    };
  },
  component: Home,
});

function Home() {
  return (
    <>
      <Hero parts={PARTS} />
      <Brands />
      <Keys />
      <AiLook />
      <Compare />
      <Questions items={FAQ} />
      <Connect />
    </>
  );
}

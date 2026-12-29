import { createFileRoute } from "@tanstack/react-router";
import { DocPageView } from "../../components/docs/DocPageView.tsx";
import { docPage } from "../../content/docs.ts";
import { breadcrumbJsonLd, jsonLdScript, seo, webPageJsonLd } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";

const page = docPage("quickstart");

const TITLE = "Kesai MCP docs";
const DESCRIPTION = `Connect ${site.SITE_NAME} to Claude Code, Cursor, Codex, VS Code, Antigravity, Kiro or OpenCode, then build your first screen from real product UI.`;

export const Route = createFileRoute("/docs/")({
  head: () => ({
    ...seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: TITLE,
      description: DESCRIPTION,
      path: "/docs",
    }),
    scripts: [
      jsonLdScript([
        webPageJsonLd(site.SITE_URL, {
          type: "TechArticle",
          name: TITLE,
          path: "/docs",
          description: DESCRIPTION,
        }),
        breadcrumbJsonLd(site.SITE_URL, [{ name: "Docs", path: "/docs" }]),
      ]),
    ],
  }),
  component: () => (page ? <DocPageView page={page} /> : null),
});

import { createFileRoute } from "@tanstack/react-router";
import { DocPageView } from "../../components/docs/DocPageView.tsx";
import { docPage } from "../../content/docs.ts";
import { seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";

const page = docPage("quickstart");

export const Route = createFileRoute("/docs/")({
  head: () =>
    seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: "Kesai MCP docs",
      description: `Connect the ${site.SITE_NAME} MCP server to Claude Code, Cursor, Antigravity, Kiro, OpenCode and more, sign in, and use every tool.`,
      path: "/docs",
    }),
  component: () => (page ? <DocPageView page={page} /> : null),
});

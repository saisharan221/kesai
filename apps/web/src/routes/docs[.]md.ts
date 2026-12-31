import { createFileRoute } from "@tanstack/react-router";
import { allDocsMarkdown } from "../lib/docs-markdown.ts";
import { PUBLIC_CACHE_CONTROL } from "../lib/http-policy.ts";
import { site } from "../lib/site.ts";
import { OPEN_PARTS } from "../parts.gen.ts";

/** `/docs.md`: every docs page, with the generated tool reference, as one Markdown file for agents. */
export const Route = createFileRoute("/docs.md")({
  server: {
    handlers: {
      GET: () => {
        const body = [
          `# ${site.SITE_NAME} MCP docs`,
          `> Remote MCP server at ${site.MCP_URL}. Human-readable version: ${site.SITE_URL}/docs`,
          allDocsMarkdown({ mcpUrl: site.MCP_URL, siteUrl: site.SITE_URL, parts: OPEN_PARTS }),
        ].join("\n\n");
        return new Response(`${body}\n`, {
          headers: {
            "content-type": "text/markdown; charset=utf-8",
            "cache-control": PUBLIC_CACHE_CONTROL,
          },
        });
      },
    },
  },
});

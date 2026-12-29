import { createFileRoute } from "@tanstack/react-router";
import { DOC_PAGES } from "../content/docs.ts";
import tools from "../content/mcp-tools.json" with { type: "json" };
import { PUBLIC_CACHE_CONTROL } from "../lib/http-policy.ts";
import { site } from "../lib/site.ts";
import { OPEN_PARTS } from "../parts.gen.ts";

/** `/docs.md`: every docs page plus the generated tool reference as one Markdown file for agents. */
export const Route = createFileRoute("/docs.md")({
  server: {
    handlers: {
      GET: () => {
        const ctx = { mcpUrl: site.MCP_URL, siteUrl: site.SITE_URL, parts: OPEN_PARTS };
        const pages = DOC_PAGES.map((p) => `# ${p.title}\n\n${p.body(ctx)}`);
        const reference = tools.map((t) =>
          [
            `## ${t.name}${t.readOnly ? " (read-only)" : ""}`,
            t.description,
            ...t.params.map(
              (p) =>
                `- \`${p.name}\` (${p.type}${p.required ? ", required" : ""}): ${p.description}`,
            ),
          ].join("\n\n"),
        );
        const body = [
          `# ${site.SITE_NAME} MCP docs`,
          `> Remote MCP server at ${site.MCP_URL}. Human-readable version: ${site.SITE_URL}/docs`,
          ...pages,
          ...reference,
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

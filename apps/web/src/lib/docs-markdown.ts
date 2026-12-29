// The docs as an agent reads them: one page (`Accept: text/markdown` on /docs/<slug>) or all of
// them in one file (/docs.md). The tool list is the server's own; see apps/mcp/src/tool-docs.ts.
import { DOC_PAGES, type DocContext, type DocPage } from "../content/docs.ts";
import tools from "../content/mcp-tools.json" with { type: "json" };

function toolReference(): string {
  return tools
    .map((tool) =>
      [
        `## ${tool.name}${tool.readOnly ? " (read-only)" : ""}`,
        tool.description,
        ...tool.params.map(
          (p) => `- \`${p.name}\` (${p.type}${p.required ? ", required" : ""}): ${p.description}`,
        ),
      ].join("\n\n"),
    )
    .join("\n\n");
}

export function docMarkdown(page: DocPage, ctx: DocContext): string {
  const body = `# ${page.title}\n\n${page.body(ctx)}`;
  return page.slug === "tools" ? `${body}\n\n${toolReference()}` : body;
}

/** Where a page lives: the quickstart is the docs' front page. */
export function docPath(page: DocPage): string {
  return page.slug === "quickstart" ? "/docs" : `/docs/${page.slug}`;
}

export function allDocsMarkdown(ctx: DocContext): string {
  return DOC_PAGES.map((page) => docMarkdown(page, ctx)).join("\n\n");
}

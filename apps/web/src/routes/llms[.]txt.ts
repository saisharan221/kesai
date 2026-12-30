import { TELLS } from "@cc/core/design-playbook";
import { createFileRoute } from "@tanstack/react-router";
import MCP_TOOLS from "../content/mcp-tools.json" with { type: "json" };
import { PUBLIC_CACHE_CONTROL } from "../lib/http-policy.ts";
import { canonicalUrl } from "../lib/seo.ts";
import { site } from "../lib/site.ts";

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: () => {
        const url = (path: string) => canonicalUrl(site.SITE_URL, path);
        const body = [
          `# ${site.SITE_NAME}`,
          "",
          "> Ship UI that doesn't look like everyone else's. Compare real open-source UI components live, side by side, and let your coding agent build with the one you'd pick.",
          "",
          `${site.SITE_NAME} indexes open-source UI component libraries (shadcn registries, npm packages, HTML kits) and renders the same component type from many libraries live, side by side, with measured gzip size, the primitive it is built on (Radix UI, Base UI, React Aria, Ark UI), licence and install command. A remote MCP server gives coding agents the same catalog plus a design workflow: brief → real references → committed specs → compare and install real library components → every state → \`check_design\` audits the rendered page for AI-slop tells.`,
          "",
          "## Pages",
          "",
          `- [Compare components](${url("/compare")}): pick a component type (e.g. date picker) and compare live previews across libraries`,
          `- [Components](${url("/components")}): every component type with live previews, grouped by kind`,
          `- [Libraries](${url("/libraries")}): directory of UI component libraries with licence, stars and framework`,
          `- [Sites](${url("/sites")}): real product UI (Grafana, GitLab, Plausible and more) taken apart; each part links to the closest installable components and what the product builds it with, with sources`,
          `- [App screens](${url("/screens")}): curated product UI screens (dashboards, AI chat, command palettes, tables, detail views, settings, auth, pricing, onboarding, empty states, docs) from shipped open-source apps, each with UX interaction mechanics, matched components, and pinned source files`,
          `- [Sections](${url("/sections")}): curated landing-page sections (heroes, bento grids, code showcases, demos, footers) from shipped open-source websites, each with how it is built, measured specs, links to the exact source lines at a pinned commit, and what to strip before reuse`,
          `- [Design workflow](${url("/design")}): the references-first design workflow agents get over MCP (\`get_design_playbook\` → \`find_references\` → real components → \`check_design\`), the tells it checks for, and a with/without benchmark`,
          `- [Tells of AI-generated UI](${url("/design/tells")}): all ${TELLS.length} tells (dot separators, accent stripes, icon tiles, eyebrows…), each with what it looks like, why it reads as generated, the fix, when it's fine, the \`check_design\` check that measures it, and a live example of the AI default and the fix`,
          `- [About](${url("/about")}): what ${site.SITE_NAME} is and who it is for`,
          `- [Methodology](${url("/about/methodology")}): how previews are installed, built, rendered and measured`,
          `- [Blog](${url("/blog")}): engineering and UI guides on open-source component libraries, bundle benchmarks and accessibility; every article is also available as Markdown with \`Accept: text/markdown\` ([RSS](${url("/blog/rss.xml")}))`,
          "",
          "## MCP",
          "",
          `- [Remote MCP server](${site.MCP_URL}): Streamable HTTP endpoint (no sign-in required for read tools; optional free Clerk OAuth 2.1 for higher rate limits & audit uploads). Tools: ${MCP_TOOLS.map((t) => `\`${t.name}\``).join(", ")}`,
          `- [MCP docs](${url("/docs")}): setup for Claude Code, Cursor, Antigravity, Kiro, OpenCode, Codex, VS Code and Claude Desktop, sign-in, troubleshooting, and the [tool reference](${url("/docs/tools")}) generated from the server ([all docs as one Markdown file](${url("/docs.md")}))`,
          `- [Changelog](${url("/changelog")}): what shipped, newest first ([RSS](${url("/changelog/rss.xml")}))`,
          `- Claude Code: \`claude mcp add --transport http kesai ${site.MCP_URL}\``,
          `- Codex CLI: \`codex mcp add kesai --url ${site.MCP_URL}\``,
          `- Cursor, Claude Desktop (\`mcp.json\`): \`{"mcpServers":{"kesai":{"type":"http","url":"${site.MCP_URL}"}}}\``,
          `- Antigravity (\`mcp_config.json\`): \`{"mcpServers":{"kesai":{"serverUrl":"${site.MCP_URL}"}}}\``,
          `- VS Code (\`.vscode/mcp.json\`): \`{"servers":{"kesai":{"type":"http","url":"${site.MCP_URL}"}}}\``,
          `- [Server card](${url("/.well-known/mcp/server-card.json")}): machine-readable tools, transport and auth`,
          `- [Authentication guide](${url("/auth.md")}): OAuth 2.1 discovery and MCP sign-in details`,
          "",
          "## Agent skill",
          "",
          `- [Kesai skill](https://github.com/${site.GITHUB_REPO}/tree/main/skills/kesai): the design workflow and all ${TELLS.length} tells as an Agent Skill. Install with \`npx skills add ${site.GITHUB_REPO}\``,
          "",
          "## Optional",
          "",
          `- [Source code](https://github.com/${site.GITHUB_REPO}): MIT-licensed monorepo (web app, MCP server, preview builder)`,
          `- [Sitemap](${url("/sitemap.xml")})`,
          "",
        ].join("\n");
        return new Response(body, {
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "cache-control": PUBLIC_CACHE_CONTROL,
          },
        });
      },
    },
  },
});

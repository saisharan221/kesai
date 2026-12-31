// The one document an agent reads about Kesai: /llms.txt, and the home page when it asks for
// Markdown. The setup comes first, because "Read kesai.dev/llms.txt and set up Kesai" is what the
// site gives people to paste.
import { CHECK_COUNT, TELLS } from "@cc/core/design-playbook";
import { WHAT_IT_IS } from "../content/purpose.ts";
import { TOOL_SUMMARIES } from "../content/tool-summaries.ts";
import { mcpClients } from "./mcp-clients.ts";

export interface AgentGuideInput {
  siteName: string;
  siteTagline: string;
  siteUrl: string;
  mcpUrl: string;
  githubRepo?: string;
  /** How many product parts can be installed today: the guide only offers them when there are some. */
  parts: number;
}

const inline = (value: unknown) => `\`${JSON.stringify(value)}\``;

export function buildAgentGuide(input: AgentGuideInput): string {
  const { siteName, mcpUrl, parts } = input;
  const base = input.siteUrl.replace(/\/+$/, "");
  const repo = input.githubRepo ?? "saisharan221/kesai";
  const clients = mcpClients(mcpUrl, { siteUrl: base, githubRepo: repo });
  const slop = `${TELLS.length} signs of AI slop`;
  return [
    `# ${siteName}`,
    "",
    `> ${input.siteTagline}`,
    "",
    WHAT_IT_IS,
    "",
    `## Set up ${siteName}`,
    "",
    `Asked to set up ${siteName}? Do this in the project you are working in:`,
    "",
    `1. Install the skill. It teaches the method and needs no account: \`${clients.skill.code}\``,
    `2. Add the MCP server, \`${mcpUrl}\` (Streamable HTTP), to the agent you run in:`,
    `   - Claude Code: \`${clients["claude-code"].code}\``,
    `   - Codex: \`${clients.codex.code}\``,
    `   - Cursor, in \`.cursor/mcp.json\`: ${inline({ mcpServers: { kesai: { url: mcpUrl } } })}`,
    `   - VS Code, in \`.vscode/mcp.json\`: ${inline({ servers: { kesai: { type: "http", url: mcpUrl } } })}`,
    `   - Antigravity, in \`mcp_config.json\`: ${inline({ mcpServers: { kesai: { serverUrl: mcpUrl } } })}`,
    `   - Claude Desktop: Settings, Connectors, Add custom connector, then \`${mcpUrl}\``,
    `   - Kiro, OpenCode and others: [setup guides](${base}/docs)`,
    `3. Nothing to sign in to: the tools work without an account or an API key. A free sign-in raises the limit from 30 to 120 requests a minute ([how](${base}/docs/auth)), and an agent without a browser can [register itself](${base}/auth.md) for it.`,
    "4. Check that it works: call `find_references` with the pattern `dashboard`. Then ask which screen to build first.",
    "",
    "## Build a screen with it",
    "",
    "1. Call `get_design_playbook` before writing any code. It returns the steps for this kind of screen.",
    "2. Call `find_references` and study what comes back: real screens with their measured type, spacing and colours, and notes on why they work.",
    parts > 0
      ? "3. Install the parts those screens are made of (`find_teardown`, then `get_build_kit`) instead of writing them. Pick everything else with `compare_components` and `get_component_source`."
      : "3. Pick components that fit with `compare_components` and `get_component_source` instead of writing them by hand.",
    `4. Call \`check_design\` on the rendered page. It runs ${CHECK_COUNT} checks and looks for ${slop}. Fix what it finds and check again.`,
    "",
    `One full run, with its prompt, code and captures: ${base}/design`,
    "",
    "## Pages",
    "",
    `- [How it works](${base}/design): one prompt, from the product it studied to the finished dashboard`,
    `- [Skill](${base}/skill): everything the Kesai skill tells an agent, to read before adding it`,
    `- [Signs of AI slop](${base}/design/tells): all ${TELLS.length}, each with what it looks like, why it gives a page away, the fix, and when it is fine`,
    ...(parts > 0
      ? [
          `- [Teardowns](${base}/sites): real products taken apart into parts you can try and install ([shadcn registry](${base}/r/registry.json))`,
        ]
      : []),
    `- [Sections](${base}/sections): landing-page sections of real open-source sites, each with its specs and source lines`,
    `- [Compare components](${base}/compare): one component type, such as a [date picker](${base}/compare/date-picker) or a [dialog](${base}/compare/dialog), live from many libraries side by side`,
    `- [Components](${base}/components): every component type with live previews`,
    `- [Libraries](${base}/libraries): open-source component libraries, such as [shadcn/ui](${base}/libraries/shadcn), [MUI](${base}/libraries/mui) or [Mantine](${base}/libraries/mantine), with licence, stars and framework`,
    `- [Docs](${base}/docs): setup for every client, sign-in and troubleshooting ([one Markdown file](${base}/docs.md), [tool reference](${base}/docs/tools), [component search](${base}/docs/component-search) by size, licence and base)`,
    `- [How previews are made](${base}/about/methodology): how each one is installed, built and measured`,
    `- [Changelog](${base}/changelog): what shipped, newest first ([RSS](${base}/changelog/rss.xml))`,
    `- [Blog](${base}/blog): guides to open-source UI, also as Markdown ([RSS](${base}/blog/rss.xml))`,
    `- [About](${base}/about): who makes ${siteName}`,
    "",
    "## MCP tools",
    "",
    ...Object.entries(TOOL_SUMMARIES).map(([name, line]) => `- \`${name}\`: ${line}`),
    "",
    "## Optional",
    "",
    `- [Search](${base}/.well-known/search?q=date%20picker): the catalogue as Markdown, without MCP (\`${base}/.well-known/search?q={query}\`)`,
    `- [Server card](${base}/.well-known/mcp/server-card.json), [skills index](${base}/.well-known/agent-skills/index.json), [capability list](${base}/.well-known/ai-catalog.json)`,
    `- [API catalogue](${base}/.well-known/api-catalog), [OpenAPI](${base}/openapi.json), [sign-in for agents](${base}/auth.md)`,
    `- [Source code](https://github.com/${repo}): MIT`,
    `- [Submit a library](${base}/submit), or correct or remove one`,
    `- [Sitemap](${base}/sitemap.xml)`,
    "",
  ].join("\n");
}

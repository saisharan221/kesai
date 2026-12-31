// Kesai MCP docs: one Markdown page per task. Rendered at /docs/<slug>, and given to agents as the
// Markdown itself: `Accept: text/markdown` on the same address, or everything at /docs.md.
// Fenced code blocks (```lang) get a copy button on the page.
// The tool reference (/docs/tools) is generated from the server; see apps/mcp/src/tool-docs.ts.
import { AGENTS_RULE } from "../lib/agent-prompts.ts";

export type DocGroup = "Start" | "Connect" | "Use";

export interface DocPage {
  slug: string;
  group: DocGroup;
  title: string;
  /** One line for the nav, search results and <meta name="description">. */
  summary: string;
  body: (ctx: DocContext) => string;
}

export interface DocContext {
  mcpUrl: string;
  siteUrl: string;
  /** How many product parts can be installed today: the docs only offer them when there are some. */
  parts: number;
}

const fence = (lang: string, code: string) => `\`\`\`${lang}\n${code}\n\`\`\``;
const json = (value: unknown) => JSON.stringify(value, null, 2);

function client(opts: {
  slug: string;
  title: string;
  summary: string;
  steps: (ctx: DocContext) => string;
}): DocPage {
  return {
    slug: opts.slug,
    group: "Connect",
    title: opts.title,
    summary: opts.summary,
    body: (ctx) =>
      [
        opts.steps(ctx),
        "## Check it works",
        `Ask your agent: _"Use Kesai to show me how real products lay out a dashboard."_ It should call \`find_references\` and return screenshots. If it can't see the tools, see [Troubleshooting](/docs/troubleshooting).`,
      ].join("\n\n"),
  };
}

export const DOC_PAGES: readonly DocPage[] = [
  {
    slug: "quickstart",
    group: "Start",
    title: "Quickstart",
    summary: "Connect Kesai to your coding agent and build your first screen.",
    body: ({ mcpUrl, parts }) =>
      [
        `Kesai gives your coding agent real product UI to build with: screens to study${parts > 0 ? ", parts to install" : ""}, open-source components to compare, and checks on the page it built. It is a remote MCP server at \`${mcpUrl}\` (Streamable HTTP), and it needs no account or API key.`,
        "## Add the server",
        "Pick your client in the sidebar. For Claude Code it is one command:",
        fence("bash", `claude mcp add --transport http kesai ${mcpUrl}`),
        "## Build a screen",
        "Ask for the screen the way you normally would.",
        [
          '- _"Build the bookings page for our app."_ The agent reads the playbook (`get_design_playbook`), studies real screens (`find_references`) and checks the page it built (`check_design`).',
          ...(parts > 0
            ? [
                '- _"Add a command menu like Twenty\'s."_ It finds the part (`find_teardown`) and installs its code (`get_build_kit`).',
              ]
            : []),
          '- _"Find an open-source date range picker under 10 KB."_ It searches the catalogue by [size, licence and more](/docs/component-search) (`search_components`).',
          '- _"Find a dark hero for a developer tool."_ It searches landing-page sections of real open-source sites (`find_sections`).',
        ].join("\n"),
        "## Make it a habit",
        "An agent only uses the tools it is told about. Add this to `AGENTS.md` or `CLAUDE.md`:",
        fence("markdown", AGENTS_RULE),
        "Or install [the skill](/skill), which teaches any agent the same steps:",
        fence("bash", "npx skills add saisharan221/kesai"),
        "## Sign in for higher limits",
        "Without an account you get 30 requests a minute. A free sign-in raises that to 120 and lets the check upload its measurements. See [Sign-in and OAuth](/docs/auth).",
        "Every tool and parameter is in the [tool reference](/docs/tools).",
      ].join("\n\n"),
  },
  client({
    slug: "claude-code",
    title: "Claude Code",
    summary: "One command, and no sign-in.",
    steps: ({ mcpUrl }) =>
      [
        "Run once. `-s user` makes Kesai available in every project; drop it to add it to this project only.",
        fence("bash", `claude mcp add --transport http -s user kesai ${mcpUrl}`),
        "Restart Claude Code, and Kesai's tools are there. You need no account and no API key. Optional: type `/mcp` and pick **kesai** to sign in for higher rate limits (120 req/min) and hosted audit uploads.",
      ].join("\n\n"),
  }),
  client({
    slug: "cursor",
    title: "Cursor",
    summary: "One-click install, or a line in .cursor/mcp.json.",
    steps: ({ mcpUrl }) =>
      [
        "Add it to `.cursor/mcp.json` in your project (or `~/.cursor/mcp.json` for every project):",
        fence("json", json({ mcpServers: { kesai: { url: mcpUrl } } })),
        "Kesai tools work immediately with no sign-in required. Or pick Cursor on the [home page](/#mcp) and press **Add**, which installs it in one click.",
      ].join("\n\n"),
  }),
  client({
    slug: "antigravity",
    title: "Antigravity",
    summary: "One command, or one line in mcp_config.json.",
    steps: ({ mcpUrl }) =>
      [
        "From the Antigravity CLI:",
        fence("bash", `agy mcp add kesai ${mcpUrl}`),
        "Or add it to `~/.gemini/config/mcp_config.json` (every workspace) or `.agents/mcp_config.json` (this workspace). In the Antigravity app, use **Copy Config File Path** under MCP Servers to find the file.",
        fence("json", json({ mcpServers: { kesai: { serverUrl: mcpUrl } } })),
        "Tools work immediately with zero sign-in. Optional: run `/mcp` and choose **Authenticate** (or **Customizations → Installed → MCP Servers → Authenticate** in the app) for higher rate limits and hosted audit uploads.",
        "Older setups that wrap Kesai in the mcp-remote package still work, but the native `serverUrl` entry is simpler.",
      ].join("\n\n"),
  }),
  client({
    slug: "kiro",
    title: "Kiro",
    summary: "One line in .kiro/settings/mcp.json.",
    steps: ({ mcpUrl }) =>
      [
        "Add Kesai to `.kiro/settings/mcp.json` (this workspace) or `~/.kiro/settings/mcp.json` (every workspace). Workspace settings win when both exist.",
        fence("json", json({ mcpServers: { kesai: { url: mcpUrl } } })),
        "Saving the file connects the server with no sign-in required. Optional: in the Kiro CLI, `/mcp auth` signs in for higher rate limits and hosted audit uploads, and `/mcp logout` signs out.",
      ].join("\n\n"),
  }),
  client({
    slug: "opencode",
    title: "OpenCode",
    summary: "One command, or an entry in opencode.json.",
    steps: ({ mcpUrl }) =>
      [
        "Add it from the CLI (`--global` for every project):",
        fence("bash", `opencode mcp add kesai --url ${mcpUrl}`),
        "Or in `opencode.json` (project) or `~/.config/opencode/opencode.json` (global):",
        fence(
          "json",
          json({
            $schema: "https://opencode.ai/config.json",
            mcp: { servers: { kesai: { type: "remote", url: mcpUrl } } },
          }),
        ),
        "All read tools work immediately without logging in. Optional sign-in for higher rate limits and hosted audit uploads:",
        fence("bash", "opencode mcp auth kesai"),
        "Or run `/mcps` inside OpenCode and pick Kesai. Over SSH, paste the failed `127.0.0.1` callback URL into the sign-in prompt.",
      ].join("\n\n"),
  }),
  client({
    slug: "codex",
    title: "Codex",
    summary: "One command, and no sign-in.",
    steps: ({ mcpUrl }) =>
      [
        fence("bash", `codex mcp add kesai --url ${mcpUrl}`),
        "Kesai's tools are there right away. You need no account and no API key. Optional: sign in over OAuth for higher rate limits and hosted audit uploads.",
      ].join("\n\n"),
  }),
  client({
    slug: "vscode",
    title: "VS Code",
    summary: "code --add-mcp, or .vscode/mcp.json.",
    steps: ({ mcpUrl }) =>
      [
        fence(
          "bash",
          `code --add-mcp '${JSON.stringify({ name: "kesai", type: "http", url: mcpUrl })}'`,
        ),
        "Or commit it for the team in `.vscode/mcp.json`:",
        fence("json", json({ servers: { kesai: { type: "http", url: mcpUrl } } })),
        "Kesai tools work immediately with no sign-in required.",
      ].join("\n\n"),
  }),
  client({
    slug: "claude-desktop",
    title: "Claude Desktop and claude.ai",
    summary: "Add a custom connector with the endpoint URL.",
    steps: ({ mcpUrl }) =>
      [
        "Open **Settings → Connectors → Add custom connector**, name it **Kesai** and paste:",
        fence("text", mcpUrl),
        "Click **Connect**. The tools work without signing in, in Claude Desktop and on claude.ai.",
      ].join("\n\n"),
  }),
  {
    slug: "component-search",
    group: "Use",
    title: "Component search",
    summary:
      "Let your agent pick a UI component by gzipped size, licence, headless library or how it installs: searches to copy, and what each limit means.",
    body: () =>
      [
        "Kesai has measured every component it previews, so your agent can choose by facts instead of from memory. Say what you need in your own words, and it turns that into one of these calls.",
        "## Search with limits",
        '_"Find an open-source date range picker under 10 KB."_ The agent calls `search_components` with:',
        fence(
          "json",
          json({
            query: "date range picker",
            type: "date-range-picker",
            licenceClass: "osi",
            maxSizeKb: 10,
          }),
        ),
        '_"We use shadcn and Radix. Which dialogs fit?"_',
        fence(
          "json",
          json({ query: "dialog", type: "dialog", adapter: "registry", primitive: "radix" }),
        ),
        "Each result comes with its library, gzipped size, licence, what it is built on, the npm packages it needs, its install command where there is one, and a picture in light and in dark.",
        "## What the limits mean",
        [
          "- `type` is the kind of component, such as `date-picker`, `dialog` or `toast`. [All types](/components)",
          "- `maxSizeKb` is the most it may weigh, gzipped. Code it shares with the rest of its library isn't counted.",
          "- `licenceClass` set to `osi` keeps to approved open-source licences. MIT and Apache-2.0 are among them, and so is the GPL, so read the one named in the result.",
          "- `primitive` is the headless library it is built on, such as `radix`, `base ui` or `react aria`.",
          "- `adapter` is how it installs: `registry` for components the shadcn command copies into your project, `npm` for packages.",
        ].join("\n"),
        "How each of these is measured is on [the methodology page](/about/methodology).",
        "## Compare a whole type",
        '_"Which toast should we use?"_ With `{ "type": "toast" }`, `compare_components` answers in one table: every library\'s version with its size, base, licence and install command, and which one is the lightest. To see them for yourself, open [the same comparison](/compare/toast), where they all run side by side.',
        "## Get the code",
        "`get_component_source` takes the `id` of a result, such as `beui/date-range-picker`. It returns the install command and the source files, under a header that names the library, author, licence and source. Keep that header when you reuse the code.",
        "Every parameter is in the [tool reference](/docs/tools).",
      ].join("\n\n"),
  },
  {
    slug: "auth",
    group: "Use",
    title: "Sign-in and OAuth",
    summary:
      "Kesai works without an account. How to sign in over OAuth for a higher rate limit, and how an agent without a browser gets a token of its own.",
    body: ({ mcpUrl, siteUrl }) => {
      const origin = new URL(mcpUrl).origin;
      return [
        "Kesai is free and works immediately with **no sign-in required** for all read tools (30 req/min per IP, inline `check_design` audits included). Sign in with a free Kesai account over OAuth 2.1 when you want higher rate limits (120 req/min), hosted `POST /design/audits` uploads, or multi-round server-side `sessionId` persistence.",
        "## Clients with a browser (Optional OAuth 2.1)",
        `Claude Code, Cursor, Antigravity, Kiro, OpenCode, Codex and VS Code connect immediately without signing in. If you choose to sign in (or connect when strict auth is enabled), OAuth 2.1 metadata lives at \`${origin}/.well-known/oauth-protected-resource\` with Dynamic Client Registration and PKCE.`,
        "## Headless agents",
        `Agents without a browser can register and get a token (\`ksm_…\`, scope \`mcp:read\`, 24 hours) directly:`,
        fence(
          "http",
          `POST ${siteUrl}/api/agent/auth\nContent-Type: application/json\n\n{ "type": "anonymous", "agent_name": "my-agent" }`,
        ),
        `Refresh with the returned \`identity_assertion\` at \`${siteUrl}/oauth/token\`, and revoke at \`${siteUrl}/oauth/revoke\`. The full flow, including binding a registration to your account, is in [auth.md](/auth.md).`,
        "## Audit uploads",
        `\`get_design_playbook\` returns a short-lived upload token (\`kdu_…\`) that only works for \`POST ${origin}/design/audits\`. It lets the audit runner upload page measurements without your main credentials. When it expires, call \`get_design_playbook\` again for a fresh one.`,
        "Never paste tokens into prompts, commits or screenshots.",
      ].join("\n\n");
    },
  },
  {
    slug: "tools",
    group: "Use",
    title: "Tool reference",
    summary:
      "Every tool on the Kesai MCP server, with its parameters, types, defaults and allowed values, taken from the server's own list.",
    body: () =>
      "Generated from the live server's `tools/list`, so names, types, defaults and allowed values match exactly what your agent sees. Read-only tools never change anything.",
  },
  {
    slug: "troubleshooting",
    group: "Use",
    title: "Troubleshooting",
    summary:
      "Fixes for what goes wrong with the Kesai MCP server: missing tools, repeated sign-ins, expired upload tokens, rejected arguments and rate limits.",
    body: ({ mcpUrl }) =>
      [
        "## The tools don't show up",
        `Check the URL is exactly \`${mcpUrl}\` (with \`/mcp\`), then restart or reload the client so it lists tools again. In Claude Code, \`/mcp\` shows whether Kesai is connected.`,
        "## Sign-in keeps coming back, or `401 invalid_token`",
        "The stored token expired or was revoked. Sign in again from the client (`/mcp` in Claude Code and Antigravity, `opencode mcp auth kesai`, `/mcp auth` in Kiro). Headless agents should refresh with their `identity_assertion`.",
        "## `upload_token invalid_or_expired`",
        "The `kdu_…` audit upload token is short-lived. Don't retry with the same token: call `get_design_playbook` again and use the new `uploadToken`.",
        "## `MCP error -32602: Input validation error`",
        "The arguments didn't match the tool's schema. The message names the field. The usual causes:",
        [
          '- `check_design` `exceptions` take strings like `"card-row: KPI row is the job of this screen"`, not objects.',
          "- `specs.character.accent` must be a six-digit hex colour (`#1f6feb`, not `#16e`).",
          "- `specs.protectedBrand.palette` and `radius` are arrays.",
        ].join("\n"),
        "Each tool's exact parameters are in the [tool reference](/docs/tools).",
        "## `429 Too Many Requests`",
        "Kesai allows 30 requests a minute per IP, or 120 when you are signed in. Wait for `Retry-After` (60 seconds) and avoid tight retry loops. See [Sign-in and OAuth](/docs/auth).",
        '## "No component type" or "No site"',
        "Call `search_components`, or `get_site` with no slug, to list what exists. The error lists the closest matches.",
        "## Still stuck",
        "Ask your agent to call `send_feedback` with what it tried. It goes straight to the Kesai team.",
      ].join("\n\n"),
  },
];

export const DOC_GROUPS: readonly DocGroup[] = ["Start", "Connect", "Use"];

/** A page's title and description where it stands alone: in search results and shared links. */
export function docMeta(page: DocPage): { title: string; description: string } {
  return page.group === "Connect"
    ? {
        title: `Set up Kesai in ${page.title}`,
        description: `Connect ${page.title} to Kesai, so it builds with real product UI instead of from memory. ${page.summary}`,
      }
    : { title: `${page.title}, Kesai MCP docs`, description: page.summary };
}

export function docPage(slug: string): DocPage | undefined {
  return DOC_PAGES.find((page) => page.slug === slug);
}

export type DocSegment =
  | { kind: "md"; text: string }
  | { kind: "code"; lang: string; code: string };

/** Split Markdown at fenced code blocks so code renders as a component with a copy button. */
export function splitFences(markdown: string): DocSegment[] {
  const out: DocSegment[] = [];
  const re = /```(\w*)\n([\s\S]*?)\n```/g;
  let last = 0;
  for (const m of markdown.matchAll(re)) {
    const before = markdown.slice(last, m.index).trim();
    if (before) out.push({ kind: "md", text: before });
    out.push({ kind: "code", lang: m[1] || "text", code: m[2] ?? "" });
    last = (m.index ?? 0) + m[0].length;
  }
  const rest = markdown.slice(last).trim();
  if (rest) out.push({ kind: "md", text: rest });
  return out;
}

/** `## Heading` lines → on-page outline entries with stable ids. Those in a code block are its text. */
export function outline(markdown: string): { id: string; title: string }[] {
  return splitFences(markdown)
    .flatMap((part) => (part.kind === "md" ? [...part.text.matchAll(/^## (.+)$/gm)] : []))
    .map((m) => ({
      id: slugify(m[1] ?? ""),
      title: (m[1] ?? "").replace(/`/g, ""),
    }));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`"'_]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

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
        `Kesai gives your coding agent real product UI to build with: screens to study${parts > 0 ? ", parts to install" : ""}, open-source components to compare, and checks on the page it built. It is a remote MCP server at \`${mcpUrl}\` (Streamable HTTP). Sign-in is a free Kesai account over OAuth, so no snippet ever carries a key.`,
        "## Add the server",
        "Pick your client in the sidebar. For Claude Code it is one command:",
        fence("bash", `claude mcp add --transport http kesai ${mcpUrl}`),
        "## Sign in",
        "The first call opens Kesai sign-in in your browser. Approve it and the client stores the token. See [Sign-in and OAuth](/docs/auth).",
        "## Build a screen",
        "Ask for the screen the way you normally would.",
        [
          '- _"Build the bookings page for our app."_ The agent reads the playbook (`get_design_playbook`), studies real screens (`find_references`) and checks the page it built (`check_design`).',
          ...(parts > 0
            ? [
                '- _"Add a command menu like Twenty\'s."_ It finds the part (`find_teardown`) and installs its code (`get_build_kit`).',
              ]
            : []),
          '- _"Find an accessible date range picker under 10 KB."_ It searches the catalogue (`search_components`) and compares what it finds (`compare_components`).',
        ].join("\n"),
        "## Make it a habit",
        "An agent only uses the tools it is told about. Add this to `AGENTS.md` or `CLAUDE.md`:",
        fence("markdown", AGENTS_RULE),
        "Or install [the skill](/skill), which teaches any agent the same steps:",
        fence("bash", "npx skills add saisharan221/kesai"),
        "Every tool and parameter is in the [tool reference](/docs/tools).",
      ].join("\n\n"),
  },
  client({
    slug: "claude-code",
    title: "Claude Code",
    summary: "One command, then /mcp to sign in.",
    steps: ({ mcpUrl }) =>
      [
        "Run once. `-s user` makes Kesai available in every project; drop it to add it to this project only.",
        fence("bash", `claude mcp add --transport http -s user kesai ${mcpUrl}`),
        "Start Claude Code, type `/mcp` and pick **kesai** to log in. Your browser opens Kesai sign-in.",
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
        "Cursor opens Kesai sign-in for you the first time it connects. The [home page](/#mcp) also has an **Add to Cursor** button that installs it in one click.",
      ].join("\n\n"),
  }),
  client({
    slug: "antigravity",
    title: "Antigravity",
    summary: "serverUrl in mcp_config.json, then Authenticate.",
    steps: ({ mcpUrl }) =>
      [
        "From the Antigravity CLI:",
        fence("bash", `agy mcp add kesai ${mcpUrl}`),
        "Or add it to `~/.gemini/config/mcp_config.json` (every workspace) or `.agents/mcp_config.json` (this workspace). In the Antigravity app, use **Copy Config File Path** under MCP Servers to find the file.",
        fence("json", json({ mcpServers: { kesai: { serverUrl: mcpUrl } } })),
        "Sign in: in the CLI run `/mcp`, select **kesai** (marked `[Auth Needed]`) and choose **Authenticate**. In the app: **Customizations → Installed → MCP Servers → Authenticate**.",
        "Older setups that wrap Kesai in the mcp-remote package still work, but the native `serverUrl` entry is simpler and handles sign-in itself.",
      ].join("\n\n"),
  }),
  client({
    slug: "kiro",
    title: "Kiro",
    summary: "url in .kiro/settings/mcp.json; Kiro opens sign-in.",
    steps: ({ mcpUrl }) =>
      [
        "Add Kesai to `.kiro/settings/mcp.json` (this workspace) or `~/.kiro/settings/mcp.json` (every workspace). Workspace settings win when both exist.",
        fence("json", json({ mcpServers: { kesai: { url: mcpUrl } } })),
        "Saving the file connects the server. Kiro opens Kesai sign-in in your browser; in the Kiro CLI, `/mcp auth` signs in again and `/mcp logout` signs out.",
      ].join("\n\n"),
  }),
  client({
    slug: "opencode",
    title: "OpenCode",
    summary: "opencode mcp add, then opencode mcp auth kesai.",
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
        "Sign in:",
        fence("bash", "opencode mcp auth kesai"),
        "Or run `/mcps` inside OpenCode and pick Kesai. Over SSH, paste the failed `127.0.0.1` callback URL into the sign-in prompt.",
      ].join("\n\n"),
  }),
  client({
    slug: "codex",
    title: "Codex",
    summary: "codex mcp add; Codex opens the browser for you.",
    steps: ({ mcpUrl }) =>
      [
        fence("bash", `codex mcp add kesai --url ${mcpUrl}`),
        "Codex opens Kesai sign-in in your browser and stores the token.",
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
        "VS Code asks you to sign in the first time it starts the server.",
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
        "Click **Connect** and sign in. The connector works in Claude Desktop and on claude.ai.",
      ].join("\n\n"),
  }),
  {
    slug: "auth",
    group: "Use",
    title: "Sign-in and OAuth",
    summary: "How clients sign in, and how headless agents get a token.",
    body: ({ mcpUrl, siteUrl }) => {
      const origin = new URL(mcpUrl).origin;
      return [
        "Kesai is free. The MCP server needs a Kesai account so usage stays tied to a person or a registered agent.",
        "## Clients with a browser (OAuth 2.1)",
        `Claude Code, Cursor, Antigravity, Kiro, OpenCode, Codex and VS Code all do this for you. The first unauthenticated request gets a \`401\` pointing at \`${origin}/.well-known/oauth-protected-resource\`; the client registers itself (Dynamic Client Registration), opens Kesai sign-in with PKCE and sends the token as \`Authorization: Bearer …\` from then on.`,
        "That first `401` is expected: it is how sign-in starts, not an error.",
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
    summary: "Every tool and parameter, generated from the server.",
    body: () =>
      "Generated from the live server's `tools/list`, so names, types, defaults and allowed values match exactly what your agent sees. Read-only tools never change anything.",
  },
  {
    slug: "troubleshooting",
    group: "Use",
    title: "Troubleshooting",
    summary: "Fixes for the errors agents actually hit.",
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
        "Kesai allows 120 requests a minute per IP. Wait for `Retry-After` (60 seconds) and avoid tight retry loops.",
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

/** `## Heading` lines → on-page outline entries with stable ids. */
export function outline(markdown: string): { id: string; title: string }[] {
  return [...markdown.matchAll(/^## (.+)$/gm)].map((m) => ({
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

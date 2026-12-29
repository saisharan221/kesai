// How each AI client connects to the hosted Kesai MCP server. One source of truth for the setup bar
// and the #mcp section, so a command shown in one place can never drift from the other. Every client
// reaches the same Streamable HTTP endpoint; OAuth 2.1 (Clerk, with Dynamic Client Registration)
// opens in the browser on first use, so no snippet ever carries an API key.

import { AGENTS_RULE, agentOnboardingPrompt } from "./agent-prompts.ts";

export type McpClientId =
  | "prompt"
  | "url"
  | "cursor"
  | "claude-code"
  | "claude-desktop"
  | "codex"
  | "vscode"
  | "antigravity"
  | "skill"
  | "agents";

export interface McpClient {
  id: McpClientId;
  name: string;
  /** What gets copied. */
  code: string;
  /** Shell snippets get a `$` prompt; prompts wrap cleanly; the rest render as code/URLs. */
  lang: "prompt" | "shell" | "json" | "markdown" | "url";
  /** A one-click install link (custom URL scheme), when the client has one. */
  install?: { href: string; label: string };
  /** Toast shown after copying. */
  toast: string;
}

/** Base64 of a short ASCII JSON string, in browsers, workers and Bun alike. */
function base64(text: string): string {
  try {
    return btoa(text);
  } catch {
    return "";
  }
}

/** Cursor's one-click install link: `config` is the base64 server entry. */
export function cursorInstallUrl(mcpUrl: string, name = "kesai"): string {
  const config = base64(JSON.stringify({ url: mcpUrl }));
  return `cursor://anysphere.cursor-deeplink/mcp/install?name=${encodeURIComponent(name)}&config=${encodeURIComponent(config)}`;
}

/** VS Code's one-click install link: the URL-encoded server entry, name included. */
export function vscodeInstallUrl(mcpUrl: string, name = "kesai"): string {
  return `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name, type: "http", url: mcpUrl }))}`;
}

const json = (value: unknown): string => JSON.stringify(value, null, 2);

/** Every supported client, keyed by id, for one endpoint. */
export function mcpClients(
  mcpUrl: string,
  options?: { siteUrl?: string; githubRepo?: string },
): Record<McpClientId, McpClient> {
  const siteUrl = options?.siteUrl ?? "https://kesai.dev";
  const githubRepo = options?.githubRepo ?? "saisharan221/kesai";
  return {
    prompt: {
      id: "prompt",
      name: "Prompt",
      code: agentOnboardingPrompt({ siteUrl, mcpUrl, githubRepo }),
      lang: "prompt",
      toast: "Agent setup prompt copied",
    },
    url: {
      id: "url",
      name: "Endpoint URL",
      code: mcpUrl,
      lang: "url",
      toast: "MCP endpoint copied",
    },
    cursor: {
      id: "cursor",
      name: "Cursor",
      code: json({ mcpServers: { kesai: { url: mcpUrl } } }),
      lang: "json",
      install: { href: cursorInstallUrl(mcpUrl), label: "Add to Cursor" },
      toast: "Cursor config copied",
    },
    "claude-code": {
      id: "claude-code",
      name: "Claude Code",
      code: `claude mcp add --transport http kesai ${mcpUrl}`,
      lang: "shell",
      toast: "Claude Code command copied",
    },
    "claude-desktop": {
      id: "claude-desktop",
      name: "Claude Desktop",
      code: mcpUrl,
      lang: "url",
      toast: "Connector URL copied",
    },
    codex: {
      id: "codex",
      name: "Codex",
      code: `codex mcp add kesai --url ${mcpUrl}`,
      lang: "shell",
      toast: "Codex command copied",
    },
    vscode: {
      id: "vscode",
      name: "VS Code",
      code: `code --add-mcp '${JSON.stringify({ name: "kesai", type: "http", url: mcpUrl })}'`,
      lang: "shell",
      install: { href: vscodeInstallUrl(mcpUrl), label: "Install in VS Code" },
      toast: "VS Code command copied",
    },
    antigravity: {
      id: "antigravity",
      name: "Antigravity",
      code: json({ mcpServers: { kesai: { serverUrl: mcpUrl } } }),
      lang: "json",
      toast: "Antigravity config copied",
    },
    skill: {
      id: "skill",
      name: "Skill",
      code: `npx skills add ${githubRepo}`,
      lang: "shell",
      toast: "Skill command copied",
    },
    agents: {
      id: "agents",
      name: "AGENTS.md",
      code: AGENTS_RULE,
      lang: "markdown",
      toast: "AGENTS.md rule copied",
    },
  };
}

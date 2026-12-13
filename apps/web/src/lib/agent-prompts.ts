// Shared, self-onboarding prompts users can copy and paste straight into any coding agent
// (Claude Code, Cursor, Codex, Windsurf, Cline, etc.). Every catalog prompt includes a 1-line
// fallback pointing at llms.txt + the remote MCP endpoint so fresh agents self-configure first.

import type { CompareEntry } from "@cc/core";

export interface PromptSiteConfig {
  siteUrl: string;
  mcpUrl: string;
  githubRepo?: string;
}

const DEFAULT_REPO = "saisharan221/kesai";

function baseSiteUrl(siteUrl: string): string {
  return siteUrl.replace(/\/+$/, "");
}

function connectFallback(cfg: PromptSiteConfig): string {
  return `If Kesai MCP isn't connected yet, read ${baseSiteUrl(cfg.siteUrl)}/llms.txt and connect ${cfg.mcpUrl} first.`;
}

/** Appends the 1-line self-onboarding fallback to an existing agent prompt (e.g. site inspector). */
export function withOnboardingFallback(prompt: string, cfg: PromptSiteConfig): string {
  return `${prompt.trimEnd()}\n\n${connectFallback(cfg)}`;
}

/** Hero & #mcp onboarding prompt: connects the remote MCP server, installs the skill, and verifies. */
export function agentOnboardingPrompt(cfg: PromptSiteConfig): string {
  const llmsUrl = `${baseSiteUrl(cfg.siteUrl)}/llms.txt`;
  const repo = cfg.githubRepo?.trim() || DEFAULT_REPO;
  return [
    `Read ${llmsUrl} and set up Kesai for this project:`,
    `1. Connect the remote Kesai MCP server (${cfg.mcpUrl}, Streamable HTTP, free OAuth sign-in) for my current coding agent.`,
    `2. Install the Kesai design skill (npx skills add ${repo}).`,
    "3. Verify the connection by calling list_libraries and tell me when it's ready.",
  ].join("\n");
}

/** Component-level prompt for `/c/$lib/$item` and component cards. */
export function componentAgentPrompt(
  entry: Pick<CompareEntry, "lib" | "item" | "library" | "title">,
  cfg: PromptSiteConfig,
): string {
  return `Use Kesai MCP get_component_source("${entry.lib}/${entry.item}") to inspect and install ${entry.library}'s ${entry.title} with its attribution header. ${connectFallback(cfg)}`;
}

/** Compare-page prompt for `/compare/$type`. */
export function compareAgentPrompt(type: string, label: string, cfg: PromptSiteConfig): string {
  return `Use Kesai MCP compare_components(type="${type}") to compare actual ${label.toLowerCase()} alternatives for this project's stack and visual direction. Establish that direction with me first (ask if unclear), then inspect the existing primitives and dependencies and reuse them when they fit. Compare the options against the project's typography, spacing, motion, and interaction needs, including measured gzip size, dependencies, and licence. Explain the trade-offs and your choice before installing anything; do not force a library winner or add novelty for novelty's sake. Use get_component_source to install the selected option while preserving its source, author, and licence credits. Verify that long content wraps on mobile, keyboard operation and visible focus work as expected, and reduced-motion behavior fits the project. ${connectFallback(cfg)}`;
}

/** Library-page prompt for `/libraries/$slug`. */
export function libraryAgentPrompt(slug: string, name: string, cfg: PromptSiteConfig): string {
  return `Use Kesai MCP get_library("${slug}") to inspect ${name}'s measured components, primitives, and licence, then install the right component for this project with get_component_source. ${connectFallback(cfg)}`;
}

/** Shortlist prompt for `/shortlist`. */
export function shortlistAgentPrompt(
  entries: readonly Pick<CompareEntry, "lib" | "item">[],
  cfg: PromptSiteConfig,
): string {
  const ids = entries.map((e) => `${e.lib}/${e.item}`).join(", ");
  return `Use Kesai MCP get_component_source to inspect and install these shortlisted components with their attribution headers: ${ids}. ${connectFallback(cfg)}`;
}

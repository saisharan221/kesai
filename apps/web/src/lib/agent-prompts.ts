// Shared, self-onboarding prompts users can copy and paste straight into any coding agent
// (Claude Code, Cursor, Codex, Antigravity, Cline, etc.). Every catalog prompt includes a 1-line
// fallback pointing at llms.txt + the remote MCP endpoint so fresh agents self-configure first.

import { type CompareEntry, midSentence, withArticle } from "@cc/core";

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

/** A rule for AGENTS.md or CLAUDE.md, so an agent uses Kesai without being asked. */
export const AGENTS_RULE = [
  "## UI (Kesai MCP)",
  "Before building or changing a screen, call `get_design_playbook`, study what",
  "`find_references` returns, and install the parts that fit instead of writing",
  "them. Finish with `check_design` on the rendered page. Before adding a UI",
  "library or a common component, use `compare_components` (measured gzip size,",
  "headless primitives, licence), then `get_component_source`.",
].join("\n");

/** Hero & #mcp onboarding prompt: connects the remote MCP server, installs the skill, and verifies. */
export function agentOnboardingPrompt(cfg: PromptSiteConfig): string {
  const llmsUrl = `${baseSiteUrl(cfg.siteUrl)}/llms.txt`;
  const repo = cfg.githubRepo?.trim() || DEFAULT_REPO;
  return [
    `Read ${llmsUrl} and set up Kesai for this project:`,
    `1. Connect the remote Kesai MCP server (${cfg.mcpUrl}, Streamable HTTP, no account or API key needed) for my current coding agent.`,
    `2. Install the Kesai design skill (npx skills add ${repo}).`,
    '3. Check it works by calling find_references with the pattern "dashboard", then ask me which screen to build first.',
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
  return [
    `Help me choose ${withArticle(midSentence(label))} that fits this project.`,
    "First inspect the existing UI and establish the product's visual direction, typography, spacing, motion, and interaction requirements. Ask me about any missing design intent rather than inventing it.",
    `Use Kesai MCP compare_components(type="${type}") to compare actual alternatives against that brief and the project's stack, existing dependencies, measured gzip size, primitive, and licence. Reuse existing project primitives when they fit; do not add a library or decorative motion just for novelty.`,
    "Explain the choice and trade-offs before installation. If a new component is needed, inspect and install it with get_component_source, preserving its source, author, licence, and attribution header.",
    "After integration, verify consistency with the surrounding interface, mobile long-content wrapping, keyboard operation, visible focus, and reduced motion. Report what was tested and any checks you could not run; do not claim untested behavior is verified.",
    connectFallback(cfg),
  ].join("\n\n");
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

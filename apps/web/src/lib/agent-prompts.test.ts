import { describe, expect, it } from "bun:test";
import {
  agentOnboardingPrompt,
  compareAgentPrompt,
  componentAgentPrompt,
  libraryAgentPrompt,
  shortlistAgentPrompt,
  withOnboardingFallback,
} from "./agent-prompts.ts";

const CFG = {
  siteUrl: "https://kesai.dev/",
  mcpUrl: "https://mcp.kesai.dev/mcp",
  githubRepo: "saisharan221/kesai",
};

describe("agent-prompts", () => {
  it("builds a complete self-onboarding prompt with llms.txt, MCP URL, skill install, and verify step", () => {
    const prompt = agentOnboardingPrompt(CFG);
    expect(prompt).toContain("https://kesai.dev/llms.txt");
    expect(prompt).not.toContain("kesai.dev//llms.txt");
    expect(prompt).toContain(CFG.mcpUrl);
    expect(prompt).toContain("npx skills add saisharan221/kesai");
    expect(prompt).toContain("list_libraries");
    expect(prompt.toLowerCase()).not.toMatch(/bearer|authorization/);
  });

  it("includes exact MCP tool calls and a self-onboarding fallback on every catalog prompt", () => {
    const component = componentAgentPrompt(
      { lib: "shadcn", item: "dialog", library: "shadcn/ui", title: "Dialog" },
      CFG,
    );
    expect(component).toContain('get_component_source("shadcn/dialog")');
    expect(component).toContain("https://kesai.dev/llms.txt");
    expect(component).toContain(CFG.mcpUrl);

    const compare = compareAgentPrompt("dialog", "Dialog", CFG);
    expect(compare).toContain('compare_components(type="dialog")');
    expect(compare).toContain("get_component_source");
    expect(compare).toContain("https://kesai.dev/llms.txt");
    expect(compare).toContain(CFG.mcpUrl);

    const library = libraryAgentPrompt("shadcn", "shadcn/ui", CFG);
    expect(library).toContain('get_library("shadcn")');
    expect(library).toContain("get_component_source");
    expect(library).toContain("https://kesai.dev/llms.txt");
    expect(library).toContain(CFG.mcpUrl);

    const shortlist = shortlistAgentPrompt(
      [
        { lib: "shadcn", item: "dialog" },
        { lib: "coss", item: "sheet" },
      ],
      CFG,
    );
    expect(shortlist).toContain("get_component_source");
    expect(shortlist).toContain("shadcn/dialog, coss/sheet");
    expect(shortlist).toContain("https://kesai.dev/llms.txt");
    expect(shortlist).toContain(CFG.mcpUrl);

    const wrapped = withOnboardingFallback("Build this navbar like Linear.\n", CFG);
    expect(wrapped).toContain("Build this navbar like Linear.");
    expect(wrapped).toContain("https://kesai.dev/llms.txt");
    expect(wrapped).toContain(CFG.mcpUrl);
  });

  it("compares project fit and interaction requirements before installing a choice", () => {
    const prompt = compareAgentPrompt("accordion", "Accordion", CFG);

    expect(prompt).toContain('compare_components(type="accordion")');
    expect(prompt).toContain("Establish that direction with me first (ask if unclear)");
    expect(prompt).toContain("existing primitives and dependencies and reuse them when they fit");
    expect(prompt).toContain("typography, spacing, motion, and interaction needs");
    expect(prompt).toContain("measured gzip size, dependencies, and licence");
    expect(prompt).toContain("Explain the trade-offs and your choice before installing anything");
    expect(prompt).toContain("do not force a library winner or add novelty for novelty's sake");
    expect(prompt).toContain("source, author, and licence credits");
    expect(prompt).toContain("long content wraps on mobile");
    expect(prompt).toContain("keyboard operation and visible focus");
    expect(prompt).toContain("reduced-motion behavior");
    expect(prompt).toContain("https://kesai.dev/llms.txt");
  });
});

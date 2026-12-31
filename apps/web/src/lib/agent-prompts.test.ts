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
    expect(prompt).toContain("find_references");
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

  it("establishes design intent before comparing and explains the choice before installation", () => {
    const prompt = compareAgentPrompt("accordion", "Accordion", CFG);
    expect(prompt).toContain("choose an accordion that fits");
    expect(compareAgentPrompt("otp-input", "OTP input", CFG)).toContain("choose an OTP input that");
    expect(prompt).toContain("inspect the existing UI");
    expect(prompt).toContain("visual direction, typography, spacing, motion, and interaction");
    expect(prompt).toContain("Ask me about any missing design intent rather than inventing it");
    expect(prompt.indexOf("visual direction")).toBeLessThan(
      prompt.indexOf('compare_components(type="accordion")'),
    );
    expect(prompt).toContain("existing dependencies, measured gzip size, primitive, and licence");
    expect(prompt).toContain("Reuse existing project primitives when they fit");
    expect(prompt).toContain("do not add a library or decorative motion just for novelty");
    expect(prompt.indexOf("Explain the choice and trade-offs")).toBeLessThan(
      prompt.indexOf("get_component_source"),
    );
    expect(prompt).toContain("If a new component is needed");
    expect(prompt).toContain("source, author, licence, and attribution header");
  });

  it("requires post-integration checks and honest reporting without choosing a library", () => {
    const prompt = compareAgentPrompt("tabs", "Tabs", CFG);
    expect(prompt).toContain('compare_components(type="tabs")');
    expect(prompt).toContain("consistency with the surrounding interface");
    expect(prompt).toContain("mobile long-content wrapping");
    expect(prompt).toContain("keyboard operation, visible focus, and reduced motion");
    expect(prompt).toContain("Report what was tested and any checks you could not run");
    expect(prompt).toContain("do not claim untested behavior is verified");
    expect(prompt.toLowerCase()).not.toMatch(/shadcn|smoothui|motion-primitives/);
    expect(prompt.endsWith(`connect ${CFG.mcpUrl} first.`)).toBe(true);
  });
});

import { describe, expect, it } from "bun:test";
import { DESCRIPTION, PROMISE } from "../content/purpose.ts";
import { type AgentGuideInput, buildAgentGuide } from "./agent-guide.ts";

const INPUT: AgentGuideInput = {
  siteName: "Kesai",
  siteTagline: `${PROMISE}.`,
  siteUrl: "https://kesai.dev",
  mcpUrl: "https://mcp.kesai.dev/mcp",
  parts: 0,
};

describe("the guide agents read", () => {
  it("starts with the setup, because that is what people ask for", () => {
    const guide = buildAgentGuide(INPUT);
    const headings = [...guide.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    expect(headings[0]).toBe("Set up Kesai");
    expect(guide).toContain("`npx skills add saisharan221/kesai`");
    expect(guide).toContain("`claude mcp add --transport http kesai https://mcp.kesai.dev/mcp`");
    expect(guide).toContain("`codex mcp add kesai --url https://mcp.kesai.dev/mcp`");
  });

  it("offers product parts only once some are open", () => {
    expect(buildAgentGuide(INPUT)).not.toContain("/r/registry.json");
    expect(buildAgentGuide(INPUT)).not.toContain("- [Teardowns]");
    const open = buildAgentGuide({ ...INPUT, parts: 12 });
    expect(open).toContain("https://kesai.dev/r/registry.json");
    expect(open).toContain("Install the parts those screens are made of");
  });

  it("uses the address it is served from", () => {
    const guide = buildAgentGuide({ ...INPUT, siteUrl: "https://preview.test/" });
    expect(guide).toContain("(https://preview.test/design)");
    expect(guide).not.toContain("https://kesai.dev");
  });

  it("fits a search result", () => {
    expect(DESCRIPTION.length).toBeLessThanOrEqual(160);
  });
});

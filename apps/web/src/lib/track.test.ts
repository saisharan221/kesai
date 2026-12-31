import { describe, expect, test } from "bun:test";
import { DOC_PAGES } from "../content/docs.ts";
import { snippetEvent, track } from "./track.ts";

describe("snippetEvent", () => {
  test("knows the commands that get you Kesai from the ones that don't", () => {
    expect(snippetEvent("npx skills add saisharan221/kesai")).toBe("copy_skill");
    expect(snippetEvent("claude mcp add --transport http kesai https://mcp.kesai.dev/mcp")).toBe(
      "copy_mcp",
    );
    expect(snippetEvent("https://mcp.kesai.dev/mcp")).toBe("copy_mcp");
    expect(snippetEvent("npx shadcn@latest add @calcom/booker")).toBeNull();
    expect(snippetEvent("curl -i https://mcp.kesai.dev/mcp")).toBeNull();
  });

  test("counts a setup snippet on every page that connects a client", () => {
    const ctx = { mcpUrl: "https://mcp.kesai.dev/mcp", siteUrl: "https://kesai.dev", parts: 3 };
    const untracked = DOC_PAGES.filter((p) => p.group === "Connect")
      .filter((p) => /```/.test(p.body(ctx)))
      .filter(
        (p) =>
          ![...p.body(ctx).matchAll(/```\w*\n([\s\S]*?)```/g)].some(
            ([, code]) => snippetEvent(code ?? "") === "copy_mcp",
          ),
      )
      .map((p) => p.slug);
    expect(untracked).toEqual([]);
  });
});

describe("track", () => {
  test("clears what an earlier event left: GTM keeps a value until it is pushed again", () => {
    const layer: Record<string, unknown>[] = [];
    const page = globalThis as { window?: unknown };
    page.window = { dataLayer: layer };
    try {
      track("copy_part", { part: "umami/date-range", placement: "teardown" });
      track("copy_mcp", { client: "cursor" });
    } finally {
      delete page.window;
    }
    const kept = Object.assign({}, ...layer);
    expect(kept).toEqual({ event: "copy_mcp", client: "cursor" });
    expect(kept.part).toBeUndefined();
  });
});

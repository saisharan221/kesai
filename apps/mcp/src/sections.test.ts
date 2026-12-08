import { describe, expect, test } from "bun:test";
import { createApp } from "./app.ts";
import { fakeFetch, fixtureCatalog, TEST_ENV } from "./testing.ts";

const ACCEPT = "application/json, text/event-stream";

function setup() {
  const app = createApp({ catalog: () => fixtureCatalog(), fetch: fakeFetch().fetch });
  let id = 1;
  const rpc = async (method: string, params: Record<string, unknown>) => {
    const res = await app.request(
      "/mcp",
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({ jsonrpc: "2.0", id: id++, method, params }),
      },
      TEST_ENV,
    );
    expect(res.status).toBe(200);
    // biome-ignore lint/suspicious/noExplicitAny: JSON-RPC result.
    return ((await res.json()) as any).result;
  };
  const call = (name: string, args: Record<string, unknown>) =>
    rpc("tools/call", { name, arguments: args });
  return { rpc, call };
}

describe("start_build", () => {
  test("without a target it returns the question to ask the user", async () => {
    const { call } = setup();
    const res = await call("start_build", { brief: "make me something nice" });
    expect(res.structuredContent).toMatchObject({ needsAnswer: true });
    expect(res.structuredContent.options).toEqual(["component", "landing-page", "app-screen"]);
    expect(res.content[0].text).toContain("Ask the user");
  });

  test("routes a component to the comparison tools", async () => {
    const { call } = setup();
    const res = await call("start_build", { target: "component", brief: "date picker" });
    expect(res.structuredContent.nextTools[0]).toBe("compare_components");
    expect(res.content[0].text).toContain("get_component_source");
    expect(res.content[0].text).not.toContain("find_sections");
  });

  test("routes a landing page through sections, with kind counts", async () => {
    const { call } = setup();
    const res = await call("start_build", { target: "landing-page" });
    expect(res.structuredContent.nextTools).toContain("find_sections");
    expect(res.content[0].text).toContain('pattern: "landing"');
    const hero = res.structuredContent.sectionKinds.find(
      (k: { kind: string }) => k.kind === "hero",
    );
    expect(hero.count).toBeGreaterThan(5);
  });

  test("routes an app screen to the playbook and references", async () => {
    const { call } = setup();
    const res = await call("start_build", { target: "app-screen" });
    expect(res.structuredContent.nextTools).toEqual(
      expect.arrayContaining(["get_design_playbook", "find_references"]),
    );
  });

  test("server instructions tell agents to ask first", async () => {
    const { rpc } = setup();
    const init = await rpc("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "t", version: "1" },
    });
    expect(init.instructions).toStartWith("For any UI request, call start_build first.");
  });
});

describe("find_sections / get_section", () => {
  test("finds heroes from different sites with absolute image and page URLs", async () => {
    const { call } = setup();
    const res = await call("find_sections", { kind: "hero", limit: 4 });
    const s = res.structuredContent.sections;
    expect(s).toHaveLength(4);
    expect(new Set(s.map((x: { site: string }) => x.site)).size).toBe(4);
    expect(s[0].imageUrl).toMatch(/^https:\/\/[^/]+\/sections\/[a-z0-9-]+\.webp$/);
    expect(s[0].kesaiUrl).toContain("/sections/");
  });

  test("accepts aliases and rejects unknown kinds", async () => {
    const { call } = setup();
    const ok = await call("find_sections", { kind: "carousel" });
    expect(
      ok.structuredContent.sections.every((x: { kind: string }) => x.kind === "showcase"),
    ).toBe(true);
    const bad = await call("find_sections", { kind: "spaceship" });
    expect(bad.isError).toBe(true);
  });

  test("with no kind or query it lists the curated kinds", async () => {
    const { call } = setup();
    const res = await call("find_sections", {});
    expect(res.structuredContent.kinds.length).toBeGreaterThan(5);
  });

  test("get_section returns specs, pinned source lines and cleaned code", async () => {
    const { call } = setup();
    const res = await call("get_section", { slug: "supabase-story-columns" });
    const { section, source } = res.structuredContent;
    expect(section.files[0].url).toMatch(/^https:\/\/github\.com\/supabase\/supabase\/blob\//);
    expect(section.credit).toContain("Apache-2.0");
    expect(source.files[0].code).toContain("Provenance");
    expect(res.content[0].text).toContain("## Cleaned source");
    const lean = await call("get_section", {
      slug: "supabase-story-columns",
      includeSource: false,
    });
    expect(lean.structuredContent.source).toBeUndefined();
    const missing = await call("get_section", { slug: "nope" });
    expect(missing.isError).toBe(true);
  });
});

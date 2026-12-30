import { describe, expect, test } from "bun:test";
import { memoryRecentLooks } from "@cc/core/landing-craft";
import { createApp } from "./app.ts";
import { CHECK_IDS } from "./design/checks.ts";
import { fakeFetch, fixtureCatalog, TEST_ENV } from "./testing.ts";

const ACCEPT = "application/json, text/event-stream";

function setup() {
  // A fresh look history per test, so rotation never leaks between tests.
  const app = createApp({
    catalog: () => fixtureCatalog(),
    fetch: fakeFetch().fetch,
    recentLooks: memoryRecentLooks(),
  });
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

  test("a quiet landing is opt-in and relaxes only the visual quantity rules", async () => {
    const { call } = setup();
    const bold = await call("start_build", { target: "landing-page", brief: "an invoicing tool" });
    expect(bold.structuredContent.landingStyle).toBe("bold");
    expect(bold.content[0].text).not.toContain("**quiet** page");
    const quiet = await call("start_build", {
      target: "landing-page",
      brief: "an invoicing tool",
      landingStyle: "quiet",
    });
    expect(quiet.structuredContent.landingStyle).toBe("quiet");
    const text: string = quiet.content[0].text;
    expect(text.startsWith("The user asked for a **quiet** page")).toBe(true);
    expect(text).toContain("no walls of text");
  });

  test("the landing plan names real craft targets and registered check_design checks", async () => {
    const { call } = setup();
    for (const direction of ["product", "brand"]) {
      const res = await call("start_build", {
        target: "landing-page",
        direction,
        brief: "an invoicing tool",
      });
      const text: string = res.content[0].text;
      expect(text).toContain("72–");
      expect(text).toContain("`visual-appeal`");
      expect(text).toContain("`focal-point`");
      expect(text).toContain("`vertical-rhythm`");
      expect(text).not.toContain("specs.typeVoice");
      expect(text).not.toContain("visual-density fails");
      expect(text).not.toContain("fails a landing hero under 72px");
      expect(text).not.toContain("Never write an exception for a caliber check");
      // Every check ID advertised in step 12's `(checking ...)` list must exist in CHECK_IDS.
      const checkingClause = /\(checking ([^)]+)\)/.exec(text)?.[1] ?? "";
      const advertisedIds = [...checkingClause.matchAll(/`([a-z0-9-]+)`/g)]
        .map((m) => m[1])
        .filter((id): id is string => Boolean(id));
      expect(advertisedIds.length).toBeGreaterThanOrEqual(4);
      for (const id of advertisedIds) {
        expect((CHECK_IDS as readonly string[]).includes(id)).toBe(true);
      }
      // Structured craft rules also never promise unregistered check_design failures.
      const rulesText = (res.structuredContent.craft.rules as Array<{ rule: string }>)
        .map((r) => r.rule)
        .join("\n");
      expect(rulesText).not.toContain("check_design fails");
      if (direction === "product") {
        expect(text).toContain("full strength");
        expect(text).toContain("at least 40% of every section");
        expect(text).toContain("min-height of at least 160px");
      }
    }
  });

  test("accepts plain words for the target and rejects unknown ones", async () => {
    const { call } = setup();
    const res = await call("start_build", { target: "Landing page" });
    expect(res.structuredContent.target).toBe("landing-page");
    const bad = await call("start_build", { target: "spaceship" });
    expect(bad.isError).toBe(true);
  });

  test("infers the target when the brief names it, and says so", async () => {
    const { call } = setup();
    const landing = await call("start_build", { brief: "Homepage for a coffee roaster" });
    expect(landing.structuredContent).toMatchObject({
      needsAnswer: false,
      target: "landing-page",
      inferred: true,
      inferredFrom: "homepage",
    });
    expect(landing.content[0].text).toStartWith("Target inferred from the brief: `landing-page`");
    const screen = await call("start_build", { brief: "an analytics dashboard for ops teams" });
    expect(screen.structuredContent.target).toBe("app-screen");
    const comp = await call("start_build", { brief: "a date picker for our booking website" });
    expect(comp.structuredContent.target).toBe("component");
    // Two page types named: truly ambiguous, so it still asks.
    const both = await call("start_build", { brief: "a dashboard and a landing page" });
    expect(both.structuredContent.needsAnswer).toBe(true);
    // An explicit target is never reported as inferred.
    const explicit = await call("start_build", { target: "component", brief: "a website" });
    expect(explicit.structuredContent.target).toBe("component");
    expect(explicit.structuredContent.inferred).toBeUndefined();
  });

  test("accepts common wrong argument names for target and brief", async () => {
    const { call } = setup();
    for (const key of ["type", "kind", "what", "buildTarget"]) {
      const res = await call("start_build", { [key]: "landing page" });
      expect(res.structuredContent.target).toBe("landing-page");
      expect(res.structuredContent.inferred).toBeUndefined();
    }
    for (const key of ["description", "prompt", "request"]) {
      const res = await call("start_build", { [key]: "a website for a physio clinic" });
      expect(res.structuredContent.target).toBe("landing-page");
      expect(res.content[0].text).toContain("Brief: a website for a physio clinic");
    }
  });

  test("the landing plan names overused picks and drops the photo-panel allowance", async () => {
    const { call } = setup();
    const text = (await call("start_build", { target: "landing-page" })).content[0].text;
    expect(text).toContain("## Overused: pick something else");
    expect(text).toContain("Familjen Grotesk, Space Grotesk, DM Sans, Fraunces");
    expect(text).toContain("`republic-ui-timeline-scrubber`, `payload-split-hero`");
    expect(text).not.toContain("One large product panel set into a photo is fine.");
    expect(text).toContain('pattern: "landing"');
  });

  test("the landing plan carries measured craft rules with their evidence", async () => {
    const { call } = setup();
    const res = await call("start_build", { target: "landing-page" });
    const { rules, sites } = res.structuredContent.craft;
    expect(sites.length).toBeGreaterThanOrEqual(15);
    expect(rules.map((r: { id: string }) => r.id)).toEqual(
      expect.arrayContaining([
        "recurring-mark",
        "colour",
        "rhythm",
        "saas-type",
        "saas-motion-budget",
      ]),
    );
    for (const r of rules) expect(r.evidence.length).toBeGreaterThanOrEqual(2);
    const text = res.content[0].text;
    expect(text).toContain("recurring mark");
    expect(text).toContain("144px");
  });

  test("landing pages pick a direction: product for software, brand for consumer goods", async () => {
    const { call } = setup();
    const saas = await call("start_build", {
      target: "landing-page",
      brief: "invoice-chasing tool for small agencies",
    });
    expect(saas.structuredContent.direction).toBe("product");
    expect(saas.content[0].text).toContain("Motion plan");
    expect(saas.structuredContent.craft.motion.length).toBeGreaterThanOrEqual(10);
    const ids = saas.structuredContent.craft.rules.map((r: { id: string }) => r.id);
    expect(ids).toContain("saas-live-product");
    expect(ids).not.toContain("ration-art");
    const coffee = await call("start_build", {
      target: "landing-page",
      brief: "coffee subscription from small independent roasters",
    });
    expect(coffee.structuredContent.direction).toBe("brand");
    expect(coffee.content[0].text).toContain("Art direction before layout");
    const forced = await call("start_build", {
      target: "landing-page",
      brief: "coffee subscription",
      direction: "product",
    });
    expect(forced.structuredContent.direction).toBe("product");
  });

  test("different briefs get different font shortlists", async () => {
    const { call } = setup();
    const fonts = async (brief: string) =>
      (await call("start_build", { target: "landing-page", brief })).structuredContent.fonts
        .map((f: { display: string }) => f.display)
        .join();
    const a = await fonts("invoice-chasing tool for small agencies");
    expect(a).toBe(await fonts("invoice-chasing tool for small agencies"));
    const others = await Promise.all(
      ["self-hosted email API", "physio booking app", "CRM for plumbers"].map(fonts),
    );
    expect(new Set([a, ...others]).size).toBeGreaterThan(1);
  });

  test("product plans carry one signature visual, a hero, a palette and a type voice", async () => {
    const { call } = setup();
    const res = await call("start_build", {
      target: "landing-page",
      brief: "an AI agent that resolves customer-support tickets for SaaS companies",
    });
    const text: string = res.content[0].text;
    const { look } = res.structuredContent;
    expect(text).toContain("## The look for this brief");
    expect(text).toContain(`Signature visual: ${look.signature.name}`);
    expect(text).toContain(look.signature.recipe);
    expect(text).toContain(`Hero: ${look.hero.name}`);
    expect(text).toContain(`Type voice: ${look.type.name}`);
    // The old blanket ban is gone; the generic purple look stays banned.
    expect(text).not.toContain("No abstract 3D");
    expect(text).toContain("purple-to-blue");
    expect(look.signature.heroes).toContain(look.hero.id);
    expect(look.signature.grounds).toContain(look.palette.ground);
    expect(look.alternate.id).not.toBe(look.signature.id);
    const ids = res.structuredContent.craft.rules.map((r: { id: string }) => r.id);
    expect(ids).toEqual(
      expect.arrayContaining(["signature-visual", "hero-variety", "section-variety"]),
    );
    expect(res.structuredContent.craft.lookSites.length).toBeGreaterThanOrEqual(15);
    // Brand pages build their own world instead.
    const coffee = await call("start_build", {
      target: "landing-page",
      brief: "coffee subscription from small independent roasters",
    });
    expect(coffee.structuredContent.look).toBeUndefined();
    expect(coffee.content[0].text).not.toContain("## The look for this brief");
  });

  test("product plans follow the picked page structure, with density, moments and code-first", async () => {
    const { call } = setup();
    const plan = async (brief: string) => {
      const res = await call("start_build", { target: "landing-page", brief });
      return { text: res.content[0].text as string, look: res.structuredContent.look };
    };
    const { text, look } = await plan(
      "an AI agent that resolves customer-support tickets for SaaS companies",
    );
    const { structure } = look;
    expect(text).toContain(`Page structure: ${structure.name}`);
    expect(text).toContain(`8. The sections: **${structure.name}**`);
    // Every section is in the plan, in order, with where the signature returns.
    let at = text.indexOf("8. The sections:");
    for (const sec of structure.sections) {
      const next = text.indexOf(`**${sec.name}**: ${sec.shows}`, at);
      expect(next).toBeGreaterThan(at);
      at = next;
      if (sec.signature) expect(text).toContain(`Signature returns: ${sec.signature}`);
    }
    expect(text).toContain("full-bleed");
    expect(text).toContain("change of ground");
    expect(text).toContain("at least 40% of its area");
    expect(text).toContain("## Visual moments");
    for (const id of ["flow-diagram", "integrations-orbit", "dot-globe", "terminal-theatre"]) {
      expect(text).toContain(`(\`${id}\`)`);
    }
    // Start from real code before writing it by hand.
    expect(text).toContain("Start from code, best source first");
    expect(text.indexOf("get_section({ slug, includeSource: true })")).toBeLessThan(
      text.indexOf("Hand-write only what neither has"),
    );
    // The old "bring it back once" rule is gone.
    expect(text).not.toContain("then bring it back once");
    // The plan grew with structures and moments; keep it bounded (about 27.5k characters today).
    expect(text.length).toBeLessThan(32_000);
    // Brand pages keep their own plan, without structures or moments.
    const brand = await call("start_build", {
      target: "landing-page",
      brief: "coffee subscription from small independent roasters",
    });
    expect(brand.content[0].text).not.toContain("## Visual moments");
    expect(brand.content[0].text).toContain("Start from code, best source first");
  });

  test("briefs built in a row rotate every dimension; the same brief keeps its look", async () => {
    const { call } = setup();
    const look = async (brief: string) =>
      (await call("start_build", { target: "landing-page", brief })).structuredContent.look;
    const DIMS = ["signature", "structure", "palette", "type", "hero"];
    const key = (l: Record<string, { id: string }>) => DIMS.map((k) => l[k]?.id ?? "");
    const briefs = [
      "AI support agent for SaaS companies",
      "AI meeting notetaker that joins calls and updates the CRM",
      "AI code-review agent for pull requests",
      "self-hosted email API",
      "vector database for developers",
    ];
    // Sequential, like builders calling one after another.
    const looks: string[][] = [];
    for (const b of briefs) looks.push(key(await look(b)));
    expect(new Set(looks.map((l) => l[0])).size).toBe(5);
    expect(new Set(looks.map((l) => l[1])).size).toBe(5);
    for (let i = 0; i < 5; i++)
      for (let j = i + 1; j < 5; j++) {
        const a = looks[i] as string[];
        const b = looks[j] as string[];
        expect(a.filter((x, k) => x === b[k]).length).toBeLessThanOrEqual(2);
      }
    // A retry of the first brief (any case or spacing) gets its look back.
    expect(key(await look("  ai SUPPORT agent for SaaS companies"))).toEqual(looks[0] as string[]);
  });

  test("the plan names this page's moments and steers the lead section off the signature", async () => {
    const { call } = setup();
    const res = await call("start_build", {
      target: "landing-page",
      brief: "an AI meeting notetaker that joins calls, writes notes and updates the CRM",
    });
    const text: string = res.content[0].text;
    const { look } = res.structuredContent;
    for (const [section, id] of Object.entries(look.moments as Record<string, string>)) {
      expect(text).toContain(`**${section}**`);
      expect(text).toContain(`(\`${id}\`).`);
    }
    expect(text).toContain("never its colours, gradient, backdrop or signature");
    expect(text).toContain("Leads that fit this look");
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

  test("attaches inline WebP preview images on find_sections and get_section (with opt-out)", async () => {
    const fakeWebp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38,
      0x20,
    ]);
    const imageFetch = (async (input: string | URL | Request) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/sections/") && url.endsWith(".webp")) {
        return new Response(fakeWebp, {
          status: 200,
          headers: { "content-type": "image/webp" },
        });
      }
      return new Response("Not found", { status: 404 });
    }) as unknown as typeof fetch;

    const app = createApp({
      catalog: () => fixtureCatalog(),
      fetch: imageFetch,
      recentLooks: memoryRecentLooks(),
    });
    const callWithImages = async (name: string, args: Record<string, unknown>) => {
      const res = await app.request(
        "/mcp",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: { name, arguments: args },
          }),
        },
        TEST_ENV,
      );
      return (
        (await res.json()) as {
          result: {
            content: Array<{ type: string; text?: string; mimeType?: string; data?: string }>;
            structuredContent: Record<string, unknown>;
            isError?: boolean;
          };
        }
      ).result;
    };

    const listRes = await callWithImages("find_sections", { kind: "hero", limit: 6 });
    const listImages = listRes.content.filter((c) => c.type === "image");
    // Capped at 4 inline thumbnails even when limit is 6.
    expect(listImages).toHaveLength(4);
    expect(listImages[0]?.mimeType).toBe("image/webp");
    expect(listImages[0]?.data?.length ?? 0).toBeGreaterThan(0);

    const textOnly = await callWithImages("find_sections", {
      kind: "hero",
      limit: 3,
      includeImages: false,
    });
    expect(textOnly.content.some((c) => c.type === "image")).toBe(false);

    const detailRes = await callWithImages("get_section", {
      slug: "ghostty-terminal-hero",
      includeSource: false,
    });
    const detailImages = detailRes.content.filter((c) => c.type === "image");
    expect(detailImages).toHaveLength(1);
  });
});

// find_references end to end (Hono + Streamable HTTP, in-memory catalog and sites), plus the
// pure picker: approved screens only, diverse picks, filters with an honest note, dark images.
import { describe, expect, test } from "bun:test";
import { SECTIONS } from "@cc/core/sections";
import type { ScreenSpecs } from "@cc/core/sites";
import { createApp } from "./app.ts";
import { MAX_LIMIT, pickReferences } from "./references.ts";
import {
  createMemorySites,
  emptySites,
  type MemorySitesData,
  type SitesProvider,
} from "./sites.ts";
import { fakeFetch, fixtureCatalog, TEST_ENV } from "./testing.ts";

type Screen = MemorySitesData["screens"][number];
type Reference = NonNullable<Screen["reference"]>;

const specs = (accent: string, font: string, radius: number): ScreenSpecs => ({
  typeSizes: [14, 12, 20],
  fonts: [font],
  spacing: [4, 8, 16],
  grid: 4,
  radius: [radius],
  accentCount: 1,
  accents: [accent],
  controlHeight: 32,
  palette: { background: "#ffffff", text: "#111111", accent },
  method: {
    typeSizes: "dom",
    fonts: "dom",
    spacing: "dom",
    grid: "dom",
    radius: "dom",
    accentCount: "dom",
    controlHeight: "dom",
    palette: "dom",
  },
});

const reference = (over: Partial<Reference> = {}): Reference => ({
  status: "approved",
  patterns: ["dashboard"],
  mode: "platform",
  density: "dense",
  themes: ["light"],
  why: [
    "One accent colour is reserved for the selected time range.",
    "Numbers use tabular figures and sit right-aligned in their column.",
  ],
  specs: specs("#3d71d9", "Inter", 2),
  ...over,
});

const screen = (siteSlug: string, slug: string, ref?: Reference, dark = false): Screen => ({
  id: `${siteSlug}/${slug}`,
  siteSlug,
  slug,
  title: slug.replace(/-/g, " "),
  imageLight: `sites/${siteSlug}/${slug}-light-abc.webp`,
  imageDark: dark ? `sites/${siteSlug}/${slug}-dark-abc.webp` : null,
  sourceUrl: `https://${siteSlug}.example/${slug}`,
  capturedAt: "2026-12-01T00:00:00.000Z",
  ...(ref ? { reference: ref } : {}),
});

const site = (
  slug: string,
  position: number,
  extra: Partial<MemorySitesData["sites"][0]> = {},
) => ({
  slug,
  name: slug.charAt(0).toUpperCase() + slug.slice(1),
  url: `https://${slug}.example`,
  category: "analytics",
  summary: "A product used as a fixture.",
  ossAlternativeTo: null,
  captureMethod: "self-hosted",
  builtWith: [],
  position,
  ...extra,
});

function fixture(): SitesProvider {
  return createMemorySites({
    sites: [
      site("grafana", 10, {
        category: "observability",
        builtWith: [
          {
            name: "@grafana/ui",
            tag: "confirmed",
            url: "https://github.com/grafana/grafana",
            note: null,
          },
        ],
      }),
      site("plausible", 20),
      site("umami", 30),
      site("gov", 40, { category: "government" }),
      site("gone", 50, { archived: true }),
      // A public-page capture, not a teardown: never a reference.
      site("oldweb", 60, { captureMethod: "public" }),
    ],
    screens: [
      // Three dashboards from one product: diversity should take one, not all three.
      screen("grafana", "dashboard", reference(), true),
      screen("grafana", "explore", reference()),
      screen("grafana", "alerts", reference()),
      screen(
        "plausible",
        "dashboard",
        reference({
          patterns: ["analytics", "dashboard"],
          density: "balanced",
          themes: ["light", "dark"],
          specs: specs("#4f39f6", "system-ui", 6),
        }),
        true,
      ),
      screen(
        "umami",
        "overview",
        reference({
          patterns: ["dashboard"],
          density: "airy",
          mode: "website",
          specs: specs("#147af3", "Inter", 8),
        }),
      ),
      screen("gov", "start", reference({ patterns: ["form"], mode: "website", density: "airy" })),
      screen("gov", "draft", reference({ status: "draft" })),
      screen("gov", "hidden", reference({ status: "hidden" })),
      screen("gov", "untagged"),
      screen("oldweb", "dashboard", reference()),
      screen("gone", "dashboard", reference()),
    ],
    parts: [
      {
        id: "grafana/dashboard/time-range",
        siteSlug: "grafana",
        screenSlug: "dashboard",
        slug: "time-range",
        label: "Time range picker",
        componentType: "date-picker",
        builtWith: null,
        notes: null,
        matches: [
          { id: "mui/dialog", score: 0.9 },
          { id: "shadcn/dialog", score: 0.8 },
        ],
        crop: "sites/grafana/dashboard-time-range-crop-light-abc.webp",
        cropDark: "sites/grafana/dashboard-time-range-crop-dark-abc.webp",
        status: "approved",
      },
      {
        id: "grafana/dashboard/draft-part",
        siteSlug: "grafana",
        screenSlug: "dashboard",
        slug: "draft-part",
        label: "Draft part",
        componentType: "dialog",
        builtWith: null,
        notes: null,
        matches: [{ id: "shadcn/dialog", score: 1 }],
        crop: "sites/grafana/x.webp",
        status: "draft",
      },
    ],
  });
}

const ACCEPT = "application/json, text/event-stream";

function setup(sites: () => SitesProvider = fixture) {
  const app = createApp({
    catalog: () => fixtureCatalog(),
    sites: () => sites(),
    fetch: fakeFetch().fetch,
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
  const call = (args: Record<string, unknown>) =>
    rpc("tools/call", { name: "find_references", arguments: args });
  return { rpc, call };
}

const slugs = (refs: { site: string; screen: string }[]) =>
  refs.map((r) => `${r.site}/${r.screen}`);

describe("find_references", () => {
  test("returns approved screens of live sites, one per product first", async () => {
    const { call } = setup();
    const res = await call({ pattern: "dashboard" });
    const refs = res.structuredContent.references;
    expect(refs).toHaveLength(4);
    // Every product appears before any product repeats; drafts, hidden and archived never do.
    expect(new Set(refs.slice(0, 3).map((r: { site: string }) => r.site)).size).toBe(3);
    for (const id of slugs(refs)) {
      expect([
        "gov/draft",
        "gov/hidden",
        "gov/untagged",
        "gone/dashboard",
        "oldweb/dashboard",
      ]).not.toContain(id);
    }
    expect(res.structuredContent.usage).toContain("Don't ship these screenshots");
  });

  test("gives absolute images, notes, specs and matched components in the contract shape", async () => {
    const { call } = setup();
    const res = await call({ pattern: "dashboard", density: "dense", limit: 1 });
    const [ref] = res.structuredContent.references;
    expect(ref).toMatchObject({
      site: "grafana",
      siteName: "Grafana",
      screen: "dashboard",
      pattern: "dashboard",
      imageUrl: "https://previews.test/sites/grafana/dashboard-light-abc.webp",
      sourceUrl: "https://grafana.example/dashboard",
      builtWith: ["@grafana/ui (confirmed)"],
    });
    expect(ref.whyItWorks).toHaveLength(2);
    expect(ref.specs).toMatchObject({
      typeSizes: [14, 12, 20],
      spacing: [4, 8, 16],
      radius: [2],
      accentCount: 1,
      density: "dense",
      measured: "dom",
    });
    expect(ref.digest).toContain("on a 4px grid");
    expect(ref.partCrops).toEqual([
      {
        label: "Time range picker",
        type: "date-picker",
        imageUrl: "https://previews.test/sites/grafana/dashboard-time-range-crop-light-abc.webp",
      },
    ]);
    // Only the approved part's top match; drafts don't leak components either.
    expect(ref.components).toEqual([
      {
        library: "mui",
        item: "dialog",
        title: expect.any(String),
        installCmd: "npm i @mui/material",
        url: "https://kesai.test/c/mui/dialog",
        imageLight: "https://previews.test/mui/cards/dialog-light.webp",
        imageDark: "https://previews.test/mui/cards/dialog-dark.webp",
      },
    ]);
  });

  test("dark theme returns dark screenshots and crops", async () => {
    const { call } = setup();
    const res = await call({ pattern: "dashboard", theme: "dark" });
    const refs = res.structuredContent.references;
    const exact = refs.filter((r: { relaxed?: boolean }) => !r.relaxed);
    // Exact dark DB teardowns lead, followed by exact dark curated dashboards (no relaxed light fill).
    expect(slugs(exact.slice(0, 2)).sort()).toEqual(
      ["grafana/dashboard", "plausible/dashboard"].sort(),
    );
    expect(exact).toHaveLength(4);
    const grafana = refs.find((r: { site: string }) => r.site === "grafana");
    expect(grafana.theme).toBe("dark");
    expect(grafana.imageUrl).toContain("-dark-");
    expect(grafana.partCrops[0].imageUrl).toContain("crop-dark");
    expect(res.structuredContent.exactCount).toBeGreaterThanOrEqual(6);
  });

  test("filters first, then fills with relaxed picks and says so", async () => {
    const { call } = setup();
    const res = await call({ pattern: "dashboard", mode: "website" });
    const [first, ...rest] = res.structuredContent.references;
    expect(first.site).toBe("umami");
    expect(first.relaxed).toBeUndefined();
    expect(rest.every((r: { relaxed?: boolean }) => r.relaxed)).toBe(true);
    expect(res.structuredContent.note).toContain("1 of 4 match mode=website");
  });

  test("accepts aliases and rejects unknown patterns with the list", async () => {
    const { call } = setup();
    const alias = await call({ pattern: "Web analytics" });
    expect(alias.structuredContent.references[0].site).toBe("plausible");
    const bad = await call({ pattern: "spaceship" });
    expect(bad.isError).toBe(true);
    expect(bad.content[0].text).toContain("dashboard, analytics, table");
    const tooMany = await call({ pattern: "dashboard", limit: MAX_LIMIT + 1 });
    expect(tooMany.isError ?? Boolean(tooMany.error)).toBe(true);
  });

  test("says when a pattern has no references yet", async () => {
    const { call } = setup();
    const res = await call({ pattern: "calendar" });
    expect(res.structuredContent.references).toEqual([]);
    expect(res.structuredContent.note).toContain(
      "No approved calendar and scheduling references yet",
    );
  });

  test("works without a database", async () => {
    const { call } = setup(() => emptySites);
    const res = await call({ pattern: "dashboard" });
    expect(res.structuredContent.dbConfigured).toBe(false);
    expect(res.structuredContent.references).toEqual([]);
  });

  test("the resource lists patterns that have references and reads one", async () => {
    const { rpc } = setup();
    const list = await rpc("resources/list", {});
    const uris = list.resources.map((r: { uri: string }) => r.uri);
    expect(uris).toContain("kesai://references/dashboard");
    expect(uris).toContain("kesai://references/form");
    expect(uris).toContain("kesai://references/chat");
    expect(uris).toContain("kesai://references/search");
    expect(uris).toContain("kesai://references/auth");
    expect(uris).toContain("kesai://references/pricing");
    expect(uris).not.toContain("kesai://references/calendar");
    const read = await rpc("resources/read", { uri: "kesai://references/dashboard" });
    const data = JSON.parse(read.contents[0].text);
    expect(data.pattern).toBe("dashboard");
    expect(data.references.length).toBeGreaterThan(0);
  });
});

test("public-page captures are never references, only self-hosted teardowns", async () => {
  const all = await fixture().listReferences();
  expect(all.length).toBeGreaterThan(0);
  expect(all.every((r) => r.site.captureMethod === "self-hosted")).toBe(true);
  expect(all.some((r) => r.site.slug === "oldweb")).toBe(false);
});

describe("pickReferences", () => {
  test("is deterministic and never repeats a product while another is left", async () => {
    const all = await fixture().listReferences();
    const a = pickReferences(all, { pattern: "dashboard", limit: 3 });
    const b = pickReferences(all, { pattern: "dashboard", limit: 3 });
    expect(a.map((p) => p.record.screen.id)).toEqual(b.map((p) => p.record.screen.id));
    expect(new Set(a.map((p) => p.record.site.slug)).size).toBe(3);
  });

  test("replaces the lowest-scoring non-exact slot with a dark companion when the list is full", async () => {
    const sites = createMemorySites({
      sites: [
        site("alpha", 10, { category: "marketing" }),
        site("beta", 20, { category: "developer-tools" }),
        site("gamma", 30, { category: "productivity" }),
        site("delta", 40, { category: "commerce" }),
        site("vercel-geist", 50, { category: "design-system" }),
      ],
      screens: [
        screen("alpha", "home", reference({ patterns: ["landing"], mode: "website" })),
        screen("beta", "home", reference({ patterns: ["landing"], mode: "website" })),
        screen("gamma", "home", reference({ patterns: ["landing"], mode: "website" })),
        screen("delta", "home", reference({ patterns: ["landing"], mode: "website" })),
        screen(
          "vercel-geist",
          "introduction",
          reference({
            patterns: ["docs"],
            mode: "website",
            themes: ["light", "dark"],
            specs: specs("#0070f3", "Geist", 6),
          }),
          true,
        ),
      ],
      parts: [],
    });
    const all = await sites.listReferences();
    const picked = pickReferences(all, {
      pattern: "landing",
      mode: "website",
      theme: "dark",
      limit: 4,
    });
    expect(picked).toHaveLength(4);
    expect(picked.slice(0, 3).every((p) => p.record.screen.patterns.includes("landing"))).toBe(
      true,
    );
    expect(picked[3]).toMatchObject({
      exact: false,
      companionRole: "dark-surface",
      record: { screen: { id: "vercel-geist/introduction" } },
    });

    // Respects limit=1 without dropping the only pattern-structure reference.
    const single = pickReferences(all, {
      pattern: "landing",
      mode: "website",
      theme: "dark",
      limit: 1,
    });
    expect(single).toHaveLength(1);
    expect(single[0]?.record.screen.patterns).toContain("landing");
    expect(single[0]?.companionRole).toBeUndefined();
  });
});

function darkFallbackFixture(opts: { darkLanding?: boolean; darkPricing?: boolean } = {}) {
  return createMemorySites({
    sites: [
      site("cal", 10, { category: "scheduling" }),
      site("linear", 20, { category: "project-management" }),
      site("vercel-geist", 30, { category: "design-system" }),
      site("rallly", 40, { category: "scheduling" }),
      site("wikipedia", 50, { category: "reference" }),
      site("grafana", 60, { category: "observability" }),
    ],
    screens: [
      screen(
        "cal",
        "home",
        reference({
          patterns: ["landing"],
          mode: "website",
          density: "airy",
          themes: ["light"],
          specs: specs("#111111", "Inter", 8),
        }),
      ),
      screen(
        "cal",
        "pricing",
        reference({
          patterns: ["pricing"],
          mode: "website",
          density: "balanced",
          themes: ["light"],
          specs: specs("#111111", "Inter", 8),
        }),
      ),
      ...(opts.darkLanding
        ? [
            screen(
              "linear",
              "home",
              reference({
                patterns: ["landing"],
                mode: "website",
                density: "airy",
                themes: ["dark"],
                specs: specs("#5e6ad2", "Inter", 8),
              }),
              true,
            ),
          ]
        : []),
      ...(opts.darkPricing
        ? [
            screen(
              "linear",
              "pricing",
              reference({
                patterns: ["pricing"],
                mode: "website",
                density: "balanced",
                themes: ["light", "dark"],
                specs: specs("#5e6ad2", "Inter", 8),
              }),
              true,
            ),
          ]
        : []),
      // Dark website companions across diverse products
      screen(
        "vercel-geist",
        "introduction",
        reference({
          patterns: ["docs"],
          mode: "website",
          density: "balanced",
          themes: ["light", "dark"],
          specs: specs("#0070f3", "Geist", 6),
        }),
        true,
      ),
      screen(
        "rallly",
        "new-poll",
        reference({
          patterns: ["form"],
          mode: "website",
          density: "airy",
          themes: ["light", "dark"],
          specs: specs("#6366f1", "Plus Jakarta Sans", 10),
        }),
        true,
      ),
      screen(
        "wikipedia",
        "article",
        reference({
          patterns: ["detail"],
          mode: "website",
          density: "dense",
          themes: ["light", "dark"],
          specs: specs("#3366cc", "Georgia", 2),
        }),
        true,
      ),
      // Dark platform screen (should lose to dark website screens when mode="website")
      screen(
        "grafana",
        "dashboard",
        reference({
          patterns: ["dashboard"],
          mode: "platform",
          density: "dense",
          themes: ["light", "dark"],
          specs: specs("#3d71d9", "Inter", 2),
        }),
        true,
      ),
    ],
    parts: [],
  });
}

describe("dark-mode reference fallback", () => {
  test("landing + website + dark returns landing structure ref plus dark website companions when no dark landing exists", async () => {
    const { call } = setup(() => darkFallbackFixture());
    const res = await call({ pattern: "landing", mode: "website", theme: "dark" });
    const refs = res.structuredContent.references as Array<{
      site: string;
      screen: string;
      pattern: string;
      mode: string;
      theme: string;
      imageUrl: string;
      relaxed?: boolean;
      companionRole?: string;
    }>;
    expect(refs).toHaveLength(3);
    expect(refs[0]).toMatchObject({
      site: "cal",
      screen: "home",
      pattern: "landing",
      theme: "light",
      relaxed: true,
    });
    expect(refs[0]?.companionRole).toBeUndefined();

    const companions = refs.slice(1);
    expect(companions).toHaveLength(2);
    expect(new Set(companions.map((r) => r.site)).size).toBe(2);
    for (const c of companions) {
      expect(c.mode).toBe("website");
      expect(c.theme).toBe("dark");
      expect(c.imageUrl).toContain("-dark-");
      expect(c.relaxed).toBe(true);
      expect(c.companionRole).toBe("dark-surface");
      expect(["vercel-geist", "rallly", "wikipedia"]).toContain(c.site);
    }
    expect(res.structuredContent.note).toContain("No dark-mode landing");
    expect(res.structuredContent.note).toContain("dark-mode website screens");
    expect(res.content[0].text).toContain("dark-surface companion");
  });

  test("pricing + website + dark prefers exact curated dark pricing screens over cross-pattern companions", async () => {
    const { call } = setup(() => darkFallbackFixture());
    const res = await call({ pattern: "pricing", mode: "website", theme: "dark" });
    const refs = res.structuredContent.references as Array<{
      site: string;
      screen: string;
      pattern: string;
      mode: string;
      theme: string;
      imageUrl: string;
      relaxed?: boolean;
      companionRole?: string;
    }>;
    expect(refs.length).toBe(4);
    expect(refs.every((r) => r.companionRole === undefined)).toBe(true);
    const exactDark = refs.filter((r) => r.theme === "dark" && !r.relaxed);
    expect(exactDark.length).toBeGreaterThanOrEqual(3);
    expect(res.structuredContent.exactCount).toBeGreaterThanOrEqual(3);
    expect(res.structuredContent.uxRules?.length).toBeGreaterThan(0);
  });

  test("when a dark landing or pricing screen exists, picks it first as exact without fallback companions", async () => {
    const { call } = setup(() => darkFallbackFixture({ darkLanding: true, darkPricing: true }));

    const landing = await call({ pattern: "landing", mode: "website", theme: "dark" });
    const landingRefs = landing.structuredContent.references as Array<{
      site: string;
      screen: string;
      theme: string;
      relaxed?: boolean;
      companionRole?: string;
    }>;
    expect(landingRefs[0]).toMatchObject({
      site: "linear",
      screen: "home",
      theme: "dark",
    });
    expect(landingRefs[0]?.relaxed).toBeUndefined();
    expect(landingRefs.every((r) => r.companionRole === undefined)).toBe(true);
    expect(landing.structuredContent.note).not.toContain("No dark-mode landing");

    const pricing = await call({ pattern: "pricing", mode: "website", theme: "dark" });
    const pricingRefs = pricing.structuredContent.references as Array<{
      site: string;
      screen: string;
      theme: string;
      relaxed?: boolean;
      companionRole?: string;
    }>;
    expect(pricingRefs[0]).toMatchObject({
      site: "linear",
      screen: "pricing",
      theme: "dark",
    });
    expect(pricingRefs[0]?.relaxed).toBeUndefined();
    expect(pricingRefs.every((r) => r.companionRole === undefined)).toBe(true);
    expect(pricing.structuredContent.note).not.toContain("No dark-mode pricing");
  });

  test("warns loudly and reports exactCount when fewer than 3 exact matches exist for a pattern", async () => {
    const { call } = setup(() => darkFallbackFixture());
    const landing = await call({ pattern: "landing", mode: "website" });
    expect(landing.structuredContent.exactCount).toBe(1);
    expect(landing.structuredContent.note).toContain("<3");
    expect(landing.content[0]?.text).toContain("get_component_source");
    expect(landing.content[0]?.text).toContain("find_teardown");
    expect(landing.content[0]?.text).toContain("check_design");
  });

  test("bridges landing queries with 0 site screens into curated landing sections with inline images", async () => {
    const fakeWebp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38,
      0x20,
    ]);
    const imageFetch = (async (input: string | URL | Request) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/sections/") && url.endsWith(".webp")) {
        return new Response(fakeWebp, { status: 200 });
      }
      return new Response("Not found", { status: 404 });
    }) as unknown as typeof fetch;

    const app = createApp({
      catalog: () => fixtureCatalog(),
      sites: () => fixture(), // 0 landing screens, matching production DB state
      fetch: imageFetch,
    });
    const call = async (args: Record<string, unknown>) => {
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
            params: { name: "find_references", arguments: args },
          }),
        },
        TEST_ENV,
      );
      return (await res.json()) as {
        result: {
          content: Array<{ type: string; text?: string; mimeType?: string; data?: string }>;
          structuredContent: Record<string, unknown>;
          isError?: boolean;
        };
      };
    };

    // Exact query Opus ran on tryrenn.dev when Kesai previously returned []
    const res = (
      await call({
        pattern: "landing",
        mode: "website",
        density: "airy",
        theme: "light",
        limit: 5,
      })
    ).result;
    const refs = res.structuredContent.references as Array<{
      siteName: string;
      screen: string;
      mode: string;
      theme?: string;
      specs: Record<string, unknown>;
      kesaiUrl: string;
      sectionKind: string;
      whyItWorks: string[];
      relaxed?: boolean;
    }>;
    expect(refs).toHaveLength(5);
    expect(new Set(refs.map((r) => r.siteName)).size).toBe(5);
    // Exact theme=light heroes only (never conflates dark heroes as exact light matches)
    expect(res.structuredContent.exactCount as number).toBeGreaterThanOrEqual(5);
    expect(refs.every((r) => r.theme === "light")).toBe(true);
    expect(refs.every((r) => r.relaxed === undefined)).toBe(true);
    // Density is never fabricated into measured specs when curated sections lack a density tag
    expect(refs.every((r) => r.specs.density === undefined)).toBe(true);
    expect(res.structuredContent.note).toContain("density=airy");
    expect(refs[0]?.mode).toBe("website");
    expect(refs[0]?.sectionKind).toBe("hero");
    expect(refs[0]?.kesaiUrl).toContain("/sections/");
    expect(refs[0]?.whyItWorks.length).toBeGreaterThanOrEqual(2);
    // Inline images attached (capped at 3) with explicit Preview captions right before each image
    const imgs = res.content.filter((c) => c.type === "image");
    expect(imgs).toHaveLength(3);
    expect(imgs[0]?.mimeType).toBe("image/webp");
    const captions = res.content.filter(
      (c) => c.type === "text" && c.text?.startsWith("Preview: "),
    );
    expect(captions).toHaveLength(3);

    // Explicit section kind + query works on pattern=landing
    const tabsRes = (
      await call({
        pattern: "landing",
        section: "feature-tabs",
        query: "code tabs",
        limit: 3,
        includeImages: false,
      })
    ).result;
    const tabRefs = tabsRes.structuredContent.references as Array<{ sectionKind: string }>;
    expect(tabRefs.length).toBeGreaterThan(0);
    expect(tabRefs.every((r) => r.sectionKind === "features")).toBe(true);
    expect(tabsRes.content.some((c) => c.type === "image")).toBe(false);

    // Pixel-measured theme counts cover all curated heroes (no premature 30-item cap) and never misclassify
    // light Bits UI as dark or dark React Email as light.
    const totalCuratedHeroes = SECTIONS.filter((s) => s.kind === "hero").length;
    const darkHeroRes = (
      await call({
        pattern: "landing",
        mode: "website",
        theme: "dark",
        limit: 6,
        includeImages: false,
      })
    ).result;
    const darkHeroes = darkHeroRes.structuredContent.references as Array<{
      screen: string;
      theme: string;
      relaxed?: boolean;
    }>;
    expect(darkHeroes.every((r) => r.theme === "dark" && !r.relaxed)).toBe(true);
    expect(darkHeroes.some((r) => r.screen === "bits-ui-widget-hero")).toBe(false);
    expect(
      (res.structuredContent.exactCount as number) +
        (darkHeroRes.structuredContent.exactCount as number),
    ).toBe(totalCuratedHeroes);

    const lightCodeRes = (
      await call({
        pattern: "landing",
        mode: "website",
        section: "code",
        theme: "light",
        limit: 6,
        includeImages: false,
      })
    ).result;
    const lightCode = lightCodeRes.structuredContent.references as Array<{
      screen: string;
      theme: string;
      relaxed?: boolean;
    }>;
    expect(lightCode.some((r) => r.screen === "react-email-code-split" && !r.relaxed)).toBe(false);

    // mode=platform never bridges into website landing sections
    const platRes = (await call({ pattern: "landing", mode: "platform" })).result;
    expect(platRes.structuredContent.references).toEqual([]);
    expect(platRes.structuredContent.exactCount).toBe(0);

    // section filter on a non-landing pattern is rejected clearly
    const badSection = (await call({ pattern: "dashboard", section: "hero" })).result;
    expect(badSection.isError).toBe(true);

    // kesai://references/landing is listed in resources/list when DB is configured
    const listRes = await app.request(
      "/mcp",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "resources/list" }),
      },
      TEST_ENV,
    );
    const listed = (await listRes.json()) as {
      result: { resources: Array<{ uri: string }> };
    };
    expect(listed.result.resources.some((r) => r.uri === "kesai://references/landing")).toBe(true);
  });

  test("bridges product patterns (chat, search, auth, onboarding) into curated OSS product screens with UX rules and inline images", async () => {
    const fakeWebp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38,
      0x20,
    ]);
    const customFetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/screens/") && url.endsWith(".webp")) {
        return new Response(fakeWebp, { status: 200, headers: { "content-type": "image/webp" } });
      }
      return new Response("not found", { status: 404 });
    }) as typeof fetch;

    const app = createApp({
      catalog: () => fixtureCatalog(),
      sites: () => createMemorySites({ sites: [], screens: [], parts: [] }),
      fetch: customFetch,
    });

    const call = async (args: Record<string, unknown>) => {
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
            params: { name: "find_references", arguments: args },
          }),
        },
        TEST_ENV,
      );
      expect(res.status).toBe(200);
      return (await res.json()) as {
        result: {
          content: Array<{ type: string; text?: string; mimeType?: string }>;
          structuredContent: Record<string, unknown>;
        };
      };
    };

    const chat = (await call({ pattern: "chat", limit: 3 })).result;
    const chatRefs = chat.structuredContent.references as Array<{
      screen: string;
      kesaiUrl: string;
      uxMechanics: string[];
    }>;
    expect(chatRefs.length).toBe(3);
    expect(chatRefs.every((r) => r.kesaiUrl.startsWith("https://kesai.test/screens/"))).toBe(true);
    expect(chatRefs.every((r) => r.uxMechanics.length >= 2)).toBe(true);
    expect(chat.content.filter((c) => c.type === "image").length).toBe(3);
    expect((chat.structuredContent.uxRules as unknown[]).length).toBeGreaterThanOrEqual(3);

    // "onboarding" AND its playbook alias "form" both resolve into curated onboarding screens + onboarding UX rules
    for (const pat of ["onboarding", "form"]) {
      const onboarding = (await call({ pattern: pat, limit: 3, includeImages: false })).result;
      const onboardRefs = onboarding.structuredContent.references as Array<{ screen: string }>;
      expect(onboardRefs.length).toBe(3);
      expect(
        (onboarding.structuredContent.uxRules as Array<{ id: string }>).some((u) =>
          u.id.startsWith("onboarding-"),
        ),
      ).toBe(true);
    }

    // "search" + "auth" both have exact matches now
    const search = (await call({ pattern: "search", limit: 4, includeImages: false })).result;
    expect((search.structuredContent.references as unknown[]).length).toBe(4);
    const auth = (await call({ pattern: "auth", limit: 4, includeImages: false })).result;
    expect((auth.structuredContent.references as unknown[]).length).toBe(4);
  });

  test("mixed-source ranking: exact curated dark matches beat relaxed light DB results at limit 1 and limit 2", async () => {
    const oneLightDash = createMemorySites({
      sites: [site("umami", 10)],
      screens: [
        screen(
          "umami",
          "overview",
          reference({
            patterns: ["dashboard"],
            mode: "platform",
            density: "balanced",
            themes: ["light"],
          }),
          false,
        ),
      ],
      parts: [],
    });
    const { call } = setup(() => oneLightDash);
    const r1 = await call({ pattern: "dashboard", theme: "dark", limit: 1, includeImages: false });
    const refs1 = r1.structuredContent.references as Array<{ theme: string; relaxed?: boolean }>;
    expect(refs1).toHaveLength(1);
    expect(refs1[0]?.theme).toBe("dark");
    expect(refs1[0]?.relaxed).toBeUndefined();
    expect(r1.structuredContent.exactCount).toBeGreaterThanOrEqual(5);

    const r2 = await call({ pattern: "dashboard", theme: "dark", limit: 2, includeImages: false });
    const refs2 = r2.structuredContent.references as Array<{ theme: string; relaxed?: boolean }>;
    expect(refs2).toHaveLength(2);
    expect(refs2.every((r) => r.theme === "dark" && !r.relaxed)).toBe(true);
    expect(r2.structuredContent.exactCount).toBe(r1.structuredContent.exactCount);
  });

  test("pickReferences never lets a relaxed screen displace an exact match and exactCount honors imageDark", async () => {
    const sites = createMemorySites({
      sites: [site("alpha", 10), site("beta", 20)],
      screens: [
        // Three exact dark calendar screens on one product + one light calendar screen on another
        screen("alpha", "cal-1", reference({ patterns: ["calendar"], themes: ["light"] }), true),
        screen("alpha", "cal-2", reference({ patterns: ["calendar"], themes: ["dark"] }), true),
        screen("alpha", "cal-3", reference({ patterns: ["calendar"], themes: ["dark"] }), true),
        screen(
          "beta",
          "cal-light",
          reference({ patterns: ["calendar"], themes: ["light"] }),
          false,
        ),
      ],
      parts: [],
    });
    const all = await sites.listReferences();
    const picked = pickReferences(all, { pattern: "calendar", theme: "dark", limit: 3 });
    expect(picked).toHaveLength(3);
    expect(picked.every((p) => p.exact && p.record.site.slug === "alpha")).toBe(true);

    // A screen with imageDark but themes: ["light"] still counts as exact dark in exactCount
    const { call } = setup(() =>
      createMemorySites({
        sites: [site("alpha", 10)],
        screens: [
          screen(
            "alpha",
            "cal-dark-img",
            reference({ patterns: ["calendar"], themes: ["light"] }),
            true,
          ),
        ],
        parts: [],
      }),
    );
    const res = await call({ pattern: "calendar", theme: "dark", limit: 2, includeImages: false });
    expect(res.structuredContent.references).toHaveLength(1);
    expect(res.structuredContent.references[0]?.relaxed).toBeUndefined();
    expect(res.structuredContent.exactCount).toBe(1);
  });
});

import { describe, expect, test } from "bun:test";
import type { Preview } from "@cc/db";
import { createApp } from "./app.ts";
import {
  type ComponentRecord,
  cachedMcpRead,
  clearMcpReadCache,
  createDbCatalog,
  EMPTY_FACTS,
  emptyCatalog,
  escapeLike,
  fetchSourceFiles,
  kesaiUrls,
  type LibraryRecord,
  likePattern,
  parseComponentId,
  previewAssetUrl,
  searchTokenGroups,
  searchTokens,
  toComponentRecord,
  typeSlug,
} from "./data.ts";
import { connectionString, dbCacheScope, siteConfig } from "./env.ts";
import { createMemoryCatalog } from "./memory-catalog.ts";
import { analyzeComponentSource } from "./server.ts";
import { PREVIEW_ORIGIN, TEST_ENV } from "./testing.ts";

const ORIGIN = "https://previews.kesai.dev";

describe("escapeLike", () => {
  test("escapes %, _ and backslash", () => {
    expect(escapeLike("100%_a\\b")).toBe("100\\%\\_a\\\\b");
    expect(likePattern("50%")).toBe("%50\\%%");
    expect(escapeLike("plain")).toBe("plain");
  });
});

describe("search helpers", () => {
  test("searchTokens dedupes, lowercases and caps", () => {
    expect(searchTokens("  Date  picker, DATE ")).toEqual(["date", "picker"]);
    expect(searchTokens("a b c d e f g h")).toHaveLength(6);
  });

  test("typeSlug normalises human labels", () => {
    expect(typeSlug("Date Picker")).toBe("date-picker");
    expect(typeSlug("data_table")).toBe("data-table");
    expect(typeSlug("<script>")).toBe("script");
  });

  test("parseComponentId", () => {
    expect(parseComponentId("shadcn/button")).toEqual({ lib: "shadcn", item: "button" });
    expect(parseComponentId("lib/blocks/hero")).toEqual({ lib: "lib", item: "blocks/hero" });
    for (const bad of ["nope", "/x", "x/", "x/../y", "x//y", "x/./y"]) {
      expect(parseComponentId(bad)).toBeNull();
    }
  });
});

describe("previewAssetUrl", () => {
  test("resolves relative paths on the preview origin", () => {
    expect(previewAssetUrl(ORIGIN, "shadcn/src/button.json")).toBe(
      "https://previews.kesai.dev/shadcn/src/button.json",
    );
    expect(previewAssetUrl(ORIGIN, "/shadcn/x.json")).toBe(
      "https://previews.kesai.dev/shadcn/x.json",
    );
    expect(previewAssetUrl(`${ORIGIN}/`, "a.json")).toBe("https://previews.kesai.dev/a.json");
  });

  test("accepts absolute URLs only on the same origin", () => {
    expect(previewAssetUrl(ORIGIN, "https://previews.kesai.dev/a.json")).toBe(
      "https://previews.kesai.dev/a.json",
    );
    for (const bad of [
      "https://evil.example/a.json",
      "http://previews.kesai.dev/a.json",
      "https://previews.kesai.dev.evil.example/a.json",
      "https://previews.kesai.dev@evil.example/a.json",
      "//evil.example/a.json",
      "javascript:alert(1)",
      "data:application/json,{}",
      "file:///etc/passwd",
    ]) {
      expect(previewAssetUrl(ORIGIN, bad)).toBeNull();
    }
  });

  test("returns null for empty input or a bad origin", () => {
    expect(previewAssetUrl(ORIGIN, null)).toBeNull();
    expect(previewAssetUrl(ORIGIN, "")).toBeNull();
    expect(previewAssetUrl("not a url", "a.json")).toBeNull();
  });

  test("`..` cannot climb out of the origin", () => {
    expect(previewAssetUrl(ORIGIN, "../../escape.json")).toBe(
      "https://previews.kesai.dev/escape.json",
    );
  });
});

describe("kesaiUrls", () => {
  const urls = kesaiUrls("https://kesai.dev/");
  test("encodes every dynamic segment", () => {
    expect(urls.compare("date picker")).toBe("https://kesai.dev/compare/date%20picker");
    expect(urls.library("a/b?c")).toBe("https://kesai.dev/libraries/a%2Fb%3Fc");
    expect(urls.component("my lib", "blocks/hero #1")).toBe(
      "https://kesai.dev/c/my%20lib/blocks/hero%20%231",
    );
    expect(urls.shortlist("x&y")).toBe("https://kesai.dev/shortlist?list=x%26y");
  });
});

describe("env helpers", () => {
  test("siteConfig falls back to Kesai defaults and strips trailing slashes", () => {
    expect(siteConfig(undefined)).toEqual({
      siteName: "Kesai",
      siteUrl: "https://kesai.dev",
      previewOrigin: "https://previews.kesai.dev",
    });
    expect(
      siteConfig({ SITE_URL: "https://x.dev/", PREVIEW_ORIGIN: "javascript:1" }),
    ).toMatchObject({
      siteUrl: "https://x.dev",
      previewOrigin: "https://previews.kesai.dev",
    });
  });

  test("connectionString prefers Hyperdrive", () => {
    expect(connectionString({})).toBeNull();
    expect(connectionString({ DATABASE_URL: " " })).toBeNull();
    expect(connectionString({ DATABASE_URL: "postgres://a" })).toBe("postgres://a");
    expect(
      connectionString({
        DATABASE_URL: "postgres://a",
        HYPERDRIVE: { connectionString: "postgres://h" },
      }),
    ).toBe("postgres://h");
  });

  test("createDbCatalog without a connection is the empty catalog", () => {
    expect(createDbCatalog({})).toBe(emptyCatalog);
    expect(createDbCatalog({ DATABASE_URL: "postgres://a" }).configured).toBe(true);
  });

  test("dbCacheScope stays stable across per-request Hyperdrive credentials and strips DATABASE_URL secrets", () => {
    expect(
      dbCacheScope({
        HYPERDRIVE: { connectionString: "postgres://user:nonce_req_1@127.0.0.1:5432/postgres" },
      }),
    ).toBe("hyperdrive");
    expect(
      dbCacheScope({
        HYPERDRIVE: { connectionString: "postgres://user:nonce_req_2@127.0.0.2:5433/postgres" },
      }),
    ).toBe("hyperdrive");
    const dbKey = dbCacheScope({
      DATABASE_URL: "postgres://secretuser:supersecret@db.example.com:5432/kesai?sslmode=require",
    });
    expect(dbKey).toBe("db:db.example.com:5432/kesai");
    expect(dbKey).not.toContain("supersecret");
    expect(dbKey).not.toContain("secretuser");
  });

  test("cachedMcpRead caches resolved values without sharing in-flight promises or errors", async () => {
    clearMcpReadCache();
    let calls = 0;
    const loader = async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 15));
      return { n: calls };
    };
    // Concurrent cold calls each run their own I/O (safe across Cloudflare Workers requests)
    const [a, b] = await Promise.all([
      cachedMcpRead("k1", loader, 5_000),
      cachedMcpRead("k1", loader, 5_000),
    ]);
    expect(calls).toBe(2);
    expect(a.n).toBeGreaterThanOrEqual(1);
    expect(b.n).toBeGreaterThanOrEqual(1);

    // Subsequent warm call hits the cached resolved value with 0 extra loads
    const c = await cachedMcpRead("k1", loader, 5_000);
    expect(calls).toBe(2);
    expect(c).toEqual(b);

    // Errors are never cached
    let errCalls = 0;
    await expect(
      cachedMcpRead(
        "k_err",
        async () => {
          errCalls += 1;
          throw new Error("transient");
        },
        5_000,
      ),
    ).rejects.toThrow("transient");
    const recovered = await cachedMcpRead(
      "k_err",
      async () => {
        errCalls += 1;
        return "ok";
      },
      5_000,
    );
    expect(errCalls).toBe(2);
    expect(recovered).toBe("ok");
  });
});

describe("fetchSourceFiles", () => {
  const json = (body: unknown, init?: ResponseInit) =>
    new Response(JSON.stringify(body), {
      headers: { "content-type": "application/json" },
      ...init,
    });
  const files = { files: [{ path: "a.tsx", content: "x" }] };

  test("fetches and validates source JSON on the preview origin", async () => {
    const seen: { url: string; init?: RequestInit }[] = [];
    const result = await fetchSourceFiles(ORIGIN, "lib/src/a.json", {
      fetch: (async (url: string, init?: RequestInit) => {
        seen.push({ url, init });
        return json(files);
      }) as unknown as typeof fetch,
    });
    expect(result).toEqual({ ok: true, files: files.files });
    expect(seen).toHaveLength(1);
    expect(seen[0]?.url).toBe("https://previews.kesai.dev/lib/src/a.json");
    expect(seen[0]?.init?.redirect).toBe("manual");
    expect(seen[0]?.init?.signal).toBeInstanceOf(AbortSignal);
  });

  test("never fetches cross-origin URLs", async () => {
    let called = false;
    const result = await fetchSourceFiles(ORIGIN, "https://evil.example/a.json", {
      fetch: (async () => {
        called = true;
        return json(files);
      }) as unknown as typeof fetch,
    });
    expect(called).toBe(false);
    expect(result).toEqual({
      ok: false,
      reason: "Source URL is not on the Kesai preview origin; refusing to fetch.",
    });
  });

  test("reports a missing source path", async () => {
    expect(await fetchSourceFiles(ORIGIN, null)).toEqual({
      ok: false,
      reason: "No source bundle is published for this component.",
    });
  });

  test("treats redirects and errors as unavailable", async () => {
    const redirect = await fetchSourceFiles(ORIGIN, "a.json", {
      fetch: (async () =>
        new Response(null, {
          status: 302,
          headers: { location: "https://evil.example" },
        })) as unknown as typeof fetch,
    });
    expect(redirect).toEqual({ ok: false, reason: "Source bundle unavailable (HTTP 302)." });
    const thrown = await fetchSourceFiles(ORIGIN, "a.json", {
      fetch: (async () => {
        throw new TypeError("network down");
      }) as unknown as typeof fetch,
    });
    expect(thrown).toEqual({ ok: false, reason: "Source bundle could not be fetched." });
  });

  test("enforces the size limit via content-length and while streaming", async () => {
    const declared = await fetchSourceFiles(ORIGIN, "a.json", {
      maxBytes: 100,
      fetch: (async () =>
        new Response("{}", { headers: { "content-length": "5000" } })) as unknown as typeof fetch,
    });
    expect(declared).toEqual({ ok: false, reason: "Source bundle exceeds 100 bytes." });

    const big = JSON.stringify({ files: [{ path: "a", content: "x".repeat(600 * 1024) }] });
    const streamed = await fetchSourceFiles(ORIGIN, "a.json", {
      fetch: (async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              const bytes = new TextEncoder().encode(big);
              for (let i = 0; i < bytes.length; i += 64 * 1024) {
                controller.enqueue(bytes.slice(i, i + 64 * 1024));
              }
              controller.close();
            },
          }),
        )) as unknown as typeof fetch,
    });
    expect(streamed).toEqual({ ok: false, reason: "Source bundle exceeds 512 KB." });
  });

  test("times out slow responses", async () => {
    const result = await fetchSourceFiles(ORIGIN, "a.json", {
      timeoutMs: 20,
      fetch: ((_url: string, init?: RequestInit) =>
        new Promise((_, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        })) as unknown as typeof fetch,
    });
    expect(result).toEqual({ ok: false, reason: "Source bundle fetch timed out." });
  });

  test("rejects malformed bundles", async () => {
    const notJson = await fetchSourceFiles(ORIGIN, "a.json", {
      fetch: (async () => new Response("<html>")) as unknown as typeof fetch,
    });
    expect(notJson).toEqual({ ok: false, reason: "Source bundle is not valid JSON." });
    const wrongShape = await fetchSourceFiles(ORIGIN, "a.json", {
      fetch: (async () => json({ files: [] })) as unknown as typeof fetch,
    });
    expect(wrongShape).toEqual({ ok: false, reason: "Source bundle has an unexpected format." });
  });
});

// ---------------------------------------------------------------------------------------------
// Wave 3 MCP DX Overhaul tests

function makeLib(slug: string, name: string, featured = false): LibraryRecord {
  return {
    slug,
    name,
    description: `${name} components`,
    adapter: "registry",
    framework: "react",
    licence: "MIT",
    licenceClass: "osi",
    stars: 10_000,
    itemCount: 20,
    previewCount: 1,
    featured,
    homepage: `https://${slug}.example`,
    repo: null,
    author: `${name} team`,
    archived: false,
  };
}

function makeComp(
  id: string,
  library: LibraryRecord,
  extra: Partial<ComponentRecord> & Pick<ComponentRecord, "componentType" | "title">,
): ComponentRecord {
  const [lib = "", item = ""] = id.split("/");
  return {
    id,
    lib,
    item,
    description: null,
    adapter: library.adapter,
    library: library.name,
    libraryStars: library.stars,
    framework: library.framework,
    featured: library.featured,
    licence: library.licence,
    licenceClass: library.licenceClass,
    author: library.author,
    homepage: library.homepage,
    sizeKB: 3.2,
    sizeTotalKB: 8.5,
    facts: { ...EMPTY_FACTS, primitives: ["Radix UI"], filesAdded: 1 },
    installCmd: `npx shadcn@latest add ${id}`,
    previewPath: `${id}/index.html`,
    sourceFile: `${lib}/src/${item}.json`,
    cardLight: `${lib}/cards/${item}-light.webp`,
    cardDark: `${lib}/cards/${item}-dark.webp`,
    thumbLight: `${lib}/thumbs/${item}-light.webp`,
    thumbDark: `${lib}/thumbs/${item}-dark.webp`,
    ...extra,
  };
}

function dxCatalog() {
  const magicui = makeLib("magicui", "Magic UI", true);
  const affectui = makeLib("affectui", "Affect UI");
  const componentry = makeLib("componentry", "Componentry");
  const tailark = makeLib("tailark", "Tailark");
  const shadcn = makeLib("shadcn", "shadcn/ui", true);

  const components: ComponentRecord[] = [
    makeComp("tailark/hero-01", tailark, {
      componentType: "hero",
      title: "Hero Section",
      description: "Marketing hero banner with headline and CTA buttons.",
    }),
    makeComp("magicui/hero-video-dialog", magicui, {
      componentType: "hero",
      title: "Hero Video Dialog",
      description: "Landing video showcase dialog.",
    }),
    makeComp("magicui/bento-grid", magicui, {
      componentType: "bento",
      title: "Bento Grid",
      description: "Responsive bento layout for highlighting product features.",
    }),
    makeComp("magicui/bento-demo", magicui, {
      componentType: "bento",
      title: "Bento Demo",
      description: "Full bento feature showcase.",
    }),
    makeComp("tailark/feature-cards", tailark, {
      componentType: "feature",
      title: "Feature Cards",
      description: "Three-column feature cards.",
      cardLight: null,
      cardDark: null,
      thumbLight: "tailark/thumbs/feature-cards-light.webp",
      thumbDark: null,
    }),
    makeComp("shadcn/pricing-table", shadcn, {
      componentType: "pricing",
      title: "Pricing Table",
      description: "Tiered SaaS subscription plans comparison.",
    }),
    makeComp("tailark/pricing-cards", tailark, {
      componentType: "pricing",
      title: "Pricing Plans",
      description: "Three subscription tiers with monthly/annual toggle.",
    }),
    makeComp("shadcn/data-table", shadcn, {
      componentType: "data-table",
      title: "Data Table",
      description: "Sortable, filterable table built with TanStack Table.",
    }),
    makeComp("affectui/number-ticker", affectui, {
      componentType: "marquee",
      title: "Number Ticker",
      description: "Animated numeric counter for live KPI metrics.",
    }),
    makeComp("magicui/marquee", magicui, {
      componentType: "marquee",
      title: "Logo Marquee",
      description: "Infinite horizontal scrolling logo strip.",
    }),
    makeComp("componentry/text-morph", componentry, {
      componentType: "text-effect",
      title: "Text Morph",
      description: "Smoothly morphs between strings.",
      cardLight: "https://evil.example/steal.webp",
      cardDark: null,
      thumbLight: null,
      thumbDark: null,
    }),
  ];

  return createMemoryCatalog({
    libraries: [magicui, affectui, componentry, tailark, shadcn],
    components,
    shortlists: [
      {
        slug: "launch-kit",
        title: "Launch Kit",
        isPublic: true,
        previewIds: ["magicui/bento-grid", "tailark/feature-cards"],
      },
    ],
  });
}

function makeToolCaller(sources: Record<string, unknown> = {}) {
  const app = createApp({
    catalog: () => dxCatalog(),
    fetch: (async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const body = sources[url];
      if (!body) return new Response("not found", { status: 404 });
      return new Response(JSON.stringify(body), {
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch,
  });
  let rpcId = 1;
  return async (name: string, args: Record<string, unknown> = {}) => {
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
          id: rpcId++,
          method: "tools/call",
          params: { name, arguments: args },
        }),
      },
      TEST_ENV,
    );
    expect(res.status).toBe(200);
    // biome-ignore lint/suspicious/noExplicitAny: structured tool output.
    const body = (await res.json()) as any;
    return body.result as {
      isError?: boolean;
      content: { type: string; text: string }[];
      // biome-ignore lint/suspicious/noExplicitAny: structured tool output.
      structuredContent?: any;
    };
  };
}

describe("natural-language search & type alias discovery", () => {
  test("searchTokenGroups strips stopwords, expands synonyms, dedupes groups and falls back if all stopwords", () => {
    expect(searchTokenGroups("hero section landing page")).toEqual([["hero", "landing"]]);
    expect(searchTokenGroups("feature section bento grid")).toEqual([
      ["feature"],
      ["bento", "feature", "grid", "card"],
      ["grid"],
    ]);
    expect(searchTokenGroups("pricing table plans")).toEqual([
      ["pricing", "plan"],
      ["table", "data-table", "pricing"],
      ["plans", "pricing", "plan"],
    ]);
    expect(searchTokenGroups("popup")).toEqual([["popup", "modal", "dialog"]]);
    expect(searchTokenGroups("number ticker counter")).toEqual([
      ["number", "ticker", "counter", "stat", "marquee"],
    ]);
    // Object built-ins are plain words, not synonym entries (fast-check found "__proto__" crashing).
    expect(searchTokenGroups("__proto__")).toEqual([["__proto__"]]);
    expect(searchTokenGroups("constructor tostring")).toEqual([["constructor"], ["tostring"]]);
    // All-stopword queries keep original tokens rather than returning empty.
    expect(searchTokenGroups("ui kit")).toEqual([["ui"], ["kit"]]);
  });

  test("natural-language queries return ranked hits instead of zero results", async () => {
    const catalog = dxCatalog();

    const hero = await catalog.searchComponents({ query: "hero section landing page", limit: 10 });
    expect(hero.map((c) => c.id)).toEqual(["magicui/hero-video-dialog", "tailark/hero-01"]);

    const bento = await catalog.searchComponents({
      query: "feature section bento grid",
      limit: 10,
    });
    expect(bento.length).toBeGreaterThanOrEqual(3);
    // Tier 1 exact-all-groups hit (`magicui/bento-grid` has feature + bento + grid) ranks first.
    expect(bento[0]?.id).toBe("magicui/bento-grid");
    expect(bento.map((c) => c.id)).toContain("tailark/feature-cards");

    const pricing = await catalog.searchComponents({ query: "pricing table plans", limit: 10 });
    expect(pricing.map((c) => c.id)).toContain("shadcn/pricing-table");
    expect(pricing.map((c) => c.id)).toContain("tailark/pricing-cards");
    // Pricing Table matches both pricing & table directly in title/item.
    expect(pricing[0]?.id).toBe("shadcn/pricing-table");

    // Exact spelling is never dropped by synonym expansion (e.g. a component titled "Popup").
    const popupCatalog = createMemoryCatalog({
      libraries: [
        {
          slug: "acmelib",
          name: "Acme UI",
          description: null,
          adapter: "registry",
          framework: "react",
          licence: "MIT",
          licenceClass: "osi",
          stars: 100,
          itemCount: 1,
          previewCount: 1,
          featured: true,
          homepage: null,
          repo: null,
          author: null,
          archived: false,
        },
      ],
      components: [
        {
          id: "acmelib/popup",
          lib: "acmelib",
          item: "popup",
          title: "Popup",
          description: "Anchored floating surface.",
          componentType: "popover",
          adapter: "registry",
          library: "Acme UI",
          libraryStars: 100,
          framework: "react",
          featured: true,
          licence: "MIT",
          licenceClass: "osi",
          author: null,
          homepage: null,
          sizeKB: 3,
          sizeTotalKB: 12,
          facts: EMPTY_FACTS,
          installCmd: null,
          previewPath: "acmelib/p/popup.html",
          sourceFile: null,
        },
      ],
    });
    const popupHits = await popupCatalog.searchComponents({ query: "popup", limit: 5 });
    expect(popupHits.map((c) => c.id)).toEqual(["acmelib/popup"]);

    const ticker = await catalog.searchComponents({ query: "number ticker counter", limit: 10 });
    expect(ticker[0]?.id).toBe("affectui/number-ticker");
    expect(ticker.map((c) => c.id)).toContain("magicui/marquee");

    const counterOnly = await catalog.searchComponents({ query: "counter", limit: 10 });
    expect(counterOnly[0]?.id).toBe("affectui/number-ticker");
  });

  test("compare_components resolves curated type aliases and suggests matches on unknown types", async () => {
    const call = makeToolCaller();

    const counter = await call("compare_components", { type: "counter" });
    expect(counter.isError).toBeUndefined();
    expect(counter.structuredContent.type).toBe("marquee");
    expect(counter.structuredContent.resolvedFrom).toBe("counter");
    expect(counter.structuredContent.components.map((c: { id: string }) => c.id)).toContain(
      "affectui/number-ticker",
    );
    expect(counter.content[0]?.text).toContain("resolved from `counter`");

    const heroAlias = await call("compare_components", { type: "hero-section" });
    expect(heroAlias.isError).toBeUndefined();
    expect(heroAlias.structuredContent.type).toBe("hero");

    const bentoAlias = await call("compare_components", { type: "bento-grid" });
    expect(bentoAlias.isError).toBeUndefined();
    expect(bentoAlias.structuredContent.type).toBe("bento");

    const pricingAlias = await call("compare_components", { type: "pricing-table" });
    expect(pricingAlias.isError).toBeUndefined();
    expect(pricingAlias.structuredContent.type).toBe("pricing");

    // Unaliased slug with matching search hits gives actionable component/type suggestions.
    const suggestion = await call("compare_components", { type: "morph" });
    expect(suggestion.isError).toBe(true);
    expect(suggestion.content[0]?.text).toContain("componentry/text-morph");
    expect(suggestion.content[0]?.text).toContain("text-effect");
    expect(suggestion.content[0]?.text).toContain("kesai://types");
  });

  test("compare_components resolves table, command, and navigation-menu aliases to canonical types", async () => {
    const shadcn = makeLib("shadcn", "shadcn/ui", true);
    const catalog = createMemoryCatalog({
      libraries: [shadcn],
      components: [
        makeComp("shadcn/table", shadcn, {
          componentType: "data-table",
          title: "Table",
          description: "Responsive data table.",
        }),
        makeComp("shadcn/command", shadcn, {
          componentType: "command-menu",
          title: "Command",
          description: "Command palette menu.",
        }),
        makeComp("shadcn/navigation-menu", shadcn, {
          componentType: "navbar",
          title: "Navigation Menu",
          description: "Top navigation header bar.",
        }),
        makeComp("shadcn/toggle-group", shadcn, {
          componentType: "toolbar",
          title: "Toggle Group",
          description: "Segmented toggle button group.",
        }),
      ],
    });
    const app = createApp({ catalog: () => catalog });
    let id = 1;
    const call = async (type: string) => {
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
            id: id++,
            method: "tools/call",
            params: { name: "compare_components", arguments: { type } },
          }),
        },
        TEST_ENV,
      );
      expect(res.status).toBe(200);
      // biome-ignore lint/suspicious/noExplicitAny: structured tool output.
      return ((await res.json()) as any).result;
    };

    const tableRes = await call("table");
    expect(tableRes.isError).toBeUndefined();
    expect(tableRes.structuredContent.type).toBe("data-table");
    expect(tableRes.structuredContent.resolvedFrom).toBe("table");

    const commandRes = await call("command");
    expect(commandRes.isError).toBeUndefined();
    expect(commandRes.structuredContent.type).toBe("command-menu");
    expect(commandRes.structuredContent.resolvedFrom).toBe("command");

    const navMenuRes = await call("navigation-menu");
    expect(navMenuRes.isError).toBeUndefined();
    expect(navMenuRes.structuredContent.type).toBe("navbar");
    expect(navMenuRes.structuredContent.resolvedFrom).toBe("navigation-menu");

    const toggleGroupRes = await call("toggle-group");
    expect(toggleGroupRes.isError).toBeUndefined();
    expect(toggleGroupRes.structuredContent.type).toBe("toolbar");
    expect(toggleGroupRes.structuredContent.resolvedFrom).toBe("toggle-group");
  });
});

describe("static preview images on component tools", () => {
  test("toComponentRecord maps cardLight/cardDark/thumbLight/thumbDark with null defaults", () => {
    const row = {
      id: "shadcn/button",
      librarySlug: "shadcn",
      itemName: "button",
      title: "Button",
      description: null,
      componentType: "button",
      role: null,
      adapter: "registry",
      previewPath: "shadcn/button/index.html",
      thumbLight: "shadcn/thumbs/button-light.webp",
      thumbDark: null,
      thumbPhone: null,
      cardLight: "shadcn/cards/button-light.webp",
      cardDark: "shadcn/cards/button-dark.webp",
      heightDesktop: null,
      heightPhone: null,
      sizeTotalGzipKb: 2,
      sizeIncrementalGzipKb: 1,
      facts: null,
      credit: null,
      tone: null,
      installCmd: null,
      sourceFile: null,
      autoOpen: false,
      frame: null,
      updatedAt: new Date(),
    } satisfies Preview;
    const rec = toComponentRecord(row, null);
    expect(rec.cardLight).toBe("shadcn/cards/button-light.webp");
    expect(rec.cardDark).toBe("shadcn/cards/button-dark.webp");
    expect(rec.thumbLight).toBe("shadcn/thumbs/button-light.webp");
    expect(rec.thumbDark).toBeNull();
  });

  test("search_components, compare_components, get_library, and get_shortlist expose imageLight/imageDark and markdown links", async () => {
    const call = makeToolCaller();

    const searched = await call("search_components", { query: "feature section bento grid" });
    const bento = searched.structuredContent.components.find(
      (c: { id: string }) => c.id === "magicui/bento-grid",
    );
    expect(bento).toMatchObject({
      imageLight: `${PREVIEW_ORIGIN}/magicui/cards/bento-grid-light.webp`,
      imageDark: `${PREVIEW_ORIGIN}/magicui/cards/bento-grid-dark.webp`,
      thumbLight: `${PREVIEW_ORIGIN}/magicui/thumbs/bento-grid-light.webp`,
      thumbDark: `${PREVIEW_ORIGIN}/magicui/thumbs/bento-grid-dark.webp`,
    });
    // Falls back to thumbLight when cardLight is null.
    const featureCards = searched.structuredContent.components.find(
      (c: { id: string }) => c.id === "tailark/feature-cards",
    );
    expect(featureCards.imageLight).toBe(
      `${PREVIEW_ORIGIN}/tailark/thumbs/feature-cards-light.webp`,
    );
    expect(featureCards.imageDark).toBeUndefined();
    expect(searched.content[0]?.text).toContain(
      `[img](${PREVIEW_ORIGIN}/magicui/cards/bento-grid-light.webp)`,
    );
    expect(searched.content[0]?.text).toContain(
      `[dark](${PREVIEW_ORIGIN}/magicui/cards/bento-grid-dark.webp)`,
    );

    // Cross-origin cardLight URLs are rejected.
    const morph = await call("search_components", { query: "text morph" });
    expect(morph.structuredContent.components[0]?.imageLight).toBeUndefined();

    const compared = await call("compare_components", { type: "bento" });
    expect(compared.structuredContent.components[0]).toMatchObject({
      imageLight: `${PREVIEW_ORIGIN}/magicui/cards/bento-demo-light.webp`,
      imageDark: `${PREVIEW_ORIGIN}/magicui/cards/bento-demo-dark.webp`,
    });
    expect(compared.content[0]?.text).toContain("| Preview |");
    expect(compared.content[0]?.text).toContain(
      `[img](${PREVIEW_ORIGIN}/magicui/cards/bento-demo-light.webp)`,
    );

    const library = await call("get_library", { slug: "magicui" });
    const libBento = library.structuredContent.previews.find(
      (p: { id: string }) => p.id === "magicui/bento-grid",
    );
    expect(libBento.imageLight).toBe(`${PREVIEW_ORIGIN}/magicui/cards/bento-grid-light.webp`);
    expect(libBento.imageDark).toBe(`${PREVIEW_ORIGIN}/magicui/cards/bento-grid-dark.webp`);
    expect(library.content[0]?.text).toContain(
      `[img](${PREVIEW_ORIGIN}/magicui/cards/bento-grid-light.webp)`,
    );

    const shortlist = await call("get_shortlist", { slug: "launch-kit" });
    expect(shortlist.structuredContent.components[0]).toMatchObject({
      id: "magicui/bento-grid",
      imageLight: `${PREVIEW_ORIGIN}/magicui/cards/bento-grid-light.webp`,
      imageDark: `${PREVIEW_ORIGIN}/magicui/cards/bento-grid-dark.webp`,
    });
    expect(shortlist.structuredContent.components[1]).toMatchObject({
      id: "tailark/feature-cards",
      imageLight: `${PREVIEW_ORIGIN}/tailark/thumbs/feature-cards-light.webp`,
    });
    expect(shortlist.content[0]?.text).toContain(
      `[img](${PREVIEW_ORIGIN}/magicui/cards/bento-grid-light.webp)`,
    );
  });
});

describe("get_component_source size slicing & React 19 lint analysis", () => {
  test("analyzeComponentSource flags direct synchronous setState in useEffect and allows safe patterns", () => {
    const bad = analyzeComponentSource([
      {
        path: "components/text-morph.tsx",
        content: `
import { useEffect, useState } from "react";
export function TextMorph({ text }: { text: string }) {
  const [display, setDisplay] = useState(text);
  useEffect(() => {
    if (text !== display) {
      setDisplay(text);
    }
  }, [text, display]);
  return <span>{display}</span>;
}
`,
      },
    ]);
    expect(bad.lintClean).toBe(false);
    expect(bad.lintNotes).toHaveLength(1);
    expect(bad.lintNotes[0]).toContain("components/text-morph.tsx");
    expect(bad.lintNotes[0]).toContain("eslint-plugin-react-hooks v7");
    expect(bad.lintNotes[0]).toContain("useSyncExternalStore");

    const exprBad = analyzeComponentSource([
      {
        path: "components/mounted.tsx",
        content: `export function M() { useEffect(() => setMounted(true), []); return null; }`,
      },
    ]);
    expect(exprBad.lintClean).toBe(false);

    const safe = analyzeComponentSource([
      {
        path: "components/safe-hooks.tsx",
        content: `
import { useEffect, useState, useSyncExternalStore } from "react";
export function SafeHooks() {
  const width = useSyncExternalStore(
    (cb) => { window.addEventListener("resize", cb); return () => window.removeEventListener("resize", cb); },
    () => window.innerWidth,
    () => 1280,
  );
  const [ready, setReady] = useState(false);
  const [key, setKey] = useState("");
  useEffect(() => {
    // setCommentedOut(true)
    const msg = "setStringLiteral(true)";
    document.documentElement.setAttribute("data-ready", msg);
    const onKey = (e: KeyboardEvent) => setKey(e.key);
    window.addEventListener("keydown", onKey);
    const timer = setTimeout(() => setReady(true), 100);
    const raf = requestAnimationFrame(() => setReady(true));
    fetch("/api").then((r) => r.json()).then((d) => setKey(String(d)));
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      setReady(false);
    };
  }, []);
  return <div>{width}:{ready ? key : ""}</div>;
}
`,
      },
    ]);
    expect(safe.lintClean).toBe(true);
    expect(safe.lintNotes).toEqual([]);
  });

  test("auto-slices bundles over 24KB prioritizing non-demo files, supports summaryOnly and file/files filters", async () => {
    const bigDemoContent = Array.from(
      { length: 700 },
      (_, i) => `export const demoItem${i} = "sample bento demo card content row ${i}";`,
    ).join("\n");
    expect(bigDemoContent.length).toBeGreaterThan(24_000);

    const coreComponent = `export function BentoGrid({ children }: { children: React.ReactNode }) {\n  return <div className="grid">{children}</div>;\n}\n`;
    const utilsFile = `export const cn = (...classes: string[]) => classes.filter(Boolean).join(" ");\n`;
    const morphBad = `import { useEffect, useState } from "react";\nexport function TextMorph({ v }: { v: string }) {\n  const [s, setS] = useState(v);\n  useEffect(() => { setS(v); }, [v]);\n  return <span>{s}</span>;\n}\n`;

    const call = makeToolCaller({
      [`${PREVIEW_ORIGIN}/magicui/src/bento-demo.json`]: {
        files: [
          { path: "registry/example/bento-demo.tsx", content: bigDemoContent },
          { path: "components/magicui/bento-grid.tsx", content: coreComponent },
          { path: "lib/utils.ts", content: utilsFile },
        ],
      },
      [`${PREVIEW_ORIGIN}/componentry/src/text-morph.json`]: {
        files: [{ path: "components/text-morph.tsx", content: morphBad }],
      },
    });

    // 1. Default call on >24KB bundle auto-slices, keeping primary non-demo files and omitting giant demo.
    const sliced = await call("get_component_source", { id: "magicui/bento-demo" });
    expect(sliced.isError).toBeUndefined();
    expect(sliced.structuredContent.source.truncated).toBe(true);
    expect(sliced.structuredContent.source.totalChars).toBeGreaterThan(24_000);
    expect(sliced.structuredContent.source.lintClean).toBe(true);
    expect(sliced.structuredContent.source.filesManifest).toHaveLength(3);
    expect(sliced.structuredContent.source.filesManifest[0]).toMatchObject({
      path: "registry/example/bento-demo.tsx",
      isDemo: true,
    });
    expect(sliced.structuredContent.source.filePaths).toEqual([
      "components/magicui/bento-grid.tsx",
      "lib/utils.ts",
    ]);
    expect(sliced.structuredContent.source.omittedFiles).toEqual([
      "registry/example/bento-demo.tsx",
    ]);
    expect(sliced.content[0]?.text).toContain("Lint: clean");
    expect(sliced.content[0]?.text).toContain("Truncated to fit 24000 chars");
    expect(sliced.content[0]?.text).toContain(
      'get_component_source({ id: "magicui/bento-demo", file:',
    );

    // 2. summaryOnly returns manifest + lint facts without source body.
    const summary = await call("get_component_source", {
      id: "magicui/bento-demo",
      summaryOnly: true,
    });
    expect(summary.structuredContent.source.bundled).toBeNull();
    expect(summary.structuredContent.source.truncated).toBe(false);
    expect(summary.structuredContent.source.filesManifest).toHaveLength(3);
    expect(summary.content[0]?.text).not.toContain("```tsx");
    expect(summary.content[0]?.text).toContain("registry/example/bento-demo.tsx");

    // 3. file filter fetches exact or basename match without truncation.
    const single = await call("get_component_source", {
      id: "magicui/bento-demo",
      file: "bento-demo.tsx",
      format: "files",
    });
    expect(single.structuredContent.source.truncated).toBe(false);
    expect(single.structuredContent.source.files).toHaveLength(1);
    expect(single.structuredContent.source.files[0].path).toBe("registry/example/bento-demo.tsx");
    expect(single.structuredContent.source.files[0].content.length).toBe(bigDemoContent.length);

    // 4. files array filter fetches multiple selected files.
    const multi = await call("get_component_source", {
      id: "magicui/bento-demo",
      files: ["bento-grid.tsx", "utils.ts"],
      format: "files",
    });
    expect(multi.structuredContent.source.files.map((f: { path: string }) => f.path)).toEqual([
      "components/magicui/bento-grid.tsx",
      "lib/utils.ts",
    ]);

    // 5. Missing file returns error listing available paths.
    const missingFile = await call("get_component_source", {
      id: "magicui/bento-demo",
      file: "nonexistent.tsx",
    });
    expect(missingFile.isError).toBe(true);
    expect(missingFile.content[0]?.text).toContain("components/magicui/bento-grid.tsx");

    // 6. Single huge file over maxChars truncates cleanly at a line boundary.
    const hugeSingleCall = makeToolCaller({
      [`${PREVIEW_ORIGIN}/magicui/src/bento-grid.json`]: {
        files: [{ path: "components/magicui/bento-grid.tsx", content: bigDemoContent }],
      },
    });
    const lineTrunc = await hugeSingleCall("get_component_source", {
      id: "magicui/bento-grid",
      maxChars: 2000,
      format: "files",
    });
    expect(lineTrunc.structuredContent.source.truncated).toBe(true);
    expect(lineTrunc.structuredContent.source.files[0].content).toContain(
      "truncated at 2000 chars",
    );
    expect(lineTrunc.structuredContent.source.files[0].content.length).toBeLessThanOrEqual(2100);

    // 7. React 19 lint note surfaces in both structuredContent and Markdown header.
    const morphRes = await call("get_component_source", { id: "componentry/text-morph" });
    expect(morphRes.structuredContent.source.lintClean).toBe(false);
    expect(morphRes.structuredContent.source.lintNotes[0]).toContain("components/text-morph.tsx");
    expect(morphRes.content[0]?.text).toContain("eslint-plugin-react-hooks v7");
    expect(morphRes.content[0]?.text).toContain("check_design");
  });

  test("catalog tools include 1-line next-step scaffolding pointing toward check_design", async () => {
    const call = makeToolCaller();

    const libs = await call("list_libraries", {});
    expect(libs.content[0]?.text).toContain("get_design_playbook");
    expect(libs.content[0]?.text).toContain("check_design");

    const searched = await call("search_components", { query: "feature section bento grid" });
    expect(searched.content[0]?.text).toContain("get_component_source");
    expect(searched.content[0]?.text).toContain("check_design");

    const compared = await call("compare_components", { type: "bento" });
    expect(compared.content[0]?.text).toContain("get_component_source");
    expect(compared.content[0]?.text).toContain("check_design");
  });
});

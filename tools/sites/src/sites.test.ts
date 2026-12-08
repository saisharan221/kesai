import { describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { RECORDS_DIR } from "../../kits/src/build.ts";
import { loadKits } from "../../kits/src/manifest.ts";
import { POSTERS_DIR, posterSource } from "../../kits/src/poster.ts";
import {
  buildSite,
  cropRect,
  edgeTone,
  imageKey,
  logoTone,
  type Rows,
  shortHash,
} from "./build.ts";
import { candidatesFromManifest, openThumb } from "./candidates.ts";
import { lookDifference, looksLikeChallenge } from "./capture.ts";
import {
  checkSite,
  formatSite,
  imageFile,
  listSiteSlugs,
  loadSite,
  parseSite,
  type Site,
  screenSourceUrl,
} from "./content.ts";
import { overlapAt3 } from "./evaluate.ts";
import { featuresOf, similarity } from "./image.ts";
import { iconLinks, LOGO_SIZE, normaliseIcon, pngFromIco } from "./logo.ts";
import { diversify, rankCandidates } from "./match.ts";
import { CONTENT_DIR } from "./paths.ts";
import { planPublish } from "./publish.ts";

const isLoopback = (u: URL) => ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);

const solid = (r: number, g: number, b: number, width = 200, height = 120) =>
  sharp({ create: { width, height, channels: 3, background: { r, g, b } } });

/** A "UI-ish" image: flat background with horizontal rows, like a list or table. */
function rows(bg: number, fg: number, width = 240, height = 160) {
  const lines = Array.from({ length: 6 }, (_, i) => ({
    input: {
      create: {
        width: width - 40,
        height: 6,
        channels: 3 as const,
        background: { r: fg, g: fg, b: fg },
      },
    },
    left: 20,
    top: 20 + i * 22,
  }));
  return solid(bg, bg, bg, width, height).composite(lines);
}

function site(overrides: Partial<Site> = {}): Site {
  return parseSite({
    slug: "demo",
    name: "Demo",
    url: "https://demo.example",
    category: "analytics",
    summary: "A demo product used in tests only.",
    screens: [
      {
        slug: "home",
        title: "Home",
        url: "https://demo.example/",
        capturedAt: "2026-12-01T00:00:00.000Z",
        width: 1440,
        height: 900,
        variants: ["light"],
        parts: [
          {
            slug: "tabs",
            label: "Tabs",
            type: "tabs",
            box: { x: 0.1, y: 0.1, w: 0.3, h: 0.1 },
            status: "approved",
            matches: [{ id: "shadcn/tabs", score: 0.8 }],
          },
          { slug: "nav", label: "Nav", type: "sidebar", selector: "nav", status: "draft" },
        ],
      },
    ],
    ...overrides,
  });
}

/** The value, or a test failure: keeps the tests free of non-null assertions. */
function must<T>(value: T | undefined | null): T {
  if (value === undefined || value === null) throw new Error("expected a value");
  return value;
}

describe("content schema", () => {
  it("rejects claims without sources, unknown types and duplicate slugs", () => {
    const bad = (patch: (s: Record<string, unknown>) => void) => {
      const raw = JSON.parse(JSON.stringify(site()));
      patch(raw);
      return () => parseSite(raw);
    };
    expect(bad((s) => (s.builtWith as unknown[]).push({ name: "X", tag: "confirmed" }))).toThrow(
      /source URL/,
    );
    expect(
      bad((s) => {
        must(must((s.screens as { parts: { type: string }[] }[])[0]).parts[0]).type = "breadcrumbs";
      }),
    ).toThrow(/component type/);
    expect(
      bad((s) => {
        const screens = s.screens as { parts: unknown[] }[];
        must(screens[0]).parts.push(must(screens[0]).parts[0]);
      }),
    ).toThrow(/duplicate part/);
    expect(
      bad((s) => {
        must(must((s.screens as { parts: Record<string, unknown>[] }[])[0]).parts[1]).selector =
          undefined;
      }),
    ).toThrow(/selector/);
  });

  it("formats boxes and matches on one line, stable across round trips", () => {
    const text = formatSite(site());
    expect(text).toContain('"box": { "x": 0.1, "y": 0.1, "w": 0.3, "h": 0.1 }');
    expect(text).toContain('{ "id": "shadcn/tabs", "score": 0.8 }');
    expect(formatSite(parseSite(JSON.parse(text)))).toBe(text);
  });

  it("checks for screenshots, boxes, matches and review notes", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sites-"));
    const s = site();
    must(s.screens[0]).parts.push({
      ...must(must(s.screens[0]).parts[0]),
      slug: "weak",
      status: "hidden",
      matches: [],
    });
    must(must(s.screens[0]).parts[0]).matches = [];
    const messages = checkSite(s, dir).map((p) => p.message);
    expect(messages).toContain("home: missing light screenshot");
    expect(messages).toContain('home/nav: no box (capture did not find "nav")');
    expect(messages).toContain("home/tabs: approved without matches (or a noMatch reason)");
    expect(messages).toContain("home/weak: hidden without a review note");
  });

  it("requires tags on every screen and notes plus measured specs on approved references", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sites-"));
    const s = site();
    const screen = must(s.screens[0]);
    screen.patterns = [];
    screen.mode = undefined;
    screen.density = undefined;
    screen.reference = "approved";
    screen.why = ["Filters sit directly above the table they filter."];
    screen.specs = { typeSizes: [14], method: {} };
    const messages = checkSite(s, dir).map((p) => p.message);
    expect(messages).toContain("home: no screen pattern");
    expect(messages).toContain("home: no mode (platform or website)");
    expect(messages).toContain("home: no density (dense, balanced or airy)");
    expect(messages).toContain("home: approved reference needs 2–4 why notes");
    expect(messages).toContain("home: approved reference without measured specs");
    expect(messages).toContain("home: specs.typeSizes has no method (how it was obtained)");
  });

  it("rejects unknown patterns, repeated patterns and generic praise", () => {
    const withScreen = (patch: Record<string, unknown>) => {
      const raw = JSON.parse(formatSite(site()));
      Object.assign(raw.screens[0], patch);
      return () => parseSite(raw);
    };
    expect(withScreen({ patterns: ["spaceship"] })).toThrow();
    expect(withScreen({ patterns: ["table", "table"] })).toThrow(/repeats a pattern/);
    expect(withScreen({ why: ["A clean and modern layout everyone loves."] })).toThrow(/mechanism/);
    expect(withScreen({ patterns: ["table"], why: [] })).not.toThrow();
  });
});

describe("committed content", () => {
  const slugs = listSiteSlugs();

  it("has sites, none of them on hold or dropped", () => {
    expect(slugs.length).toBeGreaterThanOrEqual(8);
    for (const banned of [
      "notion",
      "figma",
      "atlassian",
      "attio",
      "pinterest",
      "affine",
      "github",
    ]) {
      expect(slugs).not.toContain(banned);
    }
  });

  for (const slug of slugs) {
    it(`${slug} is valid, captured, canonical and reviewed`, () => {
      const s = loadSite(slug);
      expect(checkSite(s)).toEqual([]);
      expect(fs.readFileSync(path.join(CONTENT_DIR, slug, "site.json"), "utf8")).toBe(
        formatSite(s),
      );
      for (const screen of s.screens) {
        // What the page credits the screen to: always a public https link, never the local instance.
        const source = new URL(screenSourceUrl(s, screen));
        expect(source.protocol).toBe("https:");
        expect(isLoopback(source)).toBe(false);
      }
    });
  }

  // Media budget per site (`content/<slug>/`), so each new product brings its own:
  // - top-level screenshot .webp: at most 5 MB per site and 300 KB per file;
  // - recordings/ (.webm plus their frame .webp): at most 4 MB per site and 300 KB per .webm.
  // Earlier captures (legacy sites) sit well under both today, so they keep their totals with no
  // exception. Capture runs src/slim.ts on state screenshots and recordings as it writes them;
  // shrink files, don't raise these.
  const MB = 1024 * 1024;
  const KB = 1024;
  const SCREENSHOTS_PER_SITE = 5 * MB;
  const SCREENSHOT_PER_FILE = 300 * KB;
  const RECORDINGS_PER_SITE = 4 * MB;
  const WEBM_PER_FILE = 300 * KB;
  const kb = (bytes: number) => `${Math.round(bytes / KB)} KB`;
  const filesIn = (dir: string) =>
    fs.existsSync(dir)
      ? fs
          .readdirSync(dir, { withFileTypes: true })
          .filter((e) => e.isFile())
          .map((e) => ({ name: e.name, bytes: fs.statSync(path.join(dir, e.name)).size }))
      : [];

  for (const slug of slugs) {
    it(`${slug} keeps screenshots and recordings within budget`, () => {
      const problems: string[] = [];
      const shots = filesIn(path.join(CONTENT_DIR, slug)).filter((f) => f.name.endsWith(".webp"));
      for (const f of shots) {
        if (f.bytes > SCREENSHOT_PER_FILE)
          problems.push(`${slug}/${f.name} is ${kb(f.bytes)}; a screenshot may be 300 KB`);
      }
      const shotTotal = shots.reduce((sum, f) => sum + f.bytes, 0);
      if (shotTotal > SCREENSHOTS_PER_SITE)
        problems.push(`${slug} screenshots total ${kb(shotTotal)}; a site may have 5 MB`);

      const recordings = filesIn(path.join(CONTENT_DIR, slug, "recordings")).filter(
        (f) => f.name.endsWith(".webm") || f.name.endsWith(".webp"),
      );
      for (const f of recordings.filter((r) => r.name.endsWith(".webm"))) {
        const file = `${slug}/recordings/${f.name}`;
        if (f.bytes > WEBM_PER_FILE)
          problems.push(`${file} is ${kb(f.bytes)}; a recording may be 300 KB`);
      }
      const recTotal = recordings.reduce((sum, f) => sum + f.bytes, 0);
      if (recTotal > RECORDINGS_PER_SITE)
        problems.push(`${slug}/recordings totals ${kb(recTotal)}; a site may have 4 MB`);

      expect(problems).toEqual([]);
    });
  }
});

// Every kit has a poster of its current files and demo, and posters stay small.
describe("kit posters", () => {
  for (const { manifest } of loadKits()) {
    const { site, part } = manifest;
    it(`${site}/${part} has a fresh poster within budget`, () => {
      const dir = path.join(POSTERS_DIR, site, part);
      const poster = JSON.parse(fs.readFileSync(path.join(dir, "poster.json"), "utf8"));
      const record = JSON.parse(
        fs.readFileSync(path.join(RECORDS_DIR, site, `${part}.json`), "utf8"),
      );
      // Stale? Rebuild the proof app and run `bun run proof:posters` in tools/kits.
      expect(poster.source).toBe(posterSource(site, part, record.hash));
      for (const name of ["desktop-light", "desktop-dark", "phone-light", "phone-dark"]) {
        expect(fs.statSync(path.join(dir, `${name}.webp`)).size).toBeLessThan(150 * 1024);
      }
    });
  }
});

describe("image similarity", () => {
  it("ranks a dark list closer to dark lists than to light ones", async () => {
    const part = await featuresOf(rows(20, 200));
    const darkList = await featuresOf(rows(30, 210));
    const lightList = await featuresOf(rows(245, 40));
    expect(similarity(part, darkList)).toBeGreaterThan(similarity(part, lightList));
  });

  it("treats a wide closed trigger and a tall open menu as different shapes", async () => {
    const trigger = await featuresOf(rows(250, 60, 400, 60));
    const otherTrigger = await featuresOf(rows(250, 80, 380, 56));
    const menu = await featuresOf(rows(250, 60, 160, 300));
    expect(similarity(trigger, otherTrigger)).toBeGreaterThan(similarity(trigger, menu));
  });

  it("scores in 0–1 and is symmetric", async () => {
    const a = await featuresOf(solid(10, 120, 240));
    const b = await featuresOf(rows(240, 20));
    const s = similarity(a, b);
    expect(s).toBeGreaterThanOrEqual(0);
    expect(s).toBeLessThanOrEqual(1);
    expect(similarity(b, a)).toBeCloseTo(s, 10);
  });
});

describe("matching", () => {
  it("ranks candidates by similarity, skipping missing thumbnails", async () => {
    const part = { light: await featuresOf(rows(20, 200)), dark: null };
    const feats = {
      "dark/list": await featuresOf(rows(25, 190)),
      "light/list": await featuresOf(rows(250, 30)),
    } as Record<string, Awaited<ReturnType<typeof featuresOf>>>;
    const store = {
      featuresOf: async (thumb: string | null) => (thumb ? (feats[thumb] ?? null) : null),
    };
    const ranked = await rankCandidates(
      part,
      [
        {
          id: "a/x",
          type: "data-table",
          title: "A",
          library: "A",
          thumbLight: "light/list",
          thumbDark: null,
        },
        {
          id: "b/x",
          type: "data-table",
          title: "B",
          library: "B",
          thumbLight: "dark/list",
          thumbDark: null,
        },
        {
          id: "c/x",
          type: "data-table",
          title: "C",
          library: "C",
          thumbLight: "gone",
          thumbDark: null,
        },
      ],
      store,
    );
    expect(ranked.map((m) => m.id)).toEqual(["b/x", "a/x"]);
  });

  it("prefers one match per library before repeating a library", () => {
    const ranked = [
      { id: "a/1", score: 0.9 },
      { id: "a/2", score: 0.8 },
      { id: "b/1", score: 0.7 },
      { id: "c/1", score: 0.6 },
    ];
    expect(diversify(ranked).map((m) => m.id)).toEqual(["a/1", "b/1", "c/1", "a/2"]);
    expect(diversify(ranked, 2)).toHaveLength(2);
  });

  it("measures overlap@3 against a judgment", () => {
    expect(overlapAt3(["a", "b", "c", "d"], ["c", "d", "a"])).toBe(2);
  });

  it("reads candidates from the public manifest, using open-state thumbnails", () => {
    const candidates = candidatesFromManifest(
      {
        libraries: {
          shadcn: {
            name: "shadcn/ui",
            items: {
              dialog: {
                title: "Dialog",
                componentType: "dialog",
                thumbs: {
                  light: "shadcn/thumbs/dialog-light.webp",
                  dark: "shadcn/thumbs/dialog-dark.webp",
                },
              },
              untyped: { title: "X", componentType: null, thumbs: { light: "x.webp" } },
            },
          },
        },
      },
      { shadcn: { dialog: { height: 540 } } },
    );
    expect(candidates).toEqual([
      {
        id: "shadcn/dialog",
        type: "dialog",
        title: "Dialog",
        library: "shadcn/ui",
        thumbLight: "shadcn/thumbs/dialog-open-light.webp",
        thumbDark: "shadcn/thumbs/dialog-open-dark.webp",
      },
    ]);
    expect(openThumb("a/b-light.webp", false, "light")).toBe("a/b-light.webp");
  });
});

describe("capture safety", () => {
  it("recognises bot challenges instead of getting past them", () => {
    expect(looksLikeChallenge("Just a moment...", [])).toBe(true);
    expect(looksLikeChallenge("Dashboard", ["https://challenges.cloudflare.com/x"])).toBe(true);
    expect(looksLikeChallenge("Grafana", ["https://play.grafana.org/"])).toBe(false);
  });

  it("tells a real dark theme from a copy of the light page", async () => {
    const light = await rows(250, 30).png().toBuffer();
    const dark = await rows(20, 220).png().toBuffer();
    expect(await lookDifference(light, light)).toBeLessThan(0.01);
    expect(await lookDifference(light, dark)).toBeGreaterThan(0.5);
  });
});

describe("crops", () => {
  it("keeps a thin margin of the part's own surface, inside the image", () => {
    expect(cropRect({ x: 0.5, y: 0.5, w: 0.1, h: 0.1 }, 1000, 1000)).toEqual({
      left: 490,
      top: 490,
      width: 120,
      height: 120,
    });
    const edge = cropRect({ x: 0, y: 0, w: 0.2, h: 0.2 }, 1000, 1000);
    expect(edge.left).toBe(0);
    expect(edge.top).toBe(0);
    expect(edge.width).toBeLessThanOrEqual(1000);
  });

  it("crops a flush part (pad 0) to its box exactly", () => {
    expect(cropRect({ x: 0.7222, y: 0, w: 0.2778, h: 1 }, 2160, 1350, 0)).toEqual({
      left: 1560,
      top: 0,
      width: 600,
      height: 1350,
    });
  });

  it("reads the dominant edge colour so the stage can match it", async () => {
    const tone = await edgeTone(sharp(await rows(250, 30, 300, 200).png().toBuffer()));
    expect(tone).toBe("#fafafa");
  });
});

describe("build and publish", () => {
  async function built(): Promise<Rows> {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sites-build-"));
    const s = site();
    must(s.screens[0]).parts = must(s.screens[0]).parts.filter((p) => p.box);
    fs.mkdirSync(path.join(dir, "demo"), { recursive: true });
    await rows(250, 30, 300, 200)
      .webp()
      .toFile(imageFile("demo", "home", "light", dir));
    const files = new Map<string, Buffer>();
    const parts = await buildSite(s, { put: (k, d) => files.set(k, d) }, dir);
    expect(
      [...files.keys()].every((k) =>
        /^sites\/demo\/home-(light|thumb|tabs-crop-light)-[0-9a-f]{10}\.webp$/.test(k),
      ),
    ).toBe(true);
    return { generatedAt: "2026-12-01T00:00:00.000Z", ...parts };
  }

  it("builds hashed image keys and one row per site, screen and measured part", async () => {
    const rowsOut = await built();
    expect(rowsOut.sites.map((s) => s.slug)).toEqual(["demo"]);
    expect(rowsOut.screens[0]).toMatchObject({
      id: "demo/home",
      width: 1440,
      height: 900,
      imageDark: null,
    });
    expect(rowsOut.screens[0]?.imageLight).toMatch(/^sites\/demo\/home-light-/);
    expect(rowsOut.parts.map((p) => p.id)).toEqual(["demo/home/tabs"]);
    expect(rowsOut.parts[0]).toMatchObject({ componentType: "tabs", status: "approved" });
  });

  it("drops matches to gone previews and demotes approved parts left with none", async () => {
    const rowsOut = await built();
    const kept = planPublish(rowsOut, () => true);
    expect(kept.demoted).toEqual([]);
    const gone = planPublish(rowsOut, () => false);
    expect(gone.demoted).toEqual(["demo/home/tabs"]);
    expect(gone.droppedMatches).toBe(1);
    expect(gone.rows.parts[0]?.status).toBe("draft");
  });

  it("refuses an empty bundle, which would delete every site", () => {
    expect(() =>
      planPublish({ generatedAt: "", sites: [], screens: [], parts: [] }, () => true),
    ).toThrow(/empty bundle/);
  });

  it("names keys by content", () => {
    const a = shortHash(Buffer.from("a"));
    expect(a).toHaveLength(10);
    expect(imageKey("s", "x", "light", a)).toBe(`sites/s/x-light-${a}.webp`);
    expect(typeof buildSite).toBe("function");
  });
});

describe("logos", () => {
  it("prefers the apple-touch-icon, then larger icons, resolving relative links", () => {
    const html = `
      <link rel="icon" href="/favicon.ico" sizes="32x32">
      <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
      <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
      <link rel="stylesheet" href="/app.css">`;
    expect(iconLinks(html, "https://example.com/page")).toEqual([
      "https://example.com/apple-touch-icon.png",
      "https://example.com/icon-192.png",
      "https://example.com/favicon.ico",
    ]);
  });

  it("pulls the largest PNG out of an .ico and ignores non-ico data", async () => {
    const small = await sharp({
      create: { width: 16, height: 16, channels: 4, background: "#f00" },
    })
      .png()
      .toBuffer();
    const big = await sharp({ create: { width: 64, height: 64, channels: 4, background: "#00f" } })
      .png()
      .toBuffer();
    const header = Buffer.alloc(6 + 32);
    header.writeUInt16LE(0, 0);
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(2, 4);
    const entries: [number, Buffer][] = [
      [16, small],
      [64, big],
    ];
    let offset = header.length;
    for (const [i, [w, png]] of entries.entries()) {
      const at = 6 + i * 16;
      header[at] = w;
      header[at + 1] = w;
      header.writeUInt32LE(png.length, at + 8);
      header.writeUInt32LE(offset, at + 12);
      offset += png.length;
    }
    const ico = Buffer.concat([header, small, big]);
    expect(pngFromIco(ico)?.equals(big)).toBe(true);
    expect(pngFromIco(big)).toBeNull();
    const out = await normaliseIcon(ico);
    expect(out?.size).toBe(64);
    expect((await sharp(must(out).png).metadata()).width).toBe(LOGO_SIZE);
  });

  it("marks transparent dark or light marks so the page can tile them", async () => {
    const mark = (colour: string) =>
      sharp({
        create: { width: 64, height: 64, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
      })
        .composite([
          {
            input: { create: { width: 32, height: 32, channels: 4, background: colour } },
            left: 16,
            top: 16,
          },
        ])
        .png()
        .toBuffer();
    expect(await logoTone(await mark("#111111"))).toBe("dark");
    expect(await logoTone(await mark("#fafafa"))).toBe("light");
    expect(await logoTone(await mark("#f05a28"))).toBeNull();
    const opaque = await sharp({
      create: { width: 64, height: 64, channels: 4, background: "#000" },
    })
      .png()
      .toBuffer();
    expect(await logoTone(opaque)).toBeNull();
  });

  it("every committed site has its logo, with a recorded https source", () => {
    for (const slug of listSiteSlugs()) {
      const s = loadSite(slug);
      expect(fs.existsSync(path.join(CONTENT_DIR, slug, "logo.png"))).toBe(true);
      expect(s.logo?.source?.startsWith("https://")).toBe(true);
    }
  });
});

describe("re-matching reviewed parts", () => {
  const diff = { same: ["Popover under a trigger"], missing: ["Relative presets"], differs: [] };
  const ranked = [
    { id: "ballmac/delivery-date-picker", score: 0.9 },
    { id: "mui/date-picker", score: 0.7 },
  ];

  it("replaces matches on unreviewed drafts", async () => {
    const { rematch } = await import("./match.ts");
    const out = rematch({ status: "draft", matches: [{ id: "x/y", score: 0.1 }] }, ranked);
    expect(out.map((m) => m.id)).toContain("ballmac/delivery-date-picker");
  });

  it("keeps approved and graded matches, refreshing only their scores", async () => {
    const { rematch } = await import("./match.ts");
    const graded = { id: "mui/date-picker", score: 0.5, grade: "close" as const, diff };
    expect(rematch({ status: "draft", matches: [graded] }, ranked)).toEqual([
      { ...graded, score: 0.7 },
    ]);
    expect(
      rematch({ status: "approved", matches: [{ id: "gone/x", score: 0.4 }] }, ranked),
    ).toEqual([{ id: "gone/x", score: 0.4 }]);
  });

  it("never adds suggestions to a part marked no match", async () => {
    const { rematch } = await import("./match.ts");
    expect(
      rematch(
        {
          status: "draft",
          matches: [],
          noMatch: { reason: "No catalogued picker combines presets and an absolute range." },
        },
        ranked,
      ),
    ).toEqual([]);
  });
});

describe("self-hosted screens", () => {
  const base = {
    slug: "demo",
    name: "Demo",
    url: "https://demo.example",
    category: "productivity",
    summary: "A fictional product used to test the content schema.",
    licence: "AGPL-3.0-only",
    repo: "https://github.com/example/demo",
    version: { tag: "v1.0.0", commit: "0123456789abcdef0123456789abcdef01234567" },
  };
  const screen = { slug: "home", title: "Home" };
  const parse = (site: object) => () => parseSite(site, "test");

  it("needs a route and no public url", () => {
    expect(parse({ ...base, captureMethod: "self-hosted", screens: [screen] })).toThrow(/route/);
    expect(
      parse({
        ...base,
        captureMethod: "self-hosted",
        screens: [{ ...screen, route: "/home", url: "http://localhost:3020/home" }],
      }),
    ).toThrow(/route, not a public url/);
    expect(
      parse({
        ...base,
        captureMethod: "self-hosted",
        screens: [{ ...screen, route: "/home", capture: { dark: { url: "http://localhost/x" } } }],
      }),
    ).toThrow(/dark/);
    const ok = parseSite(
      { ...base, captureMethod: "self-hosted", screens: [{ ...screen, route: "/home" }] },
      "test",
    );
    expect(screenSourceUrl(ok, { url: ok.screens[0]?.url })).toBe(
      "https://github.com/example/demo/tree/0123456789abcdef0123456789abcdef01234567",
    );
  });

  it("keeps public screens on an https url, without a route", () => {
    expect(parse({ ...base, screens: [screen] })).toThrow(/needs its url/);
    expect(parse({ ...base, screens: [{ ...screen, url: "http://demo.example/" }] })).toThrow(
      /https/,
    );
    expect(
      parse({ ...base, screens: [{ ...screen, url: "https://demo.example/", route: "/" }] }),
    ).toThrow(/Only self-hosted/);
    const ok = parseSite({ ...base, screens: [{ ...screen, url: "https://demo.example/" }] }, "t");
    expect(screenSourceUrl(ok, { url: ok.screens[0]?.url })).toBe("https://demo.example/");
  });
});

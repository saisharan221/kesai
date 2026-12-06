// Sites v2 in tools/sites: site-level refinements, the quality gate, and the round trip from
// site.json through build to the rows publish writes.
import { describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { REVIEW_CHECKLIST_KEYS } from "@cc/core/sites";
import sharp from "sharp";
import { buildSite, gateBlockers } from "./build.ts";
import {
  checkSite,
  formatSite,
  imageFile,
  parseSite,
  type Site,
  stateImageFile,
} from "./content.ts";
import { gatePart, gateSite, siteOutcome } from "./gate.ts";
import type { FileLicence, LicenceRecord } from "./licences.ts";
import { REPO_ROOT } from "./paths.ts";
import { planPublish } from "./publish.ts";

const SHA = "0123456789abcdef0123456789abcdef01234567";
const REPO = "https://github.com/twentyhq/twenty";
const FILE = "packages/twenty-front/src/modules/ui/input/components/Select.tsx";
const checklist = Object.fromEntries(REVIEW_CHECKLIST_KEYS.map((k) => [k, true]));

type RawSite = Record<string, unknown> & {
  screens: (Record<string, unknown> & { parts: Record<string, unknown>[] })[];
};

/** The fixture as an old-style public site: no v2 site fields, a public https screen url. */
function makePublic(r: RawSite): void {
  for (const key of ["captureMethod", "licence", "repo", "version"]) delete r[key];
  const screen = r.screens[0];
  if (!screen) throw new Error("fixture has no screen");
  delete screen.route;
  screen.url = "https://demo.twenty.com/objects/people";
}

function raw(): RawSite {
  return {
    slug: "twenty",
    name: "Twenty",
    url: "https://twenty.com",
    category: "productivity",
    summary: "Open-source CRM, captured self-hosted at a pinned release.",
    captureMethod: "self-hosted",
    licence: "AGPL-3.0",
    repo: REPO,
    version: { tag: "v0.40.0", commit: SHA },
    seed: { description: "Twenty dev seed with fictional companies and people", fictional: true },
    screens: [
      {
        slug: "people",
        title: "People",
        route: "/objects/people",
        capturedAt: "2026-12-01T00:00:00.000Z",
        width: 1440,
        height: 900,
        variants: ["light"],
        specs: {
          spacing: [4, 8, 12, 16],
          palette: { background: "#ffffff", text: "#333333" },
          method: { spacing: "dom", palette: "dom" },
        },
        parts: [
          {
            slug: "sort",
            label: "Sort",
            type: "select",
            box: { x: 0.1, y: 0.1, w: 0.2, h: 0.05 },
            status: "approved",
            notes: "28px trigger, 4px radius, chevron right; menu opens below with a check.",
            source: {
              path: FILE,
              line: 42,
              component: "Select",
              url: `${REPO}/blob/${SHA}/${FILE}#L42`,
            },
            states: [
              { state: "default", variants: ["light"] },
              { state: "open", variants: ["light"], note: "Click the trigger" },
            ],
            a11y: {
              role: "combobox",
              keyboard: [{ check: "Enter opens the menu", pass: true }],
              axe: { violations: 0, checkedAt: "2026-12-01T00:00:00.000Z" },
            },
            matches: [
              {
                id: "shadcn/select",
                score: 0.7,
                grade: "close",
                diff: {
                  same: ["Popover listbox under a trigger"],
                  missing: ["Search field at the top of the menu"],
                  differs: [],
                },
              },
            ],
            review: { checklist, by: "keenan", at: "2026-12-06T09:00:00.000Z" },
          },
        ],
      },
    ],
  };
}

const parsed = (mutate?: (r: ReturnType<typeof raw>) => void): Site => {
  const r = raw();
  mutate?.(r);
  return parseSite(r);
};
const part0 = (r: ReturnType<typeof raw>) => r.screens[0]?.parts[0] as Record<string, unknown>;
/** The per-file licence scan for the fixture: Select.tsx under the repo's AGPL LICENSE. */
const scan = (licence = "AGPL-3.0", extra: Partial<FileLicence> = {}): LicenceRecord => ({
  site: "twenty",
  repo: REPO,
  commit: SHA,
  generatedAt: "2026-12-06T00:00:00.000Z",
  files: { [FILE]: { licence, evidence: "LICENSE at /", ...extra } },
});

const failuresOf = (
  site: Site,
  theme: "light" | "dark" | null = "light",
  licences: LicenceRecord | null = scan(),
) => gateSite(site, new Map([["people", theme]]), licences)[0]?.failures.map((f) => f.rule) ?? [];

describe("site-level contract", () => {
  it("parses a complete v2 site and round-trips the canonical format", () => {
    const site = parsed();
    const text = formatSite(site);
    expect(formatSite(parseSite(JSON.parse(text)))).toBe(text);
  });

  it("requires repo, licence and version on a self-hosted site", () => {
    for (const key of ["repo", "licence", "version"]) {
      expect(() => parsed((r) => delete r[key]), key).toThrow(new RegExp(key));
    }
  });

  it("requires licence and version once a repo is declared, even when captured publicly", () => {
    expect(() =>
      parsed((r) => {
        r.captureMethod = "public";
        delete r.version;
      }),
    ).toThrow(/version/);
  });

  it("pins every part source to the site's repo and captured commit", () => {
    const other = "fedcba9876543210fedcba9876543210fedcba98";
    expect(() =>
      parsed((r) => {
        (part0(r).source as { url: string }).url = `${REPO}/blob/${other}/${FILE}#L42`;
      }),
    ).toThrow(/pinned to fedcba9/);
    expect(() =>
      parsed((r) => {
        (part0(r).source as { url: string }).url =
          `https://github.com/someone/fork/blob/${SHA}/${FILE}#L42`;
      }),
    ).toThrow(/not https:\/\/github.com\/twentyhq\/twenty/);
  });

  it("refuses noMatch next to graded matches", () => {
    expect(() =>
      parsed((r) => {
        part0(r).noMatch = { reason: "No catalogued select has a search field in the menu." };
      }),
    ).toThrow(/noMatch/);
  });

  it("keeps old content valid: no v2 fields, a string review note", () => {
    const site = parsed((r) => {
      makePublic(r);
      const p = part0(r);
      for (const key of ["source", "states", "a11y"]) delete p[key];
      p.matches = [{ id: "shadcn/select", score: 0.7 }];
      p.review = "Waiting for a second look";
    });
    expect(site.captureMethod).toBe("public");
    expect(site.screens[0]?.parts[0]?.review).toEqual({ note: "Waiting for a second look" });
  });
});

describe("quality gate", () => {
  it("passes a fully reviewed self-hosted part", () => {
    expect(failuresOf(parsed())).toEqual([]);
  });

  it("needs the whole checklist, by and at", () => {
    expect(
      failuresOf(
        parsed((r) => {
          part0(r).review = {
            checklist: { ...checklist, "box-tight": false },
            by: "keenan",
            at: "2026-12-06T09:00:00.000Z",
          };
        }),
      ),
    ).toEqual(["review"]);
    expect(failuresOf(parsed((r) => delete part0(r).review))).toEqual(["review"]);
  });

  it("needs source, default + interactive states and a11y on self-hosted parts", () => {
    expect(failuresOf(parsed((r) => delete part0(r).source))).toEqual(["source"]);
    expect(
      failuresOf(parsed((r) => (part0(r).states = [{ state: "default", variants: ["light"] }]))),
    ).toEqual(["states"]);
    expect(
      failuresOf(
        parsed(
          (r) =>
            (part0(r).states = [
              { state: "hover", variants: ["light"] },
              { state: "loading", variants: ["light"] },
            ]),
        ),
      ),
    ).toEqual(["states"]);
    expect(failuresOf(parsed((r) => delete part0(r).a11y))).toEqual(["a11y"]);
  });

  it("needs every match graded, or an honest noMatch", () => {
    expect(
      failuresOf(parsed((r) => (part0(r).matches = [{ id: "shadcn/select", score: 0.7 }]))),
    ).toEqual(["ungraded"]);
    expect(failuresOf(parsed((r) => (part0(r).matches = [])))).toEqual(["no-match-decision"]);
    expect(
      failuresOf(
        parsed((r) => {
          part0(r).matches = [];
          part0(r).noMatch = { reason: "No catalogued select has a search field in the menu." };
        }),
      ),
    ).toEqual([]);
  });

  it("fails specs that contradict the capture: a light palette on a dark screenshot, 59px steps", () => {
    expect(failuresOf(parsed(), "dark")).toEqual(["specs"]);
    const site = parsed((r) => {
      (r.screens[0] as unknown as { specs: { spacing: number[] } }).specs.spacing = [4, 8, 16, 59];
    });
    expect(failuresOf(site)).toEqual(["specs", "specs"]);
  });

  it("needs fictional seed data on self-hosted sites", () => {
    expect(failuresOf(parsed((r) => delete r.seed))).toEqual(["seed"]);
    expect(() =>
      parsed((r) => {
        r.seed = { description: "Stock seed with real companies", fictional: false };
      }),
    ).toThrow(/seed/);
    for (const brand of ["Airbnb", "Anthropic", "Linear", "Stripe", "Vercel"]) {
      expect(
        failuresOf(
          parsed((r) => (part0(r).notes = `Row for ${brand} with its logo in the first cell.`)),
        ),
        brand,
      ).toEqual(["seed"]);
    }
    expect(
      failuresOf(
        parsed((r) => (part0(r).notes = "28px rows, linear progress bar under the header.")),
      ),
    ).toEqual([]);
  });

  it("needs the axe rules when axe found violations", () => {
    const axe = { violations: 1, checkedAt: "2026-12-01T00:00:00.000Z" };
    expect(
      failuresOf(parsed((r) => ((part0(r).a11y as Record<string, unknown>).axe = axe))),
    ).toEqual(["a11y"]);
    expect(
      failuresOf(
        parsed(
          (r) =>
            ((part0(r).a11y as Record<string, unknown>).axe = {
              ...axe,
              rules: [{ id: "button-name", impact: "critical", nodes: 1 }],
            }),
        ),
      ),
    ).toEqual([]);
  });

  it("rolls approved failures up to the site", () => {
    const site = parsed((r) => delete part0(r).source);
    expect(siteOutcome(gateSite(site, new Map(), scan()), "2026-12-06T00:00:00.000Z")).toEqual({
      pass: false,
      failures: ["people/sort source: self-hosted part without source"],
      checkedAt: "2026-12-06T00:00:00.000Z",
    });
  });

  it("fails praise in style notes", () => {
    const site = parsed((r) => (part0(r).notes = "A sleek select with a clean menu."));
    const part = site.screens[0]?.parts[0];
    if (!part) throw new Error("no part");
    const out = gatePart(part, {
      site,
      screen: site.screens[0] ?? { specs: undefined },
      theme: "light",
      licences: scan(),
    });
    expect(out.map((f) => f.rule)).toEqual(["notes"]);
    expect(out[0]?.message).toContain("sleek");
  });

  it("does not ask public parts for source or states", () => {
    const site = parsed((r) => {
      makePublic(r);
      for (const key of ["source", "states", "a11y"]) delete part0(r)[key];
    });
    expect(failuresOf(site)).toEqual([]);
  });
});

describe("v2 build and publish", () => {
  async function dir(): Promise<string> {
    // <tmp>/content holds the site; <tmp>/licences its per-file scan, as in tools/sites.
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "sites-v2-"));
    const d = path.join(root, "content");
    fs.mkdirSync(path.join(d, "twenty"), { recursive: true });
    fs.mkdirSync(path.join(root, "licences"));
    fs.writeFileSync(path.join(root, "licences", "twenty.json"), JSON.stringify(scan()));
    await sharp({ create: { width: 300, height: 200, channels: 3, background: "#fafafa" } })
      .webp()
      .toFile(imageFile("twenty", "people", "light", d));
    // The open state has its own screenshot: a dark menu, so its crop is told apart by tone.
    await sharp({ create: { width: 300, height: 200, channels: 3, background: "#202020" } })
      .webp()
      .toFile(stateImageFile("twenty", "people", "sort", "open", "light", d));
    return d;
  }

  it("crops every state per variant, default from the screen, others from their own image", async () => {
    const rows = await buildSite(parsed(), { put: () => {} }, await dir());
    const [def, open] = rows.parts[0]?.states ?? [];
    expect(def?.crops.light?.key).toMatch(
      /^sites\/twenty\/people-sort-default-light-[0-9a-f]{10}\.webp$/,
    );
    expect(open?.crops.light?.key).toMatch(/^sites\/twenty\/people-sort-open-light-/);
    expect(def?.crops.light?.tone).toMatch(/^#f[9ab]/);
    expect(open?.crops.light?.tone).toMatch(/^#(1f|20|21)/); // lossy webp
    expect(open?.crops.light?.width).toBeGreaterThan(0);
  });

  it("uses a state's own box when it differs from the part's", async () => {
    const site = parsed((r) => {
      const states = part0(r).states as Record<string, unknown>[];
      (states[1] as Record<string, unknown>).box = { x: 0.1, y: 0.1, w: 0.5, h: 0.5 };
    });
    const rows = await buildSite(site, { put: () => {} }, await dir());
    const [def, open] = rows.parts[0]?.states ?? [];
    expect(open?.crops.light?.height ?? 0).toBeGreaterThan(def?.crops.light?.height ?? 0);
  });

  it("reports a state image that was listed but not captured", async () => {
    const d = await dir();
    const site = parsed((r) => {
      (part0(r).states as Record<string, unknown>[]).push({ state: "hover", variants: ["light"] });
    });
    expect(checkSite(site, d).map((p) => p.message)).toContain(
      "people/sort: state hover lists light but people.sort.hover.light.webp is missing",
    );
  });

  it("stores the gate result per part and per site", async () => {
    const rows = await buildSite(parsed(), { put: () => {} }, await dir());
    expect(rows.parts[0]?.gate).toMatchObject({ pass: true, failures: [] });
    expect(rows.sites[0]?.gate).toMatchObject({ pass: true, failures: [] });
    expect(Date.parse(rows.sites[0]?.gate?.checkedAt ?? "")).not.toBeNaN();
    const draft = parsed((r) => {
      part0(r).status = "draft";
      delete part0(r).source;
    });
    const out = await buildSite(draft, { put: () => {} }, await dir());
    expect(out.parts[0]?.gate).toMatchObject({
      pass: false,
      failures: ["source: self-hosted part without source"],
    });
    // Drafts are expected to fail; with nothing approved the site does not pass either.
    expect(out.sites[0]?.gate).toMatchObject({ pass: false, failures: [] });
  });

  it("carries licence, repo, version, source, states, a11y, grades and the review into rows", async () => {
    const rows = await buildSite(parsed(), { put: () => {} }, await dir());
    expect(rows.sites[0]).toMatchObject({
      captureMethod: "self-hosted",
      licence: "AGPL-3.0",
      repo: REPO,
      version: { tag: "v0.40.0", commit: SHA },
    });
    const part = rows.parts[0];
    expect(part?.source?.component).toBe("Select");
    expect(part?.states?.map((s) => s.state)).toEqual(["default", "open"]);
    expect(part?.a11y?.role).toBe("combobox");
    expect(part?.matches?.[0]).toMatchObject({ grade: "close" });
    expect(part?.review).toMatchObject({ by: "keenan" });
    expect(part?.noMatch).toBeNull();
  });

  it("refuses to build an approved part that fails the gate", async () => {
    const site = parsed((r) => delete part0(r).source);
    const d = await dir();
    expect(await gateBlockers(site, d)).toEqual([
      "twenty/people/sort: self-hosted part without source",
    ]);
    await expect(buildSite(site, { put: () => {} }, d)).rejects.toThrow(/quality gate/);
  });

  it("publishes an approved noMatch part without matches, and keeps it approved", async () => {
    const site = parsed((r) => {
      part0(r).matches = [];
      part0(r).noMatch = { reason: "No catalogued select has a search field in the menu." };
    });
    const rows = await buildSite(site, { put: () => {} }, await dir());
    const plan = planPublish({ generatedAt: "", ...rows }, () => false);
    expect(plan.demoted).toEqual([]);
    expect(plan.rows.parts[0]).toMatchObject({ status: "approved", matches: [] });
    expect(plan.rows.parts[0]?.noMatch?.reason).toContain("search field");
  });
});

// Teardowns phase 0: kit + verification records, reviewed no-match, per-file licences, legacy.
const KIT = {
  kind: "rebuild",
  licence: "MIT",
  basis: { library: "shadcn", item: "select" },
  registryUrl: "https://kits.kesai.dev/r/twenty-sort.json",
  installCmd: "npx shadcn@latest add https://kits.kesai.dev/r/twenty-sort.json",
  files: ["components/kesai/sort.tsx"],
  fixes: [{ check: "escape-restores-focus", note: "Focus returns to the trigger" }],
  credit: "Clean-room rebuild of Twenty's sort menu (AGPL-3.0), behaviour only.",
  cleanRoom: { specPath: "tools/kits/specs/twenty/command-menu.md", builderSawSource: false },
  hash: `kh1:sha256:${"a".repeat(64)}`,
};
const KIT_HASH = KIT.hash;
const run = (against: "kit" | "original", restores: boolean) => ({
  behaviour: {
    passed: restores ? 2 : 1,
    total: 2,
    checks: [
      { id: "escape-closes", pass: true },
      restores
        ? { id: "escape-restores-focus", pass: true }
        : { id: "escape-restores-focus", pass: false, note: "Focus goes to body" },
    ],
  },
  ...(against === "kit"
    ? { visual: { score: 0.9, perState: [], size: { score: 1, perState: [] } } }
    : {}),
  against,
  checkedAt: "2026-12-06T10:00:00.000Z",
});
const withKit = (mutate?: (p: Record<string, unknown>) => void) =>
  parsed((r) => {
    part0(r).kit = structuredClone(KIT);
    part0(r).verification = {
      ...run("kit", true),
      original: run("original", false),
      kitHash: KIT_HASH,
    };
    mutate?.(part0(r));
  });

describe("teardowns gate", () => {
  it("only says no match after a review", () => {
    const noMatch = (review: boolean) =>
      parsed((r) => {
        part0(r).matches = [];
        part0(r).noMatch = { reason: "No catalogued select has a search field in the menu." };
        part0(r).status = "draft";
        if (!review) delete part0(r).review;
      });
    expect(failuresOf(noMatch(true))).toEqual([]);
    expect(failuresOf(noMatch(false))).toContain("no-match-review");
  });

  it("passes a clean-room kit whose fix passes on the kit and fails on the original", () => {
    expect(failuresOf(withKit())).toEqual([]);
  });

  it("needs a full verification behind every kit", () => {
    expect(failuresOf(withKit((p) => delete p.verification))).toEqual(["verification"]);
    const partial = withKit((p) => {
      p.verification = {
        ...run("kit", false),
        original: run("original", false),
        kitHash: KIT_HASH,
      };
    });
    // 1/2 on the kit, and the claimed fix is not a passing kit check.
    expect(failuresOf(partial)).toEqual(["verification", "verification"]);
  });

  it("refuses a fix the original never needed", () => {
    const site = withKit((p) => {
      p.verification = { ...run("kit", true), original: run("original", true), kitHash: KIT_HASH };
    });
    expect(failuresOf(site)).toEqual(["verification"]);
  });

  it("ties the verification to the kit it measured", () => {
    const v = (kitHash?: string) =>
      withKit((p) => {
        p.verification = {
          ...run("kit", true),
          original: run("original", false),
          ...(kitHash ? { kitHash } : {}),
        };
      });
    expect(failuresOf(v())).toEqual(["verification"]);
    expect(failuresOf(v(`kh1:sha256:${"b".repeat(64)}`))).toEqual(["verification"]);
    expect(failuresOf(withKit((p) => delete (p.kit as Record<string, unknown>).hash))).toEqual([
      "kit",
    ]);
  });

  it("checks the licence of third-party code a kit copies", () => {
    const dep = (licence: string) =>
      withKit((p) => {
        (p.kit as Record<string, unknown>).thirdParty = [
          { package: "@acme/ui", version: "1.2.3", licence, note: "Calendar styles" },
        ];
      });
    expect(failuresOf(dep("MIT"))).toEqual([]);
    expect(failuresOf(dep("GPL-3.0-only"))).toEqual(["kit"]);
  });

  it("fails a kit whose size does not match the original", () => {
    const sized = (score: number) =>
      withKit((p) => {
        const v = p.verification as Record<string, unknown>;
        v.visual = {
          score: 0.9,
          perState: [],
          size: {
            score,
            perState: [
              {
                state: "open",
                variant: "light",
                kit: { w: 1296, h: 1107 },
                original: { w: 1400, h: 1196 },
              },
            ],
          },
        };
      });
    expect(failuresOf(sized(0.96))).toEqual([]);
    const unsized = withKit((p) => {
      (p.verification as Record<string, unknown>).visual = { score: 0.9, perState: [] };
    });
    expect(failuresOf(unsized)).toEqual(["verification"]);
    expect(failuresOf(sized(0.92))).toEqual(["verification"]);
  });

  it("refuses a fix claimed without a run on the original", () => {
    const site = withKit((p) => {
      p.verification = { ...run("kit", true), kitHash: KIT_HASH };
    });
    expect(failuresOf(site)).toEqual(["verification"]);
  });

  it("refuses a kit that installs from localhost, and a rebuild whose spec is missing", () => {
    const local = withKit((p) => {
      p.kit = { ...(p.kit as object), registryUrl: "http://localhost:3421/r/sort.json" };
    });
    expect(failuresOf(local)).toEqual(["kit-host"]);
    const noSpec = withKit((p) => {
      p.kit = {
        ...(p.kit as object),
        cleanRoom: { specPath: "tools/kits/specs/twenty/nope.md", builderSawSource: false },
      };
    });
    expect(failuresOf(noSpec)).toEqual(["kit"]);
  });

  it("judges a kit by its files, not its declared kind", () => {
    // An MIT "extracted" kit whose source file the scan says is AGPL: refused even on an MIT site.
    const site = withKit((p) => {
      const { cleanRoom: _c, basis: _b, ...rest } = KIT;
      p.kit = { ...rest, kind: "extracted", sourceFiles: [FILE] };
    });
    const failures =
      gateSite(site, new Map([["people", "light"]]), scan("AGPL-3.0"))[0]?.failures ?? [];
    expect(failures.some((f) => f.rule === "kit" && f.message.includes("not copyable"))).toBe(true);
  });

  it("refuses a verification without a kit", () => {
    const site = parsed((r) => {
      part0(r).verification = run("kit", true);
    });
    expect(failuresOf(site)).toEqual(["verification"]);
  });

  it("refuses code extracted from a copyleft site", () => {
    const site = withKit((p) => {
      const { cleanRoom: _c, basis: _b, ...rest } = KIT;
      p.kit = { ...rest, kind: "extracted", sourceFiles: [FILE] };
    });
    expect(failuresOf(site)).toContain("kit");
  });

  it("checks every touched file against the site licence at the pinned commit", () => {
    expect(failuresOf(parsed(), "light", null)).toEqual(["licence"]);
    expect(failuresOf(parsed(), "light", { ...scan(), commit: "f".repeat(40) })).toEqual([
      "licence",
    ]);
    expect(failuresOf(parsed(), "light", { ...scan(), files: {} })).toEqual(["licence"]);
    expect(failuresOf(parsed(), "light", scan("MIT"))).toEqual(["licence"]);
    expect(failuresOf(parsed(), "light", scan("AGPL-3.0-only"))).toEqual([]);
    const ee = scan("LicenseRef-commercial", { excluded: true, evidence: "@license header" });
    expect(failuresOf(parsed(), "light", ee)).toEqual(["licence"]);
  });

  it("does not ask public parts for a licence scan", () => {
    const site = parsed((r) => {
      makePublic(r);
      for (const key of ["source", "states", "a11y"]) delete part0(r)[key];
    });
    expect(failuresOf(site, "light", null)).toEqual([]);
  });
});

describe("teardowns build", () => {
  async function content(): Promise<string> {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "teardowns-"));
    const d = path.join(root, "content");
    fs.mkdirSync(path.join(d, "twenty"), { recursive: true });
    fs.mkdirSync(path.join(root, "licences"));
    fs.writeFileSync(path.join(root, "licences", "twenty.json"), JSON.stringify(scan()));
    await sharp({ create: { width: 300, height: 200, channels: 3, background: "#fafafa" } })
      .webp()
      .toFile(imageFile("twenty", "people", "light", d));
    await sharp({ create: { width: 300, height: 200, channels: 3, background: "#202020" } })
      .webp()
      .toFile(stateImageFile("twenty", "people", "sort", "open", "light", d));
    fs.writeFileSync(path.join(d, "twenty", "DESIGN.md"), "# Twenty\n\nDense, quiet CRM.\n");
    return d;
  }

  it("carries kit, verification, route, DESIGN.md and legacy into rows and publish", async () => {
    const site = withKit();
    site.designMd = "DESIGN.md";
    const rows = await buildSite(site, { put: () => {} }, await content());
    expect(rows.sites[0]).toMatchObject({
      designMd: "# Twenty\n\nDense, quiet CRM.\n",
      legacy: false,
    });
    expect(rows.screens[0]?.route).toBe("/objects/people");
    expect(rows.parts[0]).toMatchObject({ legacy: false, kit: { kind: "rebuild" } });
    expect(rows.parts[0]?.verification?.original?.behaviour.passed).toBe(1);
    const plan = planPublish({ generatedAt: "", ...rows }, () => false);
    expect(plan.rows.parts[0]?.kit?.fixes[0]?.check).toBe("escape-restores-focus");
  });

  it("flags parts without source, states or a11y as legacy, and a site of only those", async () => {
    const site = parsed((r) => {
      makePublic(r);
      for (const key of ["source", "states", "a11y"]) delete part0(r)[key];
    });
    const rows = await buildSite(site, { put: () => {} }, await content());
    expect(rows.parts[0]?.legacy).toBe(true);
    expect(rows.sites[0]?.legacy).toBe(true);
  });

  it("carries the part summary into rows, and fails praise in it", async () => {
    const site = parsed((r) => {
      part0(r).summary = "A sort menu under the table toolbar.";
    });
    const rows = await buildSite(site, { put: () => {} }, await content());
    expect(rows.parts[0]?.summary).toBe("A sort menu under the table toolbar.");
    const praise = parsed((r) => {
      part0(r).summary = "A sleek sort menu under the toolbar.";
    });
    expect(failuresOf(praise)).toEqual(["notes"]);
  });

  it("stores recordings and frames under hashed keys, and fails an unnamed screen-reader step", async () => {
    const d = await content();
    fs.mkdirSync(path.join(d, "twenty", "recordings"));
    fs.writeFileSync(path.join(d, "twenty", "recordings", "sort.webm"), "webm bytes");
    fs.writeFileSync(path.join(d, "twenty", "recordings", "sort.01.webp"), "webp bytes");
    const deep = (key: string) =>
      parsed((r) => {
        (part0(r).a11y as Record<string, unknown>).screenReader = {
          tool: "@guidepup/virtual-screen-reader@0.33.0",
          flow: "open-escape",
          steps: [{ key, spoken: ["combobox, Sort"] }],
          checkedAt: "2026-12-06T10:00:00.000Z",
        };
        part0(r).deep = {
          recordings: [
            {
              flow: "open-escape",
              file: "recordings/sort.webm",
              frames: ["recordings/sort.01.webp"],
              steps: [{ key: "Enter" }],
              variant: "light",
            },
          ],
        };
      });
    const put: string[] = [];
    const rows = await buildSite(deep("Enter"), { put: (k) => put.push(k) }, d);
    const rec = rows.parts[0]?.deep?.recordings[0];
    expect(rec?.file).toMatch(/^sites\/twenty\/people-sort-open-escape-light-[0-9a-f]{10}\.webm$/);
    expect(rec?.frames[0]).toMatch(
      /^sites\/twenty\/people-sort-open-escape-01-light-[0-9a-f]{10}\.webp$/,
    );
    expect(put).toContain(rec?.file ?? "-");
    const plan = planPublish({ generatedAt: "", ...rows }, () => false);
    expect(plan.rows.parts[0]?.a11y?.screenReader?.steps[0]?.key).toBe("Enter");
    expect(failuresOf(deep(""))).toEqual(["deep"]);
    fs.rmSync(path.join(d, "twenty", "recordings", "sort.webm"));
    await expect(buildSite(deep("Enter"), { put: () => {} }, d)).rejects.toThrow(/missing/);
  });

  it("stores kit renders under hashed keys so production shows them", async () => {
    const d = await content();
    const renders = path.join(path.dirname(d), "verify", "twenty", "sort");
    fs.mkdirSync(renders, { recursive: true });
    const webp = await sharp({
      create: { width: 321, height: 123, channels: 3, background: "#123456" },
    })
      .webp()
      .toBuffer();
    fs.writeFileSync(path.join(renders, "kit-open-light.webp"), webp);
    const rel = path.relative(REPO_ROOT, path.join(renders, "kit-open-light.webp"));
    const site = withKit((p) => {
      (p.verification as Record<string, unknown>).renders = [
        { state: "open", variant: "light", key: rel },
      ];
    });
    const put: string[] = [];
    const rows = await buildSite(site, { put: (k) => put.push(k) }, d);
    const key = rows.parts[0]?.verification?.renders?.[0]?.key ?? "-";
    expect(key).toMatch(/^sites\/twenty\/people-sort-kit-open-light-[0-9a-f]{10}\.webp$/);
    expect(put).toContain(key);
    const render = rows.parts[0]?.verification?.renders?.[0];
    expect([render?.width, render?.height]).toEqual([321, 123]);
    fs.writeFileSync(path.join(renders, "kit-open-light.webp"), "not an image");
    await expect(buildSite(site, { put: () => {} }, d)).rejects.toThrow(/is not a WebP/);
  });

  it("never publishes an unreviewed no-match", async () => {
    const site = parsed((r) => {
      part0(r).matches = [];
      part0(r).noMatch = { reason: "Nothing in the catalogue comes close." };
      part0(r).status = "draft";
      delete part0(r).review;
    });
    const rows = await buildSite(site, { put: () => {} }, await content());
    expect(rows.parts[0]?.noMatch).toBeNull();
  });
});

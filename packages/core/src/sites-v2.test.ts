// Sites v2 contract: source, states, a11y, graded matches, noMatch, review, site version/licence,
// spec sanity and the extended praise ban. One test per refinement.
import { describe, expect, it } from "bun:test";
import {
  buildPartPrompt,
  checklistGaps,
  contrastRatio,
  keyboardCheckSchema,
  liveMatches,
  noMatchSchema,
  parseGithubBlob,
  partA11ySchema,
  partMatchSchema,
  partReviewSchema,
  partSourceSchema,
  partStatesSchema,
  REVIEW_CHECKLIST_KEYS,
  repoUrlSchema,
  type ScreenSpecs,
  siteVersionSchema,
  spdxSchema,
  specsSanity,
  themeOfBackground,
  whyNoteSchema,
} from "./sites.ts";

const SHA = "0123456789abcdef0123456789abcdef01234567";
const PATH = "packages/twenty-front/src/modules/ui/input/components/Select.tsx";
const source = {
  path: PATH,
  line: 42,
  component: "Select",
  url: `https://github.com/twentyhq/twenty/blob/${SHA}/${PATH}#L42`,
};

const ok = (schema: { safeParse(v: unknown): { success: boolean } }, v: unknown) =>
  schema.safeParse(v).success;

describe("source", () => {
  it("accepts a blob link pinned to a commit", () => {
    expect(ok(partSourceSchema, source)).toBe(true);
    expect(ok(partSourceSchema, { ...source, url: source.url.replace("#L42", "") })).toBe(true);
    expect(ok(partSourceSchema, { ...source, url: `${source.url}-L60` })).toBe(true);
  });

  it("rejects branch, tag and short-SHA links", () => {
    for (const ref of ["main", "v0.40.0", SHA.slice(0, 7)]) {
      expect(ok(partSourceSchema, { ...source, url: source.url.replace(SHA, ref) }), ref).toBe(
        false,
      );
    }
  });

  it("rejects non-GitHub, http and tree links", () => {
    expect(ok(partSourceSchema, { ...source, url: source.url.replace("https", "http") })).toBe(
      false,
    );
    expect(
      ok(partSourceSchema, { ...source, url: source.url.replace("github.com", "gitlab.com") }),
    ).toBe(false);
    expect(ok(partSourceSchema, { ...source, url: source.url.replace("/blob/", "/tree/") })).toBe(
      false,
    );
  });

  it("requires the URL to point at the same path and line", () => {
    expect(ok(partSourceSchema, { ...source, path: "other/File.tsx" })).toBe(false);
    expect(ok(partSourceSchema, { ...source, line: 43 })).toBe(false);
  });

  it("requires a repo-relative path and a positive line", () => {
    expect(ok(partSourceSchema, { ...source, path: `/${PATH}` })).toBe(false);
    expect(ok(partSourceSchema, { ...source, path: `../${PATH}` })).toBe(false);
    expect(ok(partSourceSchema, { ...source, line: 0 })).toBe(false);
  });

  it("parses blob links", () => {
    expect(parseGithubBlob(source.url)).toEqual({
      repo: "https://github.com/twentyhq/twenty",
      commit: SHA,
      path: PATH,
      line: 42,
    });
    expect(parseGithubBlob("https://github.com/twentyhq/twenty/blob/main/x.ts")).toBeNull();
  });
});

describe("site version, licence and repo", () => {
  it("pins a full commit SHA", () => {
    expect(ok(siteVersionSchema, { tag: "v0.40.0", commit: SHA })).toBe(true);
    expect(ok(siteVersionSchema, { tag: "v0.40.0", commit: SHA.slice(0, 7) })).toBe(false);
    expect(ok(siteVersionSchema, { tag: "v0.40.0", commit: SHA.toUpperCase() })).toBe(false);
    expect(ok(siteVersionSchema, { tag: "", commit: SHA })).toBe(false);
  });

  it("takes SPDX ids and simple expressions", () => {
    for (const id of ["AGPL-3.0", "MIT", "GPL-3.0-only", "MIT OR Apache-2.0", "(MIT OR GPL-2.0)"]) {
      expect(ok(spdxSchema, id), id).toBe(true);
    }
    expect(ok(spdxSchema, "the AGPL")).toBe(false);
    expect(ok(spdxSchema, "MIT;")).toBe(false);
  });

  it("takes only https GitHub repo roots", () => {
    expect(ok(repoUrlSchema, "https://github.com/twentyhq/twenty")).toBe(true);
    expect(ok(repoUrlSchema, "https://github.com/twentyhq/twenty/")).toBe(false);
    expect(ok(repoUrlSchema, "http://github.com/twentyhq/twenty")).toBe(false);
    expect(ok(repoUrlSchema, "https://github.com/twentyhq/twenty/tree/main")).toBe(false);
  });
});

describe("states", () => {
  it("accepts known states with variants", () => {
    expect(
      ok(partStatesSchema, [
        { state: "default", variants: ["light", "dark"] },
        { state: "open", variants: ["light"], note: "Click the trigger" },
      ]),
    ).toBe(true);
  });

  it("rejects unknown states, empty or repeated variants, and repeated states", () => {
    expect(ok(partStatesSchema, [{ state: "pressed", variants: ["light"] }])).toBe(false);
    expect(ok(partStatesSchema, [{ state: "hover", variants: [] }])).toBe(false);
    expect(ok(partStatesSchema, [{ state: "hover", variants: ["light", "light"] }])).toBe(false);
    expect(
      ok(partStatesSchema, [
        { state: "hover", variants: ["light"] },
        { state: "hover", variants: ["dark"] },
      ]),
    ).toBe(false);
  });
});

describe("a11y", () => {
  const axe = { violations: 0, checkedAt: "2026-12-01T10:00:00.000Z" };
  it("accepts a role, keyboard checks and an axe run", () => {
    expect(
      ok(partA11ySchema, {
        role: "combobox",
        keyboard: [{ check: "Arrow keys move the active option", pass: true }],
        axe,
      }),
    ).toBe(true);
  });

  it("needs a note on a failed keyboard check", () => {
    expect(ok(keyboardCheckSchema, { check: "Escape closes the menu", pass: false })).toBe(false);
    expect(
      ok(keyboardCheckSchema, {
        check: "Escape closes the menu",
        pass: false,
        note: "Focus is lost to body",
      }),
    ).toBe(true);
  });

  it("rejects negative violation counts and loose dates", () => {
    expect(ok(partA11ySchema, { role: "grid", axe: { ...axe, violations: -1 } })).toBe(false);
    expect(ok(partA11ySchema, { role: "grid", axe: { ...axe, checkedAt: "yesterday" } })).toBe(
      false,
    );
  });
});

describe("graded matches", () => {
  const diff = { same: ["Popover anchored to a trigger"], missing: [], differs: [] };
  it("still accepts old ungraded matches", () => {
    expect(ok(partMatchSchema, { id: "mui/select", score: 0.7 })).toBe(true);
  });

  it("needs grade and diff together", () => {
    expect(ok(partMatchSchema, { id: "mui/select", score: 0.7, grade: "exact" })).toBe(false);
    expect(ok(partMatchSchema, { id: "mui/select", score: 0.7, diff })).toBe(false);
    expect(ok(partMatchSchema, { id: "mui/select", score: 0.7, grade: "exact", diff })).toBe(true);
  });

  it("rejects an empty diff and a diff with nothing the same", () => {
    const empty = { same: [], missing: [], differs: [] };
    expect(ok(partMatchSchema, { id: "a/b", score: 0.5, grade: "adapt", diff: empty })).toBe(false);
    expect(
      ok(partMatchSchema, {
        id: "a/b",
        score: 0.5,
        grade: "adapt",
        diff: { same: [], missing: [], differs: ["Renders a native select"] },
      }),
    ).toBe(false);
  });

  it("rejects exact with something missing", () => {
    expect(
      ok(partMatchSchema, {
        id: "a/b",
        score: 0.5,
        grade: "exact",
        diff: { ...diff, missing: ["Relative presets"] },
      }),
    ).toBe(false);
  });

  it("rejects close or adapt with no gap at all (that is exact)", () => {
    expect(ok(partMatchSchema, { id: "a/b", score: 0.5, grade: "close", diff })).toBe(false);
    expect(
      ok(partMatchSchema, {
        id: "a/b",
        score: 0.5,
        grade: "close",
        diff: { ...diff, missing: ["Relative presets"] },
      }),
    ).toBe(true);
  });

  it("ranks graded matches above similarity", () => {
    const ranked = liveMatches(
      [
        { id: "a/x", score: 0.9 },
        { id: "b/x", score: 0.4, grade: "adapt" as const, diff: { ...diff, differs: ["x x x"] } },
        { id: "c/x", score: 0.3, grade: "exact" as const, diff },
      ],
      () => true,
    );
    expect(ranked.map((m) => m.id)).toEqual(["c/x", "b/x", "a/x"]);
  });
});

describe("no match", () => {
  it("needs a real reason", () => {
    expect(ok(noMatchSchema, { reason: "None." })).toBe(false);
    expect(
      ok(noMatchSchema, {
        reason: "No catalogued picker combines relative presets with an absolute range.",
      }),
    ).toBe(true);
  });
});

describe("review", () => {
  const full = Object.fromEntries(REVIEW_CHECKLIST_KEYS.map((k) => [k, true]));
  it("reads old string notes as { note }", () => {
    expect(partReviewSchema.parse("Too generic to compare")).toEqual({
      note: "Too generic to compare",
    });
  });

  it("needs checklist, by and at together", () => {
    expect(ok(partReviewSchema, { checklist: full })).toBe(false);
    expect(ok(partReviewSchema, { checklist: full, by: "keenan" })).toBe(false);
    expect(
      ok(partReviewSchema, { checklist: full, by: "keenan", at: "2026-12-06T09:00:00.000Z" }),
    ).toBe(true);
  });

  it("rejects unknown checklist items", () => {
    expect(
      ok(partReviewSchema, {
        checklist: { ...full, "box-tigth": true },
        by: "keenan",
        at: "2026-12-06T09:00:00.000Z",
      }),
    ).toBe(false);
  });

  it("lists what is not ticked", () => {
    expect(checklistGaps({ checklist: full, by: "k", at: "x" })).toEqual([]);
    expect(checklistGaps({ checklist: { ...full, "box-tight": false } })).toEqual(["box-tight"]);
    expect(checklistGaps(undefined)).toEqual(REVIEW_CHECKLIST_KEYS);
  });
});

describe("spec sanity", () => {
  const base: ScreenSpecs = {
    spacing: [4, 8, 12, 16, 24],
    palette: { background: "#ffffff", text: "#1f2328" },
    method: { spacing: "dom", palette: "dom" },
  };

  it("passes plausible specs", () => {
    expect(specsSanity(base, "light")).toEqual([]);
  });

  it("flags a background that contradicts the capture's theme", () => {
    expect(specsSanity(base, "dark")[0]).toContain("reads light, but the capture is dark");
    expect(themeOfBackground("#111217")).toBe("dark");
    expect(themeOfBackground("#f6f8fa")).toBe("light");
  });

  it("flags low text contrast", () => {
    const low = { ...base, palette: { background: "#ffffff", text: "#dddddd" } };
    expect(specsSanity(low, "light").join()).toContain("mis-measured");
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
  });

  it("flags outlier spacing like 59px, unless a note explains it", () => {
    const odd = { ...base, spacing: [4, 8, 16, 59] };
    expect(specsSanity(odd, "light").join()).toContain("59px is not a multiple of 4");
    expect(specsSanity(odd, "light").join()).toContain("layout gutter");
    expect(
      specsSanity({ ...odd, notes: { spacing: "59px is the fixed sidebar inset" } }, "light"),
    ).toEqual([]);
  });

  it("flags values off the declared grid and fractional values", () => {
    expect(specsSanity({ ...base, spacing: [4, 8, 10], grid: 8 }, "light").join()).toContain(
      "off the declared 8px grid",
    );
    expect(specsSanity({ ...base, spacing: [4, 7.5] }, "light").join()).toContain("fractional");
  });

  it("flags implausible type sizes, control heights and radii", () => {
    const out = specsSanity({ ...base, typeSizes: [6, 14], controlHeight: 90, radius: [40] }, null);
    expect(out.join()).toContain("type size 6px");
    expect(out.join()).toContain("control height 90px");
    expect(out.join()).toContain("radius 40px");
  });
});

describe("extended praise ban", () => {
  it("rejects vague phrasing as well as adjectives", () => {
    for (const note of [
      "The layout is easy to scan at a glance for everyone.",
      "Feels natural because everything is where you expect it.",
      "A well-designed header with everything in one row.",
      "Smooth transitions between the list and the board.",
      "Professional typography sets the tone of the page.",
    ]) {
      expect(whyNoteSchema.safeParse(note).success, note).toBe(false);
    }
    expect(
      whyNoteSchema.safeParse("Row actions appear on hover, so the resting table stays quiet.")
        .success,
    ).toBe(true);
  });
});

describe("prompt with source, states, grades and licence", () => {
  const base = {
    site: "Twenty",
    siteUrl: "https://twenty.com",
    label: "Record table",
    componentType: "data-table",
    notes: null,
    builtWith: null,
    licence: "AGPL-3.0",
    version: { tag: "v0.40.0", commit: SHA },
    source,
    states: [
      { state: "default" as const, variants: ["light" as const] },
      { state: "hover" as const, variants: ["light" as const], note: "row actions appear" },
    ],
    matches: [
      {
        library: "TanStack",
        title: "Table",
        install: "npm i @tanstack/react-table",
        licence: "MIT",
        grade: "close" as const,
        diff: {
          same: ["Column model"],
          missing: ["Inline cell editing"],
          differs: ["Sticky first column"],
        },
      },
    ],
  };

  it("names the source, the licence verdict, the states and the gaps", () => {
    const prompt = buildPartPrompt(base);
    expect(prompt).toContain(`Twenty renders it with Select in ${PATH}:42 at v0.40.0`);
    expect(prompt).toContain("do not copy its code into a closed-source project");
    expect(prompt).toContain("States to support: default; hover (row actions appear).");
    expect(prompt).toContain("Start from TanStack Table (MIT, a close match).");
    expect(prompt).toContain("It lacks, so add: Inline cell editing.");
    expect(prompt).toContain("Change: Sticky first column.");
  });

  it("says so when there is no match, and allows copying permissive code", () => {
    const prompt = buildPartPrompt({
      ...base,
      licence: "MIT",
      noMatch: { reason: "No catalogued table edits cells inline with typed field editors." },
    });
    expect(prompt).toContain("No installable component is close enough");
    expect(prompt).not.toContain("Start from");
    expect(prompt).toContain("you may reuse its code");
  });
});

describe("follow-up: axe rules, state boxes, seed", () => {
  const checkedAt = "2026-12-01T10:00:00.000Z";
  it("lists axe rules matching the violation count", async () => {
    const { partA11ySchema } = await import("./sites.ts");
    const rule = { id: "color-contrast", impact: "serious", nodes: 3, help: "Text contrast" };
    expect(
      ok(partA11ySchema, { role: "grid", axe: { violations: 1, rules: [rule], checkedAt } }),
    ).toBe(true);
    expect(
      ok(partA11ySchema, { role: "grid", axe: { violations: 2, rules: [rule], checkedAt } }),
    ).toBe(false);
    expect(
      ok(partA11ySchema, { role: "grid", axe: { violations: 2, rules: [rule, rule], checkedAt } }),
    ).toBe(false);
    // The count alone still parses (the gate asks for rules once violations > 0).
    expect(ok(partA11ySchema, { role: "grid", axe: { violations: 2, checkedAt } })).toBe(true);
  });

  it("rejects unknown impacts, zero nodes and non-axe ids", async () => {
    const { axeRuleSchema } = await import("./sites.ts");
    expect(ok(axeRuleSchema, { id: "color-contrast", impact: "high", nodes: 1 })).toBe(false);
    expect(ok(axeRuleSchema, { id: "color-contrast", impact: "minor", nodes: 0 })).toBe(false);
    expect(ok(axeRuleSchema, { id: "Color Contrast", impact: "minor", nodes: 1 })).toBe(false);
  });

  it("takes a per-state box inside the image", async () => {
    const { partStateSchema } = await import("./sites.ts");
    const box = { x: 0.1, y: 0.1, w: 0.3, h: 0.4 };
    expect(ok(partStateSchema, { state: "open", variants: ["light"], box })).toBe(true);
    expect(
      ok(partStateSchema, { state: "open", variants: ["light"], box: { ...box, w: 0.95 } }),
    ).toBe(false);
  });

  it("only accepts fictional seed data", async () => {
    const { siteSeedSchema } = await import("./sites.ts");
    expect(
      ok(siteSeedSchema, { description: "Fictional companies and people", fictional: true }),
    ).toBe(true);
    expect(ok(siteSeedSchema, { description: "Stock Twenty seed", fictional: false })).toBe(false);
  });

  it("spots real brands but not UI words", async () => {
    const { REAL_BRANDS } = await import("./sites.ts");
    for (const t of ["Airbnb", "Anthropic", "Linear", "Stripe", "Vercel"])
      expect(REAL_BRANDS.test(t), t).toBe(true);
    for (const t of ["linear progress", "striped rows", "an apple-green badge"])
      expect(REAL_BRANDS.test(t), t).toBe(false);
  });
});

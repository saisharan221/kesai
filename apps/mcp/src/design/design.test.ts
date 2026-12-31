// check_design scoring and playbook content. Calibration fixtures are real Chromium audits of
// tools/design/eval/screens (re-record with `bun --filter @cc/design-tool calibrate`).
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CALIBRATION,
  CHECK_COUNT,
  PATTERN_GUIDES,
  PATTERNS,
  PLAYBOOK_VERSION,
  TELLS,
} from "@cc/core/design-playbook";
import { AUDIT_SCRIPT, AUDIT_VERSION } from "./audit.ts";
import {
  type Audit,
  CHECK_IDS,
  type CheckInput,
  checkDesign,
  checkSite,
  consoleErrors,
  renderCheckResult,
} from "./checks.ts";
import { renderPlaybook, SECTIONS } from "./render.ts";

const FIX = join(import.meta.dir, "fixtures");
const calibration = JSON.parse(readFileSync(join(FIX, "calibration.json"), "utf8")) as Record<
  string,
  {
    pattern: CheckInput["pattern"];
    mode: CheckInput["mode"];
    mustFail?: string[];
    mustWarn?: string[];
    exceptions?: string[];
    specs?: CheckInput["specs"];
  }
>;
const audit = (name: string, vp: "desktop" | "phone") =>
  readFileSync(join(FIX, "audits", `${name}.${vp}.json`), "utf8");
const run = (name: string, extra: Partial<CheckInput> = {}) => {
  const c = calibration[name];
  if (!c) throw new Error(`no calibration case ${name}`);
  return checkDesign({
    audits: [audit(name, "desktop"), audit(name, "phone")],
    pattern: c.pattern,
    mode: c.mode,
    exceptions: c.exceptions,
    specs: c.specs,
    ...extra,
  });
};
const findId = (r: ReturnType<typeof checkDesign>, id: string) =>
  r.findings.find((f) => f.id === id);
const ids = (r: ReturnType<typeof checkDesign>, s: "fail" | "warn") =>
  r.findings.filter((f) => f.status === s).map((f) => f.id);

/** A clean desktop audit to mutate in unit tests. */
const base = (over: Audit = {}): string =>
  JSON.stringify({
    ...JSON.parse(audit("strong-table", "desktop")),
    ...over,
  });

describe("character (playbook v3)", () => {
  const strong = JSON.parse(audit("strong-table", "desktop")) as Audit;
  const top = strong.type?.largest?.[0];
  const find = (specs: CheckInput["specs"]) =>
    checkDesign({ audits: [base()], specs, verbose: true }).findings.find(
      (f) => f.id === "character",
    );

  test("without a decision it is reported missing, not failed", () => {
    const r = checkDesign({ audits: [base()] });
    expect(r.missing.join(" ")).toContain("Character:");
    expect(r.findings.find((f) => f.id === "character")).toBeUndefined();
  });

  test("a declared hero must be the largest type", () => {
    expect(top).toBeDefined();
    const hero = String(top?.[1] ?? "");
    expect(find({ character: { decision: "The total owed is the page", hero } })?.status).toBe(
      "pass",
    );
    expect(
      find({ character: { decision: "The total owed is the page", hero: "Not on this page" } })
        ?.status,
    ).toBe("warn");
  });

  test("a declared accent must be in real use", () => {
    expect(
      find({ character: { decision: "Overdue rows carry the one magenta", accent: "#d6249f" } })
        ?.status,
    ).toBe("warn");
    expect(
      find({ character: { decision: "A neutral page", accent: "#777777" } })?.measured,
    ).toContain("isn't a saturated colour");
  });

  test("a character-only spec keeps the reference's measured specs as the comparison", () => {
    const r = checkDesign({
      audits: [base()],
      specs: { character: { decision: "Overdue invoices sort first" } },
      resolvedRefs: [
        {
          id: "grafana/dashboard",
          name: "Grafana Dashboard",
          url: "https://kesai.dev/sites/grafana",
          specs: { typeSizes: [40, 41], radius: [30] },
        },
      ],
      references: ["grafana/dashboard"],
      verbose: true,
    });
    const type = r.findings.find((f) => f.id === "spec-type");
    expect(type?.measured).toContain("vs Grafana Dashboard");
    expect(type?.status).toBe("warn");
  });
});

describe("calibration: strong screens are not flagged", () => {
  for (const name of Object.keys(calibration).filter((n) => n.startsWith("strong"))) {
    test(name, () => {
      const r = run(name);
      expect(ids(r, "fail")).toEqual([]);
      // Only advisory phone tap-target warnings are tolerated on strong screens.
      expect(ids(r, "warn").filter((id) => id !== "targets")).toEqual([]);
    });
  }

  test("a legitimate KPI row passes only with a reasoned exception", () => {
    const without = run("strong-ops-kpi", { exceptions: [] });
    expect(ids(without, "warn")).toContain("card-row");
    const withReason = run("strong-ops-kpi");
    const f = withReason.findings.find((x) => x.id === "card-row");
    expect(f?.status).toBe("pass");
    expect(f?.exception).toContain("live counters");
    const lazy = run("strong-ops-kpi", { exceptions: ["card-row: fine"] });
    expect(ids(lazy, "warn")).toContain("card-row");
  });
});

describe("calibration: known slop is flagged", () => {
  for (const name of Object.keys(calibration).filter((n) => n.startsWith("slop"))) {
    test(name, () => {
      const r = run(name);
      const fails = ids(r, "fail");
      const flagged = [...fails, ...ids(r, "warn")];
      for (const id of calibration[name]?.mustFail ?? []) expect(fails).toContain(id);
      const mustWarn = (calibration[name]?.mustWarn ?? []).filter(
        // v3.8 (Issue #5): website mode allows a single accented headline word; slop-tasteful still warns on tasteful-default & hype-copy and fails eyebrow.
        (id) => !(name === "slop-tasteful" && id === "gradient-text"),
      );
      for (const id of mustWarn) expect(flagged).toContain(id);
      // Warn-only tells (no mustFail) only need their warnings; the rest must block.
      if (calibration[name]?.mustFail) {
        expect(r.verdict).toBe("fix");
        expect(r.summary.exitCode).toBe(1);
      }
    });
  }
});

describe("check_design rules", () => {
  test("parse errors and missing audits are reported, not thrown", () => {
    const r = checkDesign({ audits: ["not json", JSON.stringify({ v: "other/1" })] });
    expect(r.missing.join(" ")).toContain("audits[0]: not valid JSON");
    expect(r.missing.join(" ")).toContain("audits[1]: missing `v: kesai-audit/");
    expect(r.verdict).toBe("incomplete");
    expect(r.summary.fail).toBe(0);
  });

  test("coverage: viewports, theme, states, screens, references, decisions", () => {
    const r = checkDesign({
      audits: [base()],
      pattern: "table",
      dials: { theme: "both" },
      states: ["empty", "loading"],
      screens: ["/invoices", "/customers"],
    });
    const m = r.missing.join("\n");
    expect(m).toContain("Phone audit");
    // A tablet audit is suggested, not required for a pass.
    expect(m).not.toContain("Tablet audit");
    expect(r.suggested?.join(" ")).toContain("Tablet audit");
    expect(m).toContain("dark theme");
    expect(m).toContain("no-results, error, long, selected");
    expect(m).toContain("/invoices, /customers");
    expect(m).toContain("References");
    expect(m).toContain("Decisions");
    expect(r.verdict).toBe("incomplete");
  });

  test("a complete, clean submission passes", () => {
    const r = checkDesign({
      audits: [
        audit("strong-table", "desktop"),
        audit("strong-table", "phone"),
        base({ vp: { w: 820, h: 1180 } }),
      ],
      pattern: "table",
      states: PATTERN_GUIDES.table.states,
      references: ["Stripe invoices list"],
      decisions: ["a → b → c", "d → e → f", "g → h → i"],
      specs: {
        character: { decision: "Overdue invoices sort first with the amount at risk" },
        shape: { style: "middle", reason: "quiet next to dense figures" },
        composition: [
          { decision: "Remind sits on each overdue invoice's row", from: "stripe/invoices" },
          { decision: "The amount at risk leads, above the list it sums", from: "stripe/invoices" },
        ],
      },
      exceptions: ["targets: phone layout is read-only for this release"],
    });
    expect(r.missing).toEqual([]);
    expect(r.verdict).toBe("pass");
    expect(r.summary.exitCode).toBe(0);
  });

  test("primary action must be visible in the first viewport", () => {
    const hit = checkDesign({ audits: [base()], primaryAction: "New invoice" });
    expect(hit.findings.find((f) => f.id === "primary-action")).toBeUndefined();
    const miss = checkDesign({ audits: [base()], primaryAction: "Send reminders" });
    expect(miss.findings.find((f) => f.id === "primary-action")?.status).toBe("fail");
  });

  test("rendered values are compared with committed specs", () => {
    const r = checkDesign({
      audits: [base()],
      specs: { typeSizes: [12, 16, 24], radius: [4], fontFamilies: ["Inter"], accentCount: 0 },
      verbose: true,
    });
    const by = Object.fromEntries(r.findings.map((f) => [f.id, f]));
    expect(by["spec-type"]?.status).toBe("fail");
    expect(by["spec-type"]?.measured).toContain("off-spec sizes");
    expect(by["spec-radius"]?.status).not.toBe("pass");
    expect(by["spec-fonts"]?.status).toBe("warn");
    expect(by["accent-count"]?.status).toBe("warn");
  });

  test("mode changes thresholds: one eyebrow is fine on a website, not in an app", () => {
    const a = base({ text: { ...JSON.parse(base()).text, eyebrows: 1 } });
    expect(
      checkDesign({ audits: [a], mode: "website" }).findings.find((f) => f.id === "eyebrow"),
    ).toBeUndefined();
    expect(
      checkDesign({ audits: [a], mode: "platform" }).findings.find((f) => f.id === "eyebrow")
        ?.status,
    ).toBe("warn");
  });

  test("findings carry reference and component-swap pointers", () => {
    const r = run("slop-table", { references: ["Linear issues list"] });
    const nested = r.findings.find((f) => f.id === "nested-frames");
    expect(nested?.lookAt).toContain("Linear issues list");
    expect(nested?.swap).toBe('compare_components({ type: "data-table" })');
    expect(nested?.where?.length).toBeGreaterThan(0);
  });

  test("self-report path scores at lower confidence", () => {
    const r = checkDesign({
      selfReport: {
        nestedFrames: 1,
        accentStripes: 0,
        maxButtonWords: 7,
        gradients: "purple",
        accentColors: 1,
      },
    });
    expect(r.confidence).toBe("self-reported");
    expect(ids(r, "fail").sort()).toEqual(["button-label", "nested-frames", "purple-gradient"]);
    expect(r.missing.join(" ")).not.toContain("Phone audit");
  });

  test("task priority: summary cards pushing the work below the fold", () => {
    const a = JSON.parse(base());
    a.fold = { ...a.fold, summaryCardsH: 460, firstControlY: 980 };
    const r = checkDesign({ audits: [JSON.stringify(a)], mode: "platform" });
    expect(r.findings.find((f) => f.id === "summary-above-work")?.status).toBe("fail");
  });
});

describe("overlap, clipping, images, console (benchmark misses)", () => {
  const one = (
    name: string,
    vp: "desktop" | "phone",
    id: string,
    extra: Partial<CheckInput> = {},
  ) =>
    checkDesign({ audits: [audit(name, vp)], verbose: true, ...extra }).findings.find(
      (f) => f.id === id,
    );
  // biome-ignore lint/suspicious/noExplicitAny: tests poke arbitrary audit fields
  const mutate = (fn: (a: Record<string, any>) => void, vp: "desktop" | "phone" = "desktop") => {
    const a = JSON.parse(audit("strong-layered", vp));
    fn(a);
    return JSON.stringify(a);
  };

  test("benchmark miss 1: a plan card pulled past its joined neighbours fails overlap on desktop", () => {
    const r = run("slop-pricing");
    const f = r.findings.find((x) => x.id === "overlap");
    expect(f?.status).toBe("fail");
    expect(f?.measured).toContain("joined cards with offset edges");
    expect(f?.where).toEqual(["desktop 1440×900 light"]);
    expect(f?.evidence?.[0]).toMatch(
      /^desktop: .*section\.plan \[\d+,\d+ \d+×\d+\] joins .* offset 16px$/,
    );
    expect(f?.fix).toContain("gap");
  });

  test("benchmark miss 2: a comparison table cut at phone width with no scroll cue fails clipping", () => {
    const f = run("slop-pricing").findings.find((x) => x.id === "clipping");
    expect(f?.status).toBe("fail");
    expect(f?.where).toEqual(["phone 390×844 light"]);
    expect(f?.evidence?.[0]).toMatch(
      /^phone: .*div\.scroll .* hides \d+ of 560px .* no scroll cue/,
    );
    expect(f?.fix).toContain("Scroll for more");
    // Same page on desktop: the table fits, nothing to report.
    expect(one("slop-pricing", "desktop", "clipping")?.status).toBe("pass");
  });

  test("covered text, colliding cards, cut text and broken images are each named with evidence", () => {
    const r = run("slop-overlap");
    const by = Object.fromEntries(r.findings.map((f) => [f.id, f]));
    const ov = by.overlap?.evidence?.join("\n") ?? "";
    expect(ov).toContain('h1 "Release notes" covered by header.top');
    expect(ov).toContain("(fixed)");
    expect(ov).toContain("covered by main > div.grid > section.card > span.new");
    expect(ov).toMatch(/overlaps .* by \d+×24/);
    expect(by.clipping?.evidence?.join("\n")).toContain("overflow:hidden");
    expect(by.images?.status).toBe("fail");
    expect(by.images?.evidence?.[0]).toContain("missing-screenshot.png");
    const md = renderCheckResult(r);
    expect(md).toContain("  - desktop: main > h1");
  });

  test("intentional layering passes: open menu, avatar stack, badge on icon, sticky bar, cued scroller", () => {
    for (const vp of ["desktop", "phone"] as const) {
      expect(one("strong-layered", vp, "overlap")?.status).toBe("pass");
      expect(one("strong-layered", vp, "clipping")?.status).toBe("pass");
      expect(one("strong-layered", vp, "images")?.status).toBe("pass");
    }
    const phone = JSON.parse(audit("strong-layered", "phone"));
    expect(phone.clip.scrollCued).toBeGreaterThanOrEqual(1);
    expect(phone.overlap.sampled).toBeGreaterThan(20);
    // The fade/hint is what makes it pass: the same scroller without one fails.
    const bare = mutate((a) => {
      a.clip.scrollNoCue = 1;
      a.clip.scrollExamples = [
        "div.table-wrap [16,300 358×280] hides 400 of 760px (53%) with no scroll cue",
      ];
    }, "phone");
    expect(checkDesign({ audits: [bare] }).findings.find((f) => f.id === "clipping")?.status).toBe(
      "fail",
    );
  });

  test("each overlap kind alone fails, and the fix addresses that kind only", () => {
    const kinds = [
      ["text", "Covered text"],
      ["boxes", "Colliding blocks"],
      ["seams", "Offset joined cards"],
    ] as const;
    for (const [k, fixHead] of kinds) {
      const f = checkDesign({ audits: [mutate((a) => (a.overlap[k] = 1))] }).findings.find(
        (x) => x.id === "overlap",
      );
      expect(f?.status).toBe("fail");
      expect(f?.fix.startsWith(fixHead)).toBe(true);
    }
  });

  test("audits from the previous script version skip the new checks instead of passing them", () => {
    const old = mutate((a) => {
      a.v = "kesai-audit/1";
      delete a.overlap;
      delete a.clip;
      delete a.resources;
    });
    const r = checkDesign({ audits: [old], verbose: true });
    for (const id of ["overlap", "clipping", "console-errors"])
      expect(r.findings.find((f) => f.id === id)).toBeUndefined();
  });

  test("page overflow names the element that pushes it", () => {
    const f = checkDesign({
      audits: [
        mutate((a) => {
          a.layout.overflowX = true;
          a.layout.overflowXBy = 170;
          a.layout.overflowXExamples = [
            "table.compare [16,900 560×400] ends at x=576 (viewport 390)",
          ];
        }, "phone"),
      ],
    }).findings.find((x) => x.id === "overflow");
    expect(f?.measured).toContain("170px too wide");
    expect(f?.evidence?.[0]).toContain("ends at x=576");
  });

  test("stretched images fail, heavy crops warn", () => {
    const st = (d: number, c: number) =>
      checkDesign({
        audits: [mutate((a) => Object.assign(a.layout, { distorted: d, cropped: c }))],
      }).findings.find((x) => x.id === "images")?.status;
    expect(st(1, 0)).toBe("fail");
    expect(st(0, 1)).toBe("warn");
    expect(st(0, 0)).toBeUndefined();
  });

  test("console: real errors fail once, noise and warnings don't", () => {
    expect(
      consoleErrors([
        "Uncaught TypeError: Cannot read properties of undefined (reading 'map')",
        "Failed to load resource: the server responded with a status of 404 () (app.css)",
        "GET /favicon.ico 404",
        "DevTools failed to load source map: Could not load content for chrome-extension://abc",
        "[vite] connected.",
        { type: "warning", text: "TypeError-looking warning" },
        { type: "error", text: "Hydration failed" },
        { level: "log", message: "hello" },
      ]),
    ).toEqual([
      "Uncaught TypeError: Cannot read properties of undefined (reading 'map')",
      "Failed to load resource: the server responded with a status of 404 () (app.css)",
      "Hydration failed",
    ]);
    const r = checkDesign({
      audits: [audit("strong-layered", "desktop"), audit("strong-layered", "phone")],
      console: [{ type: "error", text: "ReferenceError: chart is not defined" }],
    });
    const f = r.findings.find((x) => x.id === "console-errors");
    expect(f?.status).toBe("fail");
    expect(f?.where).toEqual(["desktop 1440×900 light"]); // counted once, not per viewport
    expect(f?.evidence).toEqual(["desktop: ReferenceError: chart is not defined"]);
    const quiet = checkDesign({
      audits: [audit("strong-layered", "desktop")],
      console: ["[HMR] connected", { type: "warning", text: "slow network" }],
      verbose: true,
    });
    expect(quiet.findings.find((x) => x.id === "console-errors")?.status).toBe("pass");
  });

  test("failed requests from Resource Timing fail console-errors without a console log", () => {
    const f = checkDesign({
      audits: [mutate((a) => (a.resources = { failed: 1, examples: ["404 script js/app.js"] }))],
    }).findings.find((x) => x.id === "console-errors");
    expect(f?.status).toBe("fail");
    expect(f?.evidence).toEqual(["404 script js/app.js"]);
  });

  test("self-report can state overlaps and clipped text", () => {
    const r = checkDesign({ selfReport: { overlaps: 1, clippedText: 2 } });
    expect(ids(r, "fail").sort()).toEqual(["clipping", "overlap"]);
  });
});

describe("readability (playbook v3.6+, audit v8+)", () => {
  // Real Chromium audits of small pages built to show each problem (and a clean twin).
  const bad = audit("readability-bad", "desktop");
  const good = audit("readability-good", "desktop");
  const find = (r: ReturnType<typeof checkDesign>, id: string) =>
    r.findings.find((f) => f.id === id);

  test("each readability problem is measured and named", () => {
    const r = checkDesign({ audits: [bad], verbose: true });
    expect(find(r, "line-length")?.status).toBe("fail");
    expect(find(r, "line-length")?.measured).toContain("118ch");
    expect(find(r, "label-gap")?.status).toBe("warn");
    expect(find(r, "label-gap")?.evidence?.join(" ")).toContain('187px after "Licence"');
    expect(find(r, "repeated-text")?.status).toBe("warn");
    expect(find(r, "empty-truth")?.status).toBe("fail");
    expect(find(r, "empty-truth")?.evidence?.[0]).toContain("beside 2 items");
    expect(find(r, "media-crop")?.measured).toBe("1 letterboxed, 0 blurred fills");
    expect(find(r, "side-panel")?.status).toBe("warn");
    expect(find(r, "disclosure-summary")?.evidence).toEqual(["Details"]);
    expect(find(r, "copy-command")?.measured).toBe("1 without a Copy button");
  });

  test("a marked reproduction keeps its original's density without failing Kesai's rules", () => {
    // The same page twice in real Chromium: an 11px, label-column copy of an original, once marked
    // data-kesai-reproduction and once not. Only the unmarked one is judged by the playbook.
    const unmarked = checkDesign({
      audits: [audit("reproduction-unmarked", "desktop")],
      verbose: true,
    });
    expect(find(unmarked, "min-text-size")?.status).toBe("fail");
    expect(find(unmarked, "label-gap")?.status).not.toBe("pass");
    expect(unmarked.scope).toBeUndefined();

    const marked = checkDesign({
      audits: [audit("reproduction-marked", "desktop")],
      verbose: true,
    });
    for (const id of ["min-text-size", "label-gap", "line-length"])
      expect(find(marked, id)?.status ?? "pass").toBe("pass");
    expect(marked.scope).toContain("1 reproduction region (twenty/command-menu; 79% of the text)");
    expect(marked.scope).toContain("tests/<part>.kesai.spec.ts");
    expect(renderCheckResult(marked)).toContain("Scope: 1 reproduction region");
  });

  test("the words in a marked reproduction aren't the page's own", () => {
    // Real Chromium: a file shown as it is ("Supercharge, seamless…", "John Doe", a <code> in it),
    // and one hype word in the page's own line above it.
    const { text } = JSON.parse(audit("reproduction-copy", "desktop"));
    expect(text.hype).toEqual(["effortless"]);
    expect(text.fake).toEqual([]);
  });

  test("a specimen on a mat is shown whole without counting as letterboxed (audit/10)", () => {
    const marked = checkDesign({ audits: [audit("specimen-marked", "desktop")], verbose: true });
    const unmarked = checkDesign({
      audits: [audit("specimen-unmarked", "desktop")],
      verbose: true,
    });
    expect(find(unmarked, "media-crop")?.measured).toBe("1 letterboxed, 0 blurred fills");
    expect(find(marked, "media-crop")?.status ?? "pass").toBe("pass");
    expect(find(unmarked, "media-crop")?.fix).toContain("data-kesai-specimen");
  });

  test("spacing names its top off-grid values; a declared scale exempts them", () => {
    const a = audit("specimen-marked", "desktop");
    const plain = find(checkDesign({ audits: [a], verbose: true }), "spacing-scale");
    expect(plain?.measured).toContain("top off-grid: 6px ×4, 10px ×4, 15px ×2, 18px ×2");
    const declared = find(
      checkDesign({ audits: [a], specs: { spacing: [6, 10] }, verbose: true }),
      "spacing-scale",
    );
    expect(declared?.measured).toContain("top off-grid: 15px ×2, 18px ×2");
    expect(declared?.measured).toContain("18.2% off the 4px grid");
  });

  test("a page review is decided by measurements; a design review names what's missing in one line", () => {
    const a = audit("readability-good", "desktop");
    const design = checkDesign({ audits: [a] });
    const process = ["References", "Character", "Shape", "Composition", "Decisions"];
    for (const p of process) expect(design.missing.join("\n")).toContain(`${p}:`);
    const page = checkDesign({ audits: [a], review: "page" });
    for (const p of process) expect(page.missing.join("\n")).not.toContain(`${p}:`);
    expect(page.suggested?.join(" ")).toContain(
      `Design inputs (not needed for a page review): ${process.join(", ")}`,
    );
    // With no failures, only uncovered viewports can hold the verdict back.
    const clean = { ...page, findings: [] };
    expect(clean.missing).toEqual(["Phone audit (390×844)."]);
    // The INCOMPLETE line itself names what's missing.
    const zero = checkDesign({ audits: [a], review: "page", exceptions: [] });
    if (zero.verdict === "incomplete")
      expect(renderCheckResult(zero).split("\n")[0]).toContain("but missing: Phone audit");
  });

  test("a tooltip waiting for its hover isn't what its link is read on", () => {
    // Real Chromium: two grey links on white. One has a dark, faded-out [data-tip] tooltip; the
    // other really is covered by its ::after.
    const { contrast } = JSON.parse(audit("tooltip-hidden", "desktop"));
    expect(contrast.worst.map((w: { t: string }) => w.t)).toEqual(["Covered"]);
  });

  test("what is only read out has no box to run out of, and a row of buttons isn't a row of cards", () => {
    // Real Chromium: a list in words inside .sr-only, a 60px line holding 97px of text, and four
    // 180×52 pills with an icon each.
    const { layout, grids } = JSON.parse(audit("visually-hidden", "desktop"));
    expect(layout.overflowTextExamples).toEqual(["p.narrow [40,109 60×24] content 97px in 60px"]);
    expect(grids).toEqual([]);
  });

  test("a name stretched over its line is as big to press as the line", () => {
    // Real Chromium: four 20px names in 56px lines. Two cover their line with an ::after, one has
    // an ::after that presses fall through, one has none. Below them a drawing marked
    // data-kesai-ignore, where one sheet lies on the words of another.
    const { targets, clip } = JSON.parse(audit("stretched-names", "phone"));
    expect(targets.examples44).toEqual([
      '78×20 button "Only a ring"',
      '99×20 button "Only its name"',
    ]);
    expect(clip.chartCollide).toBe(0);
  });

  test("a focus ring can stand around the row or the card a control stands for, or on its name", () => {
    // Real Chromium, nine controls with no outline of their own. Two are alone in a row that gets the
    // ring, one draws it with an ::after laid over its card, and a question has it around the sign
    // beside it, a ::before of its <details>. One has it on the name inside it, and a checkbox on the
    // switch drawn next to it. Two share a row, so its ring doesn't say which of them is meant, and
    // the last one only shows a tip.
    const { focus } = JSON.parse(audit("focus-rows", "desktop"));
    expect(focus.tested).toBe(9);
    expect(focus.examples).toEqual([
      'button "Canyon"',
      'button "Delete Canyon"',
      'button "Move up"',
    ]);
  });

  test("a rule inside a rule belongs to the one around it, not to the whole page", () => {
    // Real Chromium, a stylesheet with nesting. Three controls have a ring in a nested
    // &:focus-visible, one of them only after a transition, and "Cancel" has none. The line of news
    // that runs on by itself stands still under a nested prefers-reduced-motion.
    const { focus, visuals } = JSON.parse(audit("nested-css", "desktop"));
    expect(focus).toMatchObject({ tested: 4, none: 1, examples: ['button "Cancel"'] });
    expect(visuals).toMatchObject({ marqueeTracks: 1, reducedMotionSafe: true });
  });

  test("names, rows and empty states are read the way somebody using the page meets them", () => {
    // Real Chromium. Buttons: one named by a heading, one by its picture's alt, one by its svg's
    // title, one by nothing, a chip with a count, and two below the fold in a section with
    // content-visibility: auto, whose text the browser hands out only once it has painted it. Links:
    // a card, and a sentence on two lines.
    const { buttons, read } = JSON.parse(audit("list-names", "desktop"));
    expect(buttons.unnamed).toBe(1);
    expect(buttons.long).toEqual(["Click here to get started with importing your contacts"]);
    // Counts in a sidebar, keys in a menu and a button at the end of its line aren't values; the
    // two facts are, far from their labels.
    expect(read.labelGap).toMatchObject({ rows: 2, wide: 2 });
    expect(read.labelGap.examples.join(" ")).toMatch(/after "Licence".*after "Author"/);
    // Faint rows behind an empty state show what will be there. A member in the list is one.
    expect(read.emptyClaims).toEqual({ n: 1, examples: ['p "No members yet." beside 1 items'] });
  });

  test("a toolbar pinned under a pinned header is anchored to the edge, as the header is", () => {
    // Real Chromium: a header at the top, a toolbar under it and a bar halfway down the screen, all
    // pinned, over a long list. Only what passes under the last one stays covered.
    const { overlap } = JSON.parse(audit("pinned-bars", "desktop"));
    expect(overlap.floatingBars).toBe(1);
    expect(overlap.textExamples.length).toBeGreaterThan(0);
    for (const e of overlap.textExamples) expect(e).toContain("covered by div.float");
  });

  test("a heading in a row or column of its own is followed by what stands after or beside it", () => {
    // Real Chromium: three headings in a wrapper with their content outside it, one under a picture,
    // one alone in its card and one in the last row of the page.
    const { headings } = JSON.parse(audit("heading-rows", "desktop")).quality;
    expect(headings).toEqual({
      widows: 0,
      orphans: 2,
      examples: ['nothing after h3 "Alone in its card"', 'nothing after h2 "Last on the page"'],
    });
  });

  test("a heading hidden from sight alone is a level in the outline, one hidden from everybody isn't", () => {
    // Real Chromium: h1, an sr-only h2 and two h3 cards; then h2, an aria-hidden sr-only h3 and an h4.
    const { headings } = JSON.parse(audit("heading-levels", "desktop"));
    expect(headings.skipped).toBe(1);
    expect(headings.examples).toHaveLength(1);
    expect(headings.examples[0]).toEndWith("skipped H2→H4");
  });

  test("a positioned tooltip isn't text overflow, but still counts when it widens the page (audit/11)", () => {
    // Real Chromium: a [data-tip] link with its absolute ::after shown, a 60px label holding
    // 247px of text, and a right-edge tooltip that pushes the page 60px wide.
    const f = find(
      checkDesign({ audits: [audit("tooltip-overflow", "desktop")], verbose: true }),
      "overflow",
    );
    const ev = f?.evidence?.join("\n") ?? "";
    expect(f?.status).toBe("fail");
    expect(ev).toContain("span.tight");
    expect(ev).not.toContain("p:nth-of-type(1) > a");
    expect(ev).toContain(
      "a.edge [1320,8 120×24]::after/::before (tooltip) widens the page by 60px",
    );
  });

  test("the clean twin passes every readability check", () => {
    const r = checkDesign({ audits: [good], verbose: true });
    for (const id of [
      "line-length",
      "label-gap",
      "repeated-text",
      "empty-truth",
      "media-crop",
      "side-panel",
      "disclosure-summary",
      "copy-command",
    ])
      expect(find(r, id)?.status).toBe("pass");
    // An explicit comparison shown twice is not a repeat (it was in the bad page too).
    expect(JSON.stringify(find(checkDesign({ audits: [bad] }), "repeated-text"))).not.toContain(
      "original 7 of 9",
    );
  });

  test("anchor-to-action: a first-viewport jump link satisfies the primary action", () => {
    const r = checkDesign({ audits: [bad], primaryAction: "Copy install command", verbose: true });
    expect(find(r, "primary-action")?.status).toBe("pass");
    expect(find(r, "primary-action")?.measured).toContain('"Install" in the first viewport');
  });

  test("type scale: steps on the declared token scale are not near-duplicates", () => {
    const sized = base({
      type: {
        ...JSON.parse(base()).type,
        sizes: [
          [16, 900],
          [15, 700],
          [14, 500],
          [13, 300],
          [20, 100],
        ],
      },
    });
    const free = find(checkDesign({ audits: [sized], verbose: true }), "type-scale");
    expect(free?.measured).toContain("near-duplicate");
    const declared = find(
      checkDesign({ audits: [sized], specs: { typeSizes: [13, 14, 15, 16, 20] }, verbose: true }),
      "type-scale",
    );
    expect(declared?.status).toBe("pass");
    const off = find(
      checkDesign({ audits: [sized], specs: { typeSizes: [14, 16, 20] }, verbose: true }),
      "type-scale",
    );
    expect(off?.measured).toContain("off your scale: 13/15px");
  });

  test("targets: WCAG 2.2 spacing exception, and 44px on phone only for controls", () => {
    // Two 16px buttons 4px apart fail; an isolated 16px link passes; a 36px button warns on
    // phone; 30px chips (links) are not counted against 44px.
    const t = JSON.parse(audit("readability-targets", "phone")).targets;
    expect(t).toMatchObject({ under24: 2, under44: 1 });
    expect(t.examples).toEqual(['16×16 button "a"', '16×16 button "b"']);
  });

  test("audits from audit v7 skip the readability checks", () => {
    const old = JSON.parse(bad);
    delete old.read;
    const r = checkDesign({ audits: [JSON.stringify(old)], verbose: true });
    for (const id of ["line-length", "label-gap", "empty-truth", "copy-command"])
      expect(find(r, id)).toBeUndefined();
  });
});

describe("visual quality gate (playbook v3.9, audit/12 + screenshot probe)", () => {
  // Real Chromium: one good page and one with every flaw planted, each captured at 1440 and 390,
  // light and dark, plus 1440 with prefers-reduced-motion, all with the screenshot probe.
  const QUALITY = ["desktop", "desktop-dark", "phone", "phone-dark", "desktop-reduced"];
  const sweep = (name: string) =>
    QUALITY.map((v) => readFileSync(join(FIX, "audits", `quality-${name}.${v}.json`), "utf8"));
  const NEW = [
    "state-delta",
    "focus-order",
    "apca-contrast",
    "invisible-borders",
    "image-blowout",
    "reduced-motion",
    "focal-point",
    "vertical-rhythm",
    "image-scale",
    "alignment",
    "heading-breaks",
  ];
  const good = checkDesign({ audits: sweep("good"), review: "page", verbose: true });
  const bad = checkDesign({ audits: sweep("bad"), review: "page", verbose: true });

  test("the good page passes every new rule in every width, theme and motion setting", () => {
    for (const id of NEW) expect([id, findId(good, id)?.status]).toEqual([id, "pass"]);
    expect(good.summary.fail).toBe(0);
    expect(
      good.byViewport?.every((v) => !v.fail.length && v.warn.every((id) => !NEW.includes(id))),
    ).toBe(true);
  });

  test("the bad page fails or warns on every planted flaw, with evidence", () => {
    expect(ids(bad, "fail")).toEqual(
      expect.arrayContaining(["state-delta", "focus-order", "invisible-borders", "reduced-motion"]),
    );
    expect(ids(bad, "warn")).toEqual(
      expect.arrayContaining([
        "apca-contrast",
        "image-blowout",
        "focal-point",
        "vertical-rhythm",
        "image-scale",
        "alignment",
        "heading-breaks",
      ]),
    );
    const ev = (id: string) => findId(bad, id)?.evidence?.join("\n") ?? "";
    expect(ev("focus-order")).toContain('Tab jumps back: a "Jump" → a "Learn more"');
    expect(ev("focus-order")).toContain("row-reverse");
    expect(ev("apca-contrast")).toContain("Lc 26");
    expect(ev("vertical-rhythm")).toContain("84px vs 92px");
    expect(ev("alignment")).toContain("x=200 vs p.indent");
    expect(ev("heading-breaks")).toContain('nothing after h3 "Lonely heading"');
    expect(ev("reduced-motion")).toContain("span.spin animates transform");
    expect(findId(bad, "image-blowout")?.where).toEqual(["phone 390×844 dark"]);
  });

  test("dark-only flaws are pinned to the dark viewports in the per-width verdict", () => {
    const by = new Map(bad.byViewport?.map((v) => [v.viewport, v]));
    expect(by.get("desktop 1440×900 dark")?.fail).toContain("invisible-borders");
    expect(by.get("desktop 1440×900 light")?.fail).not.toContain("invisible-borders");
    expect(by.get("desktop 1440×900 light reduced-motion")?.fail).toContain("reduced-motion");
    expect(renderCheckResult(bad)).toContain("By viewport: desktop 1440×900 light FIX (");
  });

  test("without a probe the new pixel rules skip and the result suggests --matrix", () => {
    const r = checkDesign({
      audits: [audit("readability-good", "desktop")],
      review: "page",
      verbose: true,
    });
    for (const id of ["state-delta", "image-blowout", "reduced-motion", "focal-point"])
      expect(findId(r, id)).toBeUndefined();
    expect(r.suggested?.join(" ")).toContain("--matrix");
    expect(r.byViewport).toBeUndefined();
  });
});

describe("audit/11 calibration bugs from the /sites pages", () => {
  test("a tooltip on a link inside a paragraph, with an allow-discrete display transition, isn't text overflow", () => {
    const r = checkDesign({
      audits: [audit("tooltip-discrete", "desktop"), audit("tooltip-discrete", "phone")],
      verbose: true,
    });
    const f = findId(r, "overflow");
    const ev = f?.evidence?.join("\n") ?? "";
    expect(ev).not.toContain("content 416px");
    expect(f?.measured).not.toContain("text elements overflow");
    // Page widening by the tooltip at 390px is real and still reported.
    expect(ev).toContain("(tooltip) widens the page by 50px");
  });

  test("an on-grid scale with too many steps says so and lists them, never '0% off the grid'", () => {
    const f = findId(
      checkDesign({ audits: [audit("spacing-steps", "desktop")], verbose: true }),
      "spacing-scale",
    );
    expect(f?.status).toBe("warn");
    expect(f?.measured).toContain(
      "18 distinct steps (4/8/12/16/20/24/28/32/36/40/44/48/56/64/72/80/96/112px)",
    );
    expect(f?.measured).not.toContain("0% off");
    expect(f?.fix).toContain("Merge to 5–8 steps");
  });

  test("inline links in running text are exempt from the 44px phone target; standalone controls aren't", () => {
    const f = findId(
      checkDesign({ audits: [audit("inline-links", "phone")], verbose: true }),
      "targets",
    );
    expect(f?.status).toBe("warn");
    expect(f?.measured).toBe(
      '3 controls under 44px on phone (60×32 button "Copy", 63×32 button "Share", 68×32 button "Export")',
    );
  });
});

describe("playbook content", () => {
  test("every tell maps to real checks and every pattern to real tells", () => {
    expect(TELLS.length).toBe(30);
    for (const t of TELLS) for (const c of t.checks) expect(CHECK_IDS).toContain(c);
    for (const p of PATTERNS)
      for (const id of PATTERN_GUIDES[p].avoid) expect(TELLS.map((t) => t.id)).toContain(id);
    expect(new Set(TELLS.map((t) => t.id)).size).toBe(TELLS.length);
    expect(new Set(CHECK_IDS).size).toBe(CHECK_IDS.length);
    // kesai.dev/design states this number.
    expect(CHECK_IDS.length).toBe(CHECK_COUNT);
  });

  test("calibration includes good screens that must not change", () => {
    expect(CALIBRATION.some((c) => c.id === "good-screen" && /Keep it/.test(c.expect))).toBe(true);
  });

  test("a user's direction decides the style, cohesively", () => {
    const text = renderPlaybook({
      pattern: "dashboard",
      auditUrl: "https://mcp.test/design/audit.js",
      direction: "soft, very rounded,\n calm",
    });
    expect(text).toContain("## Direction (from the user)");
    expect(text).toContain('"soft, very rounded, calm"');
    expect(text).toContain("shape, type, density and colour");
    const none = renderPlaybook({
      pattern: "dashboard",
      auditUrl: "https://mcp.test/design/audit.js",
    });
    expect(none).not.toContain("## Direction");
  });

  test("aggressiveness defaults to bold and renders subtle, bold, and overhaul rules", () => {
    const def = renderPlaybook({ pattern: "dashboard", auditUrl: "https://mcp.test/audit.js" });
    expect(def).toContain("## Refactor aggressiveness: Bold");
    expect(def).toContain("2-second Before/After squint test");

    const subtle = renderPlaybook({
      pattern: "dashboard",
      aggressiveness: "subtle",
      auditUrl: "https://mcp.test/audit.js",
    });
    expect(subtle).toContain("## Refactor aggressiveness: Subtle");
    expect(subtle).toContain("Keep the existing layout skeleton");

    const overhaul = renderPlaybook({
      pattern: "dashboard",
      aggressiveness: "overhaul",
      auditUrl: "https://mcp.test/audit.js",
    });
    expect(overhaul).toContain("## Refactor aggressiveness: Overhaul");
    expect(overhaul).toContain("disposable");

    const warnResult = run("strong-ops-kpi", { exceptions: [], aggressiveness: "bold" });
    const rendered = renderCheckResult(warnResult);
    expect(rendered).toContain("Action required (`bold`)");
    expect(rendered).toContain("Do NOT stop");
    expect(warnResult.aggressivenessGuidance).toContain("Do NOT stop");

    // Inapplicable pattern states (`state: n/a ...`) satisfy coverage and pass includes inline selfCheck.
    const pricingPass = checkDesign({
      audits: [
        base({ vp: { w: 1440, h: 900 } }),
        base({ vp: { w: 820, h: 1180 } }),
        // The table fixture's phone stand-in: its 32px desktop buttons grown to 44px on touch.
        base({
          vp: { w: 390, h: 844 },
          targets: { n: 8, under24: 0, under44: 0, examples: [], examples44: [] },
          gate: {
            ...JSON.parse(audit("strong-table", "desktop")).gate,
            primary44: { n: 0, examples: [] },
          },
        }),
      ],
      // The fixture's 12px initials marks: a project override of the 13px website floor.
      textFloorPx: 12,
      pattern: "pricing",
      references: ["linear/pricing"],
      states: ["monthly", "yearly: n/a - no yearly billing", "phone"],
      specs: {
        character: { decision: "Annual savings sit right beside the toggle" },
        shape: { style: "middle", from: "linear/pricing", reason: "Matches crisp 8px cards" },
        composition: [
          { decision: "Three plans side by side", from: "linear/pricing" },
          { decision: "Full matrix below fold", from: "linear/pricing" },
        ],
      },
      decisions: [
        "Plan columns → side by side → easy scan",
        "Flat cards → no glow → clear hierarchy",
        "Single accent → primary CTA → clear choice",
      ],
    });
    expect(pricingPass.missing).toEqual([]);
    expect(pricingPass.verdict).toBe("pass");
    expect(pricingPass.selfCheck?.length).toBeGreaterThan(5);
    expect(renderCheckResult(pricingPass)).toContain("Self-check on your screenshots:");
  });

  test("default view stays compact and points at find_references with a fallback", () => {
    for (const p of PATTERNS) {
      const text = renderPlaybook({ pattern: p, auditUrl: "https://mcp.test/design/audit.js" });
      // ~4K tokens: v3 added Character, v3.2 Shape, v3.4 Composition, v3.6 the readability
      // principles (flagship first, headings above content, ~65ch, data truth); keep new text in
      // sections, not the default view.
      expect(text.length).toBeLessThan(17_000);
      expect(text).toContain(`find_references({ pattern: "${PATTERN_GUIDES[p].refs.pattern ?? p}"`);
      expect(text).toContain("get_site");
      expect(text).toContain("https://mcp.test/design/audit.js");
      expect(text).toContain(PLAYBOOK_VERSION);
    }
    for (const section of SECTIONS)
      expect(renderPlaybook({ section, auditUrl: "x" }).length).toBeGreaterThan(500);
  });

  test("content is generalised: no private product names or people", () => {
    const all = [
      renderPlaybook({ section: "full", auditUrl: "x" }),
      renderPlaybook({ section: "calibration", auditUrl: "x" }),
      readdirSync(join(import.meta.dir, "../../../../tools/design/eval/screens")).join(" "),
    ].join("\n");
    for (const word of ["Videntic", "Sira", "Keenan", "AI Visibility", "inbox.md", "x-img"]) {
      expect(all).not.toContain(word);
    }
  });

  test("audit script is plain browser JS with a stable version", () => {
    expect(() => new Function(`return ${AUDIT_SCRIPT}`)).not.toThrow();
    expect(AUDIT_SCRIPT).toContain(`"${AUDIT_VERSION}"`);
    expect(AUDIT_SCRIPT).not.toContain("__name");
    // Served from auditUrl; the inline copy is only a fallback. Overlap/clipping sampling grew it.
    // v3.4 added chart spill and entity marks, v3.5 label collisions, explainers, same marks,
    // v3.6 (audit/8) readability: measure, label gap, repeats, empty truth, media, panels, commands.
    // audit/11 measures elements without their positioned tooltips (+~1K).
    // v3.7 (main) added region scoping, data-kesai-ignore, wider scroll cues and guards.
    // audit/12 adds APCA, invisible borders, rhythm, image scale, alignment and heading breaks (+~7K).
    expect(AUDIT_SCRIPT.length).toBeLessThan(100_000);
  });
});

describe("polish split (playbook v3.7)", () => {
  // biome-ignore lint/suspicious/noExplicitAny: unit tests mutate individual audit counters
  const makeAudit = (mutate: (a: Record<string, any>) => void): string => {
    const a = JSON.parse(audit("strong-table", "desktop"));
    mutate(a);
    return JSON.stringify(a);
  };

  test("each of the 7 polish-* checks fires independently with warn status", () => {
    const cases: {
      id: string;
      // biome-ignore lint/suspicious/noExplicitAny: mutating fixture fields
      trigger: (a: Record<string, any>) => void;
      // biome-ignore lint/suspicious/noExplicitAny: mutating fixture fields
      boundaryPass?: (a: Record<string, any>) => void;
      fixIncludes?: string;
    }[] = [
      {
        id: "polish-justified",
        trigger: (a) => (a.polish.justified = 1),
        boundaryPass: (a) => (a.polish.justified = 0),
      },
      {
        id: "polish-cramped",
        trigger: (a) => (a.polish.cramped = 1),
        boundaryPass: (a) => (a.polish.cramped = 0),
        fixIncludes: ">4 words",
      },
      {
        id: "polish-bounce",
        trigger: (a) => (a.polish.bounce = 1),
        boundaryPass: (a) => (a.polish.bounce = 0),
      },
      {
        id: "polish-wide-track",
        trigger: (a) => (a.polish.wideTrack = 2),
        boundaryPass: (a) => (a.polish.wideTrack = 1),
      },
      {
        id: "polish-blobs",
        trigger: (a) => (a.polish.blobShapes = 1),
        boundaryPass: (a) => (a.polish.blobShapes = 0),
      },
      {
        id: "polish-shadows",
        trigger: (a) => (a.effects.distinctShadows = 5),
        boundaryPass: (a) => (a.effects.distinctShadows = 4),
      },
      {
        id: "polish-caps",
        trigger: (a) => (a.type.upper = 151),
        boundaryPass: (a) => (a.type.upper = 150),
      },
    ];

    expect(CHECK_IDS).not.toContain("polish");
    for (const tc of cases) {
      expect(CHECK_IDS).toContain(tc.id);
      const warned = checkDesign({ audits: [makeAudit(tc.trigger)], verbose: true });
      const f = warned.findings.find((x) => x.id === tc.id);
      expect(f?.status).toBe("warn");
      if (tc.fixIncludes) expect(f?.fix).toContain(tc.fixIncludes);
      // Other polish-* checks stay clean when only one is triggered.
      const otherPolishWarns = warned.findings.filter(
        (x) => x.id.startsWith("polish-") && x.id !== tc.id && x.status !== "pass",
      );
      expect(otherPolishWarns).toEqual([]);

      if (tc.boundaryPass) {
        const clean = checkDesign({ audits: [makeAudit(tc.boundaryPass)], verbose: true });
        expect(clean.findings.find((x) => x.id === tc.id)?.status).toBe("pass");
      }
    }
  });

  test("per-check exception silences only that check, while legacy polish: alias silences all polish-*", () => {
    const raw = makeAudit((a) => {
      a.polish.bounce = 1;
      a.polish.cramped = 1;
      a.effects.distinctShadows = 6;
    });

    const single = checkDesign({
      audits: [raw],
      exceptions: ["polish-bounce: drawn animation spring on hero diagram"],
      verbose: true,
    });
    const bySingle = Object.fromEntries(single.findings.map((f) => [f.id, f]));
    expect(bySingle["polish-bounce"]?.status).toBe("pass");
    expect(bySingle["polish-bounce"]?.exception).toContain("drawn animation spring");
    expect(bySingle["polish-cramped"]?.status).toBe("warn");
    expect(bySingle["polish-shadows"]?.status).toBe("warn");

    const legacy = checkDesign({
      audits: [raw],
      exceptions: ["polish: intentional editorial art direction throughout screen"],
      verbose: true,
    });
    const byLegacy = Object.fromEntries(legacy.findings.map((f) => [f.id, f]));
    expect(byLegacy["polish-bounce"]?.status).toBe("pass");
    expect(byLegacy["polish-cramped"]?.status).toBe("pass");
    expect(byLegacy["polish-shadows"]?.status).toBe("pass");
    expect(byLegacy["polish-bounce"]?.exception).toContain("editorial art direction");
    expect(byLegacy["polish-cramped"]?.exception).toContain("editorial art direction");
    expect(byLegacy["polish-shadows"]?.exception).toContain("editorial art direction");
  });
});

describe("per-role shape specs and spec-type tolerances (playbook v3.7)", () => {
  const makeAudit = (
    // biome-ignore lint/suspicious/noExplicitAny: unit tests mutate shape and type measurements
    mutate: (a: Record<string, any>) => void,
    vp: "desktop" | "phone" = "desktop",
  ) => {
    const a = JSON.parse(audit("strong-table", vp));
    mutate(a);
    return JSON.stringify(a);
  };

  test("deliberate per-role controlRadii + containerRadii passes shape-system and spec-radius", () => {
    const roleAudit = makeAudit((a) => {
      a.shape = {
        ...a.shape,
        surfaces: 14,
        pills: 0,
        radius: [
          [10, 10],
          [16, 4],
        ],
        topRadiusShare: 714,
        roles: {
          controls: [[10, 10]],
          containers: [[16, 4]],
          ctl: [10, 0],
          box: [4, 0],
        },
        offCorner: 0,
      };
    });
    const specs: CheckInput["specs"] = {
      shape: {
        style: "round",
        controlRadii: [10],
        containerRadii: [16],
        from: "stripe/dashboard",
        reason: "10px crisp controls nested inside 16px rounded cards",
      },
    };
    const r = checkDesign({ audits: [roleAudit], specs, verbose: true });
    const by = Object.fromEntries(r.findings.map((f) => [f.id, f]));
    expect(by["shape-system"]?.status).toBe("pass");
    expect(by["shape-system"]?.measured).toContain("middle controls + round containers");
    expect(by["spec-radius"]?.status).toBe("pass");

    // Off-spec controls (4px instead of 10px) fail spec-radius with clear per-role reporting.
    const badControls = makeAudit((a) => {
      a.shape = {
        ...a.shape,
        surfaces: 14,
        pills: 0,
        radius: [
          [4, 10],
          [16, 4],
        ],
        topRadiusShare: 714,
        roles: {
          controls: [[4, 10]],
          containers: [[16, 4]],
          ctl: [10, 0],
          box: [4, 0],
        },
        offCorner: 0,
      };
    });
    const bad = checkDesign({ audits: [badControls], specs, verbose: true });
    const radFinding = bad.findings.find((f) => f.id === "spec-radius");
    expect(radFinding?.status).toBe("fail");
    expect(radFinding?.measured).toContain("controls off-spec 4px (spec 10px)");

    // Without roles in the audit, checkDesign still derives combined unique radii for spec-radius fallback.
    const noRoles = makeAudit((a) => {
      a.shape = {
        surfaces: 14,
        pills: 0,
        radius: [
          [10, 10],
          [16, 4],
        ],
        topRadiusShare: 714,
      };
    });
    const fallback = checkDesign({ audits: [noRoles], specs, verbose: true });
    expect(fallback.findings.find((f) => f.id === "spec-radius")?.status).toBe("pass");
  });

  test("per-role sharp+round mixing or missing from/reason still warns in shape-system", () => {
    const mixedAudit = makeAudit((a) => {
      a.shape = {
        ...a.shape,
        surfaces: 12,
        pills: 0,
        radius: [
          [2, 6],
          [16, 6],
        ],
        topRadiusShare: 500,
        roles: {
          controls: [[2, 6]],
          containers: [[16, 6]],
          ctl: [6, 0],
          box: [6, 0],
        },
        offCorner: 0,
      };
    });
    const r = checkDesign({
      audits: [mixedAudit],
      specs: {
        shape: {
          style: "round",
          controlRadii: [2],
          containerRadii: [16],
          from: "custom/brand",
          reason: "Attempting to mix sharp 2px controls with 16px cards",
        },
      },
      verbose: true,
    });
    expect(r.findings.find((f) => f.id === "shape-system")?.status).toBe("warn");
  });

  test("spec-type accepts ±1px rounding tolerance and catches larger drift", () => {
    const nearSpec = makeAudit((a) => {
      a.textChars = 1000;
      a.type = {
        ...a.type,
        bodyPx: 14.4,
        sizes: [
          [12.8, 200],
          [14.4, 650],
          [23.2, 150],
        ],
      };
    });
    const ok = checkDesign({
      audits: [nearSpec],
      specs: { typeSizes: [12, 14, 24] },
      verbose: true,
    });
    expect(ok.findings.find((f) => f.id === "spec-type")?.status).toBe("pass");

    const drifted = makeAudit((a) => {
      a.textChars = 1000;
      a.type = {
        ...a.type,
        bodyPx: 14,
        sizes: [
          [14, 700],
          [18, 300],
        ],
      };
    });
    const bad = checkDesign({
      audits: [drifted],
      specs: { typeSizes: [12, 14, 24] },
      verbose: true,
    });
    expect(bad.findings.find((f) => f.id === "spec-type")?.status).toBe("fail");
  });

  test("spec-type allows responsive root-rem scaling on phone viewports while catching off-spec sizes", () => {
    // Desktop spec [12, 14, 20, 28]; phone root rem scaled by 0.875 (14px -> 12.25px).
    const scaledPhone = makeAudit((a) => {
      a.textChars = 1000;
      a.type = {
        ...a.type,
        bodyPx: 12.3,
        sizes: [
          [10.5, 100],
          [12.3, 650],
          [17.5, 150],
          [24.5, 100],
        ],
      };
    }, "phone");
    const passScaled = checkDesign({
      audits: [scaledPhone],
      mode: "platform",
      specs: { typeSizes: [12, 14, 20, 28] },
      verbose: true,
    });
    expect(passScaled.findings.find((f) => f.id === "spec-type")?.status).toBe("pass");

    // Genuinely off-spec size on phone (22px matches neither spec nor 0.875× scaled spec) still fails.
    const badPhone = makeAudit((a) => {
      a.textChars = 1000;
      a.type = {
        ...a.type,
        bodyPx: 12.3,
        sizes: [
          [12.3, 700],
          [22, 300],
        ],
      };
    }, "phone");
    const failPhone = checkDesign({
      audits: [badPhone],
      mode: "platform",
      specs: { typeSizes: [12, 14, 20, 28] },
      verbose: true,
    });
    expect(failPhone.findings.find((f) => f.id === "spec-type")?.status).toBe("fail");
    expect(failPhone.findings.find((f) => f.id === "spec-type")?.measured).toContain("22");

    // Same scaled sizes on desktop (not phone) do NOT get rem-scaling tolerance.
    const scaledDesktop = makeAudit((a) => {
      a.textChars = 1000;
      a.type = {
        ...a.type,
        bodyPx: 12.3,
        sizes: [
          [12.3, 650],
          [17.5, 200],
          [24.5, 150],
        ],
      };
    }, "desktop");
    const failDesktop = checkDesign({
      audits: [scaledDesktop],
      mode: "platform",
      specs: { typeSizes: [12, 14, 20, 28] },
      verbose: true,
    });
    expect(failDesktop.findings.find((f) => f.id === "spec-type")?.status).toBe("fail");
  });
});

describe("design-lead gate (audit/12): what a reviewer caught that the rules passed", () => {
  const strong = JSON.parse(audit("strong-table", "desktop")) as Audit;
  const gate = (g: Record<string, unknown>, over: Audit = {}) =>
    base({ ...over, gate: { ...strong.gate, ...g } as Audit["gate"] });
  const one = (audits: string[], extra: Partial<CheckInput> = {}) =>
    checkDesign({ audits, review: "page", verbose: true, ...extra });
  const status = (r: ReturnType<typeof checkDesign>, id: string) => findId(r, id)?.status;

  test("the clean strong screens pass every gate rule", () => {
    for (const id of ["flat-headings", "cut-copy", "stills", "edgeless-surfaces", "said-twice"])
      expect([id, status(run("strong-table", { verbose: true }), id)]).not.toEqual([id, "fail"]);
  });

  test("h2 at body size fails on Kesai's own UI and websites; a dense app's panel titles only warn", () => {
    const flat = {
      flatHeads: { n: 4, same: 0, h2: 4, body: 15, examples: ['15px 600 h2 "Get it"'] },
    };
    expect(status(one([gate(flat)], { house: true }), "flat-headings")).toBe("fail");
    expect(status(one([gate(flat)], { mode: "website" }), "flat-headings")).toBe("fail");
    expect(status(one([gate(flat)]), "flat-headings")).toBe("pass");
    const same = { flatHeads: { ...flat.flatHeads, same: 2 } };
    expect(status(one([gate(same)]), "flat-headings")).toBe("warn");
  });

  test("the 13px floor wins over a token scale that lists 11px, and the floor is recorded", () => {
    const tiny = gate({ sub13: { chars: 3, examples: ['11px kbd.keycap [12,40 18×16] "⌘K"'] } });
    const r = one([tiny], { house: true, specs: { typeSizes: [11, 12, 13, 15, 20] } });
    expect(status(r, "min-text-size")).toBe("fail");
    expect(findId(r, "min-text-size")?.evidence?.[0]).toContain("kbd.keycap");
    expect(r.textFloor).toEqual({ px: 13, from: "default" });
    const own = one([base()], { textFloorPx: 12 });
    expect(own.textFloor).toEqual({ px: 12, from: "project" });
    expect(renderCheckResult(own)).toContain("Text floor: 12px (project override");
  });

  test("a cut command fails even with a title; a cut caption warns", () => {
    const cmd = { cutCopy: { n: 1, examples: ['code "npx shadcn add …" cut at 300 of 520px'] } };
    expect(status(one([gate(cmd)]), "cut-copy")).toBe("fail");
    const cap = {
      cutCopy: { n: 0, examples: [] },
      cutCaptions: { n: 1, examples: ["figcaption"] },
    };
    expect(status(one([gate(cap)]), "cut-copy")).toBe("warn");
  });

  test("a blank still fails; a mismatched pair warns", () => {
    const blank = base({
      probe: { stills: { checked: 2, blank: 1, examples: ['img "stage" is 99.6% one colour'] } },
    } as Audit);
    expect(status(one([blank]), "stills")).toBe("fail");
    const pair = { pairs: { n: 1, examples: ["img 1400×1205 beside img 1296×1107"] } };
    expect(status(one([gate(pair)]), "stills")).toBe("warn");
  });

  test("an anchor that jumps over a screen is not the primary action", () => {
    const far = gate({ jumps: [["Get it", 1648]], filled: 1 });
    expect(status(one([far], { mode: "website" }), "primary-action")).toBe("fail");
    expect(status(one([far], { primaryAction: "Get it" }), "primary-action")).toBe("fail");
    const near = gate({ jumps: [["Get it", 400]], filled: 1 });
    expect(status(one([near], { mode: "website" }), "primary-action")).toBe("pass");
  });

  test("far controls warn at 1440 and are skipped at phone width", () => {
    const g = { farControls: { n: 1, examples: ["div[role=radiogroup] span 1008px"] } };
    expect(status(one([gate(g)]), "far-controls")).toBe("warn");
    expect(findId(one([gate(g, { vp: { w: 390, h: 844 } })]), "far-controls")).toBeUndefined();
  });

  test("label columns, said-twice and edgeless dark surfaces warn", () => {
    const r = one([
      gate({
        labelCols: { lists: 3, xs: [397, 364, 369] },
        twice: { n: 1, examples: ['"Fixes" then "Fixes 2 issues"'] },
        surfaces: { n: 1, examples: ["figure fill 0.122 on 0.141 OKLCH L, no edge"] },
      }),
    ]);
    expect(status(r, "label-columns")).toBe("warn");
    expect(findId(r, "label-columns")?.measured).toContain("397/364/369px");
    expect(status(r, "said-twice")).toBe("warn");
    expect(status(r, "edgeless-surfaces")).toBe("warn");
  });

  test("touch widths fail on more than 5 small controls or any small filled action", () => {
    const t = (w: number, under44: number, p44: number) =>
      status(
        one([
          gate(
            { primary44: { n: p44, examples: [] } },
            { vp: { w, h: 900 }, targets: { n: 9, under24: 0, under44, examples: [] } },
          ),
        ]),
        "targets",
      );
    expect(t(768, 6, 0)).toBe("fail");
    expect(t(390, 0, 1)).toBe("fail");
    expect(t(390, 5, 0)).toBe("warn");
    expect(t(1024, 9, 3)).toBe("pass");
  });

  test("an unmarked kit demo gets one finding and nothing else", () => {
    const demo = base({ url: "http://localhost:3421/demo/", scope: {} } as Audit);
    const r = checkDesign({ audits: [demo] });
    expect(r.findings.map((f) => f.id)).toEqual(["reproduction-unmarked"]);
    expect(r.findings[0]?.fix).toContain('data-kesai-reproduction="<site>/<part>"');
    const marked = base({
      url: "http://localhost:3421/demo/",
      scope: { reproduction: { regions: 1, names: ["twenty/command-menu"], share: 950 } },
    } as Audit);
    expect(
      checkDesign({ audits: [marked] }).findings.some((f) => f.id === "reproduction-unmarked"),
    ).toBe(false);
  });

  test("a not-found page's own 404 document is not a console error", () => {
    const nf = base({ url: "http://x.test/sites/nope", resources: { failed: 0, examples: [] } });
    const doc404 = {
      type: "error",
      text: "Failed to load resource: the server responded with a status of 404 (Not Found)",
      url: "http://x.test/sites/nope",
    };
    expect(status(one([nf], { console: [doc404] }), "console-errors")).toBe("pass");
    const asset = { ...doc404, url: "http://x.test/assets/app.js" };
    expect(status(one([nf], { console: [asset] }), "console-errors")).toBe("fail");
  });

  test("pages that contradict each other fail the site pass", () => {
    const page = (url: string, claims: Record<string, unknown>) =>
      JSON.parse(
        gate({ claims: { empty: [], counts: [], items: 0, ...claims } }, { url } as Audit),
      ) as Audit;
    const index = page("http://x.test/compare", { empty: ["No comparisons published yet"] });
    const child = page("http://x.test/compare/command-menu", {
      items: 45,
      counts: [[38, "libraries"]],
    });
    const f = checkSite([index, child]);
    expect(f?.status).toBe("fail");
    expect(f?.evidence?.[0]).toContain(
      '/compare says "No comparisons published yet" but /compare/command-menu shows 45 items',
    );
    const zero = page("http://x.test/sites", { counts: [[0, "libraries"]] });
    expect(checkSite([zero, child])?.evidence?.join(" ")).toContain(
      "/sites counts 0 but /compare/command-menu says 38 libraries",
    );
    expect(checkSite([child])).toBeNull();
    // In check_design, several pages bring the site pass in and name each audit by its path.
    const r = checkDesign({
      audits: [JSON.stringify(index), JSON.stringify(child)],
      review: "page",
    });
    expect(r.findings.some((x) => x.id === "site-claims")).toBe(true);
    expect(r.byViewport?.map((v) => v.viewport.split(" ")[0])).toEqual([
      "/compare",
      "/compare/command-menu",
    ]);
  });
});

describe("wave 3 anti-slop checks, visual appeal & playbook precision (playbook v3.8)", () => {
  const makeAudit = (
    // biome-ignore lint/suspicious/noExplicitAny: unit tests mutate individual audit fields
    mutate: (a: Record<string, any>) => void,
    fixtureName = "strong-landing",
    vp: "desktop" | "phone" = "desktop",
  ) => {
    const a = JSON.parse(audit(fixtureName, vp));
    mutate(a);
    return JSON.stringify(a);
  };

  test("version and count invariants stay in sync", () => {
    expect(CHECK_COUNT).toBe(92);
    expect(CHECK_IDS.length).toBe(92);
    expect(AUDIT_VERSION).toBe("kesai-audit/14");
    expect(PLAYBOOK_VERSION).toBe("2026-12-29.v3.14");
    expect(TELLS.length).toBe(30);
    expect(CHECK_IDS).toContain("visual-appeal");
  });

  test("visual-appeal warns on zero-visual text-only website and passes with canvas/SVG/marquee metrics", () => {
    const flatWebsite = makeAudit((a) => {
      a.textChars = 900;
      a.style.bigImages = 0;
      a.visuals = {
        canvases: 0,
        canvasArea: 0,
        videos: 0,
        largeSvgs: 0,
        mediumImages: 0,
        mediaCount: 0,
        marqueeTracks: 0,
        reducedMotionSafe: true,
        totalSections: 5,
        mediaSections: 0,
      };
    });
    const flatRes = checkDesign({ audits: [flatWebsite], mode: "website", verbose: true });
    const flatFinding = flatRes.findings.find((f) => f.id === "visual-appeal");
    expect(flatFinding?.status).toBe("warn");
    expect(flatFinding?.measured).toContain("0/5 sections visual");
    expect(flatFinding?.fix).toContain("imageLight/imageDark");

    // Platform mode skips visual-appeal.
    const platRes = checkDesign({ audits: [flatWebsite], mode: "platform", verbose: true });
    expect(platRes.findings.find((f) => f.id === "visual-appeal")).toBeUndefined();

    // Website with canvases, large SVG, and marquee passes and reports them explicitly.
    const richWebsite = makeAudit((a) => {
      a.textChars = 900;
      a.style.bigImages = 0;
      a.visuals = {
        canvases: 2,
        canvasArea: 180,
        videos: 0,
        largeSvgs: 1,
        mediumImages: 0,
        mediaCount: 3,
        marqueeTracks: 1,
        reducedMotionSafe: true,
        totalSections: 5,
        mediaSections: 3,
      };
    });
    const richRes = checkDesign({ audits: [richWebsite], mode: "website", verbose: true });
    const richFinding = richRes.findings.find((f) => f.id === "visual-appeal");
    expect(richFinding?.status).toBe("pass");
    expect(richFinding?.measured).toBe(
      "2 canvases (18% vp), 1 large SVG, 1 marquee (reduced-motion safe); 3/5 sections visual",
    );
  });

  test("gradient-text allows single accented word and two-tone headlines on websites, still flags gradient text & rainbow headings", () => {
    const singleAccent = makeAudit((a) => {
      a.gradients.text = 0;
      a.type.accentWord = 1;
      a.type.twoTone = 0;
    });
    const twoToneOnly = makeAudit((a) => {
      a.gradients.text = 0;
      a.type.accentWord = 0;
      a.type.twoTone = 2;
    });
    const rainbowHeadings = makeAudit((a) => {
      a.gradients.text = 0;
      a.type.accentWord = 2;
      a.type.twoTone = 0;
    });
    const cssGradText = makeAudit((a) => {
      a.gradients.text = 1;
      a.type.accentWord = 0;
      a.type.twoTone = 0;
    });

    // Website mode: single accent & two-tone pass; multi-accent warns; CSS gradient fails (or warns in expressive).
    expect(
      checkDesign({ audits: [singleAccent], mode: "website", verbose: true }).findings.find(
        (f) => f.id === "gradient-text",
      ),
    ).toMatchObject({ status: "pass", measured: "intentional website headline emphasis" });
    expect(
      checkDesign({ audits: [twoToneOnly], mode: "website", verbose: true }).findings.find(
        (f) => f.id === "gradient-text",
      ),
    ).toMatchObject({ status: "pass", measured: "intentional website headline emphasis" });
    expect(
      checkDesign({ audits: [rainbowHeadings], mode: "website", verbose: true }).findings.find(
        (f) => f.id === "gradient-text",
      )?.status,
    ).toBe("warn");
    expect(
      checkDesign({ audits: [cssGradText], mode: "website", verbose: true }).findings.find(
        (f) => f.id === "gradient-text",
      )?.status,
    ).toBe("fail");
    expect(
      checkDesign({
        audits: [cssGradText],
        mode: "website",
        dials: { expression: "expressive" },
        verbose: true,
      }).findings.find((f) => f.id === "gradient-text")?.status,
    ).toBe("warn");

    // Platform mode still warns on single accent word or two-tone heading.
    expect(
      checkDesign({ audits: [singleAccent], mode: "platform", verbose: true }).findings.find(
        (f) => f.id === "gradient-text",
      )?.status,
    ).toBe("warn");
    expect(
      checkDesign({ audits: [twoToneOnly], mode: "platform", verbose: true }).findings.find(
        (f) => f.id === "gradient-text",
      )?.status,
    ).toBe("warn");
  });

  test("motion checks prefers-reduced-motion on marquees and reports canvas/marquee summary", () => {
    const unsafeMarquee = makeAudit((a) => {
      a.effects.loops = 0;
      a.text.flush = 0;
      a.visuals = {
        canvases: 1,
        canvasArea: 120,
        videos: 0,
        largeSvgs: 0,
        mediaCount: 1,
        marqueeTracks: 1,
        reducedMotionSafe: false,
        totalSections: 3,
        mediaSections: 2,
      };
    });
    const rUnsafe = checkDesign({ audits: [unsafeMarquee], mode: "website", verbose: true });
    const mUnsafe = rUnsafe.findings.find((f) => f.id === "motion");
    expect(mUnsafe?.status).toBe("warn");
    expect(mUnsafe?.measured).toContain("prefers-reduced-motion");
    // Marquee did not trip pattern-bg or type-details.
    expect(rUnsafe.findings.find((f) => f.id === "pattern-bg")?.status).toBe("pass");
    expect(rUnsafe.findings.find((f) => f.id === "type-details")?.status).toBe("pass");

    const safeMarquee = makeAudit((a) => {
      a.effects.loops = 0;
      a.text.flush = 0;
      a.visuals = {
        canvases: 1,
        canvasArea: 120,
        videos: 0,
        largeSvgs: 0,
        mediaCount: 1,
        marqueeTracks: 1,
        reducedMotionSafe: true,
        totalSections: 3,
        mediaSections: 2,
      };
    });
    const mSafe = checkDesign({
      audits: [safeMarquee],
      mode: "website",
      verbose: true,
    }).findings.find((f) => f.id === "motion");
    expect(mSafe?.status).toBe("pass");
    expect(mSafe?.measured).toContain("1 canvas");
    expect(mSafe?.measured).toContain("1 marquee (reduced-motion safe)");
  });

  test("audit script contains marquee guard, nested heading span scan, and numeric stat-row guard", () => {
    expect(AUDIT_SCRIPT).toContain("marqueeRoot");
    expect(AUDIT_SCRIPT).toContain("inMarquee(el)");
    expect(AUDIT_SCRIPT).toContain('querySelectorAll("span,em,strong,mark")');
    expect(AUDIT_SCRIPT).toContain("prefers-reduced-motion");
    expect(AUDIT_SCRIPT).toContain("marqueeTracks");
    expect(AUDIT_SCRIPT).toContain("mediaSections");
  });

  test("entity-marks: numeric stats list is skipped while real unmarked entity list warns", () => {
    // Replicate the audit.ts numeric-stats filter directly on representative row sets.
    const wordsOf = (t: string) => (t || "").toLowerCase().match(/[a-z0-9]+/g) || [];
    const isNumericStatsList = (rows: string[]) =>
      rows.filter((t) => /\d/.test(t) && wordsOf(t).length <= 6).length / rows.length >= 0.75;

    expect(
      isNumericStatsList(["42 GPUs available", "18 models ready", "$0.45/hr", "99.9% uptime"]),
    ).toBe(true);
    expect(
      isNumericStatsList([
        "Hartmann Logistik",
        "Northfield Dental",
        "Okafor & Partners",
        "Brightwell Foods",
      ]),
    ).toBe(false);

    // Real unmarked company list audit still warns in entity-marks.
    const unmarked = run("slop-entities-unmarked");
    expect(ids(unmarked, "warn")).toContain("entity-marks");
  });

  test("primaryAction accepts array of localized labels and passes if any matches", () => {
    const svAudit = makeAudit((a) => {
      a.fold.buttons = ["Logga in", "Hyr en GPU"];
    }, "strong-landing");
    const hit = checkDesign({
      audits: [svAudit],
      mode: "website",
      primaryAction: ["Rent a GPU", "Hyr en GPU"],
      verbose: true,
    }).findings.find((f) => f.id === "primary-action");
    expect(hit?.status).toBe("pass");
    expect(hit?.measured).toBe('"Hyr en GPU" visible above the fold');

    const miss = checkDesign({
      audits: [svAudit],
      mode: "website",
      primaryAction: ["Rent a GPU", "Deploy cluster"],
      verbose: true,
    }).findings.find((f) => f.id === "primary-action");
    expect(miss?.status).toBe("fail");
    expect(miss?.measured).toContain('"Rent a GPU" / "Deploy cluster"');
  });

  test("shape-system accepts brand kit explicit radii [12, 8] and adjacent per-role pairs (middle+round, sharp+middle)", () => {
    const brandKitAudit = makeAudit((a) => {
      a.shape = {
        ...a.shape,
        surfaces: 12,
        pills: 0,
        radius: [
          [8, 6],
          [12, 6],
        ],
        topRadiusShare: 500,
        roles: {
          controls: [[8, 6]],
          containers: [[12, 6]],
          ctl: [6, 0],
          box: [6, 0],
        },
        offCorner: 0,
      };
    }, "strong-table");

    // 1. Explicit radii: [12, 8] with style: "middle", from, and reason passes cleanly.
    const rRadii = checkDesign({
      audits: [brandKitAudit],
      specs: {
        shape: {
          style: "middle",
          radii: [12, 8],
          from: "brand kit",
          reason: "Brand kit tokens use 8px controls and 12px cards",
        },
      },
      verbose: true,
    });
    expect(rRadii.findings.find((f) => f.id === "shape-system")?.status).toBe("pass");
    expect(rRadii.findings.find((f) => f.id === "spec-radius")?.status).toBe("pass");

    // 2. Explicit controlRadii: [8] + containerRadii: [12] passes cleanly.
    const rRoleSplit = checkDesign({
      audits: [brandKitAudit],
      specs: {
        shape: {
          style: "middle",
          controlRadii: [8],
          containerRadii: [12],
          from: "brand kit",
          reason: "Brand kit tokens use 8px controls and 12px cards",
        },
      },
      verbose: true,
    });
    expect(rRoleSplit.findings.find((f) => f.id === "shape-system")?.status).toBe("pass");
    expect(rRoleSplit.findings.find((f) => f.id === "spec-radius")?.status).toBe("pass");

    // 3. Sharp controls (2px) + middle containers (8px) passes when deliberately declared.
    const sharpMiddleAudit = makeAudit((a) => {
      a.shape = {
        ...a.shape,
        surfaces: 12,
        pills: 0,
        radius: [
          [2, 6],
          [8, 6],
        ],
        topRadiusShare: 500,
        roles: {
          controls: [[2, 6]],
          containers: [[8, 6]],
          ctl: [6, 0],
          box: [6, 0],
        },
        offCorner: 0,
      };
    }, "strong-table");
    const rSharpMiddle = checkDesign({
      audits: [sharpMiddleAudit],
      specs: {
        shape: {
          style: "sharp",
          controlRadii: [2],
          containerRadii: [8],
          from: "brand kit",
          reason: "Crisp 2px technical inputs inside 8px card containers",
        },
      },
      verbose: true,
    });
    expect(rSharpMiddle.findings.find((f) => f.id === "shape-system")?.status).toBe("pass");
    expect(rSharpMiddle.findings.find((f) => f.id === "spec-radius")?.status).toBe("pass");
  });

  test("renderPlaybook section:patterns with pattern arg leads with that pattern and uploadToken renders --token command", () => {
    const pricingOnly = renderPlaybook({
      pattern: "pricing",
      section: "patterns",
      auditUrl: "https://mcp.test/design/audit.js",
    });
    const lines = pricingOnly.split("\n").filter(Boolean);
    expect(lines[1]).toBe("## Pattern: pricing");
    expect(pricingOnly).not.toContain("## Pattern: dashboard");
    expect(pricingOnly).toContain("Other patterns:");
    expect(pricingOnly).toContain("Omit `pattern` to list all.");

    // Without pattern, all patterns are still listed.
    const allPatterns = renderPlaybook({
      section: "patterns",
      auditUrl: "https://mcp.test/design/audit.js",
    });
    expect(allPatterns).toContain("## Pattern: dashboard");
    expect(allPatterns).toContain("## Pattern: pricing");

    // With uploadToken, auditSection includes --upload --token and 8h scoped note.
    const withTok = renderPlaybook({
      pattern: "landing",
      auditUrl: "https://mcp.test/design/audit.js",
      runnerUrl: "https://mcp.test/design/run.mjs",
      uploadToken: "kdu_0123456789abcdef0123456789abcdef",
    });
    expect(withTok).toContain(
      "curl -fsSL https://mcp.test/design/run.mjs | node - http://localhost:5173 --theme both --upload --token kdu_0123456789abcdef0123456789abcdef",
    );
    expect(withTok).toContain("Scoped upload token (valid 8h for POST /design/audits only");
  });

  test("audit counts multiple accented spans per heading and reports unknown reduced-motion on marquees", () => {
    // 1. Audit script counts each accented span within a heading (not just once per heading)
    expect(AUDIT_SCRIPT).toContain("accentWord += accSpans.length");
    // And checks marquee reduced-motion strictly against the animated element (not a non-animated wrapper)
    expect(AUDIT_SCRIPT).toContain("if (el.matches(sels.join())) cov.add(el)");
    expect(AUDIT_SCRIPT).not.toContain("mr0.matches(");

    // 2. Two accented words in one website headline trigger gradient-text warn
    const twoAccentsAudit = makeAudit((a) => {
      a.gradients = { n: 0, area: 0, text: 0, purple: false, families: [] };
      a.type = { ...a.type, accentWord: 2, twoTone: 0 };
    });
    const rAccent = checkDesign({ audits: [twoAccentsAudit], mode: "website", verbose: true });
    expect(rAccent.findings.find((f) => f.id === "gradient-text")?.status).toBe("warn");

    // 3. Marquee with reducedMotionSafe: null (cross-origin stylesheets) reports unverified, not safe
    const unkMarquee = makeAudit((a) => {
      a.visuals = {
        canvases: 0,
        canvasArea: 0,
        videos: 0,
        largeSvgs: 0,
        mediaCount: 0,
        marqueeTracks: 1,
        reducedMotionSafe: null,
        totalSections: 2,
        mediaSections: 1,
      };
    });
    const rUnk = checkDesign({ audits: [unkMarquee], mode: "website", verbose: true });
    const mot = rUnk.findings.find((f) => f.id === "motion");
    expect(mot?.status).toBe("pass");
    expect(mot?.measured).toContain("reduced-motion unverified");
    expect(mot?.measured).not.toContain("reduced-motion safe");
  });
});

describe("Wave A.1: truthful selfReport, bounded shares, and check IDs", () => {
  test("selfReport never fabricates size ladders, honors primaryActionVisible, and labels findings reported", () => {
    const r = checkDesign({
      selfReport: {
        distinctFontSizes: 16,
        smallestTextPx: 11.5,
        primaryActionVisible: true,
        accentColors: 2,
      },
      primaryAction: "Kolla mitt företag",
      mode: "website",
      specs: { typeSizes: [16, 20, 48] },
      verbose: true,
    });
    expect(r.confidence).toBe("self-reported");
    const by = Object.fromEntries(r.findings.map((f) => [f.id, f]));

    // 1. type-scale scores reported count without inventing a 11.5/13.5/15.5... ladder
    expect(by["type-scale"]?.status).toBe("fail");
    expect(by["type-scale"]?.measured).toContain("16 distinct font sizes");
    expect(by["type-scale"]?.measured).not.toContain("13.5");
    expect(by["type-scale"]?.measured).not.toContain("0 weights");

    // 2. primary-action honors primaryActionVisible: true instead of failing against buttons: []
    expect(by["primary-action"]?.status).toBe("pass");
    expect(by["primary-action"]?.measured).toContain("Kolla mitt företag");

    // 3. spec-type does NOT synthesize off-spec sizes or >100% shares in selfReport mode
    expect(by["spec-type"]).toBeUndefined();

    // 4. accent-count does not invent fake "accent-1" family names
    expect(by["accent-count"]?.measured).not.toContain("accent-1");

    // 5. Every self-reported finding is explicitly labeled reported, not measured
    for (const f of r.findings) {
      expect(f.measured).toContain("reported");
    }

    // 6. primaryActionVisible: false still fails
    const hidden = checkDesign({
      selfReport: { primaryActionVisible: false },
      primaryAction: "Kolla mitt företag",
    });
    expect(hidden.findings.find((f) => f.id === "primary-action")?.status).toBe("fail");
  });

  test("spec-type caps off-spec share at 100% and audit.ts clamps permille shares with shareUnit", () => {
    const oversized = JSON.stringify({
      ...JSON.parse(audit("strong-landing", "desktop")),
      textChars: 100,
      type: {
        ...JSON.parse(audit("strong-landing", "desktop")).type,
        sizes: [
          [13, 80],
          [22, 90],
        ],
      },
    });
    const r = checkDesign({
      audits: [oversized],
      specs: { typeSizes: [16, 48] },
      verbose: true,
    });
    const st = r.findings.find((f) => f.id === "spec-type");
    expect(st?.status).toBe("fail");
    expect(st?.measured).toContain("100% of text");
    expect(st?.measured).not.toMatch(/1[1-9]\d%|170%/);

    expect(AUDIT_SCRIPT).toContain("Math.min(1000");
    expect(AUDIT_SCRIPT).toContain('shareUnit:"permille"');
    expect(AUDIT_SCRIPT.length).toBeLessThan(100_000);
  });

  test("renderCheckResult prints finding titles beside check IDs and default playbook surfaces tell check IDs", () => {
    const r = checkDesign({
      selfReport: { nestedFrames: 2 },
    });
    const md = renderCheckResult(r);
    expect(md).toContain("(`nested-frames`)");

    const pb = renderPlaybook({
      pattern: "landing",
      auditUrl: "https://mcp.test/design/audit.js",
    });
    expect(pb).toContain("`glow` (purple-gradient");
  });
});

describe("Wave A.2: focus-visible, settle coverage, DOM edge cases, and selector evidence", () => {
  test("focus check downgrades unverifiable programmatic :focus-visible to warn instead of hard fail", () => {
    const a = JSON.parse(audit("strong-landing", "desktop"));
    a.focus = {
      tested: 37,
      none: 0,
      fv: false,
      unverified: 37,
      examples: [],
      unverifiedExamples: ["header > nav > a.cta [120,24 140×40]"],
    };
    const r = checkDesign({ audits: [JSON.stringify(a)], verbose: true });
    const f = r.findings.find((x) => x.id === "focus");
    expect(f?.status).toBe("warn");
    expect(f?.measured).toContain("could not verify :focus-visible");
    expect(f?.evidence?.[0]).toContain("a.cta");
    expect(r.summary.fail).toBe(0);
  });

  test("contrast surfaces coverage and warns when less than half of text elements were measured", () => {
    const a = JSON.parse(audit("strong-landing", "desktop"));
    a.contrast = { checked: 40, fails: 0, greyOnTint: 0, worst: [] };
    a.coverage = { textElements: 200, contrastChecked: 40 };
    const r = checkDesign({ audits: [JSON.stringify(a)], verbose: true });
    const f = r.findings.find((x) => x.id === "contrast");
    expect(f?.status).toBe("warn");
    expect(f?.measured).toContain("40/200");
  });

  test("polish-cramped, glow, headings, spacing-scale, and spec-radius surface CSS-selector evidence", () => {
    const a = JSON.parse(audit("strong-landing", "desktop"));
    a.polish = {
      ...a.polish,
      cramped: 2,
      crampedExamples: ["main > a.chip [20,100 64×22] pad=4px h=22px"],
    };
    a.effects = {
      ...a.effects,
      glows: 2,
      glowExamples: ["section.hero > div.card [40,120 320×200]"],
    };
    a.headings = {
      skipped: 1,
      rhythm: 0,
      stragglers: 1,
      examples: [
        "main > h4.sub [20,400 240×24] skipped H2→H4",
        "main > h2.title [20,200 400×64] straggler",
      ],
    };
    a.spacing = {
      ...a.spacing,
      distinct: 20,
      off4: 250,
      off4Examples: ["section.faq > div.item [20,600 600×80] paddingTop=13px"],
    };
    a.shape = {
      ...a.shape,
      radius: [[8, 4]],
      radiusExamples: { "8": ["form > input.email [40,500 300×44]"] },
    };
    a.shadowRoots = 2;
    const r = checkDesign({
      audits: [JSON.stringify(a)],
      specs: { radius: [2] },
      mode: "website",
      verbose: true,
    });
    const by = Object.fromEntries(r.findings.map((f) => [f.id, f]));
    expect(by["polish-cramped"]?.evidence?.[0]).toContain("main > a.chip");
    expect(by.glow?.evidence?.[0]).toContain("section.hero > div.card");
    expect(by.headings?.evidence?.[0]).toContain("main > h4.sub");
    expect(by["spacing-scale"]?.evidence?.[0]).toContain("paddingTop=13px");
    expect(by["spec-radius"]?.evidence?.[0]).toContain("form > input.email");
    expect(renderCheckResult(r)).toContain("shadow DOM");
  });

  test("audit script stays under 100k cap, parses cleanly, and includes Wave A.2 guards", () => {
    expect(AUDIT_SCRIPT.length).toBeLessThan(100_000);
    expect(() => new Function(`return ${AUDIT_SCRIPT}`)).not.toThrow();
    expect(AUDIT_SCRIPT).toContain("focusVisible");
    expect(AUDIT_SCRIPT).toContain("getAnimations");
    expect(AUDIT_SCRIPT).toContain("shadowRoots");
    expect(AUDIT_SCRIPT).toContain("crampedExamples");
    expect(AUDIT_SCRIPT).toContain("glowExamples");
    expect(AUDIT_SCRIPT).toContain("off4Examples");
    expect(AUDIT_SCRIPT).toContain("radiusExamples");
  });
});

describe("Wave B: brand preservation, direction checkpoint, calibration overhaul, and sparse refs", () => {
  test("calibration section always retains aggressiveness block and includes website keep-list case", () => {
    const cal = renderPlaybook({
      section: "calibration",
      aggressiveness: "overhaul",
      auditUrl: "https://mcp.test/design/audit.js",
    });
    expect(cal).toContain("## Refactor aggressiveness: Overhaul");
    expect(cal).toContain("keep-list");
    expect(cal).toContain("decent-marketing-aggressive");
  });

  test("verdict explicitly states hygiene check, not visual appeal, and protectedBrand prevents brand-stripping", () => {
    const a = JSON.parse(audit("slop-tasteful", "desktop"));
    a.color = {
      families: [
        { f: "orange", uses: 8, area: 120, text: 40 },
        { f: "teal", uses: 6, area: 90, text: 20 },
        { f: "blue", uses: 5, area: 80, text: 10 },
      ],
    };
    a.fold = { ...a.fold, gradientShare: 720 };

    const protectedResult = checkDesign({
      audits: [JSON.stringify(a)],
      mode: "website",
      aggressiveness: "overhaul",
      specs: {
        protectedBrand: {
          palette: ["#d97706", "#0d9488", "#2563eb"],
          imagery: "Editorial hero photo",
          surface: "Warm paper + soft hero gradient",
          radius: [12],
          reason: "Established consumer brand identity",
        },
      },
      verbose: true,
    });
    const by = Object.fromEntries(protectedResult.findings.map((f) => [f.id, f]));
    expect(by["tasteful-default"]?.status).toBe("pass");
    expect(by["accent-count"]?.status).toBe("pass");
    expect(by["decorative-fold"]?.status).toBe("pass");
    expect(renderCheckResult(protectedResult)).toContain("hygiene check, not visual appeal");
  });

  test("overhaul wireframe guard warns when website has zero media on stark light ground", () => {
    const a = JSON.parse(audit("strong-landing", "desktop"));
    a.theme = "light";
    a.style = { ...a.style, warmNeutralBg: false, bigImages: 0 };
    a.visuals = {
      canvases: 0,
      canvasArea: 0,
      videos: 0,
      largeSvgs: 0,
      mediumImages: 0,
      mediaCount: 0,
      marqueeTracks: 0,
      reducedMotionSafe: null,
      totalSections: 4,
      mediaSections: 0,
    };
    const r = checkDesign({
      audits: [JSON.stringify(a)],
      mode: "website",
      aggressiveness: "overhaul",
      verbose: true,
    });
    expect(r.notes?.join("\n")).toContain("Brand-preservation warning");
  });

  test("approvedBy warns non-blockingly on bold/overhaul when absent, clears when user-approved, and derives states from site", () => {
    const cleanLight = (w: number, h: number) => {
      const a = JSON.parse(audit("strong-landing", w <= 480 ? "phone" : "desktop"));
      a.vp = { w, h };
      a.theme = "light";
      a.effects = { ...a.effects, infinite: 0, entrance: 0 };
      a.visuals = { ...a.visuals, marqueeTracks: 0 };
      return JSON.stringify(a);
    };
    const shared = {
      audits: [cleanLight(1440, 900), cleanLight(820, 1180), cleanLight(390, 844)],
      pattern: "landing" as const,
      mode: "website" as const,
      aggressiveness: "bold" as const,
      dials: { theme: "light" as const },
      references: ["linear/home"],
      states: ["phone", "tablet"],
      specs: {
        character: { decision: "Warm editorial hero with live product preview" },
        shape: { style: "middle" as const, from: "linear/home", reason: "Crisp cards" },
        composition: [
          { decision: "Hero preview beside headline", from: "linear/home" },
          { decision: "Proof strip below hero", from: "linear/home" },
        ],
      },
      decisions: [
        "Hero visual → real product preview → immediate trust",
        "Warm paper → preserved brand palette → familiar identity",
        "Single CTA → clear conversion path → higher clicks",
      ],
    };

    // Without approvedBy: warns in notes, NEVER blocks pass, and does not demand dark or reduced-motion
    const unapproved = checkDesign(shared);
    expect(unapproved.missing.join(" ")).not.toContain("dark");
    expect(unapproved.missing.join(" ")).not.toContain("reduced-motion");
    expect(unapproved.notes?.join("\n")).toContain("Direction checkpoint");

    // With approvedBy: "user": clears direction checkpoint note
    const approved = checkDesign({ ...shared, approvedBy: "user" });
    expect(approved.notes?.join("\n") ?? "").not.toContain("Direction checkpoint");
  });

  test("sparsePatternRefs (<3) skips reference spec-drift and adds explanatory note", () => {
    const r = checkDesign({
      audits: [audit("strong-landing", "desktop")],
      pattern: "landing",
      references: ["grafana/dashboard"],
      resolvedRefs: [
        {
          id: "grafana/dashboard",
          name: "Grafana Dashboard",
          url: "https://kesai.test/sites/grafana",
          specs: { typeSizes: [11, 12], radius: [2] },
        },
      ],
      sparsePatternRefs: 1,
      verbose: true,
    });
    expect(r.findings.find((f) => f.id === "spec-type")).toBeUndefined();
    expect(r.findings.find((f) => f.id === "spec-radius")).toBeUndefined();
    expect(r.notes?.join("\n")).toContain("Skipped reference spec-drift");
  });

  test("audit.js prioritizes non-chrome fold buttons (up to 24), ignores masked bullet runs in sepDots, and checks.ts honors session auditedScreens", () => {
    expect(AUDIT_SCRIPT.length).toBeLessThan(100_000);
    expect(() => new Function(`return ${AUDIT_SCRIPT}`)).not.toThrow();
    expect(AUDIT_SCRIPT).toContain("foldBtnLabels");
    expect(AUDIT_SCRIPT).toContain("slice(0,24)");
    expect(AUDIT_SCRIPT).toContain("{2,}");

    const a = JSON.parse(audit("strong-table", "desktop"));
    a.url = "https://app.test/billing/usage";
    a.title = "Billing Usage";
    const r = checkDesign({
      audits: [JSON.stringify(a)],
      screens: ["/billing/cards", "/billing/usage"],
      auditedScreens: ["https://app.test/billing/cards Billing Cards"],
    });
    expect(r.missing.join(" ")).not.toContain("Changed screens without an audit");
  });

  test("text-economy surfaces long-line CSS selectors and section:checks states spacing/target thresholds", () => {
    expect(AUDIT_SCRIPT).toContain("longLineExamples");
    expect(AUDIT_SCRIPT.length).toBeLessThan(100_000);

    const a = JSON.parse(audit("strong-landing", "desktop"));
    a.text = {
      ...a.text,
      paragraphs: 2,
      longLines: 1,
      longLineExamples: ["main > section.intro > p [40,320 980×64] ~118ch"],
    };
    const r = checkDesign({ audits: [JSON.stringify(a)], mode: "website", verbose: true });
    const te = r.findings.find((f) => f.id === "text-economy");
    expect(te?.status).toBe("warn");
    expect(te?.evidence?.[0]).toContain("main > section.intro > p");

    const checksDoc = renderPlaybook({
      section: "checks",
      auditUrl: "https://mcp.test/design/audit.js",
    });
    expect(checksDoc).toContain(">16 warns");
    expect(checksDoc).toContain(">60% warns");
    expect(checksDoc).toContain("≤480px");
  });

  test("shape-system counts rendered pills toward declared radii when a pill token (>=999px) is declared", () => {
    const base = JSON.parse(audit("strong-radius-round", "desktop"));
    // 6 pill buttons + 4 containers at 6px (and 36 total 6px surfaces => 85.7% timid without declared radii scale match)
    const sample = {
      ...base,
      shape: {
        ...base.shape,
        pills: 6,
        radius: [[6, 36]],
        roles: {
          ctl: [6, 6],
          box: [4, 0],
          controls: [],
          containers: [[6, 4]],
        },
      },
    };
    const r = checkDesign({
      audits: [JSON.stringify(sample)],
      specs: {
        shape: {
          style: "round",
          radii: [9999, 6],
          from: "brand/system",
          reason: "Brand kit pairs full-pill buttons with crisp 6px cards.",
        },
      },
    });
    expect(r.findings.find((f) => f.id === "shape-system")).toBeUndefined();
    expect(r.findings.find((f) => f.id === "spec-radius")).toBeUndefined();
  });

  test("audit.js exempts sibling entity cards in repeated-text and standalone em-dash placeholders/title separators in hype-copy", () => {
    expect(AUDIT_SCRIPT.length).toBeLessThan(100_000);
    expect(() => new Function(AUDIT_SCRIPT)).not.toThrow();
    expect(AUDIT_SCRIPT).toContain("siblingCardOf");
    expect(AUDIT_SCRIPT).toContain("pageTitle");
    expect(AUDIT_SCRIPT).toContain("hasTextChild");
  });
});

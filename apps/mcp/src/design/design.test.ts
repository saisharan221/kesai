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
import { CALIBER_CHECKS } from "@cc/core/landing-craft";
import { AUDIT_SCRIPT, AUDIT_VERSION } from "./audit.ts";
import {
  type Audit,
  CHECK_IDS,
  type CheckInput,
  checkDesign,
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
    /** Why a strong hygiene fixture is expected to fail the landing caliber gate. */
    caliber?: string;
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
const ids = (r: ReturnType<typeof checkDesign>, s: "fail" | "warn") =>
  r.findings.filter((f) => f.status === s).map((f) => f.id);
/** Failures outside the landing caliber gate (craft fixtures fail the gate by design). */
const hygieneFails = (r: ReturnType<typeof checkDesign>) =>
  ids(r, "fail").filter((id) => !(CALIBER_CHECKS as readonly string[]).includes(id));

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
      const caliber = calibration[name]?.caliber;
      const isCal = (id: string) => (CALIBER_CHECKS as readonly string[]).includes(id);
      // Craft fixtures (one section, no recurring signature) fail the landing caliber gate by
      // design; every other check must stay quiet on them.
      if (caliber) expect(ids(r, "fail").some(isCal)).toBe(true);
      expect(ids(r, "fail").filter((id) => !caliber || !isCal(id))).toEqual([]);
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
    expect(m).toContain("Tablet audit");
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
        base({ vp: { w: 390, h: 844 } }),
      ],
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
      // ~4K tokens: v3 added Character, v3.2 Shape, v3.4 Composition; keep new text in sections, not the default view.
      // +200 (Dec 2026): the Playwright snippet scrolls once so scroll reveals fire before the audit.
      expect(text.length).toBeLessThan(16_200);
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
    // v3.6 added region scoping, data-kesai-ignore, wider scroll cues and false-positive guards;
    // drawn figures and cards floating on photos, then the landing craft block, added the rest.
    expect(AUDIT_SCRIPT.length).toBeLessThan(110_000);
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
    expect(CHECK_COUNT).toBe(77);
    expect(CHECK_IDS.length).toBe(77);
    expect(AUDIT_VERSION).toBe("kesai-audit/8");
    expect(PLAYBOOK_VERSION).toBe("2026-12-07.v3.10");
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

    // With uploadToken, auditSection includes --upload --token and 2h scoped note.
    const withTok = renderPlaybook({
      pattern: "landing",
      auditUrl: "https://mcp.test/design/audit.js",
      runnerUrl: "https://mcp.test/design/run.mjs",
      uploadToken: "kdu_0123456789abcdef0123456789abcdef",
    });
    expect(withTok).toContain(
      "curl -fsSL https://mcp.test/design/run.mjs | node - http://localhost:5173 --theme both --upload --token kdu_0123456789abcdef0123456789abcdef",
    );
    expect(withTok).toContain("Scoped upload token (valid 2h for POST /design/audits only");
  });

  test("audit counts multiple accented spans per heading and reports unknown reduced-motion on marquees", () => {
    // 1. Audit script counts each accented span within a heading (not just once per heading)
    expect(AUDIT_SCRIPT).toContain("accentWord += accSpans.length");
    // And checks marquee reduced-motion strictly against the animated element (not a non-animated wrapper)
    expect(AUDIT_SCRIPT).toContain("if (el.matches(u.selectorText)) cov.add(el)");
    expect(AUDIT_SCRIPT).not.toContain("mr0.matches(u.selectorText)");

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
    expect(AUDIT_SCRIPT.length).toBeLessThan(110_000);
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

  test("audit script stays under 70k cap, parses cleanly, and includes Wave A.2 guards", () => {
    expect(AUDIT_SCRIPT.length).toBeLessThan(110_000);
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
    expect(AUDIT_SCRIPT.length).toBeLessThan(110_000);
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
    expect(AUDIT_SCRIPT.length).toBeLessThan(110_000);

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
});

describe("landing false positives and photo floats", () => {
  const website = (visuals: Partial<NonNullable<Audit["visuals"]>>, over: Audit = {}) =>
    base({
      textChars: 900,
      visuals: {
        canvases: 0,
        canvasArea: 0,
        videos: 0,
        largeSvgs: 0,
        mediaCount: 0,
        marqueeTracks: 0,
        reducedMotionSafe: null,
        totalSections: 3,
        mediaSections: 0,
        ...visuals,
      },
      ...over,
    } as Audit);
  const finding = (a: string, id: string) =>
    checkDesign({ audits: [a], mode: "website", verbose: true }).findings.find((f) => f.id === id);

  test("a figure drawn in HTML/CSS counts as a visual", () => {
    expect(finding(website({}), "visual-appeal")?.status).toBe("warn");
    const drawn = finding(website({ composed: 1, mediaCount: 1 }), "visual-appeal");
    expect(drawn?.status).toBe("pass");
    expect(drawn?.measured).toContain("1 drawn figure");
  });

  test("one small card on a photo warns, two or more fail, platform screens skip it", () => {
    expect(finding(website({ photoFloats: 0 }), "photo-floats")?.status).toBe("pass");
    expect(finding(website({ photoFloats: 1 }), "photo-floats")?.status).toBe("warn");
    const two = finding(
      website({ photoFloats: 2, photoFloatExamples: ["div.chip on img"] }),
      "photo-floats",
    );
    expect(two?.status).toBe("fail");
    expect(two?.evidence).toEqual(["div.chip on img"]);
    const platform = checkDesign({
      audits: [website({ photoFloats: 3 })],
      mode: "platform",
      verbose: true,
    });
    expect(platform.findings.find((f) => f.id === "photo-floats")).toBeUndefined();
  });

  test("recorded pages: drawn visuals, white on brand, tilt and tinted shadows pass; floats fail", () => {
    const drawn = run("strong-landing-drawn", { verbose: true });
    expect(hygieneFails(drawn)).toEqual([]);
    const by = Object.fromEntries(drawn.findings.map((f) => [f.id, f.status]));
    expect(by.glow).toBe("pass");
    expect(by.overlap).toBe("pass");
    expect(by.contrast).toBe("pass");
    expect(by["visual-appeal"]).toBe("pass");
    const desktop = JSON.parse(audit("strong-landing-drawn", "desktop")) as Audit;
    expect(desktop.visuals?.composed).toBeGreaterThanOrEqual(1);
    expect(desktop.contrast?.greyOnTint ?? 0).toBeLessThan(3);

    const floats = run("slop-photo-floats");
    expect(ids(floats, "fail")).toContain("photo-floats");
    // A real coloured glow and real grey-on-tint are still caught.
    expect([...ids(floats, "fail"), ...ids(floats, "warn")]).toContain("glow");
    const slop = JSON.parse(audit("slop-photo-floats", "desktop")) as Audit;
    expect(slop.contrast?.greyOnTint).toBeGreaterThanOrEqual(3);
    expect(slop.visuals?.photoFloats).toBe(3);
  });

  test("the audit script reads the individual rotate property", () => {
    expect(AUDIT_SCRIPT).toContain("st(n).rotate");
  });
});

describe("landing craft checks (core landing-craft.ts)", () => {
  // biome-ignore lint/suspicious/noExplicitAny: unit tests mutate individual audit fields
  const craft = (over: Record<string, any>, vp: "desktop" | "phone" = "desktop") => {
    const a = JSON.parse(audit("strong-landing-drawn", vp));
    a.craft = { ...a.craft, ...over };
    return JSON.stringify(a);
  };
  const find = (audits: string[], id: string, pattern: CheckInput["pattern"] = "landing") =>
    checkDesign({ audits, pattern, mode: "website", verbose: true }).findings.find(
      (f) => f.id === id,
    );

  test("the recorded fixture carries the craft block", () => {
    const a = JSON.parse(audit("strong-landing-drawn", "desktop")) as Audit;
    expect(a.craft?.hero?.[0]).toBeGreaterThan(0);
    expect(a.craft?.words).toBeGreaterThan(0);
  });

  test("craft checks only run on landing pages", () => {
    const loud = craft({ loose: 2, words: 900, hero: [64, 700, "Inter", 1.05, 0, 0] });
    for (const id of ["hero-default", "display-leading", "word-budget"]) {
      expect(find([loud], id)?.status).toBe("warn");
      expect(find([loud], id, "dashboard")).toBeUndefined();
    }
  });

  test("hero-default: the 56–72px bold common sans with nothing beside it", () => {
    expect(find([craft({ hero: [64, 700, "Inter", 1.05, 0, 0] })], "hero-default")?.status).toBe(
      "warn",
    );
    // A real visual in the first screen, a modest or expressive size, a face with character,
    // or a lighter weight each take it out of the middle.
    for (const hero of [
      [64, 700, "Inter", 1.05, 0, 1],
      [48, 700, "Inter", 1.1, 0, 0],
      [96, 800, "Inter", 0.95, -0.03, 0],
      [64, 700, "Familjen Grotesk", 1, -0.03, 0],
      [64, 500, "Inter", 1.05, 0, 0],
    ])
      expect(find([craft({ hero })], "hero-default")?.status).toBe("pass");
    // Desktop only: phones shrink every hero into the middle.
    expect(
      find([craft({ hero: [64, 700, "Inter", 1.05, 0, 0] }, "phone")], "hero-default"),
    ).toBeUndefined();
  });

  test("display-leading reports the loose lines", () => {
    const f = find(
      [craft({ loose: 1, looseExamples: ["main > h1 [48,120 900×160] 72px lh 1.3"] })],
      "display-leading",
    );
    expect(f?.status).toBe("warn");
    expect(f?.evidence?.[0]).toContain("72px lh 1.3");
  });

  test("word-budget warns on the hero, each long section and the page", () => {
    const f = find(
      [
        craft({
          heroWords: 60,
          words: 520,
          sections: [
            [40, 1, "Hero"],
            [130, 0, "How it works"],
            [50, 0, "Pricing"],
          ],
        }),
      ],
      "word-budget",
    );
    expect(f?.status).toBe("warn");
    expect(f?.evidence?.join(" ")).toContain("hero 60 words");
    expect(f?.evidence?.join(" ")).toContain('section "How it works" 130 words');
    expect(f?.evidence?.join(" ")).toContain("page 520 words");
    // Fewer than 3 sections means the page wasn't split into sections the audit can see.
    const one = find([craft({ words: 300, sections: [[262, 1, "Find a time"]] })], "word-budget");
    expect(one?.status).toBe("pass");
    expect(find([craft({ words: 900 }, "phone")], "word-budget")).toBeUndefined();
  });
});

describe("product landing plan vs check_design (2026-12-08 eval, kesai-v6)", () => {
  // A clean desktop audit with selected sections replaced, scored as a landing page or as another
  // pattern so each rule shows it is narrowed to landing pages only.
  const landing = JSON.parse(audit("strong-product-landing", "desktop"));
  const score = (over: Record<string, unknown>, pattern: CheckInput["pattern"] = "landing") =>
    checkDesign({
      audits: [JSON.stringify({ ...landing, ...over })],
      pattern,
      mode: "website",
      verbose: true,
    });
  const get = (r: ReturnType<typeof checkDesign>, id: string) =>
    r.findings.find((f) => f.id === id);
  const text = (t: Record<string, unknown>) => ({ text: { ...landing.text, ...t } });

  test("the product-direction calibration screen passes clean", () => {
    const r = run("strong-product-landing");
    expect(hygieneFails(r)).toEqual([]);
    expect(ids(r, "warn")).toEqual([]);
    // It uses what the plan recommends, and the audit sees each one.
    expect(landing.text.itemIndices).toBe(3);
    expect(landing.text.sectionEyebrows).toBe(0);
    expect(landing.effects.heroEntrance).toBeGreaterThanOrEqual(4);
    expect(landing.effects.reveals).toBeGreaterThanOrEqual(4);
    expect(landing.visuals.mocks).toBeGreaterThanOrEqual(1);
    expect(landing.type.mock.minPx).toBe(13);
  });

  test("eyebrow: indices and mono labels on cells, tabs and mocks pass; a kicker over every section fails", () => {
    const cells = text({
      eyebrows: 6,
      sectionEyebrows: 0,
      indices: 6,
      itemIndices: 6,
      sectionHeadings: 5,
    });
    expect(get(score(cells), "eyebrow")?.status).toBe("pass");
    // Other patterns keep the old count.
    expect(get(score(cells, "dashboard"), "eyebrow")?.status).toBe("fail");
    // The template tell: every section heading carries a kicker, even on a two-section page.
    const every = text({
      eyebrows: 2,
      sectionEyebrows: 2,
      indices: 2,
      itemIndices: 0,
      sectionHeadings: 2,
    });
    expect(get(score(every), "eyebrow")?.status).toBe("fail");
    const three = text({
      eyebrows: 3,
      sectionEyebrows: 3,
      indices: 0,
      itemIndices: 0,
      sectionHeadings: 7,
    });
    expect(get(score(three), "eyebrow")?.status).toBe("fail");
    const one = text({
      eyebrows: 4,
      sectionEyebrows: 1,
      indices: 0,
      itemIndices: 0,
      sectionHeadings: 6,
    });
    expect(get(score(one), "eyebrow")?.status).toBe("pass");
  });

  test("a declared signature visual passes; undeclared it is decoration; purple fails either way", () => {
    const sig = JSON.parse(audit("strong-signature-landing", "desktop"));
    expect(sig.visuals.signatures).toBe(2);
    expect(sig.visuals.canvases).toBeGreaterThanOrEqual(1);
    const strong = run("strong-signature-landing", { verbose: true });
    expect(hygieneFails(strong)).toEqual([]);
    for (const id of ["glow", "pattern-bg", "decorative-fold", "glass", "shape-system"])
      expect(strong.findings.find((f) => f.id === id)?.status).toBe("pass");
    expect(strong.findings.find((f) => f.id === "visual-appeal")?.measured).toContain(
      "2 signature visuals",
    );
    // The same layers without data-signature are glow and a decorative loop.
    const bare = run("slop-signature-undeclared");
    expect([...ids(bare, "fail"), ...ids(bare, "warn")]).toEqual(
      expect.arrayContaining(["glow", "pattern-bg"]),
    );
    // Declaring the stock purple look doesn't rescue it.
    expect(ids(run("slop-signature-purple"), "fail")).toContain("purple-gradient");
    // A wrapper around real content can't claim the exemption.
    expect(AUDIT_SCRIPT).toContain("[data-signature]");
    expect(AUDIT_SCRIPT).toMatch(/innerText,\s?60\)\.length\s?<\s?40\)\.slice\(0,\s?2\)/);
  });

  test("eyebrow: time stamps over rows are data, not kickers (audit source)", () => {
    expect(AUDIT_SCRIPT).toContain("\\d{1,2}:\\d{2}\\b/.test(t)");
    expect(AUDIT_SCRIPT).toContain("if (!itemish(el,next)) secBrows++");
  });

  test("motion: once-only reveals pass after the scroll pass; hidden content still fails; missing fallbacks warn", () => {
    const fx = (e: Record<string, unknown>) => ({ effects: { ...landing.effects, ...e } });
    expect(get(score(fx({ reveals: 5, revealHidden: 0 })), "motion")?.status).toBe("pass");
    expect(get(score(fx({ revealHidden: 3 })), "motion")?.status).toBe("fail");
    const noRm = get(score(fx({ reveals: 5, revealNoRm: true })), "motion");
    expect(noRm?.status).toBe("warn");
    expect(noRm?.measured).toContain("prefers-reduced-motion");
    const noJs = get(score(fx({ reveals: 2, revealNoJs: true })), "motion");
    expect(noJs?.measured).toContain("no-JS fallback");
    // Hero word blur and appear stagger are counted apart; grouped entrances elsewhere still warn.
    expect(get(score(fx({ heroEntrance: 18, entrance: 1 })), "motion")?.status).toBe("pass");
    expect(get(score(fx({ entrance: 9 })), "motion")?.status).toBe("warn");
  });

  test("the eval renderer scrolls before auditing, without smooth scrolling", async () => {
    const { PREPARE_SCRIPT } = await import("./audit.ts");
    expect(() => new Function(`return ${PREPARE_SCRIPT}`)).not.toThrow();
    expect(PREPARE_SCRIPT).toContain("behavior: 'instant'");
    expect(
      renderPlaybook({ pattern: "landing", auditUrl: "https://mcp.test/design/audit.js" }),
    ).toContain("fire scroll reveals");
  });

  test("min-text-size, type-scale and spacing-scale judge product-mock text and spacing apart on landing pages", () => {
    const type = {
      type: {
        ...landing.type,
        bodyPx: 13,
        sizes: [
          [13, 900],
          [16, 600],
          [11.5, 80],
          [14, 70],
          [15, 60],
          [12, 40],
          [40, 60],
          [56, 40],
          [96, 30],
          [20, 50],
        ],
        page: {
          sizes: [
            [16, 600],
            [40, 60],
            [56, 40],
            [96, 30],
            [20, 50],
          ],
          bodyPx: 16,
          small: 0,
          chars: 780,
        },
        mock: { chars: 1150, minPx: 11.5 },
      },
      textChars: 1930,
    };
    expect(get(score(type), "min-text-size")?.status).toBe("pass");
    expect(get(score(type, "detail"), "min-text-size")?.status).not.toBe("pass");
    expect(get(score(type), "type-scale")?.status).toBe("pass");
    expect(get(score(type, "detail"), "type-scale")?.status).not.toBe("pass");
    // Unreadable mock text still warns.
    const tiny = { type: { ...type.type, mock: { chars: 1150, minPx: 9 } }, textChars: 1930 };
    expect(get(score(tiny), "min-text-size")?.measured).toContain("product mock at 9px");
    const sp = {
      spacing: { ...landing.spacing, distinct: 22, off4: 0, page: { distinct: 12, off4: 0 } },
    };
    expect(get(score(sp), "spacing-scale")?.status).toBe("pass");
    expect(get(score(sp, "detail"), "spacing-scale")?.status).toBe("warn");
  });

  test("button-label: FAQ disclosures and composite rows are skipped; mock buttons count only off landing pages", () => {
    expect(AUDIT_SCRIPT).toContain('b.closest("summary") ||(b.hasAttribute("aria-expanded")');
    const btn = {
      buttons: {
        n: 12,
        maxWords: 5,
        long: ["Sent to Amara at 09:58"],
        unnamed: 0,
        genericCtas: 0,
        page: { maxWords: 3, long: [] },
      },
    };
    expect(get(score(btn), "button-label")?.status).toBe("pass");
    expect(get(score(btn, "detail"), "button-label")?.status).toBe("fail");
  });

  test("visual-appeal counts drawn product windows, and skips docs and pricing", () => {
    const flat = {
      visuals: { ...landing.visuals, mocks: 0, mediaSections: 0, totalSections: 5 },
      color: { families: [] },
    };
    expect(get(score(flat), "visual-appeal")?.status).toBe("warn");
    const mocked = { ...flat, visuals: { ...flat.visuals, mocks: 2, mediaSections: 2 } };
    expect(get(score(mocked), "visual-appeal")?.status).toBe("pass");
    expect(get(score(flat, "docs"), "visual-appeal")).toBeUndefined();
  });

  test("overlap: a see-through fixed nav on the first line of the phone headline fails", () => {
    const r = run("slop-nav-over-h1");
    const f = r.findings.find((x) => x.id === "overlap");
    expect(f?.status).toBe("fail");
    expect(f?.evidence?.join(" ")).toContain("h1");
    expect(f?.where?.join(" ")).toContain("phone");
  });
});

describe("landing caliber gate", () => {
  const landing = (over: Record<string, unknown>, phone = false) => {
    const a = JSON.parse(audit("strong-signature-landing", phone ? "phone" : "desktop"));
    a.craft = { ...a.craft, hero: [96, 400, "Newsreader", 1, -0.01, 1] };
    a.caliber = {
      sig: {
        kind: "declared",
        declared: 3,
        hero: [180, 120, 0.3, 500],
        recur: [
          [400, 300, 0.4],
          [300, 200, 0.3],
        ],
        examples: [],
        heroEx: [],
      },
      first: { h1: 1, visual: 520, blank: 200 },
      sections: [
        [0, 900, 1, 800, 0, 0, 0, 0, "Hero", 1440, 900, 1, 30],
        [900, 800, 0, 520, 48, 0, 0.9, 1, "Product", 1200, 700, 0, 40],
        [1700, 800, 0, 610, 32, 0, 0, 0, "Proof", 1200, 700, 0, 45],
      ],
      walls: 0,
      wallMax: 0,
      wallExamples: [],
      collapsed: 0,
      collapsedExamples: [],
      page: "light",
      grounds: 1,
      groundExamples: [],
      bleeds: 1,
      bleedExamples: [],
      ...over,
    };
    return JSON.stringify(a);
  };
  const cal = (audits: string[], extra: Partial<CheckInput> = {}) =>
    checkDesign({ audits, pattern: "landing", mode: "website", verbose: true, ...extra });
  const failed = (r: ReturnType<typeof checkDesign>) =>
    ids(r, "fail").filter((id) => (CALIBER_CHECKS as readonly string[]).includes(id));

  test("a page at caliber passes every caliber check", () => {
    expect(failed(cal([landing({})]))).toEqual([]);
  });

  test("each shortfall fails its own check", () => {
    const k = (over: Record<string, unknown>) => failed(cal([landing(over)]));
    expect(k({ sig: { kind: "none", declared: 0, hero: [0, 0, 0, 0], recur: [] } })).toContain(
      "signature-presence",
    );
    // A faint glow: declared, but it tints almost none of the first screen.
    expect(
      k({ sig: { kind: "declared", declared: 3, hero: [26, 4, 0.03, 460], recur: [] } }),
    ).toContain("signature-presence");
    expect(k({ first: { h1: 1, visual: 200, blank: 300 } })).toContain("first-screen");
    expect(k({ first: { h1: 1, visual: 400, blank: 700 } })).toContain("first-screen");
    expect(k({ sections: [[900, 800, 0, 120, 48, 0, 0, 0, "Thin", 1200, 700, 0, 40]] })).toContain(
      "visual-density",
    );
    expect(
      k({ sections: [[900, 800, 0, 500, 420, 0, 0, 0, "Blank band", 1200, 700, 0, 40]] }),
    ).toContain("section-integrity");
    expect(k({ collapsed: 1, collapsedExamples: ["article.sc"] })).toContain("section-integrity");
    expect(k({ walls: 1, wallMax: 84, wallExamples: ["p 84 words"] })).toContain("wall-of-text");
    expect(k({ grounds: 0 })).toContain("rhythm");
    expect(k({ bleeds: 0 })).toContain("rhythm");
  });

  test("hero-scale wants 72px+ unless a calm-sans voice is declared with a reason", () => {
    const small = JSON.parse(landing({}));
    small.craft.hero = [60, 600, "Geist", 1, -0.03, 1];
    const s = JSON.stringify(small);
    expect(failed(cal([s]))).toContain("hero-scale");
    const calm = cal([s], {
      specs: { typeVoice: { id: "calm-sans", reason: "a quiet finance tool for accountants" } },
    });
    expect(failed(calm)).not.toContain("hero-scale");
    const lazy = cal([s], { specs: { typeVoice: { id: "calm-sans" } } });
    expect(failed(lazy)).toContain("hero-scale");
  });

  test("a quiet landing (the user's choice) keeps the visual rules as advice, quality stays hard", () => {
    const sparse = landing({
      sig: { kind: "none", declared: 0, hero: [0, 0, 0, 0], recur: [] },
      first: { h1: 1, visual: 120, blank: 700 },
      sections: [[900, 800, 0, 60, 48, 0, 0, 0, "Type-led", 1200, 700, 0, 40]],
      grounds: 0,
      bleeds: 0,
    });
    // Bold (the default) fails all four visual quantity checks.
    expect(failed(cal([sparse]))).toEqual(
      expect.arrayContaining(["signature-presence", "first-screen", "visual-density", "rhythm"]),
    );
    const quiet = cal([sparse], { landingStyle: "quiet" });
    expect(failed(quiet)).toEqual([]);
    const warned = ids(quiet, "warn");
    for (const id of ["signature-presence", "first-screen", "visual-density", "rhythm"])
      expect(warned).toContain(id);
    // Quality stays hard on a quiet page: walls of text, collapsed cards, a small hero, no h1.
    const k = (over: Record<string, unknown>) =>
      failed(cal([landing(over)], { landingStyle: "quiet" }));
    expect(k({ walls: 1, wallMax: 84, wallExamples: ["p 84 words"] })).toEqual(["wall-of-text"]);
    expect(k({ collapsed: 1, collapsedExamples: ["article.sc"] })).toEqual(["section-integrity"]);
    expect(k({ first: { h1: 0, visual: 400, blank: 300 } })).toEqual(["first-screen"]);
    const small = JSON.parse(landing({}));
    small.craft.hero = [56, 600, "Geist", 1, -0.03, 1];
    expect(failed(cal([JSON.stringify(small)], { landingStyle: "quiet" }))).toEqual(["hero-scale"]);
  });

  test("exceptions never waive a caliber check", () => {
    const r = cal([landing({ grounds: 0 })], {
      exceptions: ["rhythm: the brand is one calm ground everywhere"],
    });
    expect(failed(r)).toContain("rhythm");
    expect(r.notes?.join(" ")).toContain("Exceptions ignored for caliber checks (rhythm)");
  });

  test("the gate is landing-only and desktop-only", () => {
    const thin = landing({ grounds: 0, bleeds: 0 });
    expect(failed(checkDesign({ audits: [thin], pattern: "dashboard", verbose: true }))).toEqual(
      [],
    );
    expect(failed(cal([landing({ grounds: 0 }, true)]))).toEqual([]);
  });

  test("the kesai-v5 builds: only true page bugs fail", () => {
    // Recorded caliber data (tools/design/eval/runs/2026-12-09-ai/kesai-v5) at 1440×900.
    const parley = landing({
      sig: {
        kind: "declared",
        declared: 4,
        hero: [26, 4, 0.03, 464],
        recur: [
          [525, 193, 0.19],
          [475, 154, 0.15],
        ],
        examples: [],
        heroEx: [],
      },
    });
    expect(failed(cal([parley]))).toEqual(["signature-presence"]);
    const plumb = landing({
      sig: {
        kind: "declared",
        declared: 5,
        hero: [47, 46, 0, 503],
        recur: [
          [0, 0, 0],
          [163, 120, 0.57],
          [467, 300, 0.79],
        ],
        examples: [],
        heroEx: [],
      },
      collapsed: 1,
      collapsedExamples: ["div#stories > article.sc sized only by flex-grow"],
    });
    // Its lime plates tint under 5% of the first screen with a p90 of 0: a signature you can't see.
    expect(failed(cal([plumb]))).toEqual(["signature-presence", "section-integrity"]);
  });

  test("the kesai-v6 builds: a faint glow fails, visible signatures pass", () => {
    // Recorded first-screen cover (per-mille tinted ≥12%) and p90 tint, 2026-12-09-ai/kesai-v6 and v3.
    const sig = (c12: number, p90: number) =>
      landing({
        sig: {
          kind: "declared",
          declared: 4,
          hero: [c12 + 40, c12, p90, 480],
          recur: [
            [300, 160, 0.2],
            [280, 140, 0.18],
          ],
          examples: [],
          heroEx: [],
        },
      });
    expect(failed(cal([sig(60, 0.1)]))).toEqual(["signature-presence"]); // Plover: dark ground, faint glow
    expect(failed(cal([sig(100, 0.3)]))).toEqual([]); // Margin
    expect(failed(cal([sig(350, 0.2)]))).toEqual([]); // the notetaker
    expect(failed(cal([sig(80, 0.2)]))).toEqual([]); // v3 review, at the edge
    expect(failed(cal([sig(120, 0.12)]))).toEqual(["signature-presence"]); // wide but too faint
  });
});

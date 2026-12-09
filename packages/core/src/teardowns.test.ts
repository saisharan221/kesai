// Teardowns phase 0 contract: kit, verification (kit + original), DESIGN.md path, legacy flag,
// keyboard check ids.
import { describe, expect, it } from "bun:test";
import {
  designMdPathSchema,
  evidenceOf,
  isLegacyPart,
  keyboardCheckSchema,
  partKitSchema,
  partSummarySchema,
  partVerificationSchema,
  unnamedScreenReaderSteps,
  verificationFileSchema,
} from "./sites.ts";

const ok = (schema: { safeParse(v: unknown): { success: boolean } }, v: unknown) =>
  schema.safeParse(v).success;

const rebuild = {
  kind: "rebuild",
  licence: "MIT",
  basis: { library: "shadcn", item: "command" },
  registryUrl: "http://localhost:3421/r/twenty-command-menu.json",
  installCmd: "npx shadcn@latest add http://localhost:3421/r/twenty-command-menu.json",
  files: ["components/kesai/command-menu.tsx"],
  fixes: [{ check: "escape-restores-focus", note: "Focus returns to the trigger on Escape" }],
  credit: "Clean-room rebuild of Twenty's command menu (AGPL-3.0), behaviour only.",
  cleanRoom: { specPath: "tools/kits/specs/twenty/command-menu.md", builderSawSource: false },
};
const extracted = {
  kind: "extracted",
  licence: "MIT",
  registryUrl: "https://kits.kesai.dev/r/excalidraw-help-dialog.json",
  installCmd: "npx shadcn@latest add https://kits.kesai.dev/r/excalidraw-help-dialog.json",
  files: ["components/kesai/help-dialog.tsx"],
  credit: "From Excalidraw (MIT), © Excalidraw contributors.",
  sourceFiles: ["packages/excalidraw/components/HelpDialog.tsx"],
};

describe("kit", () => {
  it("accepts a clean-room rebuild and an extracted kit", () => {
    expect(ok(partKitSchema, rebuild)).toBe(true);
    expect(ok(partKitSchema, extracted)).toBe(true);
  });

  it("needs clean-room evidence for a rebuild, and only for a rebuild", () => {
    const { cleanRoom: _c, ...bare } = rebuild;
    expect(ok(partKitSchema, bare)).toBe(false);
    expect(
      ok(partKitSchema, {
        ...rebuild,
        cleanRoom: { ...rebuild.cleanRoom, builderSawSource: true },
      }),
    ).toBe(false);
    expect(ok(partKitSchema, { ...extracted, cleanRoom: rebuild.cleanRoom })).toBe(false);
  });

  it("needs the source files of an extracted kit, and no basis", () => {
    const { sourceFiles: _s, ...bare } = extracted;
    expect(ok(partKitSchema, bare)).toBe(false);
    expect(ok(partKitSchema, { ...extracted, basis: rebuild.basis })).toBe(false);
  });

  it("takes one-line wiring and theme instructions", () => {
    const lines = {
      wiring: "Pass onRun to CommandMenu; items dispatch kesai:run by default",
      theme: 'Twenty\'s look scoped to the part; set data-kesai-theme="host" to inherit your theme',
    };
    expect(ok(partKitSchema, { ...rebuild, ...lines })).toBe(true);
    expect(ok(partKitSchema, { ...rebuild, wiring: "Two\nlines here, not one" })).toBe(false);
  });

  it("must be usable in closed source", () => {
    expect(ok(partKitSchema, { ...rebuild, licence: "AGPL-3.0" })).toBe(false);
  });

  it("rejects remote http registries, absolute or escaping files, repeated fixes", () => {
    expect(ok(partKitSchema, { ...rebuild, registryUrl: "http://kits.example/r.json" })).toBe(
      false,
    );
    expect(ok(partKitSchema, { ...rebuild, files: ["/etc/passwd"] })).toBe(false);
    expect(ok(partKitSchema, { ...rebuild, files: ["../x.tsx"] })).toBe(false);
    expect(ok(partKitSchema, { ...rebuild, fixes: [rebuild.fixes[0], rebuild.fixes[0]] })).toBe(
      false,
    );
  });
});

describe("verification", () => {
  const checks = [
    { id: "escape-closes", pass: true },
    { id: "escape-restores-focus", pass: true },
  ];
  const kit = {
    behaviour: { passed: 2, total: 2, checks },
    visual: { score: 0.91, perState: [{ state: "open", variant: "light", score: 0.93 }] },
    against: "kit",
    checkedAt: "2026-12-06T10:00:00.000Z",
  };
  const original = {
    behaviour: {
      passed: 1,
      total: 2,
      checks: [checks[0], { id: "escape-restores-focus", pass: false, note: "Focus goes to body" }],
    },
    against: "original",
    checkedAt: "2026-12-06T10:00:00.000Z",
  };

  it("accepts a kit run with the original's run beside it", () => {
    expect(ok(partVerificationSchema, kit)).toBe(true);
    expect(ok(partVerificationSchema, { ...kit, original })).toBe(true);
  });

  it("keeps the counts honest", () => {
    expect(ok(partVerificationSchema, { ...kit, behaviour: { ...kit.behaviour, passed: 1 } })).toBe(
      false,
    );
    expect(ok(partVerificationSchema, { ...kit, behaviour: { ...kit.behaviour, total: 3 } })).toBe(
      false,
    );
    expect(
      ok(partVerificationSchema, {
        ...kit,
        behaviour: { passed: 2, total: 2, checks: [checks[0], checks[0]] },
      }),
    ).toBe(false);
  });

  it("needs a note on a failed check, a visual score on the kit run, and the right targets", () => {
    expect(
      ok(partVerificationSchema, {
        ...kit,
        original: {
          ...original,
          behaviour: {
            ...original.behaviour,
            checks: [checks[0], { id: "escape-restores-focus", pass: false }],
          },
        },
      }),
    ).toBe(false);
    const { visual: _v, ...noVisual } = kit;
    expect(ok(partVerificationSchema, noVisual)).toBe(false);
    expect(ok(partVerificationSchema, { ...kit, against: "original" })).toBe(false);
    expect(ok(partVerificationSchema, { ...kit, original: { ...original, against: "kit" } })).toBe(
      false,
    );
  });

  it("takes unreached states with a reason, missing originals, a size score and check kinds", () => {
    const visual = (extra: Record<string, unknown>, state: Record<string, unknown> = {}) => ({
      ...kit,
      visual: {
        score: 0.5,
        perState: [{ state: "open", variant: "light", score: 0, ...state }],
        ...extra,
      },
    });
    const note = "Hover needs a pointer the runner lacks";
    expect(ok(partVerificationSchema, visual({}, { reached: false, note }))).toBe(true);
    expect(ok(partVerificationSchema, visual({}, { reached: false }))).toBe(false);
    expect(ok(partVerificationSchema, visual({}, { reached: false, note, score: 0.4 }))).toBe(
      false,
    );
    expect(ok(partVerificationSchema, visual({}, { reached: true, note }))).toBe(false);
    const missing = [{ state: "hover", variant: "dark", why: "No dark hover capture" }];
    expect(ok(partVerificationSchema, visual({ missing }))).toBe(true);
    expect(
      ok(partVerificationSchema, visual({ missing: [{ state: "hover", variant: "dark" }] })),
    ).toBe(false);
    const per = {
      state: "open",
      variant: "light",
      kit: { w: 1296, h: 1107 },
      original: { w: 1400, h: 1196 },
    };
    expect(ok(partVerificationSchema, visual({ size: { score: 0.93, perState: [per] } }))).toBe(
      true,
    );
    expect(ok(partVerificationSchema, visual({ size: { score: 1.2, perState: [] } }))).toBe(false);
    expect(
      ok(
        partVerificationSchema,
        visual({ size: { score: 1, perState: [{ ...per, kit: { w: 0, h: 1 } }] } }),
      ),
    ).toBe(false);
    const checks = (kind: string) => ({
      ...kit,
      behaviour: { passed: 1, total: 1, checks: [{ id: "escape-closes", pass: true, kind }] },
    });
    expect(ok(partVerificationSchema, checks("axe"))).toBe(true);
    expect(ok(partVerificationSchema, checks("keyboard"))).toBe(true);
    expect(ok(partVerificationSchema, checks("mouse"))).toBe(false);
  });

  it("reads the results file and drops its raw runs", () => {
    const parsed = verificationFileSchema.parse({ ...kit, original, runs: [{ any: "thing" }] });
    expect("runs" in parsed).toBe(false);
    expect(parsed.original?.behaviour.passed).toBe(1);
  });
});

describe("DESIGN.md, legacy and check ids", () => {
  it("takes a relative .md path", () => {
    expect(ok(designMdPathSchema, "DESIGN.md")).toBe(true);
    expect(ok(designMdPathSchema, "design/DESIGN.txt")).toBe(false);
    expect(ok(designMdPathSchema, "../DESIGN.md")).toBe(false);
  });

  it("flags parts without source, states or a11y as legacy", () => {
    const full = { source: {}, states: [{}], a11y: {} };
    expect(isLegacyPart(full)).toBe(false);
    expect(isLegacyPart({ ...full, source: undefined })).toBe(true);
    expect(isLegacyPart({ ...full, states: [] })).toBe(true);
    expect(isLegacyPart({ ...full, a11y: null })).toBe(true);
  });

  it("takes an optional kebab-case id on keyboard checks", () => {
    expect(
      ok(keyboardCheckSchema, { id: "escape-closes", check: "Escape closes it", pass: true }),
    ).toBe(true);
    expect(
      ok(keyboardCheckSchema, { id: "Escape Closes", check: "Escape closes it", pass: true }),
    ).toBe(false);
    expect(ok(keyboardCheckSchema, { check: "Escape closes it", pass: true })).toBe(true);
  });
});

describe("part summary", () => {
  it("is one plain line of at most 90 characters", () => {
    expect(ok(partSummarySchema, "A search-and-run panel docked to the right edge.")).toBe(true);
    expect(ok(partSummarySchema, "Short")).toBe(false);
    expect(ok(partSummarySchema, "x".repeat(91))).toBe(false);
    expect(ok(partSummarySchema, "A panel.\nWith a second line")).toBe(false);
  });
});

describe("deep capture", () => {
  const evidence = {
    capturedAt: "2026-12-06T18:52:29.964Z",
    deepCapturedAt: "2026-12-06T21:07:20.893Z",
    states: [{ ignored: true }],
    measured: {
      values: [
        {
          element: "panel",
          property: "fontSize",
          value: "13px",
          variant: "light",
          source: { path: "packages/ui/Panel.scss", line: 12 },
          token: "--font-size-md",
        },
      ],
      motion: [
        { element: "panel", property: "width", durationMs: 300, easing: "ease", trigger: "open" },
      ],
      checkedAt: "2026-12-06T21:06:33.580Z",
    },
    recordings: [
      {
        flow: "open-escape",
        file: "recordings/a.open-escape.light.webm",
        frames: ["recordings/a.open-escape.01.light.webp"],
        steps: [{ key: "⌘K", note: "Open" }],
        variant: "light",
        durationMs: 2400,
      },
    ],
    screenReader: {
      tool: "@guidepup/virtual-screen-reader@0.33.0",
      flow: "open-escape",
      steps: [
        { key: "⌘K", spoken: ["textbox, Search"] },
        { key: "Escape", spoken: [] },
      ],
      checkedAt: "2026-12-06T21:07:00.000Z",
    },
  };

  it("reads A's evidence file: deep keeps measured and recordings, screen reader apart", () => {
    const { deep, screenReader } = evidenceOf(evidence);
    expect(deep?.capturedAt).toBe("2026-12-06T21:07:20.893Z");
    expect(deep?.measured?.values[0]?.token).toBe("--font-size-md");
    expect(deep?.recordings[0]?.frames).toHaveLength(1);
    expect(deep && ("states" in deep || "screenReader" in deep)).toBe(false);
    expect(screenReader?.steps[1]?.spoken).toEqual([]);
    expect(evidenceOf({ capturedAt: "2026-12-06T18:52:29.964Z", states: [] })).toEqual({
      deep: null,
      screenReader: null,
    });
  });

  it("keeps a value's state, a motion's delay and long layered shadows", () => {
    const shadow = Array.from({ length: 6 }, (_, i) => `rgba(0, 0, 0, 0.0${i}) 0px ${i}px 8px 0px`)
      .join(", ")
      .padEnd(284, " ");
    const { deep } = evidenceOf({
      ...evidence,
      measured: {
        ...evidence.measured,
        values: [{ element: "dialog", property: "shadow", value: shadow.trim(), state: "open" }],
        motion: [{ ...evidence.measured.motion[0], delayMs: 50 }],
      },
    });
    expect(deep?.measured?.values[0]?.state).toBe("open");
    expect(deep?.measured?.motion[0]?.delayMs).toBe(50);
  });

  it("keeps element boxes when the capture has them, and stays valid without", () => {
    expect(evidenceOf(evidence).deep?.measured).not.toHaveProperty("elements");
    const rect = { x: 0, y: 0.0533, w: 0.9975, h: 0.9422 };
    const withElements = (elements: unknown[]) =>
      evidenceOf({ ...evidence, measured: { ...evidence.measured, elements } });
    expect(
      withElements([{ element: "list", rect, variant: "dark", extra: 1 }]).deep?.measured?.elements,
    ).toEqual([{ element: "list", rect, variant: "dark" }]);
    // A box that leaves the crop, or has no area, is not a box on it.
    expect(() =>
      withElements([{ element: "list", rect: { ...rect, w: 1.2 }, variant: "light" }]),
    ).toThrow();
    expect(() =>
      withElements([{ element: "list", rect: { ...rect, h: 0 }, variant: "light" }]),
    ).toThrow();
  });

  it("rejects a malformed capture and finds unnamed screen-reader steps", () => {
    expect(() =>
      evidenceOf({ ...evidence, recordings: [{ ...evidence.recordings[0], variant: "x" }] }),
    ).toThrow();
    const { screenReader } = evidenceOf({
      ...evidence,
      screenReader: { ...evidence.screenReader, steps: [{ key: " ", spoken: ["button"] }] },
    });
    const a11y = { role: "dialog", keyboard: [], screenReader: screenReader ?? undefined };
    expect(unnamedScreenReaderSteps(a11y)).toEqual([1]);
    expect(
      unnamedScreenReaderSteps({
        ...a11y,
        screenReader: evidenceOf(evidence).screenReader ?? undefined,
      }),
    ).toEqual([]);
  });
});

describe("toolbar and color-picker types", () => {
  it("classifies tool bars and colour pickers into their own pools", async () => {
    const { classifyType } = await import("./taxonomy.ts");
    expect(classifyType({ name: "toolbar" })).toBe("toolbar");
    expect(classifyType({ name: "toggle-group" })).toBe("toolbar");
    expect(classifyType({ name: "color-picker" })).toBe("color-picker");
    expect(classifyType({ name: "colour-picker-with-swatches" })).toBe("color-picker");
  });
});

describe("review fixes", () => {
  it("refuses product files in a clean-room rebuild", () => {
    expect(
      ok(partKitSchema, { ...rebuild, sourceFiles: ["packages/twenty-front/src/x.tsx"] }),
    ).toBe(false);
  });

  it("marks an original transcribed from the capture as recorded", async () => {
    const { verificationFileSchema: file } = await import("./sites.ts");
    const checks = [{ id: "escape-closes", pass: true }];
    const run = {
      behaviour: { passed: 1, total: 1, checks },
      checkedAt: "2026-12-06T10:00:00.000Z",
    };
    const parsed = file.parse({
      ...run,
      against: "kit",
      visual: { score: 0.9, perState: [] },
      original: { ...run, against: "original" },
      runs: [{ against: "original", url: "recorded in tools/sites/content/excalidraw/site.json" }],
    });
    expect(parsed.original?.origin).toBe("recorded");
    const live = file.parse({
      ...run,
      against: "kit",
      visual: { score: 0.9, perState: [] },
      original: { ...run, against: "original" },
      runs: [{ against: "original", url: "http://localhost:3020/objects/companies" }],
    });
    expect(live.original?.origin).toBeUndefined();
  });

  it("hashes a kit the same way whatever the file order, and changes with any byte", async () => {
    const { kitHash, KIT_HASH_RE } = await import("./kit-hash.ts");
    const a = {
      path: "components/a.tsx",
      bytes: new TextEncoder().encode("export const a = 1;\n"),
    };
    const b = { path: "tests/a.kesai.spec.ts", bytes: new TextEncoder().encode("test\n") };
    expect(kitHash([a, b])).toBe(kitHash([b, a]));
    expect(kitHash([a, b])).toMatch(KIT_HASH_RE);
    expect(kitHash([a, { ...b, bytes: new TextEncoder().encode("test \n") }])).not.toBe(
      kitHash([a, b]),
    );
    expect(() => kitHash([a, a])).toThrow(/twice/);
  });
});

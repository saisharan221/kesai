import { describe, expect, test } from "bun:test";
import {
  assignProductLook,
  craftFor,
  HERO_COMPOSITIONS,
  LANDING_CRAFT,
  LEAD_SECTION_RULE,
  LOOK_SITES,
  type LookRecord,
  leadFit,
  lookKey,
  MOTION_RECIPES,
  memoryRecentLooks,
  PAGE_STRUCTURES,
  PRODUCT_PALETTES,
  parseLookRecords,
  pickProductLook,
  SIGNATURE_VISUALS,
  TYPE_VOICES,
  VISUAL_DENSITY_RULE,
  VISUAL_MOMENTS,
} from "./landing-craft.ts";

const briefs = Array.from({ length: 600 }, (_, i) => `${["AI", "open", "fast"][i % 3]} tool ${i}`);

describe("signature visuals", () => {
  test("5–8 buildable options, each with real values, motion, a return and evidence", () => {
    expect(SIGNATURE_VISUALS.length).toBeGreaterThanOrEqual(5);
    expect(SIGNATURE_VISUALS.length).toBeLessThanOrEqual(8);
    const heroIds = new Set(HERO_COMPOSITIONS.map((h) => h.id));
    for (const s of SIGNATURE_VISUALS) {
      // Exact values, not vibes: sizes, colours and numbers in the recipe.
      expect(s.recipe).toMatch(/\d+px|\d+×\d+/);
      expect(s.recipe).toMatch(/#[0-9A-Fa-f]{6}|oklch\(|rgb\(/);
      expect(s.recipe).toMatch(/canvas|gradient|WebGL|SVG|CSS/i);
      expect(s.motion.toLowerCase()).toContain("reduced motion");
      expect(s.place.toLowerCase()).toMatch(/return/);
      expect(s.evidence.length).toBeGreaterThanOrEqual(1);
      expect(s.grounds.length).toBeGreaterThanOrEqual(1);
      for (const h of s.heroes) expect(heroIds.has(h)).toBe(true);
      // Never recommends the stock purple look.
      const recipe = s.recipe.toLowerCase().replace(/never indigo or violet/g, "");
      expect(recipe).not.toMatch(/purple|violet|indigo|#9c40ff/);
      // Every signature has a palette on its ground.
      expect(PRODUCT_PALETTES.some((p) => s.grounds.includes(p.ground))).toBe(true);
    }
  });

  test("every hero composition is reachable from some signature", () => {
    const reachable = new Set(SIGNATURE_VISUALS.flatMap((s) => s.heroes));
    for (const h of HERO_COMPOSITIONS) expect(reachable.has(h.id)).toBe(true);
  });
});

describe("pickProductLook", () => {
  test("stable for a brief, coherent, and spread across every option", () => {
    expect(pickProductLook("AI code-review agent")).toEqual(
      pickProductLook("AI  code-review agent"),
    );
    const seen = { signature: new Set(), hero: new Set(), palette: new Set(), type: new Set() };
    for (const b of briefs) {
      const l = pickProductLook(b);
      expect(l.signature.heroes).toContain(l.hero.id);
      expect(l.signature.grounds).toContain(l.palette.ground);
      expect(l.alternate.id).not.toBe(l.signature.id);
      seen.signature.add(l.signature.id);
      seen.hero.add(l.hero.id);
      seen.palette.add(l.palette.id);
      seen.type.add(l.type.id);
    }
    expect(seen.signature.size).toBe(SIGNATURE_VISUALS.length);
    expect(seen.hero.size).toBe(HERO_COMPOSITIONS.length);
    expect(seen.palette.size).toBe(PRODUCT_PALETTES.length);
    expect(seen.type.size).toBe(TYPE_VOICES.length);
  });

  test("page structures spread across briefs, none dominating", () => {
    const m = new Map<string, number>();
    for (const b of briefs) {
      const id = pickProductLook(b).structure.id;
      m.set(id, (m.get(id) ?? 0) + 1);
    }
    expect(m.size).toBe(PAGE_STRUCTURES.length);
    expect(Math.max(...m.values()) / briefs.length).toBeLessThan(0.22);
  });

  test("no single signature or type dominates", () => {
    const count = (k: "signature" | "type") => {
      const m = new Map<string, number>();
      for (const b of briefs) {
        const id = pickProductLook(b)[k].id;
        m.set(id, (m.get(id) ?? 0) + 1);
      }
      return Math.max(...m.values()) / briefs.length;
    };
    expect(count("signature")).toBeLessThan(0.25);
    expect(count("type")).toBeLessThan(0.28);
  });
});

describe("look rotation", () => {
  const DIMS = ["signature", "structure", "palette", "type", "hero"] as const;
  const ids = (l: Awaited<ReturnType<typeof assignProductLook>>) => DIMS.map((d) => l[d].id);
  const five = [
    "AI support agent that resolves tickets for SaaS companies",
    "AI meeting notetaker that joins calls and updates the CRM",
    "AI code-review agent for pull requests",
    "self-hosted email API for developers",
    "invoice-chasing tool for small agencies",
  ];

  test("5 briefs in a row: all signatures and structures differ, and no pair shares more than 2 of 5 dimensions", async () => {
    // Any starting history and any brief set: try several, not one lucky run.
    const sets = [five, briefs.slice(0, 5), briefs.slice(100, 105), briefs.slice(333, 338)];
    for (const set of sets) {
      for (const warm of [0, 3, 7]) {
        const store = memoryRecentLooks();
        for (const b of briefs.slice(500, 500 + warm)) await assignProductLook(b, store);
        const looks = [];
        for (const b of set) looks.push(ids(await assignProductLook(b, store)));
        expect(new Set(looks.map((l) => l[0])).size).toBe(5);
        expect(new Set(looks.map((l) => l[1])).size).toBe(5);
        for (let i = 0; i < looks.length; i++)
          for (let j = i + 1; j < looks.length; j++) {
            const a = looks[i] as string[];
            const b = looks[j] as string[];
            expect(a.filter((x, k) => x === b[k]).length).toBeLessThanOrEqual(2);
          }
        // Consecutive builds differ on signature, structure, palette and type.
        for (let i = 1; i < looks.length; i++) {
          const a = looks[i - 1] as string[];
          const b = looks[i] as string[];
          for (const k of [0, 1, 2, 3]) expect(a[k]).not.toBe(b[k]);
        }
      }
    }
  });

  test("the same brief again gets the same look, and does not move the rotation", async () => {
    const store = memoryRecentLooks();
    const first = await assignProductLook(five[0], store);
    await assignProductLook(five[1], store);
    const again = await assignProductLook(`  ${five[0]?.toUpperCase()} `, store);
    expect(again).toEqual(first);
    expect((await store.load()).length).toBe(2);
    expect(lookKey("A  b")).toBe(lookKey("a b"));
    expect(lookKey("a b")).not.toBe(lookKey("a c"));
  });

  test("keeps 12 looks, never the brief text, and survives a broken store", async () => {
    const store = memoryRecentLooks();
    for (const b of briefs.slice(0, 20)) await assignProductLook(b, store);
    const kept = await store.load();
    expect(kept.length).toBe(12);
    expect(JSON.stringify(kept)).not.toContain("tool");
    expect(parseLookRecords({ looks: kept })).toEqual([...kept]);
    expect(parseLookRecords({ looks: [{ key: 1 }, null, "x"] })).toEqual([]);
    const broken = {
      load: async (): Promise<LookRecord[]> => {
        throw new Error("disk");
      },
      save: async () => {
        throw new Error("disk");
      },
    };
    expect((await assignProductLook("x", broken)).signature.id).toBe(
      pickProductLook("x").signature.id,
    );
  });

  test("two pages on the same structure get different moments", () => {
    const structure = PAGE_STRUCTURES[1] as (typeof PAGE_STRUCTURES)[number];
    const slots = structure.sections.filter((s) => s.moments).length;
    const record = (moments: Record<string, string>): LookRecord => ({
      key: "k",
      signature: "x",
      alternate: "y",
      hero: "h",
      palette: "p",
      type: "t",
      structure: structure.id,
      moments,
    });
    // A first page on this structure, then every other structure built since, so the rotation
    // comes back to this one: its slots must take different moments the second time.
    const brief = briefs.find((b) => pickProductLook(b).structure.id === structure.id) as string;
    const a = pickProductLook(brief);
    const since = PAGE_STRUCTURES.filter((p) => p.id !== structure.id).map((p) => ({
      ...record({}),
      structure: p.id,
    }));
    const c = pickProductLook(brief, [...since, record(a.moments)]);
    expect(c.structure.id).toBe(structure.id);
    const differ = Object.keys(a.moments).filter((k) => a.moments[k] !== c.moments[k]);
    expect(differ.length).toBe(slots);
    // Never the same moment twice on one page.
    expect(new Set(Object.values(c.moments)).size).toBe(slots);
  });
});

describe("lead sections", () => {
  const hexta = {
    name: "Centered hero over an ink-to-orange radial gradient, with a tabbed live-block stage",
    technique:
      "The background is one radial-gradient with 12 stops from ink through magenta to orange.",
    specs: { colour: "Gradient stops: brand ink, navy-magenta, orange" },
  };
  const plain = {
    name: "Split hero with a product screenshot",
    technique: "Copy left, a product window right, on the page background.",
    specs: { colour: "Neutral page, one accent on the button" },
  };

  test("a lead that brings the assigned signature duplicates it; a plain one fits", () => {
    expect(leadFit(hexta, "dawn-field")).toBe("duplicates");
    expect(leadFit(hexta, "line-field")).toBe("clashes");
    expect(leadFit(plain, "dawn-field")).toBe("fits");
    expect(LEAD_SECTION_RULE).toMatch(/never its colours, gradient/);
  });
});

describe("craft rules", () => {
  test("product pages require a signature and vary the hero, type and sections", () => {
    const ids = craftFor("product").map((r) => r.id);
    expect(ids).toEqual(
      expect.arrayContaining(["signature-visual", "hero-variety", "section-variety", "saas-type"]),
    );
    expect(craftFor("brand").map((r) => r.id)).not.toContain("signature-visual");
    for (const r of LANDING_CRAFT) expect(r.evidence.length).toBeGreaterThanOrEqual(1);
    const text = LANDING_CRAFT.map((r) => r.rule).join(" ");
    // The blanket ban is gone, the generic look is still banned.
    expect(text).not.toContain("No abstract 3D");
    expect(text).toContain("Never a purple-to-blue gradient");
    expect(text).toMatch(/never indigo or violet/i);
    expect(LOOK_SITES.length).toBeGreaterThanOrEqual(15);
  });

  test("motion recipes cover the signature loop and pointer trail", () => {
    const ids = MOTION_RECIPES.map((r) => r.id);
    expect(ids).toContain("signature-loop");
    expect(ids).toContain("pointer-trail");
  });
});

describe("page structures", () => {
  const momentIds = new Set(VISUAL_MOMENTS.map((m) => m.id));

  test("6–8 distinct storylines, each traced to real sites", () => {
    expect(PAGE_STRUCTURES.length).toBeGreaterThanOrEqual(6);
    expect(PAGE_STRUCTURES.length).toBeLessThanOrEqual(8);
    const shapes = PAGE_STRUCTURES.map((p) => p.sections.map((s) => s.name).join(" > "));
    expect(new Set(shapes).size).toBe(PAGE_STRUCTURES.length);
    const sites = LOOK_SITES.map((s) => s.toLowerCase());
    for (const p of PAGE_STRUCTURES) {
      expect(p.evidence.length).toBeGreaterThanOrEqual(2);
      const cited = sites.filter((site) => p.evidence.join(" ").toLowerCase().includes(site));
      expect(cited.length).toBeGreaterThanOrEqual(2);
      expect(p.sections[0]?.name).toBe("Hero");
      expect(p.sections.length).toBeGreaterThanOrEqual(6);
      expect(p.sections.length).toBeLessThanOrEqual(9);
    }
  });

  test("the signature returns 3+ times below the hero, transformed differently each time", () => {
    for (const p of PAGE_STRUCTURES) {
      const returns = p.sections.slice(1).flatMap((s) => (s.signature ? [s.signature] : []));
      expect(returns.length).toBeGreaterThanOrEqual(3);
      expect(new Set(returns).size).toBe(returns.length);
      for (const r of returns)
        expect(r).toMatch(/^(A crop|A different colour|A detail|A different scale)/);
      // At least two kinds of transformation, not the same move three times.
      expect(new Set(returns.map((r) => r.split(":")[0])).size).toBeGreaterThanOrEqual(2);
    }
  });

  test("every structure breaks its rhythm with a full-bleed section and a change of ground", () => {
    for (const p of PAGE_STRUCTURES) {
      const rhythm = p.sections.flatMap((s) => s.rhythm ?? []);
      expect(rhythm).toContain("bleed");
      expect(rhythm).toContain("ground");
    }
  });

  test("every section below the hero names a real visual and its share; moments resolve", () => {
    for (const p of PAGE_STRUCTURES) {
      for (const s of p.sections.slice(1)) {
        const share = Number(s.visual.match(/\((\d+)%\)/)?.[1]);
        expect(share).toBeGreaterThanOrEqual(40);
        // Each slot names 2–3 interchangeable moments, all real and all different.
        if (s.moments) {
          expect(s.moments.length).toBeGreaterThanOrEqual(2);
          expect(s.moments.length).toBeLessThanOrEqual(3);
          expect(new Set(s.moments).size).toBe(s.moments.length);
          for (const id of s.moments) expect(momentIds.has(id)).toBe(true);
        }
      }
      expect(p.sections.filter((s) => s.moments).length).toBeGreaterThanOrEqual(2);
    }
    // Every moment is used by some structure.
    const used = new Set(
      PAGE_STRUCTURES.flatMap((p) => p.sections.flatMap((s) => s.moments ?? [])),
    );
    for (const id of momentIds) expect(used.has(id)).toBe(true);
    expect(VISUAL_DENSITY_RULE).toContain("40%");
  });

  test("6–10 visual moments, each with exact values, reduced motion and evidence", () => {
    expect(VISUAL_MOMENTS.length).toBeGreaterThanOrEqual(6);
    expect(VISUAL_MOMENTS.length).toBeLessThanOrEqual(10);
    for (const m of VISUAL_MOMENTS) {
      expect(m.recipe).toMatch(/\d+px|\d+×\d+/);
      expect(m.motion.toLowerCase()).toContain("reduced motion");
      expect(m.evidence.length).toBeGreaterThan(20);
      expect(m.recipe.toLowerCase()).not.toMatch(/purple|violet|indigo/);
    }
  });
});

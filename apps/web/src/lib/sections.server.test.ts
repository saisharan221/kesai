import { describe, expect, test } from "bun:test";
import { getSection, SECTION_KINDS, SECTIONS } from "@cc/core/sections";
import { FRONT_SECTIONS } from "../content/sections.ts";
import { nextOfKind, sectionKinds, sectionPaths, sectionsOfKind } from "./sections.server.ts";
import { KIND_NAMES } from "./sections.ts";

describe("/sections", () => {
  test("four sections stand for every kind, each from another site", () => {
    for (const kind of SECTION_KINDS) {
      const picked = FRONT_SECTIONS[kind].map((slug) => getSection(slug));
      expect(picked.map((s) => s?.kind)).toEqual([kind, kind, kind, kind]);
      expect(new Set(picked.map((s) => s?.site.repo)).size).toBe(4);
    }
  });

  test("the page of a kind has all of it, the picked ones first", () => {
    for (const { kind, count } of sectionKinds()) {
      const slugs = sectionsOfKind(kind).map((s) => s.slug);
      expect(slugs.slice(0, 4)).toEqual([...FRONT_SECTIONS[kind]]);
      expect(new Set(slugs).size).toBe(count);
      expect(slugs).toHaveLength(count);
    }
  });

  test("going on from one section to the next leads past all of its kind", () => {
    for (const { kind, count } of sectionKinds()) {
      const seen = new Set<string>();
      let at = sectionsOfKind(kind)[0];
      while (at && !seen.has(at.slug)) {
        seen.add(at.slug);
        const more = nextOfKind(at, 3);
        expect(more).toHaveLength(3);
        expect(more.map((s) => s.slug)).not.toContain(at.slug);
        at = more[0];
      }
      expect(seen.size).toBe(count);
    }
  });

  test("the sitemap has a page per kind and one per section", () => {
    const paths = sectionPaths();
    expect(paths).toHaveLength(sectionKinds().length + SECTIONS.length);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain("/sections?kind=hero");
    expect(paths).toContain(`/sections/${SECTIONS[0]?.slug}`);
  });

  test("no two kinds share a page title", () => {
    const titles = Object.values(KIND_NAMES).map((k) => k.title);
    expect(new Set(titles).size).toBe(SECTION_KINDS.length);
  });
});

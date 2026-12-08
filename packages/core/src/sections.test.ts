import { describe, expect, test } from "bun:test";
import {
  findSections,
  getSection,
  getSectionSource,
  resolveSectionKind,
  SECTION_KINDS,
  SECTIONS,
} from "./sections.ts";

describe("sections catalogue", () => {
  test("every record is complete and uses a known kind", () => {
    const slugs = new Set<string>();
    for (const s of SECTIONS) {
      expect(slugs.has(s.slug)).toBe(false);
      slugs.add(s.slug);
      expect(SECTION_KINDS).toContain(s.kind);
      expect(s.image).toBe(`/sections/${s.slug}.webp`);
      expect(s.files.length).toBeGreaterThan(0);
      for (const f of s.files)
        expect(f.url).toStartWith(`https://github.com/${s.site.repo}/blob/${s.site.sha}/`);
      if (s.extracted) expect(getSectionSource(s.extracted)).toBeDefined();
    }
  });

  test("resolves plain words to kinds", () => {
    expect(resolveSectionKind("Hero")).toBe("hero");
    expect(resolveSectionKind("bento grid")).toBe("bento");
    expect(resolveSectionKind("carousel")).toBe("showcase");
    expect(resolveSectionKind("testimonial")).toBe("testimonials");
    expect(resolveSectionKind("call to action")).toBe("cta");
    expect(resolveSectionKind("nonsense")).toBeNull();
  });

  test("find spreads results across sites and filters by kind", () => {
    const heroes = findSections({ kind: "hero", limit: 6 });
    expect(heroes).toHaveLength(6);
    expect(new Set(heroes.map((h) => h.site.repo)).size).toBe(6);
    expect(heroes.every((h) => h.kind === "hero")).toBe(true);
  });

  test("free text ranks title matches first", () => {
    const [top] = findSections({ query: "terminal ascii" });
    expect(top?.slug).toBe("ghostty-terminal-hero");
  });

  test("extractability filter keeps easier ones", () => {
    expect(
      findSections({ extractability: "clean", limit: 20 }).every(
        (s) => s.extractability === "clean",
      ),
    ).toBe(true);
    expect(getSection("supabase-story-columns")?.extracted).toBe("story-column-accordion");
  });
});

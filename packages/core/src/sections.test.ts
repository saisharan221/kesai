import { describe, expect, test } from "bun:test";
import {
  findSections,
  getSection,
  getSectionSource,
  isOverusedSection,
  OVERUSED_FONTS,
  OVERUSED_SECTION_SLUGS,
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

  test("a kind with a brief query ranks but never empties, and different briefs differ", () => {
    const all = findSections({ kind: "hero", limit: 30 }).length;
    const physio = findSections({ kind: "hero", query: "physiotherapist bookings", limit: 30 });
    const email = findSections({ kind: "hero", query: "self-hosted email api", limit: 30 });
    expect(physio).toHaveLength(all);
    expect(physio.slice(0, 4).map((s) => s.slug)).not.toEqual(email.slice(0, 4).map((s) => s.slug));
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

  test("overused lists name real sections and common fonts", () => {
    for (const slug of OVERUSED_SECTION_SLUGS) expect(getSection(slug)).toBeDefined();
    expect(OVERUSED_FONTS).toContain("Inter");
    expect(isOverusedSection("payload-split-hero")).toBe(true);
    expect(isOverusedSection("supabase-story-columns")).toBe(false);
  });

  test("with a query, overused sections sink unless the brief clearly asks for them", () => {
    const slugs = (kind: "hero" | "showcase", query?: string) =>
      findSections({ kind, query, limit: 30 }).map((s) => s.slug);
    const heroes = slugs("hero", "coffee subscription");
    // Last, or past the 30-result cap once there are more than 30 heroes.
    expect(heroes.slice(0, -1)).not.toContain("payload-split-hero");
    const showcases = slugs("showcase", "coffee subscription");
    // Sinks to the bottom of the first-per-site pass (only repeat-site showcases may trail it).
    const distinctShowcaseSites = new Set(
      SECTIONS.filter((s) => s.kind === "showcase").map((s) => s.site.repo),
    ).size;
    expect(showcases.indexOf("republic-ui-timeline-scrubber")).toBe(distinctShowcaseSites - 1);
    // A brief that names the mechanism still gets it first.
    expect(slugs("showcase", "timeline scrubber ruler odometer")[0]).toBe(
      "republic-ui-timeline-scrubber",
    );
    // Browsing a kind without a query keeps the curated order.
    expect(slugs("hero")).toContain("payload-split-hero");
  });
});

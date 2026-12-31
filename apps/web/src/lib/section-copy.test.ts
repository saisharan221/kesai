import { describe, expect, test } from "bun:test";
import { SECTIONS } from "@cc/core/sections";
import { sectionDescription, sectionTitle } from "./section-copy.ts";
import { DESCRIPTION_MAX, TITLE_MAX } from "./seo.ts";

describe("a landing-page section in search", () => {
  test("starts with the site and what it is", () => {
    const opencode = {
      name: "Edge-bleed product carousel",
      kind: "showcase" as const,
      whyItWorks: "The fourth card peeks past the viewport. `overflow` stays visible.",
      site: { name: "OpenCode" },
    };
    expect(sectionTitle(opencode)).toBe("OpenCode showcase: Edge-bleed product carousel");
    expect(sectionDescription(opencode)).toBe(
      "The fourth card peeks past the viewport. overflow stays visible.",
    );
  });

  test("every one fits, and no two are the same", () => {
    const titles = SECTIONS.map(sectionTitle);
    const descriptions = SECTIONS.map(sectionDescription);
    expect(Math.max(...titles.map((t) => t.length))).toBeLessThanOrEqual(TITLE_MAX);
    expect(Math.max(...descriptions.map((d) => d.length))).toBeLessThanOrEqual(DESCRIPTION_MAX);
    expect(new Set(titles).size).toBe(SECTIONS.length);
    expect(new Set(descriptions).size).toBe(SECTIONS.length);
  });
});

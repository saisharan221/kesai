import { describe, expect, it } from "bun:test";
import {
  builtOn,
  comparisonFacts,
  comparisonMetadata,
  componentTypeMetadata,
} from "./compare-metadata.ts";

const accordion = {
  type: "accordion",
  label: "Accordion",
  libraryCount: 2,
  entries: [{ library: "shadcn/ui" }, { library: "Mantine" }],
};

describe("comparisonMetadata", () => {
  it("names shadcn/ui only when it is among the loaded accordion alternatives", () => {
    const result = comparisonMetadata(accordion);
    expect(result.title).toBe("shadcn/ui accordion alternatives compared live");
    expect(result.description).toContain("Compare shadcn/ui accordion with alternatives");
  });

  it("does not confuse shadcn registries with shadcn/ui itself", () => {
    const result = comparisonMetadata({
      ...accordion,
      entries: [{ library: "shadcnblocks" }, { library: "Mantine" }],
    });
    expect(result.title).toBe("Accordion: 2 libraries compared live");
    expect(result.description).not.toContain("shadcn/ui");
  });

  it("does not promise alternatives for a single-library comparison", () => {
    const result = comparisonMetadata({
      ...accordion,
      libraryCount: 1,
      entries: [{ library: "shadcn/ui" }],
    });
    expect(result.title).toBe("Accordion: 1 library compared live");
    expect(result.description).not.toContain("alternatives");
  });

  it("keeps empty catalog fallback metadata unchanged", () => {
    expect(comparisonMetadata({ ...accordion, libraryCount: 0, entries: [] })).toEqual({
      title: "Accordion components compared",
      description: "Compare accordion components across open-source UI libraries.",
    });
  });

  it("names the libraries a comparison leads with", () => {
    expect(comparisonMetadata({ ...accordion, type: "tabs", label: "Tabs" })).toEqual({
      title: "Tabs: 2 libraries compared live",
      description:
        "Tabs components from shadcn/ui and Mantine, live and side by side. Licence, install command and measured size for each.",
    });
    const many = ["shadcn/ui", "Mantine", "Mantine", "Ant Design", "coss ui", "HeroUI"];
    expect(
      comparisonMetadata({
        type: "tabs",
        label: "Tabs",
        libraryCount: 5,
        entries: many.map((library) => ({ library })),
      }).description,
    ).toStartWith("Tabs components from shadcn/ui, Mantine, Ant Design and 2 more,");
  });
});

describe("componentTypeMetadata", () => {
  it("counts every library, also those past the loaded entries", () => {
    expect(
      componentTypeMetadata({
        type: "slider",
        label: "Slider",
        previewCount: 50,
        libraryCount: 39,
        entries: ["shadcn/ui", "Mantine", "Mantine", "Ant Design", "coss ui"].map((library) => ({
          library,
        })),
      }),
    ).toEqual({
      title: "Slider components from 39 libraries",
      description:
        "50 slider components from shadcn/ui, Mantine, Ant Design and 36 more, running live. Open one for its install command, source and licence.",
    });
  });

  it("reads right for a type with one component", () => {
    expect(
      componentTypeMetadata({
        type: "footer",
        label: "Footer",
        previewCount: 1,
        libraryCount: 1,
        entries: [{ library: "Fancy" }],
      }),
    ).toEqual({
      title: "Footer components",
      description:
        "1 footer component from Fancy, running live. Open one for its install command, source and licence.",
    });
  });
});

describe("builtOn", () => {
  it("counts who builds on what in one sentence", () => {
    expect(
      builtOn([
        { name: "Radix UI", count: 11 },
        { name: "Base UI", count: 7 },
        { name: "Ark UI", count: 1 },
      ]),
    ).toBe("11 build on Radix UI, 7 on Base UI and 1 on Ark UI.");
    expect(builtOn([{ name: "Base UI", count: 1 }])).toBe("1 builds on Base UI.");
    expect(builtOn([])).toBe("");
  });
});

describe("comparisonFacts", () => {
  const entry = (
    library: string,
    primitives: string[],
    sizeKB: number | null,
    licence = "MIT",
  ) => ({
    library,
    facts: { primitives, engines: [], packages: [], versions: {}, filesAdded: 1 },
    sizeKB,
    licence,
  });

  it("says what the entries share and where they differ", () => {
    expect(
      comparisonFacts("Slider", [
        entry("shadcn/ui", ["Radix"], 61),
        entry("coss ui", ["Base UI"], 74),
        entry("Kibo UI", ["Radix"], null),
        entry("Bencho", [], 48.2, "Proprietary"),
      ]),
    ).toEqual([
      "4 slider previews from shadcn/ui, coss ui, Kibo UI and Bencho, each rendered from its own source in its default styling.",
      "Radix is the most common base, in 2 of them; 1 uses no headless library.",
      "Gzipped, the previews run from 48.2 KB (Bencho) to 74 KB (coss ui).",
      "3 of 4 have an open-source licence.",
    ]);
  });

  it("reads right for one entry, and keeps the capitals of an abbreviation", () => {
    expect(comparisonFacts("OTP input", [entry("A", [], null)])[0]).toBe(
      "1 OTP input preview from A, rendered from its own source in its default styling.",
    );
  });

  it("leaves out what nobody measured", () => {
    expect(comparisonFacts("Slider", [entry("A", [], null), entry("B", [], null)])).toEqual([
      "2 slider previews from A and B, each rendered from its own source in its default styling.",
      "None of them uses a headless library.",
      "All of them have an open-source licence.",
    ]);
    expect(comparisonFacts("Slider", [])).toEqual([]);
  });
});

import { describe, expect, it } from "bun:test";
import { comparisonMetadata } from "./compare-metadata.ts";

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
    expect(result.title).toBe("Accordion: 1 libraries compared live");
    expect(result.description).not.toContain("alternatives");
  });

  it("keeps empty catalog fallback metadata unchanged", () => {
    expect(comparisonMetadata({ ...accordion, libraryCount: 0, entries: [] })).toEqual({
      title: "Accordion components compared",
      description: "Compare accordion components across open-source UI libraries.",
    });
  });

  it("keeps other component comparison metadata unchanged", () => {
    expect(comparisonMetadata({ ...accordion, type: "tabs", label: "Tabs" })).toEqual({
      title: "Tabs: 2 libraries compared live",
      description:
        "2 tabs components from different libraries, live and side by side, with licence, install command and measured facts for each.",
    });
  });
});

import { describe, expect, test } from "bun:test";
import {
  type ComponentFacts,
  componentAbout,
  componentDescription,
  componentName,
  componentTitle,
} from "./component-copy.ts";

const accordion: ComponentFacts = {
  title: "Accordion",
  library: "Mantine",
  licence: "MIT",
  type: "Accordion",
  installable: true,
  hasSource: true,
  others: 19,
};

describe("a component's page", () => {
  test("leads with the words people search for", () => {
    expect(componentTitle(accordion)).toBe("Mantine Accordion: live preview and code");
    expect(componentTitle({ ...accordion, hasSource: false })).toBe(
      "Mantine Accordion: live preview",
    );
  });

  test("doesn't name the library twice", () => {
    expect(componentName({ title: "Kibo UI button", library: "Kibo UI" })).toBe("Kibo UI button");
  });

  test("describes what you can do there", () => {
    expect(componentDescription(accordion)).toBe(
      "Accordion from Mantine, live in light and dark, on desktop and phone. Get the install command and the source, or compare it with 19 others. Licence: MIT.",
    );
    expect(componentDescription({ ...accordion, others: 1, installable: false })).toContain(
      "Get the source, or compare it with 1 other.",
    );
    expect(
      componentDescription({ ...accordion, others: 0, installable: false, hasSource: false }),
    ).toBe("Accordion from Mantine, live in light and dark, on desktop and phone. Licence: MIT.");
  });

  test("says what it is once", () => {
    expect(componentAbout(accordion)).toBe("Accordion is part of Mantine.");
    expect(componentAbout(accordion, "Opens one item at a time")).toBe("Opens one item at a time.");
    expect(componentAbout({ ...accordion, title: "FAQ list" })).toBe(
      "FAQ list is an accordion from Mantine.",
    );
    expect(componentAbout({ ...accordion, title: "Globe", type: null })).toBe(
      "Globe is a component from Mantine.",
    );
  });
});

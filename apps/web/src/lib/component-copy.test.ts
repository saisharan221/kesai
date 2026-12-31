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
  shown: true,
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

  test("keeps the name whole when the title would be cut", () => {
    const long = {
      ...accordion,
      title: "Radio Group 10 - Billing Period",
      library: "shadcn-space",
    };
    expect(componentTitle({ ...long, title: "Radio Group Card" })).toBe(
      "shadcn-space Radio Group Card: live preview and code",
    );
    expect(componentTitle(long)).toBe("shadcn-space Radio Group 10 - Billing Period: live preview");
    expect(componentTitle({ ...long, title: `${long.title} Toggle` })).toBe(
      "shadcn-space Radio Group 10 - Billing Period Toggle",
    );
    expect(componentTitle({ ...long, title: `${long.title} Segmented Control` })).toBe(
      "shadcn-space Radio Group 10 - Billing Period Segmented…",
    );
  });

  test("promises the code alone when the preview doesn't show it", () => {
    const badge = { ...accordion, title: "Badge", type: "Badge", shown: false, others: 0 };
    expect(componentTitle(badge)).toBe("Mantine Badge: code and install command");
    expect(componentTitle({ ...badge, installable: false })).toBe("Mantine Badge: code");
    expect(componentDescription(badge)).toBe(
      "Badge from Mantine. Get the install command and the source. Licence: MIT.",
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
    expect(componentDescription({ ...accordion, licence: null })).toEndWith(
      "with 19 others. No licence stated.",
    );
  });

  test("says less when the name is long", () => {
    const long = componentDescription({
      ...accordion,
      title: "Interactive form star rating",
      library: "shadcnblocks",
    });
    expect(long).toBe(
      "Interactive form star rating from shadcnblocks, live. Get the install command and the source, or compare it with 19 others. Licence: MIT.",
    );
    expect(long.length).toBeLessThanOrEqual(160);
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

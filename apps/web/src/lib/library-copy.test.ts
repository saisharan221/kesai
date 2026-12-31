import { describe, expect, test } from "bun:test";
import { libraryDescription, libraryTitle } from "./library-copy.ts";

const magic = {
  name: "Magic UI",
  description: "UI Library for Design Engineers",
  licence: "MIT",
  previews: 20,
  items: 150,
};

describe("a library's page", () => {
  test("leads with the words people search for", () => {
    expect(libraryTitle(magic)).toBe("Magic UI components: 20 live previews");
    expect(libraryTitle({ ...magic, previews: 1 })).toBe("Magic UI components: 1 live preview");
    expect(libraryTitle({ name: "Fancy Components", previews: 7, items: 0 })).toBe(
      "Fancy Components: 7 live previews",
    );
  });

  test("offers what there is when nothing runs yet", () => {
    const listed = { ...magic, previews: 0, items: 1613 };
    expect(libraryTitle(listed)).toBe("Magic UI components and install commands");
    expect(libraryDescription(listed)).toBe(
      "Magic UI: UI Library for Design Engineers. 1,613 items to install. Licence: MIT.",
    );
    expect(libraryTitle({ ...listed, items: 0 })).toBe("Magic UI components");
  });

  test("ends every sentence once", () => {
    const text = "Magic UI: UI Library for Design Engineers. 20 live previews. Licence: MIT.";
    expect(libraryDescription(magic)).toBe(text);
    expect(libraryDescription({ ...magic, description: `${magic.description}.` })).toBe(text);
  });

  test("names the library once", () => {
    expect(
      libraryDescription({
        ...magic,
        name: "Evil Charts",
        description: "EvilCharts is a chart library for speed",
      }),
    ).toBe("EvilCharts is a chart library for speed. 20 live previews. Licence: MIT.");
  });

  test("says what is missing instead of leaving a gap", () => {
    const nothing = { description: null, licence: null, previews: 0, items: 0 };
    expect(libraryDescription({ ...magic, ...nothing })).toBe(
      "Magic UI: UI component library. No licence stated.",
    );
  });

  test("leaves out a sentence that doesn't fit, and never cuts a word", () => {
    const long = libraryDescription({
      ...magic,
      name: "Affect UI",
      description:
        "Agent-ready React components for AI products: tool calls, thinking states, approvals, chat and inputs. One file each, no provider, themed with your own variables.",
    });
    expect(long).toBe(
      "Affect UI: Agent-ready React components for AI products: tool calls, thinking states, approvals, chat and inputs. 20 live previews. Licence: MIT.",
    );
    const one = libraryDescription({
      ...magic,
      name: "agents-ui",
      description:
        "This is a shadcn/ui component registry that distributes copy-paste React components for building LiveKit AI Agent interfaces without a design system of your own",
    });
    expect(one).toBe(
      "agents-ui: This is a shadcn/ui component registry that distributes copy-paste React components for building LiveKit AI Agent… 20 live previews. Licence: MIT.",
    );
    for (const text of [long, one]) expect(text.length).toBeLessThanOrEqual(160);
  });
});

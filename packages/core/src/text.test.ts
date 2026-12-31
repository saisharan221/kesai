import { describe, expect, it } from "bun:test";
import {
  capText,
  compactNumber,
  displayTitle,
  distinctTitles,
  domainOf,
  humanizeSlug,
  midSentence,
  stripEmoji,
  type TitledItem,
  typeLabel,
  uniqueTitle,
  uniqueTitles,
  wholeSentences,
  withArticle,
} from "./text.ts";
import { compareSearchSchema } from "./types.ts";

describe("@cc/core", () => {
  it("formats component type labels cleanly", () => {
    expect(typeLabel("date-picker")).toBe("Date picker");
    expect(typeLabel("otp-input")).toBe("OTP input");
    expect(typeLabel("accordion")).toBe("Accordion");
    expect(typeLabel("constructor")).toBe("Constructor");
    expect(typeLabel("toString")).toBe("ToString");
    expect(typeLabel("__proto__")).toBe("__proto__");
  });

  it("lowers a label inside a sentence, but not an abbreviation", () => {
    expect(midSentence("Kanban board")).toBe("kanban board");
    expect(midSentence("API keys")).toBe("API keys");
    expect(midSentence("OTP input")).toBe("OTP input");
  });

  it("humanizes demo slugs and formats compact counts", () => {
    expect(humanizeSlug("date-picker-demo-2")).toBe("Date picker");
    expect(compactNumber(950)).toBe("950");
    expect(compactNumber(1250)).toBe("1.3K");
    expect(compactNumber(14_200)).toBe("14K");
  });

  it("strips decorative emoji from descriptions", () => {
    expect(stripEmoji("✨ Beautiful   UI components 🚀")).toBe("Beautiful UI components");
  });

  it("validates compare search params with safe defaults", () => {
    expect(compareSearchSchema.parse({})).toEqual({
      view: "desktop",
      mode: undefined,
      filter: "all",
      only: false,
    });
    expect(compareSearchSchema.parse({ view: "phone", mode: "dark", only: true })).toEqual({
      view: "phone",
      mode: "dark",
      filter: "all",
      only: true,
    });
  });
});

describe("display titles", () => {
  it("turns registry titles and slugs into readable names", () => {
    expect(displayTitle("DatePicker 1", "date-picker-1")).toBe("Date picker");
    expect(displayTitle("P date picker 1", "p-date-picker-1")).toBe("Date picker");
    expect(displayTitle(null, "hyper-text-demo")).toBe("Hyper text");
    expect(displayTitle("date-picker-demo", "date-picker-demo")).toBe("Date picker");
    expect(displayTitle("TanStack Table", "x")).toBe("TanStack Table");
    // "Sidebar" is a word in its own right, not two glued ones.
    expect(displayTitle("Sidebar", "sidebar")).toBe("Sidebar");
    expect(displayTitle(null, "app-sidebar")).toBe("App sidebar");
    expect(displayTitle("Combobox demo", "combobox-demo")).toBe("Combobox");
    expect(displayTitle("constructor", "x")).toBe("Constructor");
  });
});

describe("capText / domainOf", () => {
  it("caps text on a word boundary", () => {
    expect(capText("short", 60)).toBe("short");
    const out = capText("one two three four five six seven eight nine ten eleven twelve", 30);
    expect(out.length).toBeLessThanOrEqual(30);
    expect(out.endsWith("…")).toBe(true);
    expect(out).not.toMatch(/\s…$/);
  });

  it("extracts domains", () => {
    expect(domainOf("https://www.magicui.design/docs")).toBe("magicui.design");
    expect(domainOf("not a url")).toBe("not a url");
  });
});

describe("withArticle", () => {
  it("goes by the first letter", () => {
    expect(withArticle("slider")).toBe("a slider");
    expect(withArticle("accordion")).toBe("an accordion");
    expect(withArticle("Input")).toBe("an Input");
  });
});

describe("distinctTitles", () => {
  const titles = (items: { item: string; title: string | null }[]) => [
    ...distinctTitles(items.map((x) => ({ ...x, id: x.item }))).values(),
  ];

  it("numbers the ones a library has several of, by the library's own number", () => {
    expect(
      titles([
        { item: "cobe-globe-demo", title: "cobe-globe-demo" },
        { item: "cobe-globe-demo-4", title: "cobe-globe-demo-4" },
        { item: "content-07", title: "Content 07" },
        { item: "content-12", title: "Content 12" },
      ]),
    ).toEqual(["Cobe globe", "Cobe globe 4", "Content 7", "Content 12"]);
  });

  it("leaves a title alone when nothing else has it", () => {
    expect(titles([{ item: "button-1", title: "Button 1" }])).toEqual(["Button"]);
  });

  it("falls back to the item's own name", () => {
    expect(
      titles([
        { item: "card", title: "Card" },
        { item: "card-with-header", title: "Card" },
      ]),
    ).toEqual(["Card", "Card with header"]);
  });
});

describe("uniqueTitles", () => {
  const item = (
    id: string,
    title: string,
    library: string,
    componentType = "button",
  ): TitledItem => ({
    id,
    item: id.split("/")[1] ?? id,
    title,
    componentType,
    credit: { library },
  });

  it("adds only as much as needed to make titles unique", () => {
    const items = [
      item("a/button", "Button", "A"),
      item("b/button", "Button", "B"),
      item("b/date-picker", "Picker", "B", "date-picker"),
      item("b/picker", "Picker", "B", "select"),
      item("b/fancy_glow", "Glow", "B"),
      item("b/other_glow", "Glow", "B"),
    ];
    const titles = uniqueTitles(items);
    expect(titles.get("a/button")).toBe("Button by A");
    expect(titles.get("b/date-picker")).toBe("Picker (Date picker) by B");
    expect(titles.get("b/picker")).toBe("Picker (Select) by B");
    expect(titles.get("b/fancy_glow")).toBe("Glow glow by B");
    expect(titles.get("b/other_glow")).toBe("Glow glow by B 2");
    expect(new Set(titles.values()).size).toBe(items.length);
    expect(uniqueTitle(items[0] as TitledItem, items)).toBe("Button by A");
  });

  it("caps long titles at 60 characters", () => {
    const long = "An extraordinarily long component title that keeps going and going";
    const title = uniqueTitles([item("a/x", long, "Lib")]).get("a/x") ?? "";
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title.endsWith("…")).toBe(true);
  });
});

describe("wholeSentences", () => {
  it("keeps what fits, and ends every sentence", () => {
    expect(wholeSentences("One. Two", 20)).toBe("One. Two.");
    expect(wholeSentences("It opens one item. It closes the others by itself.", 30)).toBe(
      "It opens one item.",
    );
  });

  it("cuts at a word when the first sentence is too long to keep, or too short to do", () => {
    expect(wholeSentences("A headless library has no look of its own", 30)).toBe(
      "A headless library has no…",
    );
    expect(wholeSentences("No. A headless library has no look of its own.", 30)).toBe(
      "No. A headless library has…",
    );
  });
});

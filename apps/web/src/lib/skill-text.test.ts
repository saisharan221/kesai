import { describe, expect, test } from "bun:test";
import SKILL_FILES from "../content/skill-files.json" with { type: "json" };
import { parseSkillText, spans } from "./skill-text.ts";

const text = (path: string) => SKILL_FILES.find((f) => f.path === path)?.text ?? "";

describe("the skill's Markdown", () => {
  test("front matter becomes fields, nested ones included", () => {
    const [meta, title] = parseSkillText(text("SKILL.md"));
    expect(meta?.type).toBe("meta");
    const names = meta?.type === "meta" ? meta.fields.map(([name]) => name) : [];
    expect(names).toEqual(["name", "description", "license", "homepage", "mcp", "source"]);
    expect(title).toEqual({ type: "heading", level: 1, text: "Kesai: build with real product UI" });
  });

  test("a numbered list stays one list, apart from bullets", () => {
    const blocks = parseSkillText(
      "Follow these:\n\n1. **Brief.** One\n2. Two\n\n- a\n- b\n\nEnd\nhere",
    );
    expect(blocks).toEqual([
      { type: "text", text: "Follow these:" },
      { type: "list", ordered: true, items: ["**Brief.** One", "Two"] },
      { type: "list", ordered: false, items: ["a", "b"] },
      { type: "text", text: "End here" },
    ]);
  });

  test("nothing in the three files falls through as raw Markdown", () => {
    for (const file of SKILL_FILES) {
      for (const block of parseSkillText(file.text)) {
        const lines =
          block.type === "list" ? block.items : block.type === "meta" ? [] : [block.text];
        for (const line of lines) {
          for (const span of spans(line)) {
            if (span.type !== "code") expect(span.text).not.toMatch(/\*\*|^#{1,6} |\]\(/);
          }
        }
      }
    }
  });

  test("links to the skill's own files go to GitHub, and no other scheme gets through", () => {
    expect(spans("see [tells](references/tells.md)")).toEqual([
      { type: "text", text: "see " },
      {
        type: "link",
        text: "tells",
        href: "https://github.com/saisharan221/kesai/blob/main/skills/kesai/references/tells.md",
      },
    ]);
    expect(spans("[x](javascript:alert)")).toEqual([{ type: "text", text: "x" }]);
    expect(spans("[x](//evil.example)")).toEqual([{ type: "text", text: "x" }]);
  });
});

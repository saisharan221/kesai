import { describe, expect, it } from "bun:test";
import { CHANGELOG } from "../content/changelog.ts";
import { DOC_PAGES, outline, slugify, splitFences } from "../content/docs.ts";
import { markdownToText, renderMarkdown } from "./markdown.ts";

describe("renderMarkdown", () => {
  it("ids each ## from its source text, matching the on-page outline", () => {
    const source = "## Fix `-32602` & <script>retry</script>\n\n### Not this one\n\nBody.";
    const html = renderMarkdown(source, { headingId: slugify });
    const [entry] = outline(source);
    expect(html).toContain(`<h2 id="${entry?.id}">`);
    expect(html).not.toContain("<script>");
    expect(html).toContain("<h3>Not this one</h3>");
    expect(renderMarkdown(source)).toContain("<h2>Fix");
  });

  it("escapes HTML and drops unsafe links", () => {
    const html = renderMarkdown(
      'Hi <script>alert(1)</script> [x](javascript:alert(1)) [ok](https://kesai.dev) [rel](/docs) "q"',
      { siteUrl: "https://kesai.dev" },
    );
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("javascript:");
    expect(html).toContain('<a href="https://kesai.dev">ok</a>');
    expect(html).toContain('<a href="https://kesai.dev/docs">rel</a>');
    expect(html).toContain("&quot;q&quot;");
  });

  it("renders headings, lists, code and bold, and inlines email styles", () => {
    const html = renderMarkdown("## Title\n\n- one `code`\n- **two**\n\nText", {
      styles: { p: "margin:0" },
    });
    expect(html).toBe(
      '<h2>Title</h2>\n<ul><li>one <code>code</code></li><li><strong>two</strong></li></ul>\n<p style="margin:0">Text</p>',
    );
  });

  it("keeps a plain-text alternative readable", () => {
    expect(markdownToText("## Hi\n\nSee [docs](/docs) and **this**", "https://kesai.dev")).toBe(
      "Hi\n\nSee docs (https://kesai.dev/docs) and this",
    );
  });
});

describe("docs and changelog content", () => {
  it("splits fenced code from prose and builds an outline", () => {
    const parts = splitFences("Intro\n\n```bash\nclaude mcp add\n```\n\n## Next\n\nMore");
    expect(parts.map((p) => p.kind)).toEqual(["md", "code", "md"]);
    expect(outline("## Check it works\n\n## `401` errors")).toEqual([
      { id: "check-it-works", title: "Check it works" },
      { id: "401-errors", title: "401 errors" },
    ]);
    expect(
      outline("## One\n\n```markdown\n## In the code\n```\n\n## Two").map((e) => e.id),
    ).toEqual(["one", "two"]);
  });

  it("has unique slugs and ids, newest changelog entry first", () => {
    const slugs = DOC_PAGES.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const ids = CHANGELOG.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const dates = CHANGELOG.map((e) => e.date);
    expect([...dates].sort().reverse()).toEqual(dates);
    for (const e of CHANGELOG) expect(e.id.startsWith(e.date)).toBe(true);
  });

  it("offers product parts in the quickstart only once some can be installed", () => {
    const quickstart = DOC_PAGES.find((p) => p.slug === "quickstart");
    const body = (parts: number) =>
      quickstart?.body({
        mcpUrl: "https://mcp.kesai.dev/mcp",
        siteUrl: "https://kesai.dev",
        parts,
      }) ?? "";
    expect(body(0)).toContain("find_references");
    expect(body(0)).not.toContain("get_build_kit");
    expect(body(12)).toContain("get_build_kit");
  });

  it("documents every client the brief names", () => {
    for (const slug of ["claude-code", "cursor", "antigravity", "kiro", "opencode"]) {
      const page = DOC_PAGES.find((p) => p.slug === slug);
      expect(
        page?.body({ mcpUrl: "https://mcp.kesai.dev/mcp", siteUrl: "https://kesai.dev", parts: 0 }),
      ).toContain("https://mcp.kesai.dev/mcp");
    }
  });
});

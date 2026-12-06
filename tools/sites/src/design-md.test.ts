import { describe, expect, test } from "bun:test";
import {
  categorize,
  isRawScale,
  parseCustomProperties,
  parseScssVariables,
  renderDesignMd,
  resolveTokens,
} from "./design-md.ts";

const SCSS = `@import "open-color/open-color.scss";
// a comment with --not-a-token: 1;
.excalidraw {
  --bg: #{$oc-white};
  --danger: #{$oc-red-1};
  --noise: url(data:image/png;base64,ab//cd==);
  --shadow: 0 1px 2px rgba(0, 0, 0, 0.1),
    0 4px 8px rgba(0, 0, 0, 0.2);
  --border-radius-md: 0.375rem;
  --text: var(--color-gray-90);
  --color-gray-90: #1e1e1e;
  &.theme--dark {
    --bg: #121212;
    --color-gray-90: #eeeeee;
  }
  --after-dark: 1px;
}`;

const PALETTE = `$oc-white: #ffffff;
$oc-red-list: (
  "0": #fff5f5,
  "1": #ffe3e3
);
$oc-red-1: map-get($oc-red-list, "1");`;

const file = { path: "css/theme.scss", text: SCSS, url: "https://x.test/blob/abc/css/theme.scss" };

describe("design-md", () => {
  test("parses custom properties with lines, multi-line values, data URLs and a dark block", () => {
    const tokens = parseCustomProperties(file, /&\.theme--dark\s*\{/);
    const by = (n: string, theme = "light") =>
      tokens.find((t) => t.name === n && t.theme === theme);
    expect(tokens.some((t) => t.name === "--not-a-token")).toBe(false);
    expect(by("--bg")?.line).toBe(4);
    expect(by("--noise")?.value).toBe("url(data:image/png;base64,ab//cd==)");
    expect(by("--shadow")?.value).toBe(
      "0 1px 2px rgba(0, 0, 0, 0.1), 0 4px 8px rgba(0, 0, 0, 0.2)",
    );
    expect(by("--bg", "dark")).toMatchObject({ value: "#121212", line: 13 });
    expect(by("--after-dark")?.theme).toBe("light");
  });

  test("a block comment after a value ends the declaration (react-zen's `0.375rem; /* 6px */`)", () => {
    const css = {
      path: "styles.css",
      url: "https://x.test/styles.css",
      text: [
        ":root {",
        "  --radius: 0.375rem; /* 6px - matches rounded-md */",
        "  --shadow: 0 4px 6px rgb(0 0 0 / 0.1); /* shadow-md */",
        "  --pad: 0.75rem; /* 12px",
        "     spans two lines */",
        "  --gap: 1rem;",
        "}",
      ].join("\n"),
    };
    const tokens = parseCustomProperties(css);
    expect(tokens.map((t) => [t.name, t.value, t.line])).toEqual([
      ["--radius", "0.375rem", 2],
      ["--shadow", "0 4px 6px rgb(0 0 0 / 0.1)", 3],
      ["--pad", "0.75rem", 4],
      ["--gap", "1rem", 6],
    ]);
  });

  test("resolves open-color map-gets and var() per theme", () => {
    const palette = parseScssVariables(PALETTE);
    expect(palette.get("oc-red-1")?.value).toBe("#ffe3e3");
    const tokens = resolveTokens(parseCustomProperties(file, /&\.theme--dark\s*\{/), palette);
    const by = (n: string, theme = "light") =>
      tokens.find((t) => t.name === n && t.theme === theme);
    expect(by("--danger")?.resolved).toBe("#ffe3e3");
    expect(by("--text")?.resolved).toBe("#1e1e1e");
  });

  test("classifies tokens and keeps raw scales out of the tables", () => {
    expect(categorize("--t-font-size-md", "1rem")).toBe("type");
    expect(categorize("--t-border-radius-sm", "4px")).toBe("radius");
    expect(categorize("--t-box-shadow-light", "0 0 1px")).toBe("shadow");
    expect(categorize("--t-animation-duration-fast", "0.15")).toBe("motion");
    expect(categorize("--t-spacing-4", "16px")).toBe("spacing");
    expect(categorize("--t-background-primary", "#fff")).toBe("colour");
    expect(categorize("--t-background-noisy", "url(data:x)")).toBeNull();
    expect(isRawScale("--t-color-red-5")).toBe(true);
    expect(isRawScale("--color-gray-90")).toBe(true);
    expect(isRawScale("--t-font-color-primary")).toBe(false);
  });

  test("renders every value with a link to its line, dark only when it differs", () => {
    const tokens = resolveTokens(parseCustomProperties(file, /&\.theme--dark\s*\{/));
    const md = renderDesignMd(
      {
        product: {
          slug: "pad",
          name: "Pad",
          repo: "https://x.test",
          commit: "abc1234def",
          licence: "MIT",
          origin: "Fixture.",
          darkBlock: /&\.theme--dark\s*\{/,
        },
        tokens,
        components: [
          {
            name: "Dialog",
            group: "components",
            path: "c/Dialog.tsx",
            line: 7,
            url: "https://x.test/c",
          },
        ],
      },
      new Map([[file.path, file.url]]),
    );
    expect(md).toContain(
      "| `--bg` | `#{$oc-white}` [L4](https://x.test/blob/abc/css/theme.scss#L4) | `#121212` [L13]",
    );
    expect(md).toContain("| `--border-radius-md` | `0.375rem` [L9]");
    expect(md).toContain("[Dialog](https://x.test/c#L7)");
    expect(md).toContain("## Not tokenised");
    expect(md).not.toContain("--noise");
  });
});

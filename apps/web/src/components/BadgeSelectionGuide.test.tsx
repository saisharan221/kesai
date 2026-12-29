import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { componentTypeMetadata } from "../lib/compare-metadata.ts";
import { BadgeSelectionGuide } from "./BadgeSelectionGuide.tsx";

const html = renderToStaticMarkup(<BadgeSelectionGuide />);
const route = readFileSync(new URL("../routes/components/$type.tsx", import.meta.url), "utf8");

// These exact examples were checked against the live catalog on December 25, 2026.
const examples = [
  "/c/siteplane/badge-demo",
  "/c/ns-ui/badge-unread-tarnish",
  "/c/uiable/badge-closable",
  "/c/astryx/example-badge-colors",
];

describe("badge selection guidance", () => {
  test("renders useful content and verified links without client effects", () => {
    for (const path of examples) expect(html).toContain(`href="${path}"`);
    expect(html).toContain('href="/compare/badge"');
    expect(html).toContain('href="https://mui.com/material-ui/react-badge/"');
    expect(html).toContain("Browse React badge components across libraries on Kesai");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<h1");
    expect(html).not.toContain("<h2");
  });

  test("distinguishes preview evidence from unverified implementation guarantees", () => {
    expect(html).toContain("not necessarily a numeric notification counter");
    expect(html).toContain("Do not assume every badge");
    expect(html).toContain("accessibility or application-compatibility certification");
    expect(html).not.toMatch(/605|64 live|63 libraries|best badge/i);
  });

  test("only adds guidance to badges after the existing gallery and about copy", () => {
    expect(route).toContain('{type === "badge" && <BadgeSelectionGuide />}');
    expect(route.indexOf("<BadgeSelectionGuide />")).toBeGreaterThan(
      route.indexOf("About {label.toLowerCase()} components"),
    );
    expect(route.indexOf("<BadgeSelectionGuide />")).toBeGreaterThan(route.indexOf("<ShowMore"));
  });

  test("names React in the badge page's title and counts the live previews", () => {
    const badge = { type: "badge", label: "Badge", previewCount: 22, libraryCount: 21 };
    const { title, description } = componentTypeMetadata({ ...badge, entries: [] });
    expect(title).toBe("React badge components: compare libraries");
    expect(description).toStartWith("Compare 22 live React badge previews across 21 libraries.");
  });
});

import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { AccordionWalkthrough } from "./AccordionWalkthrough.tsx";

describe("AccordionWalkthrough", () => {
  it("renders concise, accessible guidance as server-rendered HTML", () => {
    const html = renderToStaticMarkup(<AccordionWalkthrough />);

    expect(html).toContain('aria-labelledby="accordion-walkthrough"');
    expect(html).toContain("Choose an accordion that fits your product");
    expect(html).toContain("Hypothetical brief:");
    expect(html).toContain("the same realistic questions and answers");
    expect(html).toContain("long questions at phone width");
    expect(html).toContain("keyboard operation and visible focus");
    expect(html).toContain("reduced-motion behavior");
    expect(html).toContain("source, author, and licence credits");
    expect(html).toContain("image-hover accordions solve a different task");
  });
});

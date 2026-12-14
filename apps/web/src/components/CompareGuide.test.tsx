import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CompareGuide } from "./CompareGuide.tsx";

describe("CompareGuide", () => {
  it("renders practical comparison guidance and existing references in server HTML", () => {
    const html = renderToStaticMarkup(<CompareGuide />);

    expect(html).toContain("How to compare components before installing");
    expect(html).toContain("only when the demo provides it");
    expect(html).toContain("Phone and Dark");
    expect(html).toContain("not an accessibility certification");
    expect(html).toContain("incremental beyond code shared within that library");
    expect(html).toContain("Choose the exact item before agent integration");
    expect(html).toContain('href="/compare/button"');
    expect(html).toContain('href="/about/methodology"');
    expect(html).toContain(
      'href="/blog/ai-agent-workflow-component-search-attributed-implementation"',
    );
  });
});

import { describe, expect, it } from "bun:test";
import type { CompareEntry } from "@cc/core";
import { getSection, getSectionSource, SECTIONS } from "@cc/core/sections";
import type { ComponentDetail, LibraryDetail } from "./catalog.server.ts";
import {
  comparisonPage,
  componentPage,
  libraryPage,
  partPage,
  patternPage,
  productPage,
  sectionPage,
  sectionsPage,
  teardownsPage,
} from "./page-markdown.ts";
import type { PartView, SitePage, SitesGallery } from "./sites.server.ts";

const CTX = { siteUrl: "https://kesai.dev", mcpUrl: "https://mcp.kesai.dev/mcp" };

const entry = (lib: string, more: Partial<CompareEntry> = {}): CompareEntry => ({
  id: `${lib}/dialog`,
  lib,
  item: "dialog",
  title: "Dialog",
  library: lib.toUpperCase(),
  libraryUrl: `/libraries/${lib}`,
  componentUrl: `/c/${lib}/dialog`,
  homepage: "https://example.com",
  author: "Someone",
  licence: "MIT",
  adapter: "registry",
  adapterLabel: "shadcn registry",
  facts: { primitives: ["Radix UI"], engines: [], packages: ["vaul"], versions: {}, filesAdded: 1 },
  sizeKB: 9,
  install: `npx shadcn@latest add @${lib}/dialog`,
  path: `https://previews.kesai.dev/${lib}/p/dialog.html`,
  sourceFile: `https://previews.kesai.dev/${lib}/src/dialog.json`,
  thumbs: { light: "", dark: "", phone: "" },
  height: { desktop: 300, phone: 300 },
  featured: false,
  ...more,
});

/** No gap inside a list: an empty value leaves its line out. */
const hasBrokenList = (body: string) => /\n- [^\n]*\n\n- /.test(body);

describe("comparisonPage", () => {
  const page = (entries: CompareEntry[]) =>
    comparisonPage(
      { type: "dialog", label: "Dialog", libraryCount: entries.length, entries, siblings: [] },
      CTX,
    );

  it("has a row for each component, with everything needed to choose and install it", () => {
    const { title, body } = page([entry("one"), entry("two", { sizeKB: null, install: "" })]);
    expect(title).toBe("React dialog: 2 libraries compared");
    expect(body).toContain(
      "| [Dialog](https://kesai.dev/c/one/dialog) | [ONE](https://kesai.dev/libraries/one) | Radix UI | 9 KB | MIT | `npx shadcn@latest add @one/dialog` |",
    );
    expect(body).toContain(
      "| [Dialog](https://kesai.dev/c/two/dialog) | [TWO](https://kesai.dev/libraries/two) | Radix UI |  | MIT |  |",
    );
  });

  it("keeps a title with a pipe in its own cell", () => {
    const { body } = page([
      entry("one", { title: "Dialog | wide" }),
      entry("two", { title: "Dialog \\| wide" }),
    ]);
    expect(body).toContain("| [Dialog \\| wide](https://kesai.dev/c/one/dialog) |");
    expect(body).toContain("| [Dialog \\\\\\| wide](https://kesai.dev/c/two/dialog) |");
  });

  it("stops after 60 rows and says how many are left", () => {
    const { body } = page(Array.from({ length: 64 }, (_, i) => entry(`lib-${i}`)));
    expect(body.match(/^\| \[Dialog\]/gm)).toHaveLength(60);
    expect(body).toContain("4 more on https://kesai.dev/compare/dialog.");
  });
});

describe("componentPage", () => {
  const detail = (e: CompareEntry): ComponentDetail => ({
    entry: e,
    indexable: true,
    shown: true,
    description: null,
    componentType: "dialog",
    typeLabel: "Dialog",
    library: null,
    compareCount: 0,
    sameType: [],
    others: [],
  });

  it("lists what is known about it", () => {
    const { body } = componentPage(detail(entry("one")), CTX);
    expect(body).toContain("- Install: `npx shadcn@latest add @one/dialog`");
    expect(body).toContain(
      "- Source files, as JSON: https://previews.kesai.dev/one/src/dialog.json",
    );
    expect(hasBrokenList(body)).toBe(false);
  });

  it("leaves out what isn't", () => {
    const bare = entry("one", {
      install: "",
      sizeKB: null,
      sourceFile: "",
      path: "",
      author: null,
      homepage: null,
      facts: { primitives: [], engines: [], packages: [], versions: {}, filesAdded: 0 },
    });
    const { body } = componentPage(detail(bare), CTX);
    for (const label of ["Install", "Gzipped", "npm packages", "Source files", "Picture", "Credit"])
      expect(body, label).not.toContain(`- ${label}`);
    expect(hasBrokenList(body)).toBe(false);
  });
});

describe("libraryPage", () => {
  const library: LibraryDetail["library"] = {
    slug: "one",
    name: "One",
    description: null,
    adapter: "registry",
    adapterLabel: "shadcn registry",
    framework: null,
    featured: false,
    licence: "MIT",
    licenceClass: "osi",
    pricing: null,
    author: null,
    homepage: null,
    repo: "someone/one",
    stars: 1200,
    itemCount: 2,
    previewCount: 1,
    logo: null,
    archived: false,
  };
  const item = (name: string) => ({
    id: `one/${name}`,
    name,
    title: name,
    componentType: null,
    role: null,
    installCmd: null,
  });

  it("shows the components with a preview and names the others", () => {
    const { body } = libraryPage(
      {
        library,
        previews: [entry("one")],
        items: [item("dialog"), item("sheet")],
        compareTypes: [],
      },
      CTX,
    );
    expect(body).toContain("- Code: https://github.com/someone/one (1,200 stars)");
    expect(body).toContain("| [Dialog](https://kesai.dev/c/one/dialog) |");
    expect(body).toContain("## Also in this library\n\n`sheet`");
    expect(hasBrokenList(body)).toBe(false);
  });
});

describe("landing-page sections", () => {
  const page = (slug: string) => {
    const section = getSection(slug);
    if (!section) throw new Error(`No section ${slug}`);
    const source = section.extracted ? (getSectionSource(section.extracted) ?? null) : null;
    return sectionPage(section, { kindLabel: "Hero", source }, CTX);
  };

  it("lists some of each kind, and says where the others are", () => {
    const heroes = SECTIONS.filter((s) => s.kind === "hero");
    const { body } = sectionsPage(
      [
        { kind: "hero", label: "Hero", sections: heroes },
        { kind: "faq", label: "FAQ", sections: SECTIONS.filter((s) => s.kind === "faq") },
      ],
      CTX,
    );
    const [first] = heroes;
    expect(body).toContain(`](https://kesai.dev/sections/${first?.slug}), ${first?.site.name}`);
    expect(body).toContain(`${heroes.length - 12} more on https://kesai.dev/sections?kind=hero.`);
    expect(body).not.toContain("?kind=faq");
  });

  it("says how a section is built, where its code is and what to credit", () => {
    const { title, body } = page("ghostty-terminal-hero");
    expect(title).toEndWith(", from Ghostty");
    expect(body).toContain("- Reuse: Easy to reuse");
    expect(body).toContain("- Licence: MIT. Keep its notice when you reuse the code.");
    expect(body).toContain("/src/app/page.tsx#L1-L16), lines 1 to 16");
    expect(body).toContain("### terminal-ascii-hero.tsx\n\n```tsx\n");
  });

  it("reads well for every section there is", () => {
    for (const { slug } of SECTIONS) {
      const { body } = page(slug);
      const [notes = ""] = body.split("\n## Cleaned source\n");
      expect(hasBrokenList(notes), slug).toBe(false);
      expect(notes.includes("undefined"), slug).toBe(false);
      // A code block that isn't closed would swallow the rest.
      expect((body.match(/^```/gm) ?? []).length % 2, slug).toBe(0);
    }
  });
});

describe("teardowns", () => {
  const part = (kit: boolean) =>
    ({
      key: "bookings/filter-bar",
      label: "Filter bar",
      type: "filter",
      summary: "Applied filters as chips.",
      matches: [],
      teardown: {
        source: { url: "https://github.com/acme/app/blob/abc/filter.tsx" },
        kit: kit
          ? {
              installCmd: "npx shadcn@latest add https://kesai.dev/r/acme/filter-bar.json",
              licence: "MIT",
              credit: "",
              fixes: [],
            }
          : null,
        verification: null,
      },
    }) as unknown as PartView;
  const site = (parts: PartView[]) =>
    ({
      site: {
        slug: "acme",
        name: "Acme",
        url: "https://acme.example",
        summary: "Bookings.",
        designMd: false,
        teardown: {
          licence: "AGPL-3.0",
          repo: "https://github.com/acme/app",
          version: { tag: "v1" },
          copy: { reason: "AGPL-3.0: copying binds even a hosted product." },
        },
      },
      parts,
    }) as unknown as SitePage;

  it("gives each part of a product its address and install command", () => {
    const { body } = productPage(site([part(true), part(false)]), CTX);
    expect(body).toContain("- The product's licence: AGPL-3.0, copying binds");
    expect(body).toContain("[Filter bar](https://kesai.dev/sites/acme/filter-bar)");
    expect(body.match(/Install \(MIT\)/g)).toHaveLength(1);
    expect(hasBrokenList(body)).toBe(false);
  });

  it("says what a part may be used for, and only offers what can be installed", () => {
    const page = site([part(true)]);
    const { body } = partPage(page, part(true), CTX);
    expect(body).toContain(
      "- Install: `npx shadcn@latest add https://kesai.dev/r/acme/filter-bar.json`",
    );
    expect(body).toContain("- Licence of the code you install: MIT");
    expect(body).toContain("- The product's own licence: AGPL-3.0");
    expect(body).not.toContain("Credit to keep");
    expect(hasBrokenList(body)).toBe(false);
    expect(partPage(page, part(false), CTX).body).not.toContain("Install:");
  });

  it("sends an agent to the reference screens while no product is open", () => {
    const none: SitesGallery = { sites: [], parts: [] };
    expect(teardownsPage(none, CTX).body).toContain("`find_references`");
    expect(patternPage("filter", none, CTX)).toBeNull();
  });
});

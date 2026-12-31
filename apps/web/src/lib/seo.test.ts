import { describe, expect, it } from "bun:test";
import { blogPostingJsonLd, identityJsonLd, jsonLdScript, seo, webPageJsonLd } from "./seo.ts";

describe("seo", () => {
  it("emits Open Graph and a large Twitter card with the static share image", () => {
    const { meta } = seo({
      siteUrl: "https://kesai.dev",
      siteName: "Kesai",
      title: "Kesai",
      description: "Every component, compared side by side across libraries.",
      path: "/",
    });
    const value = (key: string) =>
      meta.find((entry) => entry.property === key || entry.name === key)?.content;
    expect(value("og:title")).toBe("Kesai");
    expect(value("og:description")).toBe(
      "Every component, compared side by side across libraries.",
    );
    expect(value("og:image")).toMatch(/^https:\/\/kesai\.dev\/og\.png\?v=[0-9a-f]{10}$/);
    expect(value("og:url")).toBe("https://kesai.dev/");
    expect(value("og:type")).toBe("website");
    expect(value("twitter:card")).toBe("summary_large_image");
    expect(value("twitter:image")).toMatch(/^https:\/\/kesai\.dev\/og\.png\?v=[0-9a-f]{10}$/);
  });

  it("sets the site's name off from the page's title", () => {
    const { meta } = seo({ siteUrl: "https://kesai.dev", siteName: "Kesai", title: "Docs" });
    expect(meta[0]?.title).toBe("Docs | Kesai");
  });

  it("doesn't end with the name when the title begins with it", () => {
    const title = "Kesai: real product UI for your coding agent";
    const { meta } = seo({ siteUrl: "https://kesai.dev", siteName: "Kesai", title });
    expect(meta[0]?.title).toBe(title);
  });

  it("gives the room to a long title rather than to the site's name", () => {
    const titleOf = (title: string) =>
      seo({ siteUrl: "https://kesai.dev", siteName: "Kesai", title }).meta[0]?.title;
    const fits = "a".repeat(52);
    expect(titleOf(fits)).toBe(`${fits} | Kesai`);
    expect(titleOf(`${fits}a`)).toBe(`${fits}a`);
  });

  it("emits article metadata and the article's own image for blog posts", () => {
    const { meta } = seo({
      siteUrl: "https://kesai.dev",
      siteName: "Kesai",
      title: "Radix vs React Aria",
      path: "/blog/radix-vs-react-aria",
      image: "https://kesai.files.wordpress.com/a.png",
      imageWidth: 1600,
      imageHeight: 900,
      type: "article",
      article: {
        publishedTime: "2026-12-01T10:00:00.000Z",
        modifiedTime: "2026-12-03T10:00:00.000Z",
        tags: ["react"],
      },
    });
    const value = (key: string) =>
      meta.find((entry) => entry.property === key || entry.name === key)?.content;
    expect(value("og:type")).toBe("article");
    expect(value("og:image")).toBe("https://kesai.files.wordpress.com/a.png");
    expect(value("og:image:width")).toBe("1600");
    expect(value("article:published_time")).toBe("2026-12-01T10:00:00.000Z");
    expect(value("article:modified_time")).toBe("2026-12-03T10:00:00.000Z");
    expect(value("article:tag")).toBe("react");
  });

  it("omits image dimensions for a custom image of unknown size", () => {
    const { meta } = seo({
      siteUrl: "https://kesai.dev",
      siteName: "Kesai",
      title: "Post",
      image: "https://x.test/a.png",
    });
    expect(meta.some((m) => m.property === "og:image:width")).toBe(false);
  });
});

describe("webPageJsonLd", () => {
  it("ties a page to the site, and pages about Kesai to the product", () => {
    const docs = webPageJsonLd("https://kesai.dev/", {
      type: "TechArticle",
      name: "Set up Kesai in Cursor",
      path: "/docs/cursor",
    });
    expect(docs).toMatchObject({
      "@type": "TechArticle",
      headline: "Set up Kesai in Cursor",
      url: "https://kesai.dev/docs/cursor",
      isPartOf: { "@id": "https://kesai.dev/#website" },
      about: { "@id": "https://kesai.dev/#software" },
    });
    const list = webPageJsonLd("https://kesai.dev", {
      type: "CollectionPage",
      name: "UI component libraries",
      path: "/libraries",
    });
    expect(list).toMatchObject({ name: "UI component libraries" });
    expect(list).not.toHaveProperty("about");
  });

  it("says what a page is about when that isn't Kesai", () => {
    const about = { "@type": "WebSite", name: "Polar", url: "https://polar.sh" };
    const section = webPageJsonLd("https://kesai.dev", {
      type: "TechArticle",
      name: "Shared-border quote cells",
      path: "/sections/polar-testimonials",
      image: "https://kesai.dev/sections/polar-testimonials.webp",
      about,
    });
    expect(section).toMatchObject({
      about,
      image: "https://kesai.dev/sections/polar-testimonials.webp",
    });
  });
});

describe("identityJsonLd", () => {
  const input = {
    siteUrl: "https://kesai.dev///",
    siteName: "Kesai </script>",
    description: "Real product UI",
    about: "What it is.",
    githubRepo: "saisharan221/kesai",
  };

  it("links the organisation, the website and the product", () => {
    const [organisation, website, software] = identityJsonLd(input);
    expect(organisation?.["@id"]).toBe("https://kesai.dev/#organization");
    expect(organisation?.sameAs).toEqual(["https://github.com/saisharan221/kesai"]);
    expect(website?.publisher).toEqual({ "@id": organisation?.["@id"] });
    expect(website?.about).toEqual({ "@id": software?.["@id"] });
    expect(software?.publisher).toEqual({ "@id": organisation?.["@id"] });
    // Nobody has rated it, so nothing here may say so.
    expect(software).not.toHaveProperty("aggregateRating");
  });

  it("can't close the script tag it sits in", () => {
    const { children } = jsonLdScript(identityJsonLd(input));
    expect(children).not.toContain("</script>");
    expect(JSON.parse(children)[0].name).toBe("Kesai </script>");
  });
});

describe("blogPostingJsonLd", () => {
  it("describes the article, its author and the publisher", () => {
    const ld = blogPostingJsonLd("https://kesai.dev", {
      title: "Radix vs React Aria",
      path: "/blog/radix-vs-react-aria",
      description: "Which dialog is lighter?",
      image: "https://kesai.files.wordpress.com/a.png",
      publishedAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-03T10:00:00.000Z",
      authorName: "Sai",
      section: "Benchmarks",
      keywords: ["react", "dialog"],
      siteName: "Kesai",
    });
    expect(ld["@type"]).toBe("BlogPosting");
    expect(ld.url).toBe("https://kesai.dev/blog/radix-vs-react-aria");
    expect(ld.datePublished).toBe("2026-12-01T10:00:00.000Z");
    expect(ld.dateModified).toBe("2026-12-03T10:00:00.000Z");
    expect(ld.author).toEqual({ "@type": "Person", name: "Sai" });
    expect(ld.image).toEqual(["https://kesai.files.wordpress.com/a.png"]);
    expect(ld.keywords).toBe("react, dialog");
    expect((ld.publisher as { name: string }).name).toBe("Kesai");
  });

  it("emits multiple Person entries and article:author tags for co-authored posts", () => {
    const byline = "Keenan Arsianto and Saisharan Raja";
    const { meta } = seo({
      siteUrl: "https://kesai.dev",
      siteName: "Kesai",
      title: "Co-authored post",
      path: "/blog/co-authored",
      type: "article",
      article: { author: byline },
    });
    expect(meta.filter((m) => m.property === "article:author").map((m) => m.content)).toEqual([
      "Keenan Arsianto and Saisharan Raja",
    ]);

    const ld = blogPostingJsonLd("https://kesai.dev", {
      title: "Co-authored post",
      path: "/blog/co-authored",
      publishedAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
      authorName: byline,
      authors: [
        { name: "Keenan Arsianto", role: "Design & Product, Kesai" },
        { name: "Saisharan Raja", role: "Engineering & Founder, Kesai" },
      ],
      siteName: "Kesai",
    });
    expect(ld.author).toEqual([
      { "@type": "Person", name: "Keenan Arsianto", jobTitle: "Design & Product, Kesai" },
      { "@type": "Person", name: "Saisharan Raja", jobTitle: "Engineering & Founder, Kesai" },
    ]);
  });
});

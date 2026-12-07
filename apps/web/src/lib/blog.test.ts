import { describe, expect, it } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AuthorBylineCard,
  PoweredByVidenticCta,
  VIDENTIC_CTA_URL,
} from "../components/BlogCards.tsx";
import {
  BLOG_AUTHORS,
  blogImageSrcSet,
  blogImageUrl,
  DEFAULT_BLOG_BYLINE,
  formatBlogDate,
  normalizeBlogAuthorName,
  resolveBlogAuthors,
  splitAuthorNames,
  wasUpdated,
} from "./blog.ts";

describe("blog helpers", () => {
  it("formats dates in UTC", () => {
    expect(formatBlogDate("2026-12-02T23:30:00.000Z")).toBe("2 Dec 2026");
    expect(formatBlogDate("nope")).toBeNull();
    expect(formatBlogDate(null)).toBeNull();
  });

  it("only flags updates made more than a day after publishing", () => {
    expect(wasUpdated("2026-12-01T10:00:00Z", "2026-12-01T20:00:00Z")).toBe(false);
    expect(wasUpdated("2026-12-01T10:00:00Z", "2026-12-03T10:00:00Z")).toBe(true);
  });

  it("resizes WordPress.com images and leaves other hosts alone", () => {
    expect(blogImageUrl("https://kesai.files.wordpress.com/2026/12/a.png", 800)).toBe(
      "https://kesai.files.wordpress.com/2026/12/a.png?w=800",
    );
    expect(blogImageUrl("https://i0.wp.com/x.test/a.png?ssl=1", 400)).toBe(
      "https://i0.wp.com/x.test/a.png?ssl=1&w=400",
    );
    expect(blogImageUrl("https://cms.example.com/a.png", 800)).toBe(
      "https://cms.example.com/a.png",
    );
    expect(blogImageSrcSet("https://kesai.files.wordpress.com/a.png", 400)).toBe(
      "https://kesai.files.wordpress.com/a.png?w=400 1x, https://kesai.files.wordpress.com/a.png?w=800 2x",
    );
    expect(blogImageSrcSet("https://cms.example.com/a.png", 400)).toBeUndefined();
  });

  it("renders the Powered by Videntic blog CTA as a dofollow link", () => {
    const html = renderToStaticMarkup(createElement(PoweredByVidenticCta));
    expect(html).toContain(`href="${VIDENTIC_CTA_URL}"`);
    expect(html).toContain("Powered by Videntic");
    expect(html).not.toMatch(/rel="[^"]*(nofollow|ugc|sponsored)/i);
  });

  it("resolves separate author profiles for Keenan, Saisharan, co-authored, and guest posts", () => {
    expect(resolveBlogAuthors("Keenan")).toEqual([BLOG_AUTHORS.keenan]);
    expect(resolveBlogAuthors("Keenan Arsianto")).toEqual([BLOG_AUTHORS.keenan]);
    expect(resolveBlogAuthors("Sai")).toEqual([BLOG_AUTHORS.saisharan]);
    expect(resolveBlogAuthors("Sai Sharan")).toEqual([BLOG_AUTHORS.saisharan]);
    expect(resolveBlogAuthors("Saisharan Raja")).toEqual([BLOG_AUTHORS.saisharan]);
    expect(resolveBlogAuthors("Keenan, Sai")).toEqual([
      BLOG_AUTHORS.keenan,
      BLOG_AUTHORS.saisharan,
    ]);
    expect(resolveBlogAuthors(null)).toEqual([BLOG_AUTHORS.keenan, BLOG_AUTHORS.saisharan]);
    expect(resolveBlogAuthors("")).toEqual([BLOG_AUTHORS.keenan, BLOG_AUTHORS.saisharan]);
    expect(resolveBlogAuthors("Kesai Team")).toEqual([BLOG_AUTHORS.keenan, BLOG_AUTHORS.saisharan]);
    expect(normalizeBlogAuthorName("Sai Sharan")).toBe("Saisharan Raja");
    expect(normalizeBlogAuthorName("Keenan")).toBe("Keenan Arsianto");
    expect(normalizeBlogAuthorName(null)).toBe(DEFAULT_BLOG_BYLINE);
    expect(normalizeBlogAuthorName("Ada Lovelace")).toBe("Ada Lovelace");
    expect(splitAuthorNames(DEFAULT_BLOG_BYLINE)).toEqual(["Keenan Arsianto", "Saisharan Raja"]);
  });

  it("renders separate compact author byline cards for single and co-authored posts", () => {
    const soloHtml = renderToStaticMarkup(
      createElement(AuthorBylineCard, { authors: [BLOG_AUTHORS.keenan] }),
    );
    expect(soloHtml).toContain("Keenan Arsianto");
    expect(soloHtml).toContain("Design &amp; Product, Kesai");
    expect(soloHtml).not.toContain("Saisharan Raja");

    const dualHtml = renderToStaticMarkup(
      createElement(AuthorBylineCard, {
        authors: [BLOG_AUTHORS.keenan, BLOG_AUTHORS.saisharan],
      }),
    );
    expect(dualHtml).toContain("Keenan Arsianto");
    expect(dualHtml).toContain("Saisharan Raja");
  });
});

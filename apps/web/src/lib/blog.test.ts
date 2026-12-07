import { describe, expect, it } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PoweredByVidenticCta, VIDENTIC_CTA_URL } from "../components/BlogCards.tsx";
import {
  blogImageSrcSet,
  blogImageUrl,
  DEFAULT_BLOG_BYLINE,
  formatBlogDate,
  normalizeBlogAuthorName,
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

  it("normalizes default/legacy author bylines and splits co-authors", () => {
    expect(normalizeBlogAuthorName(null)).toBe(DEFAULT_BLOG_BYLINE);
    expect(normalizeBlogAuthorName("")).toBe(DEFAULT_BLOG_BYLINE);
    expect(normalizeBlogAuthorName("Sai Sharan")).toBe(DEFAULT_BLOG_BYLINE);
    expect(normalizeBlogAuthorName("Kesai Team")).toBe(DEFAULT_BLOG_BYLINE);
    expect(normalizeBlogAuthorName("Ada Lovelace")).toBe("Ada Lovelace");
    expect(splitAuthorNames(DEFAULT_BLOG_BYLINE)).toEqual(["Keenan Arsianto", "Saisharan Raja"]);
  });
});

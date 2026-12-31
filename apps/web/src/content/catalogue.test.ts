import { describe, expect, test } from "bun:test";
import { DESCRIPTION_MAX, TITLE_MAX } from "../lib/seo.ts";
import { COMPARING, LISTING, REQUESTS } from "./catalogue.ts";
import { DOC_PAGES, docMeta, docPage } from "./docs.ts";
import { FAQ } from "./faq.ts";
import { SKILL_FAQ } from "./skill-page.ts";

const lists = { COMPARING, LISTING, REQUESTS, FAQ, SKILL_FAQ };

describe("questions and answers", () => {
  test("no question is asked twice on the site", () => {
    const asked = Object.values(lists).flatMap((list) => list.map((item) => item.q));
    expect(new Set(asked).size).toBe(asked.length);
  });

  test("an answer that leads on to the docs leads to a page that exists", () => {
    for (const { more } of Object.values(lists).flat())
      if (more?.to === "/docs/$slug") expect(docPage(more.params.slug)).toBeDefined();
  });
});

describe("the docs in search", () => {
  test("every page fits, says something and says its own thing", () => {
    const metas = DOC_PAGES.map(docMeta);
    for (const { title, description } of metas) {
      expect(title.length, title).toBeLessThanOrEqual(TITLE_MAX);
      expect(description.length, description).toBeLessThanOrEqual(DESCRIPTION_MAX);
    }
    expect(new Set(metas.map((m) => m.description)).size).toBe(metas.length);
  });
});

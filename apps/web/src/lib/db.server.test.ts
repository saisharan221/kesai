import { afterAll, beforeAll, describe, expect, mock, spyOn, test } from "bun:test";

// The Workers runtime, and a request to answer.
mock.module("cloudflare:workers", () => ({ env: {}, waitUntil: () => {} }));
const headers = new Map<string, string>();
const start = await import("@tanstack/react-start/server");
mock.module("@tanstack/react-start/server", () => ({
  ...start,
  setResponseHeader: (name: string, value: string) => headers.set(name, value),
}));

const { orWithout, readCatalogue, readDb } = await import("./db.server.ts");
const catalog = await import("./catalog.server.ts");
const teardowns = await import("./sites.server.ts");

const READS: Record<string, () => Promise<unknown>> = {
  "a comparison": () => catalog.getComparePageData("combobox"),
  "the comparisons": () => catalog.listCompareSets(),
  "a library": () => catalog.getLibraryDetail("coss"),
  "the libraries": () => catalog.listLibraries(),
  "a component": () => catalog.getComponentDetail("coss", "calendar"),
  "a component type": () => catalog.getComponentTypePageData("calendar"),
  "the component types": () => catalog.listComponentTypes(),
  "a shortlist's components": () => catalog.getPreviewsByIds(["coss/calendar"]),
  "a search": () => catalog.searchCatalog("calendar"),
  "the sitemap": () => catalog.getSitemapEntries(),
  "a teardown": () => teardowns.getSitePage("twenty"),
  "the teardowns": () => teardowns.listSites(),
  "a teardown's DESIGN.md": () => teardowns.getSiteDesignMd("twenty"),
  "the teardowns in the sitemap": () => teardowns.getSitesSitemapEntries(),
};

const before = process.env.DATABASE_URL;
const log = spyOn(console, "error").mockImplementation(() => {});
afterAll(() => {
  if (before === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = before;
  log.mockRestore();
});

describe("while the database can't be reached", () => {
  beforeAll(() => {
    process.env.DATABASE_URL = "postgres://nobody:secret@127.0.0.1:1/none";
  });

  // Anything else would be kept: a 404 or an empty page by search engines, and by the edge for hours.
  for (const [what, read] of Object.entries(READS))
    test(`reading ${what} fails, and is not answered as missing or empty`, async () => {
      await expect(read()).rejects.toThrow("failed");
    });

  test("what is thrown says nothing about the query or the connection", async () => {
    const error = await catalog.getLibraryDetail("coss").catch((e: Error) => e);
    expect(String(error)).toBe("Error: getLibraryDetail failed");
    expect((error as Error).cause).toBeUndefined();
  });

  test("the catalogue is read once more before giving up", async () => {
    let reads = 0;
    const second = async () => {
      if (++reads < 2) throw new Error("connection lost");
      return "the catalogue";
    };
    expect(await readCatalogue("anything", "nothing", second)).toBe("the catalogue");
    const never = async () => {
      reads++;
      throw new Error("connection lost");
    };
    reads = 0;
    await expect(readCatalogue("anything", "nothing", never)).rejects.toThrow("anything failed");
    expect(reads).toBe(2);
  });

  test("a page answers without what it can do without, and isn't kept", async () => {
    headers.clear();
    expect(await orWithout(teardowns.countTeardowns(), 0)).toBe(0);
    expect(headers.get("cache-control")).toBe("no-store");
  });
});

describe("without a database", () => {
  beforeAll(() => {
    delete process.env.DATABASE_URL;
  });

  test("a read answers with nothing, and the page may be kept", async () => {
    headers.clear();
    expect(await readDb("anything", "nothing", async () => "something")).toBe("nothing");
    expect(await catalog.listLibraries()).toEqual([]);
    expect(await catalog.getLibraryDetail("coss")).toBeNull();
    expect(await orWithout(catalog.getRootShellData(), catalog.EMPTY_ROOT_SHELL)).toBe(
      catalog.EMPTY_ROOT_SHELL,
    );
    expect(headers.size).toBe(0);
  });
});

import { describe, expect, it } from "bun:test";
import { isCompareExcluded, showsComponent } from "@cc/core";
import { PgDialect } from "drizzle-orm/pg-core";
import { withDbClient } from "./client.ts";
import { previews } from "./schema.ts";
import { comparablePreview, shownPreview } from "./shown.ts";

const DATABASE_URL = process.env.DATABASE_URL;

describe("shown previews as SQL", () => {
  it("binds every value instead of writing it into the statement", () => {
    const { sql, params } = new PgDialect().sqlToQuery(comparablePreview());
    expect(sql).not.toContain("aicanvas");
    expect(params).toContain("aicanvas");
    expect(params).toContain("lucide-animated");
    expect(params.some((p) => typeof p === "string" && p.startsWith('{"accordion":'))).toBe(true);
  });
});

describe.skipIf(!DATABASE_URL)("shown previews on a live catalogue", () => {
  it("agrees with the rule in @cc/core on every preview", async () => {
    const { all, shown, comparable } = await withDbClient(DATABASE_URL ?? "", async (db) => ({
      all: await db.select().from(previews),
      shown: await db.select({ id: previews.id }).from(previews).where(shownPreview()),
      comparable: await db.select({ id: previews.id }).from(previews).where(comparablePreview()),
    }));
    const visible = all.filter(showsComponent);
    const typed = visible.filter(
      (p) =>
        // Standalone icons and video lightboxes never get a type when the catalogue is built.
        !isCompareExcluded({ name: p.itemName }, "", p.librarySlug) ||
        /(^icons-|-icons?$)/.test(p.itemName),
    );
    const ids = (rows: { id: string }[]) => rows.map((r) => r.id).sort();
    expect(ids(shown)).toEqual(ids(visible));
    expect(ids(comparable)).toEqual(ids(typed));
  });
});

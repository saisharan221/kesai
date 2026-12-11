import { describe, expect, it } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { TOOL_NAMES } from "./server.ts";
import { buildToolDocs } from "./tool-docs.ts";

const SNAPSHOT = resolve(import.meta.dir, "../../web/src/content/mcp-tools.json");

describe("docs tool reference", () => {
  it("matches the tools the server registers (run `bun run tools:docs` to update)", async () => {
    const docs = await buildToolDocs();
    expect(docs.map((d) => d.name).sort()).toEqual([...TOOL_NAMES].sort());
    const json = `${JSON.stringify(docs, null, 2)}\n`;
    if (process.env.UPDATE_TOOL_DOCS === "1") writeFileSync(SNAPSHOT, json);
    expect(readFileSync(SNAPSHOT, "utf8")).toBe(json);
  });
});

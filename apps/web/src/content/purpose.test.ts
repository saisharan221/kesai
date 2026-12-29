import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DESCRIPTION, PROMISE, WHAT_IT_IS } from "./purpose.ts";

const root = resolve(import.meta.dir, "../../../..");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");

describe("what Kesai is", () => {
  test("fits where it is shown", () => {
    expect(PROMISE.length).toBeLessThanOrEqual(60);
    expect(DESCRIPTION.length).toBeLessThanOrEqual(160);
  });

  test("reads the same in the README and in the texts for profiles and directories", () => {
    expect(read("README.md")).toContain(PROMISE);
    expect(read("README.md")).toContain(WHAT_IT_IS);
    const identity = read("docs/product-identity.md");
    for (const line of [PROMISE, DESCRIPTION, WHAT_IT_IS]) expect(identity).toContain(line);
    const kit = read("docs/distribution/README.md");
    for (const line of [PROMISE, DESCRIPTION]) expect(kit).toContain(line);
  });
});

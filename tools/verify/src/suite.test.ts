// The suite against the fixture menu (fixtures/kit.html): accessible it passes 9/9; with
// ?broken it fails exactly the two checks Twenty's original fails.
import { describe, expect, test } from "bun:test";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadPart, VERIFY_DIR } from "./data.ts";
import { run } from "./run.ts";
import { KIT_ADAPTER } from "./suite.ts";

const FIXTURE = pathToFileURL(path.join(VERIFY_DIR, "fixtures", "kit.html")).toString();
const part = loadPart("twenty", "command-menu");

describe("behaviour suite on the fixture", () => {
  test("an accessible menu passes every check", async () => {
    const r = await run(part, {
      url: FIXTURE,
      adapter: KIT_ADAPTER,
      against: "kit",
      visual: false,
    });
    expect(r.behaviour.checks.filter((c) => !c.pass)).toEqual([]);
    expect(r.behaviour.passed).toBe(9);
  }, 120_000);

  test("the broken menu fails what Twenty fails, with notes", async () => {
    const r = await run(part, {
      url: `${FIXTURE}?broken`,
      adapter: KIT_ADAPTER,
      against: "kit",
      visual: false,
    });
    const failed = r.behaviour.checks.filter((c) => !c.pass);
    expect(failed.map((c) => c.id)).toEqual(["highlight-announced", "escape-restores-focus"]);
    expect(failed.every((c) => (c.note ?? "").length > 10)).toBe(true);
  }, 120_000);
});

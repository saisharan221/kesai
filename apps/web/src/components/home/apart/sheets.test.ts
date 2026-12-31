// What the sheets of "Then it installs the code" say has to be in the part they are about.
import { expect, test } from "bun:test";
import { CHECKS, CODE, CREDIT } from "./sheets.tsx";

const part = (file: string) =>
  Bun.file(new URL(`../../../../../../tools/kits/items/calcom/booker/${file}`, import.meta.url));

/** The lines of a file without what stands before and after them. */
const lines = (text: string) => text.split("\n").map((line) => line.trim());

test("the code is the part's own, line after line", async () => {
  const file = lines(await part("calcom-booker.tsx").text());
  for (const [i, line] of CODE.entries()) {
    const next = CODE[i + 1];
    // One case after another; the file has some in between that the sheet leaves out.
    if (next && !next.startsWith("case")) {
      expect(file.join("\n")).toContain([line.trim(), next.trim()].join("\n"));
    } else expect(file).toContain(line.trim());
  }
});

test("the checks are the ones its test runs", async () => {
  const spec = await part("booker.kesai.spec.ts").text();
  for (const check of CHECKS) expect(spec).toContain(check.join(" "));
});

test("the licence and the credit are the part's", async () => {
  const kit = await part("kit.json").json();
  expect(kit.licence).toBe("MIT");
  expect(kit.credit).toBe(CREDIT.join(" "));
  expect(kit.files).toHaveLength(2);
});

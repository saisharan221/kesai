// A blind judging set for people: for each brief, the two arms' builds as A and B in an order drawn
// at random (redrawn if every brief would put the same arm first), each with a desktop (1440×900)
// and phone (390×844) screenshot of the first viewport and the live HTML (fonts inlined, so it
// opens offline). Viewport screenshots only: full-page captures lay fixed bars out mid-page.
// The set's own index.html is the page to judge on: it opens from disk or any static host, flips
// between A and B in place, and ends with the answers to copy.
// The key (which letter is which arm) goes to a separate file, never into the set, unless
// --reveal <results.json> is given: then the page names the builds, with their time, price and
// defects, once every pair has been judged. Leave it out for people whose picks you will count.
// A brief's prompt is <runDir>/prompts/<brief>.txt when there is one, else the one in briefs.json.
//   bun run human-set <runDir> <armA> <armB> <setDir> <keyFile> [--reveal results.json]
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import { withInlinedFonts } from "./fonts.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { reveal: { type: "string" } },
});
const [runDir, armA, armB, setDir, keyFile] = positionals;
if (!runDir || !armA || !armB || !setDir || !keyFile) {
  console.error(
    "usage: bun run human-set <runDir> <armA> <armB> <setDir> <keyFile> [--reveal results.json]",
  );
  process.exit(2);
}
const briefs = JSON.parse(
  readFileSync(resolve(import.meta.dir, "../eval/briefs.json"), "utf8"),
) as Record<string, { prompt: string }>;
const promptOf = (brief: string) => {
  const own = resolve(runDir, "prompts", `${brief}.txt`);
  return existsSync(own) ? readFileSync(own, "utf8").trim() : (briefs[brief]?.prompt ?? "");
};
const ids = readdirSync(resolve(runDir, armA))
  .filter((f) => f.endsWith(".html"))
  .map((f) => f.replace(/\.html$/, ""))
  .sort();

let flips: boolean[];
do flips = ids.map(() => Math.random() < 0.5);
while (ids.length > 1 && flips.every((f) => f === flips[0]));

const key: Record<string, { A: string; B: string }> = {};
const index: {
  brief: string;
  prompt: string;
  A: Record<string, string>;
  B: Record<string, string>;
}[] = [];
const browser = await chromium.launch();
try {
  for (const [i, brief] of ids.entries()) {
    const order = { A: flips[i] ? armB : armA, B: flips[i] ? armA : armB };
    key[brief] = order;
    const entry = { brief, prompt: promptOf(brief), A: {}, B: {} } as (typeof index)[0];
    for (const label of ["A", "B"] as const) {
      const dir = resolve(setDir, brief, label);
      mkdirSync(dir, { recursive: true });
      const src = readFileSync(resolve(runDir, order[label], `${brief}.html`), "utf8");
      writeFileSync(resolve(dir, "index.html"), await withInlinedFonts(src, "the judging set"));
      for (const [name, size] of [
        ["desktop", { width: 1440, height: 900 }],
        ["phone", { width: 390, height: 844 }],
      ] as const) {
        const page = await browser.newPage({
          viewport: size,
          deviceScaleFactor: name === "phone" ? 2 : 1,
        });
        await page.goto(pathToFileURL(resolve(dir, "index.html")).toString(), {
          waitUntil: "networkidle",
        });
        await page.waitForTimeout(600);
        await page.screenshot({ path: resolve(dir, `${name}.png`) });
        await page.close();
      }
      entry[label] = {
        desktop: `${brief}/${label}/desktop.png`,
        phone: `${brief}/${label}/phone.png`,
        html: `${brief}/${label}/index.html`,
      };
    }
    index.push(entry);
  }
} finally {
  await browser.close();
}
writeFileSync(resolve(setDir, "set.json"), `${JSON.stringify(index, null, 2)}\n`);

/** What the page may say about each build at the end, out of sight until then. */
function answers(resultsFile: string): string {
  const { builds } = JSON.parse(readFileSync(resolve(resultsFile), "utf8")) as {
    builds: { id: string; minutes?: number; usdAtListPrice?: number; check?: { fail: number } }[];
  };
  const name = (arm: string) =>
    /^(without|baseline)/.test(arm)
      ? "without Kesai"
      : /^(with|kesai)/.test(arm)
        ? "with Kesai"
        : arm;
  const about = (brief: string, arm: string) => {
    const build = builds.find((b) => b.id === `${brief}-${arm}`);
    return {
      arm: name(arm),
      minutes: build?.minutes,
      usd: build?.usdAtListPrice,
      fail: build?.check?.fail,
    };
  };
  const all = Object.entries(key).map(([brief, order]) => [
    brief,
    { A: about(brief, order.A), B: about(brief, order.B) },
  ]);
  return btoa(JSON.stringify(Object.fromEntries(all)));
}

const pageData = {
  pairs: index.map(({ brief, prompt, A, B }) => ({
    id: brief,
    name: brief.charAt(0).toUpperCase() + brief.slice(1),
    prompt,
    A: A.html,
    B: B.html,
  })),
  reveal: values.reveal ? answers(values.reveal) : undefined,
};
writeFileSync(
  resolve(setDir, "index.html"),
  readFileSync(resolve(import.meta.dir, "blind/page.html"), "utf8").replace('"__SET__"', () =>
    JSON.stringify(pageData).replaceAll("<", "\\u003c"),
  ),
);
mkdirSync(dirname(resolve(keyFile)), { recursive: true });
writeFileSync(
  resolve(keyFile),
  `${JSON.stringify({ run: resolve(runDir), arms: [armA, armB], key }, null, 2)}\n`,
);
console.log(`${ids.length} briefs → ${setDir}; key → ${keyFile}`);

/**
 * After `shadcn add`, every file a kit installed still carries its licence notice and credit
 * (and, for extracted kits, the original copyright). shadcn rewrites component files on the way
 * in, so this reads what landed in the app, not what the registry served.
 *
 *   bun proof/check-notices.ts <app>      exit 1 when any installed file lost its notice
 */
import fs from "node:fs";
import path from "node:path";
import { kitRecord } from "../src/build.ts";
import { ITEMS_DIR, loadKits } from "../src/manifest.ts";

const app = path.resolve(process.argv[2] ?? "");
if (!fs.existsSync(path.join(app, "components.json"))) {
  console.error("usage: bun proof/check-notices.ts <app with components.json>");
  process.exit(2);
}
// Where shadcn puts aliased files: `@/…` resolves under src/ in a Vite app.
const srcDir = fs.existsSync(path.join(app, "src")) ? "src" : "";
const installed = (file: string) =>
  /^(components|lib|hooks)\//.test(file) ? path.join(app, srcDir, file) : path.join(app, file);

let failures = 0;
let checked = 0;
for (const kit of loadKits(ITEMS_DIR)) {
  const m = kit.manifest;
  const needles = [`SPDX-License-Identifier: ${m.licence}`, m.credit];
  if (m.kind === "extracted") needles.push("Copyright (c)");
  for (const file of kitRecord(kit).files) {
    const p = installed(file);
    if (!fs.existsSync(p)) {
      failures++;
      console.error(`${m.site}/${m.part}: ${file} was not installed`);
      continue;
    }
    const content = fs.readFileSync(p, "utf8");
    checked++;
    for (const n of needles) {
      if (!content.includes(n)) {
        failures++;
        console.error(`${m.site}/${m.part}: installed ${file} lost "${n}"`);
      }
    }
  }
}
console.log(`notices: ${checked} installed files checked, ${failures} problems`);
if (failures) process.exit(1);

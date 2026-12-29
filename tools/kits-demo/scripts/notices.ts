/**
 * The licence notices the built demo app has to carry. A build strips comments, and with them the
 * notice at the top of every part made from another product's code, so they are written out:
 *
 *   dist/licences.md   the npm packages the scripts use (from Vite), those only the stylesheets
 *                      use (fonts, animations), shadcn/ui's own files, then the product parts
 *
 *   KITS_ALL=1         for a build with every part; otherwise only the parts that are in it
 */
import fs from "node:fs";
import path from "node:path";
import { type LoadedKit, loadKits } from "@cc/kits-tool/manifest";
import { publicParts } from "@cc/kits-tool/public";
import { PART_NAMES } from "../src/scenes/names.ts";

const ROOT = path.resolve(import.meta.dir, "..");
const FILE = path.join(ROOT, "dist/licences.md");

const SHADCN = `## shadcn/ui (MIT)

The files in src/components/ui and src/shadcn.css.

MIT License

Copyright (c) 2023 shadcn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;

/** The npm packages a stylesheet imports or takes a file from. */
export function stylesheetPackages(css: string): string[] {
  const from = /(?:@import\s+|url\()["']((?:@[\w.-]+\/)?[a-z0-9][\w.-]*)[^"']*["']/g;
  return [...new Set([...css.matchAll(from)].map((m) => m[1] as string))].sort();
}

/** A package's name, version and licence text, in the shape Vite writes its own. */
function packageNotice(name: string): string {
  const dir = path.join(ROOT, "node_modules", name);
  const { version, license } = JSON.parse(
    fs.readFileSync(path.join(dir, "package.json"), "utf8"),
  ) as { version: string; license: string };
  const file = fs.readdirSync(dir).find((f) => /^licen[cs]e(\.\w+)?$/i.test(f));
  if (!file) throw new Error(`${name} has no licence file`);
  const text = fs.readFileSync(path.join(dir, file), "utf8").trim();
  return `## ${name} - ${version} (${license})\n\n${text}\n`;
}

/** Everything in this app's own stylesheets that Vite doesn't list. */
export function stylesheetNotices(listed: string): string {
  const css = fs
    .readdirSync(path.join(ROOT, "src"))
    .filter((f) => f.endsWith(".css"))
    .map((f) => fs.readFileSync(path.join(ROOT, "src", f), "utf8"))
    .join("\n");
  return stylesheetPackages(css)
    .filter((name) => !listed.includes(`## ${name} - `))
    .map(packageNotice)
    .join("\n---\n\n");
}

/** Whether a part is in this build: people can open it, or a screen on the homepage has it. */
export function isBundled(id: string, shown: ReadonlySet<string>, all = false): boolean {
  return all || shown.has(id) || id in PART_NAMES;
}

/** The notice in a file's header: from its SPDX line to where the header says what was ported. */
export function notice(source: string): string | null {
  const lines = source.split("\n");
  const start = lines.findIndex((l) => l.startsWith("// SPDX-License-Identifier"));
  if (start < 0) return null;
  const rest = lines.slice(start);
  const end = rest.findIndex((l) => !l.startsWith("//") || /^\/\/ Sources?\b/.test(l));
  return rest
    .slice(0, end < 0 ? undefined : end)
    .map((l) => l.replace(/^\/\/ ?/, ""))
    .join("\n")
    .trim();
}

/** One entry per different notice, naming the parts it covers. */
export function partNotices(kits: Pick<LoadedKit, "manifest" | "contents">[]): string {
  const parts = new Map<string, Set<string>>();
  for (const { manifest: m, contents } of kits) {
    // A reimplemented part is Kesai's own code; an extracted one is the product's.
    if (m.kind !== "extracted") continue;
    for (const file of m.files) {
      if (file.type !== "registry:component") continue;
      const text = notice(contents.get(file.path) ?? "");
      if (!text?.includes("Copyright")) {
        throw new Error(`${m.site}/${m.part}: ${file.path} has no copyright notice`);
      }
      const named = parts.get(text) ?? new Set<string>();
      named.add(`${m.site}/${m.part}`);
      parts.set(text, named);
    }
  }
  return [...parts]
    .map(([text, named]) => `## ${[...named].join(", ")}\n\n${text}\n`)
    .join("\n---\n\n");
}

if (import.meta.main) {
  const packages = fs.readFileSync(FILE, "utf8");
  const shown = publicParts();
  const kits = loadKits().filter(({ manifest: m }) =>
    isBundled(`${m.site}/${m.part}`, shown, process.env.KITS_ALL === "1"),
  );
  fs.writeFileSync(
    FILE,
    [
      packages.trimEnd(),
      stylesheetNotices(packages).trimEnd(),
      SHADCN.trimEnd(),
      `# Product parts\n\n${partNotices(kits)}`,
    ].join("\n\n---\n\n"),
  );
  console.log(`[kits-demo] licences.md: ${(fs.statSync(FILE).size / 1024).toFixed(0)} KB`);
}

/**
 * The licence notices the built demo app has to carry. A build strips comments, and with them the
 * notice at the top of every part made from another product's code, so they are written out:
 *
 *   dist/licences.md   the npm packages in the bundle (from Vite), then those parts
 */
import fs from "node:fs";
import path from "node:path";
import { type LoadedKit, loadKits } from "@cc/kits-tool/manifest";

const FILE = path.resolve(import.meta.dir, "../dist/licences.md");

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
  fs.writeFileSync(FILE, `${packages}\n# Product parts\n\n${partNotices(loadKits())}`);
  console.log(`[kits-demo] licences.md: ${(fs.statSync(FILE).size / 1024).toFixed(0)} KB`);
}

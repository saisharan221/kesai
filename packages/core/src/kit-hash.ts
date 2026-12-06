// The kit hash: which kit a verification measured. tools/kits (D) writes it, tools/verify (E)
// stores it with the results, and the sites gate (B) recomputes it from the current kit files and
// fails a verification whose hash differs. All three call this function, so the recipe is the same.
//
// Recipe `kh1`: for each file the registry item installs, keyed by its install path (the kit
// record's `files[]` entry, e.g. `components/twenty-command-menu.tsx`), sorted by that path in
// code-unit order, feed SHA-256 with `<path>\0<byte length>\0<bytes>`. The result is
// `kh1:sha256:<64 hex>`. Bytes are the file as shipped; nothing is normalised (a whitespace change
// is a different kit).
//
// Node-only (node:crypto, node:fs): import from "@cc/core/kit-hash", never from the web bundle.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const KIT_HASH_RE = /^kh1:sha256:[0-9a-f]{64}$/;

export interface KitHashFile {
  /** The install path, exactly as in the kit record's `files[]`. */
  path: string;
  bytes: Uint8Array;
}

export function kitHash(files: readonly KitHashFile[]): string {
  const sorted = [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i]?.path === sorted[i - 1]?.path)
      throw new Error(`kitHash: ${sorted[i]?.path} twice`);
  }
  const h = createHash("sha256");
  for (const f of sorted) {
    h.update(f.path, "utf8");
    h.update(`\0${f.bytes.byteLength}\0`, "utf8");
    h.update(f.bytes);
  }
  return `kh1:sha256:${h.digest("hex")}`;
}

/**
 * The hash of a kit from its item folder (`tools/kits/items/<site>/<part>/`): each install path in
 * `files` is read from the folder by its basename, which is how tools/kits lays items out.
 * Null when a file is missing.
 */
export function kitHashFromDir(files: readonly string[], itemDir: string): string | null {
  const read: KitHashFile[] = [];
  for (const target of files) {
    const file = path.join(itemDir, path.basename(target));
    if (!fs.existsSync(file)) return null;
    read.push({ path: target, bytes: fs.readFileSync(file) });
  }
  return kitHash(read);
}

/**
 * Per-file licences at a site's pinned commit, for every file a teardown or kit touches (part
 * `source.path` and extracted kits' `sourceFiles`). The gate fails a part whose files are not
 * all under the site's declared SPDX licence, or that touch commercially licensed code.
 *
 *   bun run licences --only twenty                 read files from GitHub at the pinned commit
 *   bun run licences --only twenty --repo ../twenty   read them from a local clone (git show)
 *
 * Writes `licences/<site>.json`, committed, so check and build stay offline and deterministic.
 * Evidence, nearest wins: an SPDX-License-Identifier header; an `@license` header (Twenty marks
 * commercial files `@license Enterprise`); the nearest LICENSE/LICENCE/COPYING file or
 * package.json `license` walking up from the file; folders named ee/enterprise/commercial are
 * excluded outright.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { baseSpdx, classifyLicenceText } from "@cc/core";
import type { Site } from "./content.ts";
import { loadSites } from "./content.ts";
import { flagValue, LICENCES_DIR, onlyList } from "./paths.ts";
import { attachRecords } from "./records.ts";

export interface FileLicence {
  /** SPDX id, `LicenseRef-commercial`, or null when nothing says. */
  licence: string | null;
  /** Where it was read: `header`, `@license header`, `LICENSE at <dir>`, `package.json at <dir>`. */
  evidence: string;
  /** Inside an excluded (commercially licensed) folder. */
  excluded?: true;
}

export interface LicenceRecord {
  site: string;
  repo: string;
  commit: string;
  generatedAt: string;
  files: Record<string, FileLicence>;
}

/** Reads a repo file at the pinned commit; null when it does not exist. */
export type ReadAt = (repoPath: string) => Promise<string | null>;

export const EXCLUDED_SEGMENT = /^(ee|enterprise|commercial)$/i;
/** Commercial markers inside a file or folder name: `x.ee.tsx`, `(ee)`, `ee-billing`, `enterprise-sso`. */
export const EXCLUDED_INFIX = /(^|[.(_-])(ee|enterprise|commercial)([.)_-]|$)/i;

/** True when any folder, or the file name, marks the path as commercially licensed. */
export function isExcludedPath(file: string): boolean {
  const segments = file.split("/");
  const name = segments.at(-1) ?? "";
  const stem = name.replace(/\.[^.]+$/, "");
  return (
    segments.some((s) => EXCLUDED_SEGMENT.test(s) || EXCLUDED_INFIX.test(s)) ||
    EXCLUDED_INFIX.test(stem)
  );
}
const LICENCE_FILES = ["LICENSE", "LICENSE.md", "LICENSE.txt", "LICENCE", "LICENCE.md", "COPYING"];

/** A licence file's text → SPDX id (or LicenseRef-commercial), null when unrecognised. */
export function classifyLicenceFile(text: string): string | null {
  const t = text.replace(/\s+/g, " ");
  const spdx = /SPDX-License-Identifier:\s*([A-Za-z0-9.+-]+)/.exec(t)?.[1];
  if (spdx) return spdx;
  // Source-available and commercial first: these texts often quote Apache or MIT terms (BSL's
  // change licence, FSL's future licence) and must not be read as them.
  if (/Business Source License/i.test(t)) return "BUSL-1.1";
  if (/Functional Source License/i.test(t)) {
    return /FSL-1\.1-MIT|MIT Future License|Future License[^.]*MIT/i.test(t)
      ? "FSL-1.1-MIT"
      : "FSL-1.1-Apache-2.0";
  }
  if (/Elastic License/i.test(t)) return "Elastic-2.0";
  // "Portions of this software are licensed as follows": some folders (ee/) under a commercial
  // licence, which paths already exclude, and everything else under the licence whose text
  // follows. Classify that text, not the preamble's mention of the commercial one.
  if (/Portions of this software are licen[cs]ed as follows/i.test(t)) {
    const body =
      /GNU (AFFERO |LESSER )?GENERAL PUBLIC LICENSE|Apache License|MIT License|Mozilla Public License/i.exec(
        text,
      );
    if (body) return classifyLicenceFile(text.slice(body.index));
  }
  if (/Server Side Public License/i.test(t)) return "SSPL-1.0";
  const grants =
    /Permission is hereby granted|Redistribution and use|Licensed under the Apache|GNU (AFFERO |LESSER )?GENERAL PUBLIC|Mozilla Public License|Permission to use, copy/i.test(
      t,
    );
  // Open core: an open licence for the tree, commercial terms only for files marked as such
  // (Twenty: "Certain files are licensed under a commercial license … marked with /* @license
  // Enterprise */"). The marked files are caught by their own header; the rest is the open licence.
  const openCore =
    grants &&
    /(certain|some|specific) files[^.]*(commercial|enterprise)|files (that are |which are )?(clearly )?marked/i.test(
      t,
    );
  if (
    (!openCore && /commercial licen[cs]e|enterprise licen[cs]e/i.test(t)) ||
    (/all rights reserved/i.test(t) && !grants)
  ) {
    return "LicenseRef-commercial";
  }
  if (/GNU AFFERO GENERAL PUBLIC LICENSE/i.test(t)) return "AGPL-3.0";
  if (/GNU LESSER GENERAL PUBLIC LICENSE/i.test(t)) {
    return /Version 2\.1/i.test(t) ? "LGPL-2.1" : "LGPL-3.0";
  }
  if (/GNU GENERAL PUBLIC LICENSE/i.test(t))
    return /Version 2, June 1991/i.test(t) ? "GPL-2.0" : "GPL-3.0";
  if (/Mozilla Public License,? (Version|v\.?) ?2\.0/i.test(t)) return "MPL-2.0";
  if (/Apache License,? Version 2\.0/i.test(t)) return "Apache-2.0";
  if (classifyLicenceText(text) === "MIT") return "MIT";
  if (/^\s*(The )?MIT License\b/i.test(text)) return "MIT";
  if (/Redistribution and use in source and binary forms/i.test(t)) {
    return /Neither the name/i.test(t) ? "BSD-3-Clause" : "BSD-2-Clause";
  }
  if (/Permission to use, copy, modify, and\/or distribute this software/i.test(t)) return "ISC";
  return null;
}

/** The licence of one file at the pinned commit. */
export async function fileLicence(
  file: string,
  read: ReadAt,
  rootLicence?: string,
): Promise<FileLicence> {
  const segments = file.split("/");
  if (isExcludedPath(file)) {
    return { licence: "LicenseRef-commercial", evidence: "excluded path", excluded: true };
  }
  const text = await read(file);
  if (text === null) return { licence: null, evidence: "file not found at the pinned commit" };
  const head = text.split("\n").slice(0, 40).join("\n");
  const spdx = /SPDX-License-Identifier:\s*([A-Za-z0-9.+()\s-]+?)\s*(\*\/|-->|$)/m.exec(head)?.[1];
  if (spdx) return { licence: spdx.trim(), evidence: "header" };
  const tag = /@license\s+([A-Za-z0-9.+-]+)/.exec(head)?.[1];
  if (tag) {
    return /^(enterprise|commercial|proprietary)$/i.test(tag)
      ? { licence: "LicenseRef-commercial", evidence: "@license header", excluded: true }
      : { licence: tag, evidence: "@license header" };
  }
  for (let i = segments.length - 1; i >= 0; i--) {
    const dir = segments.slice(0, i).join("/");
    const at = (name: string) => (dir ? `${dir}/${name}` : name);
    for (const name of LICENCE_FILES) {
      const body = await read(at(name));
      if (body !== null) {
        const licence = classifyLicenceFile(body);
        return { licence, evidence: `${name} at ${dir || "/"}` };
      }
    }
    const pkg = await read(at("package.json"));
    if (pkg !== null) {
      try {
        const declared = (JSON.parse(pkg) as { license?: unknown }).license;
        if (typeof declared === "string" && declared.trim()) {
          return { licence: declared.trim(), evidence: `package.json at ${dir || "/"}` };
        }
      } catch {
        // A broken package.json says nothing; keep walking up.
      }
    }
  }
  const root = rootLicence ? await read(rootLicence) : null;
  if (root !== null) {
    return { licence: classifyLicenceFile(root), evidence: `${rootLicence} at /` };
  }
  return { licence: null, evidence: "no licence header, LICENSE or package.json found" };
}

/**
 * Repos with no plain LICENSE at the root, by site. Novu names its two texts LICENSE-MIT and
 * LICENSE-ENTERPRISE; its README puts only `enterprise/` under the latter (excluded by path).
 */
const ROOT_LICENCE: Record<string, string> = { novu: "LICENSE-MIT" };

/** Every repo file a site's teardowns and kits touch, sorted. */
export function touchedFiles(site: Site): string[] {
  const files = new Set<string>();
  for (const screen of site.screens) {
    for (const part of screen.parts) {
      if (part.source) files.add(part.source.path);
      for (const f of part.kit?.sourceFiles ?? []) files.add(f);
    }
  }
  return [...files].sort();
}

/** Why a file may not be used under the site's licence, or null when it may. */
export function fileProblem(
  file: string,
  siteLicence: string,
  record: LicenceRecord | null,
  commit: string,
): string | null {
  if (!record) return "no licence scan (run `bun run licences --only <site>`)";
  if (record.commit !== commit) {
    return `licence scan is for ${record.commit.slice(0, 7)}, not the pinned ${commit.slice(0, 7)}`;
  }
  const entry = record.files[file];
  if (!entry) return `${file} not in the licence scan`;
  if (entry.excluded) return `${file} is commercially licensed (${entry.evidence})`;
  if (!entry.licence) return `${file}: ${entry.evidence}`;
  if (baseSpdx(entry.licence) !== baseSpdx(siteLicence)) {
    return `${file} is ${entry.licence} (${entry.evidence}), not the site's ${siteLicence}`;
  }
  return null;
}

/** The licence scans that belong with a content folder: `licences/` next to it. */
export function licencesDirFor(contentDir: string): string {
  return path.join(path.dirname(contentDir), "licences");
}

export function readLicenceRecord(site: string, dir = LICENCES_DIR): LicenceRecord | null {
  const file = path.join(dir, `${site}.json`);
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as LicenceRecord) : null;
}

/** Read from GitHub's raw host at the commit (read-only, cached per path). */
export function githubReader(repo: string, commit: string): ReadAt {
  if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(repo)) {
    throw new Error(`githubReader: ${repo} is not a github.com repository URL`);
  }
  const base = repo.replace("https://github.com/", "https://raw.githubusercontent.com/");
  const cache = new Map<string, Promise<string | null>>();
  return (p) => {
    let hit = cache.get(p);
    if (!hit) {
      hit = fetch(`${base}/${commit}/${p}`, {
        headers: { "user-agent": "KesaiSites/1.0 (+https://kesai.dev/sites)" },
      }).then(async (res) => {
        if (res.status === 404) return null;
        if (!res.ok) throw new Error(`GET ${p}: ${res.status}`);
        return res.text();
      });
      cache.set(p, hit);
    }
    return hit;
  };
}

/** Read from a local clone that has the commit (`git show <commit>:<path>`). */
export function gitReader(clone: string, commit: string): ReadAt {
  return async (p) => {
    try {
      return execFileSync("git", ["-C", clone, "show", `${commit}:${p}`], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        maxBuffer: 32 * 1024 * 1024,
      });
    } catch {
      return null;
    }
  };
}

export async function scanSite(site: Site, read: ReadAt): Promise<LicenceRecord> {
  if (!site.repo || !site.version) throw new Error(`${site.slug} has no repo and version`);
  const files: Record<string, FileLicence> = {};
  for (const file of touchedFiles(site))
    files[file] = await fileLicence(file, read, ROOT_LICENCE[site.slug]);
  return {
    site: site.slug,
    repo: site.repo,
    commit: site.version.commit,
    generatedAt: new Date().toISOString(),
    files,
  };
}

async function main() {
  const argv = process.argv.slice(2);
  const clone = flagValue(argv, "repo");
  const sites = loadSites(undefined, onlyList(argv))
    .filter((s) => s.repo && s.version)
    .map((s) => attachRecords(s));
  fs.mkdirSync(LICENCES_DIR, { recursive: true });
  for (const site of sites) {
    const commit = site.version?.commit ?? "";
    const read = clone ? gitReader(clone, commit) : githubReader(site.repo ?? "", commit);
    const record = await scanSite(site, read);
    fs.writeFileSync(
      path.join(LICENCES_DIR, `${site.slug}.json`),
      `${JSON.stringify(record, null, 2)}\n`,
    );
    for (const [file, l] of Object.entries(record.files)) {
      const problem = fileProblem(file, site.licence ?? "", record, commit);
      console.log(
        `[licences] ${site.slug} ${file}: ${l.licence ?? "none"} (${l.evidence})${problem ? `  ✗ ${problem}` : ""}`,
      );
    }
  }
}

if (import.meta.main) {
  try {
    await main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

/**
 * Licence and evidence checks that don't trust a kit's self-declared `kind`:
 *
 * - rebuild: no `sourceFiles` (it copied nothing), and `cleanRoom.specPath` exists in the repo.
 * - extracted: every `sourceFiles` entry is in the site's licence scan
 *   (`tools/sites/licences/<site>.json`) under a licence that may be copied into closed source,
 *   and none sits in an excluded (commercial) folder.
 * - thirdParty: every declared outside package is under a licence that may be copied.
 * - fixes: every `fixes[].check` is a check recorded for that part in the capture
 *   (`a11y.keyboard[].id` plus `a11y.axe.rules[].id` in `tools/sites/content/<site>/site.json`),
 *   so a fix always names something verification runs.
 *
 * The build refuses a kit with any of these problems.
 */
import fs from "node:fs";
import path from "node:path";
import { copyVerdict } from "@cc/core/sites";
import type { KitManifest } from "./manifest.ts";

export const REPO_ROOT = path.resolve(import.meta.dir, "../../..");

export interface ProvenancePaths {
  /** Repo root: `cleanRoom.specPath` is relative to it. */
  repoRoot: string;
  /** `<dir>/<site>/site.json` */
  contentDir: string;
  /** `<dir>/<site>.json` */
  licencesDir: string;
}

export const DEFAULT_PATHS: ProvenancePaths = {
  repoRoot: REPO_ROOT,
  contentDir: path.join(REPO_ROOT, "tools/sites/content"),
  licencesDir: path.join(REPO_ROOT, "tools/sites/licences"),
};

interface LicenceScan {
  commit?: string;
  files: Record<string, { licence: string | null; excluded?: boolean }>;
}

interface CapturedPart {
  slug: string;
  a11y?: {
    keyboard?: { id?: string }[];
    axe?: { rules?: { id: string }[] };
  };
}

const readJson = <T>(file: string): T | null =>
  fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as T) : null;

/** The check ids verification runs for a part: keyboard checks plus axe rules from the capture. */
export function partCheckIds(m: KitManifest, paths = DEFAULT_PATHS): Set<string> | null {
  const site = readJson<{ screens: { slug: string; parts?: CapturedPart[] }[] }>(
    path.join(paths.contentDir, m.site, "site.json"),
  );
  const part = site?.screens
    .find((s) => s.slug === m.screen)
    ?.parts?.find((p) => p.slug === m.part);
  if (!part) return null;
  const ids = new Set<string>();
  for (const k of part.a11y?.keyboard ?? []) if (k.id) ids.add(k.id);
  for (const r of part.a11y?.axe?.rules ?? []) ids.add(r.id);
  return ids;
}

export function provenanceProblems(m: KitManifest, paths = DEFAULT_PATHS): string[] {
  const problems: string[] = [];

  if (m.kind === "rebuild") {
    if (m.sourceFiles?.length) {
      problems.push("a rebuild copies no product files, so it lists no sourceFiles");
    }
    const spec = m.cleanRoom?.specPath;
    if (!spec || !fs.existsSync(path.join(paths.repoRoot, spec))) {
      problems.push(`cleanRoom.specPath ${spec ?? "(none)"} does not exist in the repo`);
    }
  }

  if (m.kind === "extracted") {
    const scan = readJson<LicenceScan>(path.join(paths.licencesDir, `${m.site}.json`));
    if (!scan) {
      problems.push(`no licence scan for ${m.site} (run \`bun run licences --only ${m.site}\`)`);
    } else {
      for (const file of m.sourceFiles ?? []) {
        const entry = scan.files[file];
        if (!entry) problems.push(`sourceFiles ${file} is not in the ${m.site} licence scan`);
        else if (entry.excluded) problems.push(`sourceFiles ${file} is in an excluded folder`);
        else if (!entry.licence || !copyVerdict(entry.licence).canCopyIntoClosedSource) {
          problems.push(`sourceFiles ${file} is ${entry.licence ?? "unlicensed"}: not copyable`);
        }
      }
    }
  }

  for (const t of m.thirdParty ?? []) {
    if (!copyVerdict(t.licence).canCopyIntoClosedSource) {
      problems.push(`thirdParty ${t.package}@${t.version} is ${t.licence}: not copyable`);
    }
  }

  if (m.fixes.length) {
    const ids = partCheckIds(m, paths);
    if (!ids)
      problems.push(`no captured part ${m.site}/${m.screen}/${m.part} to check fixes against`);
    else {
      for (const f of m.fixes) {
        if (!ids.has(f.check)) {
          problems.push(`fix "${f.check}" is not a check recorded for this part`);
        }
      }
    }
  }
  return problems;
}

// Licence classification. Pure string logic: safe in the browser, Workers and build scripts.
import type { LicenceClass } from "./types.ts";

/** What `classifyLicenceText` can conclude from a licence file's text. */
export type LicenceTextClass = "MIT" | "MIT + Commons Clause" | "Commons Clause (other)" | "other";

const MIT_GRANT =
  /Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files \(the "Software"\), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and\/or sell copies/i;
const MIT_RESTRICTION =
  /(except|provided that you do not|may not|must not|shall not)\b(?![^.]*(above copyright notice))/i;

/**
 * Licence text → identifier, for repos where GitHub reports NOASSERTION.
 * MIT verbatim → "MIT"; MIT + Commons Clause with the "as part of an application/website" grant →
 * "MIT + Commons Clause" (allowlisted); any other Commons Clause → its own class.
 */
export function classifyLicenceText(text: string): LicenceTextClass {
  const t = text.replace(/\*\*/g, "").replace(/\s+/g, " ");
  if (/Commons Clause/i.test(t) && /as part of an? (application|website)/i.test(t)) {
    return "MIT + Commons Clause";
  }
  if (/Commons Clause/i.test(t)) return "Commons Clause (other)";
  if (MIT_GRANT.test(t)) {
    // Only the grant itself counts: the warranty disclaimer and the notice clause may say "shall not".
    const grant = (t.split("THE SOFTWARE IS PROVIDED")[0] ?? "").replace(
      /The above copyright notice[^.]*\./i,
      "",
    );
    if (!MIT_RESTRICTION.test(grant)) return "MIT";
  }
  return "other";
}

/** SPDX identifiers treated as OSI-approved for display and filtering. */
export const OSI_LICENCES: ReadonlySet<string> = new Set([
  "MIT",
  "MIT-0",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "MPL-2.0",
  "0BSD",
  "Unlicense",
  "LGPL-2.1",
  "LGPL-3.0",
  "GPL-2.0",
  "GPL-3.0",
  "AGPL-3.0",
  "EPL-2.0",
  "Zlib",
]);

/** Non-OSI licences we accept because their terms allow use inside an application or website. */
export const ALLOWLISTED_LICENCES: ReadonlySet<string> = new Set(["MIT + Commons Clause"]);

const NOT_STATED: ReadonlySet<string> = new Set(["", "NOASSERTION", "NONE"]);

/** An SPDX id (or a `classifyLicenceText` result) → the class used for filtering and badges. */
export function licenceClassOf(licence: string | null | undefined): LicenceClass {
  const id = (licence ?? "").trim();
  if (NOT_STATED.has(id.toUpperCase())) return "not-stated";
  if (OSI_LICENCES.has(id)) return "osi";
  if (ALLOWLISTED_LICENCES.has(id)) return "allowlisted";
  return "other";
}

export interface LicenceInfo {
  licence: string;
  licenceName?: string | null;
  licenceClass: LicenceClass;
}

/** What people read next to a library: its licence name, or a clear "not stated". */
export function licenceLabel(l: LicenceInfo): string {
  return l.licenceClass === "not-stated" ? "Licence not stated" : (l.licenceName ?? l.licence);
}

// ---------------------------------------------------------------------------------------------
// Copying a product's own source into closed-source work (Sites v2: derived, never stored).

/** How a licence treats copying its code into a closed-source product. */
export type CopyPolicy =
  | "permissive"
  | "weak-copyleft"
  | "copyleft"
  | "network-copyleft"
  | "unknown";

export interface CopyVerdict {
  /** True only when copying the code into closed-source work is allowed (with attribution). */
  canCopyIntoClosedSource: boolean;
  policy: CopyPolicy;
  /** One short sentence an agent or a reader can act on. */
  reason: string;
}

const PERMISSIVE: ReadonlySet<string> = new Set([
  "MIT",
  "MIT-0",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "0BSD",
  "Unlicense",
  "Zlib",
  "CC0-1.0",
]);
const WEAK_COPYLEFT: ReadonlySet<string> = new Set([
  "LGPL-2.0",
  "LGPL-2.1",
  "LGPL-3.0",
  "MPL-2.0",
  "EPL-2.0",
]);
const COPYLEFT: ReadonlySet<string> = new Set(["GPL-2.0", "GPL-3.0"]);
const NETWORK_COPYLEFT: ReadonlySet<string> = new Set(["AGPL-3.0", "SSPL-1.0"]);

/** `GPL-3.0-only`, `AGPL-3.0-or-later`, `GPL-2.0+` → their base SPDX id. */
export function baseSpdx(licence: string): string {
  return licence
    .trim()
    .replace(/-(only|or-later)$/i, "")
    .replace(/\+$/, "");
}

/**
 * Whether code from a product licensed `licence` (an SPDX id) may be copied into closed-source
 * work. Conservative: anything not known to be permissive is false. LGPL/MPL/EPL are false too:
 * copied (rather than linked) code stays under its licence, which is the caveat that matters here.
 * Expressions with OR are true when any branch is permissive; AND/WITH need every part to be.
 */
export function copyVerdict(licence: string | null | undefined): CopyVerdict {
  const id = (licence ?? "").trim();
  if (!id || NOT_STATED.has(id.toUpperCase())) {
    return {
      canCopyIntoClosedSource: false,
      policy: "unknown",
      reason: "No licence stated: all rights reserved. Study it, do not copy its code.",
    };
  }
  // Collapse whitespace first so the operator patterns below have no repeated quantifier to
  // backtrack over (polynomial ReDoS on long runs of spaces).
  const expr = (id.startsWith("(") && id.endsWith(")") ? id.slice(1, -1) : id)
    .split(/\s/)
    .filter(Boolean)
    .join(" ");
  if (/ OR /i.test(expr)) {
    const options = expr.split(/ OR /i).map(copyVerdict);
    return options.find((o) => o.canCopyIntoClosedSource) ?? options[0] ?? copyVerdict("");
  }
  if (/ (AND|WITH) /i.test(expr)) {
    const parts = expr.split(/ (?:AND|WITH) /i);
    const verdicts = parts.map((p, i) => (i > 0 && /exception/i.test(p) ? null : copyVerdict(p)));
    const blocking = verdicts.find((v) => v && !v.canCopyIntoClosedSource);
    return blocking ?? verdicts.find((v) => v) ?? copyVerdict("");
  }
  const base = baseSpdx(expr);
  if (PERMISSIVE.has(base)) {
    return {
      canCopyIntoClosedSource: true,
      policy: "permissive",
      reason: `${base}: copying is allowed if you keep the copyright and licence notice.`,
    };
  }
  if (WEAK_COPYLEFT.has(base)) {
    return {
      canCopyIntoClosedSource: false,
      policy: "weak-copyleft",
      reason: `${base}: copied code stays ${base} (and must be offered as source); rebuild it instead.`,
    };
  }
  if (COPYLEFT.has(base)) {
    return {
      canCopyIntoClosedSource: false,
      policy: "copyleft",
      reason: `${base}: copying would make the whole product ${base}. Study the behaviour, write your own.`,
    };
  }
  if (NETWORK_COPYLEFT.has(base)) {
    return {
      canCopyIntoClosedSource: false,
      policy: "network-copyleft",
      reason: `${base}: copying binds even a hosted product to publish its source. Study the behaviour, write your own.`,
    };
  }
  return {
    canCopyIntoClosedSource: false,
    policy: "unknown",
    reason: `${base}: not a licence we have classified. Treat it as no permission to copy.`,
  };
}

/** The flag pages and agents show next to a product's source. */
export function canCopyIntoClosedSource(licence: string | null | undefined): boolean {
  return copyVerdict(licence).canCopyIntoClosedSource;
}

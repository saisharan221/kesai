// find_teardown ranking: a free-text query ("command menu like Twenty's but lighter") against
// every approved part of every live site. Plain token scoring with named reasons, so an agent can
// see why a part ranked where it did; no embeddings, nothing to drift.

import { copyVerdict, midSentence, typeLabel, withArticle } from "@cc/core";
import type { PartRecord, SiteRecord } from "../sites.ts";

export interface Candidate {
  site: SiteRecord;
  part: PartRecord;
}

/** What the query asks for beyond the part itself. */
export interface QueryIntent {
  tokens: string[];
  /** Site slugs the query names ("like Twenty's"). */
  sites: string[];
  lighter: boolean;
  accessible: boolean;
  /** Wants code it can ship in a closed-source app ("mit", "permissive", "copy"). */
  permissive: boolean;
}

export interface Ranked extends Candidate {
  score: number;
  why: string[];
}

const STOP = new Set(
  "a an the and or but like similar to of for with in on my our me i want need something one that this as is its it's which please than more less".split(
    " ",
  ),
);
const LIGHTER = /\b(light(er|weight)?|small(er)?|minimal|lean(er)?|simple(r)?|tiny|fewer deps)\b/;
const ACCESSIBLE = /\b(a11y|accessible|accessibility|keyboard|screen ?reader|aria)\b/;
const PERMISSIVE = /\b(mit|permissive|apache|copy|closed[- ]source|commercial|proprietary)\b/;

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/'s\b/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
}

export function parseQuery(query: string, sites: readonly SiteRecord[]): QueryIntent {
  const q = query.toLowerCase();
  const named = sites.filter((s) => {
    const names = [s.slug, s.name.toLowerCase()];
    return names.some((n) => new RegExp(`\\b${n.replace(/[^a-z0-9]+/g, "[^a-z0-9]*")}\\b`).test(q));
  });
  const siteWords = new Set(named.flatMap((s) => tokenize(`${s.slug} ${s.name}`)));
  const modifierWords = new Set(
    tokenize(
      "lighter lightweight light smaller small minimal lean leaner simple simpler tiny accessible accessibility a11y keyboard aria mit permissive apache copy closed source commercial proprietary",
    ),
  );
  return {
    tokens: tokenize(query).filter((w) => !siteWords.has(w) && !modifierWords.has(w)),
    sites: named.map((s) => s.slug),
    lighter: LIGHTER.test(q),
    accessible: ACCESSIBLE.test(q),
    permissive: PERMISSIVE.test(q),
  };
}

function hits(tokens: readonly string[], text: string): string[] {
  const words = new Set(tokenize(text));
  return tokens.filter(
    (t) => words.has(t) || [...words].some((w) => w.startsWith(t) && t.length >= 4),
  );
}

/** Score one part. Exported for tests; `rank` is the entry point. */
export function scorePart(c: Candidate, intent: QueryIntent, type?: string): Ranked {
  const { part, site } = c;
  const why: string[] = [];
  let score = 0;

  if (type) {
    if (part.componentType !== type) return { ...c, score: -1, why: ["different component type"] };
    score += 4;
    why.push(`is ${withArticle(midSentence(typeLabel(type)))}`);
  }
  const typeHits = hits(intent.tokens, `${part.componentType} ${typeLabel(part.componentType)}`);
  if (typeHits.length) {
    score += 3 * typeHits.length;
    if (!type) why.push(`type matches “${typeHits.join(" ")}”`);
  }
  const labelHits = hits(intent.tokens, part.label).filter((t) => !typeHits.includes(t));
  if (labelHits.length) {
    score += 2 * labelHits.length;
    why.push(`label matches “${labelHits.join(" ")}”`);
  }
  const notesText = [
    part.notes ?? "",
    ...part.matches.flatMap((m) => [...(m.diff?.same ?? []), ...(m.diff?.differs ?? [])]),
  ].join(" ");
  const noteHits = hits(intent.tokens, notesText).filter(
    (t) => !typeHits.includes(t) && !labelHits.includes(t),
  );
  if (noteHits.length) {
    score += 0.5 * noteHits.length;
    why.push(`notes mention “${noteHits.join(" ")}”`);
  }
  if (score === 0 && intent.tokens.length) return { ...c, score: 0, why: ["no words in common"] };

  if (intent.sites.includes(site.slug)) {
    score += 3;
    why.push(`from ${site.name}, which the query names`);
  }
  if (part.kit) {
    score += 1.5;
    why.push(`installable kit (${part.kit.kind})`);
  }
  const v = part.verification;
  if (v?.behaviour.total) {
    const ratio = v.behaviour.passed / v.behaviour.total;
    score += ratio;
    why.push(`kit passes ${v.behaviour.passed}/${v.behaviour.total} behaviour checks`);
  }
  if (intent.accessible) {
    const kb = part.a11y?.keyboard ?? [];
    const fixes = part.kit?.fixes.length ?? 0;
    if (fixes) {
      score += 1;
      why.push(`kit fixes ${fixes} of the original's a11y failures`);
    } else if (kb.length && kb.every((k) => k.pass)) {
      score += 1;
      why.push("original passes every keyboard check");
    }
  }
  if (intent.permissive) {
    const kitOk = part.kit ? copyVerdict(part.kit.licence).canCopyIntoClosedSource : false;
    const origOk = copyVerdict(site.licence).canCopyIntoClosedSource;
    if (kitOk || origOk) {
      score += 1;
      why.push(kitOk ? `kit is ${part.kit?.licence}` : `original is ${site.licence}`);
    }
  }
  if (intent.lighter && part.kit?.kind === "rebuild") {
    // A rebuild carries only what the part needs, not the product's own dependencies.
    score += 0.5;
    why.push("rebuild kit: no dependency on the product's own packages");
  }
  return { ...c, score: Math.round(score * 100) / 100, why };
}

export function rank(
  candidates: readonly Candidate[],
  intent: QueryIntent,
  type?: string,
  limit = 5,
): Ranked[] {
  return candidates
    .map((c) => scorePart(c, intent, type))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.part.label.localeCompare(b.part.label))
    .slice(0, limit);
}

// What `bun run review` stands on: which parts still need a person, the evidence for each of the 13
// checks, and writing the decision into site.json. Nothing here ticks a check or signs a part for
// anyone: an approval holds exactly what the reviewer sent, and is only saved if the gate passes.
import { midSentence, typeLabel } from "@cc/core";
import {
  copyVerdict,
  type PartState,
  type PartStatus,
  REVIEW_CHECKLIST,
  REVIEW_CHECKLIST_KEYS,
  type ReviewChecklistKey,
  type ScreenVariant,
  specsDigest,
} from "@cc/core/sites";
import { z } from "zod";
import { siteThemes } from "./build.ts";
import {
  checkSite,
  loadSite,
  type Part,
  type Screen,
  type Site,
  saveSite,
  screenSourceUrl,
} from "./content.ts";
import { gateSite } from "./gate.ts";
import { licencesDirFor, readLicenceRecord } from "./licences.ts";
import { CONTENT_DIR } from "./paths.ts";
import { attachRecords, loadTeardowns, type RecordDirs } from "./records.ts";

export interface Found {
  site: Site;
  screen: Screen;
  part: Part;
}

/**
 * Every part that can be installed, by `<site>/<part>`, with its kit and verification attached.
 * Hidden ones only when asked for.
 */
export function installableParts(
  sites: readonly Site[] = loadTeardowns(),
  { hidden = false } = {},
): Map<string, Found> {
  const found = new Map<string, Found>();
  for (const site of [...sites].sort((a, b) => a.position - b.position)) {
    for (const screen of site.screens) {
      for (const part of screen.parts) {
        if (part.kit && (hidden || part.status !== "hidden")) {
          found.set(`${site.slug}/${part.slug}`, { site, screen, part });
        }
      }
    }
  }
  return found;
}

/** The parts to go through: the shortlist first, one product, or all of them. */
export function reviewQueue(
  shortlist: readonly string[],
  parts: ReadonlyMap<string, Found>,
  pick: { site?: string; all?: boolean } = {},
): string[] {
  const first = shortlist.filter((id) => parts.has(id));
  if (!pick.all && !pick.site) return first;
  const rest = [...parts.keys()].filter((id) => !first.includes(id));
  const all = [...first, ...rest];
  return pick.site ? all.filter((id) => id.startsWith(`${pick.site}/`)) : all;
}

export interface QueueItem {
  id: string;
  label: string;
  product: string;
  status: PartStatus;
  by: string | null;
  /** Why it was left as a draft, if someone said so. */
  note: string | null;
}

export function queueItem(id: string, { site, part }: Found): QueueItem {
  return {
    id,
    label: part.label,
    product: site.name,
    status: part.status,
    by: part.review?.by ?? null,
    note: part.review?.note ?? null,
  };
}

export interface Evidence extends QueueItem {
  summary: string | null;
  states: { state: PartState; variants: ScreenVariant[]; note: string | null }[];
  /** How close the installed part is to the original, per state and variant (0 to 1). */
  match: { state: PartState; variant: ScreenVariant; score: number }[];
  screenTitle: string;
  seed: string | null;
  role: string | null;
  /** Each keyboard check, on the product's own part and on the one people install. */
  keyboard: { check: string; original: boolean | null; installed: boolean | null; note?: string }[];
  source: { url: string; path: string; line: number; component: string } | null;
  builtWith: { name: string; tag: string; url: string | null; note: string | null } | null;
  licence: {
    product: string;
    version: string;
    repo: string;
    /** The repository at the captured release. */
    tree: string;
    verdict: string;
    installed: string;
    ownCode: boolean;
    credit: string;
  };
  notes: string | null;
  /** Sizes, spacing and colours read from the running screen, one line each. */
  measured: string[];
  colours: { name: string; value: string }[];
  matches: {
    id: string;
    grade: string | null;
    same: string[];
    missing: string[];
    differs: string[];
  }[];
  noMatch: string | null;
  /** What each check says about this part, in plain words, and the rule behind it. */
  checks: Record<ReviewChecklistKey, { says: string; rule: string }>;
}

const list = (words: readonly string[]) =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;

/** What a browser reports for an element that has no role of its own. */
const roleless = /^(none|generic|presentation)$/;

/** The 13 checks as statements about this part. A person says whether each one is true. */
export function statements({ site, screen, part }: Found): Record<ReviewChecklistKey, string> {
  const type = midSentence(typeLabel(part.type));
  const states = (part.states ?? []).map((s) => s.state);
  const graded = part.matches.filter((m) => m.grade);
  const mayCopy = copyVerdict(site.licence).canCopyIntoClosedSource;
  return {
    "type-correct": `It is ${/^[aeiou]/i.test(type) ? "an" : "a"} ${type}, not something that only looks like one.`,
    "box-tight": "The pictures show the whole part and nothing of what is next to it.",
    "no-personal-data": "No real names, faces, emails or customer data are readable.",
    "seed-fictional": "Every company, person and logo in the pictures is made up.",
    "states-seen": states.length
      ? `Each state shows in its pictures: ${list(states)}.`
      : "No state is listed.",
    "a11y-tried": part.a11y
      ? `I tried the keys myself, and the results are right. Browsers ${roleless.test(part.a11y.role) ? "see no role on it" : `see it as a “${part.a11y.role}”`}.`
      : "No keyboard checks are recorded.",
    "source-opened": part.source
      ? `The source link opens on ${part.source.component}, at release ${site.version?.tag ?? "?"}.`
      : "No source is recorded.",
    "built-with-sourced": part.builtWith
      ? `The proof for “${part.builtWith.name}” says so.`
      : "Nothing is claimed about what it is built with.",
    "licence-right": `${site.name} ${site.version?.tag ?? ""} is ${site.licence ?? "of an unknown licence"}, so its own code ${mayCopy ? "may" : "may not"} go into closed source.`,
    "specs-sane": `The sizes and colours fit the picture of “${screen.title}”.`,
    "notes-mechanism": "The notes say how it is made, not how good it is.",
    "grades-honest": part.noMatch
      ? "It is true that nothing in the catalogue comes close."
      : `The ${graded.length === 1 ? "grade fits" : `${graded.length} grades fit`} what they mean.`,
    "diff-concrete": "Every difference names something you can check.",
  };
}

export function evidence(id: string, found: Found): Evidence {
  const { site, screen, part } = found;
  const { kit, verification, a11y, source, builtWith } = part;
  if (!kit || !site.version || !site.repo) throw new Error(`${id} can't be installed`);
  const results = (checks?: readonly { id: string; pass: boolean; note?: string }[]) =>
    new Map(checks?.map((c) => [c.id, c]) ?? []);
  const installed = results(verification?.behaviour.checks);
  const original = results(verification?.original?.behaviour.checks);
  const says = statements(found);
  const palette = Object.entries(screen.specs?.palette ?? {});
  return {
    ...queueItem(id, found),
    summary: part.summary ?? null,
    states: (part.states ?? []).map((s) => ({
      state: s.state,
      variants: [...s.variants],
      note: s.note ?? null,
    })),
    match: (verification?.visual?.perState ?? []).map((s) => ({
      state: s.state,
      variant: s.variant,
      score: s.score,
    })),
    screenTitle: screen.title,
    seed: site.seed?.description ?? null,
    role: a11y?.role ?? null,
    keyboard: (a11y?.keyboard ?? []).map((k) => {
      const note = original.get(k.id ?? "")?.note ?? k.note;
      return {
        check: k.check,
        original: original.get(k.id ?? "")?.pass ?? k.pass,
        installed: installed.get(k.id ?? "")?.pass ?? null,
        ...(note ? { note } : {}),
      };
    }),
    source: source
      ? { url: source.url, path: source.path, line: source.line, component: source.component }
      : null,
    builtWith: builtWith
      ? {
          name: builtWith.name,
          tag: builtWith.tag,
          url: builtWith.url ?? null,
          note: builtWith.note ?? null,
        }
      : null,
    licence: {
      product: site.licence ?? "none stated",
      version: site.version.tag,
      repo: site.repo,
      tree: screenSourceUrl(site, screen),
      verdict: copyVerdict(site.licence).reason,
      installed: kit.licence,
      ownCode: kit.kind === "extracted",
      credit: kit.credit,
    },
    notes: part.notes,
    measured: specsDigest(screen.specs)?.split(" · ") ?? [],
    colours: palette.flatMap(([name, value]) => (value ? [{ name, value }] : [])),
    matches: part.matches.map((m) => ({
      id: m.id,
      grade: m.grade ?? null,
      same: m.diff?.same ?? [],
      missing: m.diff?.missing ?? [],
      differs: m.diff?.differs ?? [],
    })),
    noMatch: part.noMatch?.reason ?? null,
    checks: Object.fromEntries(
      REVIEW_CHECKLIST_KEYS.map((k) => [k, { says: says[k], rule: REVIEW_CHECKLIST[k] }]),
    ) as Evidence["checks"],
  };
}

const note = z.string().trim().max(300);

export const decisionSchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("approve"),
      id: z.string(),
      by: z.string().trim().min(2, "Say who you are first.").max(60),
      ticked: z.array(z.string()),
    })
    .strict(),
  z.object({ action: z.literal("draft"), id: z.string(), note: note.optional() }).strict(),
  z
    .object({
      action: z.literal("hide"),
      id: z.string(),
      note: note.min(1, "Say why it is hidden."),
    })
    .strict(),
  z.object({ action: z.literal("undo"), id: z.string() }).strict(),
]);
export type Decision = z.infer<typeof decisionSchema>;

/** A decision that can't be saved, with the reasons to show. */
export class Refused extends Error {
  constructor(readonly reasons: string[]) {
    super(reasons.join(" "));
  }
}

type Verdict = Pick<Part, "status" | "review">;

/** Saves decisions into `content/<site>/site.json`, and can take back the ones made since it began. */
export class Approvals {
  private before = new Map<string, Verdict>();
  constructor(
    private contentDir = CONTENT_DIR,
    private dirs: RecordDirs = {},
  ) {}

  async decide(decision: Decision, now = new Date()): Promise<QueueItem> {
    const [slug = "", partSlug = ""] = decision.id.split("/");
    const themes = await siteThemes(loadSite(slug, this.contentDir), this.contentDir);
    // Read, change and write without waiting in between, so nothing else is overwritten.
    const site = loadSite(slug, this.contentDir);
    const hits = site.screens.flatMap((screen) =>
      screen.parts.filter((p) => p.slug === partSlug).map((part) => ({ screen, part })),
    );
    const [hit] = hits;
    if (!hit || hits.length > 1) throw new Refused([`There is no single part ${decision.id}.`]);
    const { screen, part } = hit;
    if (decision.action === "hide" && site.hero === `${screen.slug}/${part.slug}`) {
      throw new Refused([
        `${part.label} is the cover of ${site.name}. Give “hero” in site.json another part first.`,
      ]);
    }
    const had: Verdict = { status: part.status, review: part.review };
    Object.assign(part, this.verdict(decision, had, now));
    if (part.review === undefined) delete part.review;

    if (part.status === "approved") {
      const where = `${screen.slug}/${part.slug}`;
      const dirs = { ...this.dirs, content: this.contentDir };
      const licences = readLicenceRecord(slug, licencesDirFor(this.contentDir));
      const gate = gateSite(attachRecords(site, dirs), themes, licences).find(
        (r) => r.id === where,
      );
      const problems = checkSite(site, this.contentDir).filter((p) =>
        p.message.startsWith(`${where}: `),
      );
      const reasons = [
        ...(gate?.failures ?? []).map((f) => f.message),
        ...problems.map((p) => p.message),
      ];
      if (reasons.length) throw new Refused(reasons);
    }
    try {
      saveSite(site, this.contentDir);
    } catch (error) {
      throw new Refused([error instanceof Error ? error.message : String(error)]);
    }
    if (decision.action === "undo") this.before.delete(decision.id);
    else if (!this.before.has(decision.id)) this.before.set(decision.id, had);
    return queueItem(decision.id, { site, screen, part });
  }

  private verdict(decision: Decision, had: Verdict, now: Date): Verdict {
    switch (decision.action) {
      case "approve": {
        const open = REVIEW_CHECKLIST_KEYS.filter((k) => !decision.ticked.includes(k));
        if (open.length) throw new Refused([`Not ticked yet: ${open.join(", ")}.`]);
        const checklist = Object.fromEntries(REVIEW_CHECKLIST_KEYS.map((k) => [k, true]));
        return {
          status: "approved",
          review: { checklist, by: decision.by, at: now.toISOString() },
        };
      }
      case "draft":
        return { status: "draft", review: decision.note ? { note: decision.note } : undefined };
      case "hide":
        return { status: "hidden", review: { note: decision.note } };
      case "undo":
        return (
          this.before.get(decision.id) ??
          (had.status === "approved" ? { status: "draft", review: undefined } : had)
        );
    }
  }
}

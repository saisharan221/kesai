// The selected part, read top to bottom in the order people ask: what it is, where it lives in the
// source (and whether they may copy it), how it behaves, then the closest installable match with
// its grade, a same-scale side-by-side and what differs. "Build it like this" is the one primary
// action. v1 parts (no teardown) keep the same order and skip what they don't have.
import { acquire, type CompareEntry, releaseSlot, THUMB_CAPTURE_WIDTH } from "@cc/core";
import { BUILT_WITH_LABELS, type BuiltWithClaim, buildPartPrompt } from "@cc/core/sites";
import { button, cn, Icon, iconButton } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { PREVIEW_SANDBOX } from "../../lib/preview-sandbox.ts";
import { canonicalUrl } from "../../lib/seo.ts";
import { site as siteConfig } from "../../lib/site.ts";
import type { MatchEntry, PartView } from "../../lib/sites.server.ts";
import { captureDate, sitePath } from "../../lib/sites.ts";
import { copyText } from "../../lib/store.ts";
import {
  type GradedMatch,
  gradeOf,
  type PartA11y,
  pickVariant,
  shortCommit,
  stateLabel,
  type TeardownSite,
} from "../../lib/teardown.ts";
import { LibMark, previewSrc } from "../CompareGrid.tsx";
import { CAPTURE_SCALE } from "./Crop.tsx";
import { GradeBadge, LicenceNote, PassMark, SourceLink } from "./Teardown.tsx";
import { useDocumentTheme } from "./useDocumentTheme.ts";

const EVIDENCE_TIP: Record<BuiltWithClaim["tag"], string> = {
  confirmed: "From a primary source: the product's own code, design system or blog",
  likely: "From indirect evidence, such as class names in the page or older open code",
  own: "Designed in house, with no public code",
};

const EVIDENCE_TONE: Record<BuiltWithClaim["tag"], string> = {
  confirmed: "text-accent-ink",
  likely: "text-fg-muted",
  own: "text-fg-subtle",
};

/** "@grafana/ui  Confirmed": the name links to the evidence; the word says how sure we are. */
export function Claim({ claim, size = "sm" }: { claim: BuiltWithClaim; size?: "sm" | "meta" }) {
  const name = (
    <span className={cn("font-medium text-fg", size === "sm" ? "text-sm" : "text-meta")}>
      {claim.name}
    </span>
  );
  return (
    <span className="inline-flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
      {claim.url ? (
        <a
          href={claim.url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-h-6 min-w-0 items-center gap-1 underline decoration-transparent underline-offset-4 transition-colors hover:decoration-line-strong"
          title={`Source: ${claim.url}`}
        >
          {name}
          <Icon name="arrowUpRight" size={12} className="shrink-0 self-center text-fg-subtle" />
        </a>
      ) : (
        name
      )}
      <span className={cn("text-meta", EVIDENCE_TONE[claim.tag])} title={EVIDENCE_TIP[claim.tag]}>
        {BUILT_WITH_LABELS[claim.tag]}
      </span>
    </span>
  );
}

function CopyInstall({ entry: e }: { entry: CompareEntry }) {
  if (!e.install) return null;
  return (
    <div className="flex h-10 w-full min-w-0 items-center gap-2 rounded-full bg-surface-2 pr-1 pl-4">
      <code className="min-w-0 flex-1 truncate font-mono text-meta text-fg-muted" title={e.install}>
        {e.install}
      </code>
      <button
        type="button"
        onClick={() => copyText(e.install, "Install command copied")}
        className={button("ghost", "sm", "shrink-0 text-fg")}
        data-tip="Copy the install command"
      >
        <Icon name="copy" size={14} />
        Copy
      </button>
    </div>
  );
}

/** Section heading inside the part: one size, sentence case, never above another heading. */
function H3({ id, children }: { id?: string; children: string }) {
  return (
    <h3 id={id} className="text-meta font-medium text-fg-subtle">
      {children}
    </h3>
  );
}

// ---------------------------------------------------------------------------------------------
// Details column: what it is, where it lives, how it behaves.

/** axe-core's result for the part: the count, and (collapsed) each violated rule with its impact. */
function AxeSummary({ a11y }: { a11y: PartA11y }) {
  const axe = a11y.axe;
  const count = axe?.violations ?? null;
  const rules = axe?.rules ?? [];
  const headline =
    count === null
      ? "Axe not run yet"
      : count === 0
        ? "No axe violations"
        : `${count} axe ${count === 1 ? "violation" : "violations"}`;
  const meta = (
    <span className="text-fg-subtle">
      Role <code className="font-mono text-meta text-fg-muted">{a11y.role}</code>
      {axe && <>, checked {captureDate(axe.checkedAt)}</>}
    </span>
  );
  if (!rules.length)
    return (
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-item bg-surface p-3 text-meta">
        <span className="font-medium text-fg">{headline}</span>
        {meta}
      </p>
    );
  return (
    <details className="group/axe rounded-item bg-surface text-meta">
      <summary className="flex min-h-6 cursor-pointer list-none flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-item p-3 outline-offset-2 [&::-webkit-details-marker]:hidden">
        <span className="inline-flex items-center gap-1.5 font-medium text-fg">
          <Icon
            name="chevronRight"
            size={13}
            className="shrink-0 self-center text-fg-subtle transition-transform duration-150 group-open/axe:rotate-90"
          />
          {headline}
        </span>
        {meta}
      </summary>
      <ul className="flex flex-col gap-2.5 px-3 pb-3 pl-8">
        {rules.map((r) => (
          <li key={r.id}>
            <span className="text-fg">{r.help ?? r.id}</span>
            <span className="block text-fg-subtle">
              {stateLabel(r.impact)}, {r.nodes} {r.nodes === 1 ? "element" : "elements"},{" "}
              <a
                href={`https://dequeuniversity.com/rules/axe/latest/${r.id}`}
                target="_blank"
                rel="noreferrer noopener"
                className="font-mono underline decoration-line-strong underline-offset-4 hover:text-fg"
              >
                {r.id}
              </a>
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Behaviour({ a11y }: { a11y: PartA11y }) {
  const passed = a11y.keyboard.filter((k) => k.pass).length;
  return (
    <section aria-labelledby="part-behaviour" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <H3 id="part-behaviour">Keyboard and screen readers</H3>
        <span className="text-meta text-fg-subtle tabular-nums">
          {passed} of {a11y.keyboard.length} pass
        </span>
      </div>
      <ul className="flex flex-col gap-2 text-sm">
        {a11y.keyboard.map((k) => (
          <li key={k.check}>
            <PassMark pass={k.pass}>
              {k.check}
              {k.note && <span className="block text-meta text-fg-muted">{k.note}</span>}
            </PassMark>
          </li>
        ))}
      </ul>
      <AxeSummary a11y={a11y} />
    </section>
  );
}

/** Appends what a teardown knows (states, what to change, the licence) to the base prompt. */
function teardownPrompt(base: string, part: PartView, site: TeardownSite | null, siteName: string) {
  const t = part.teardown;
  if (!t) return base;
  const best = part.matches[0];
  const g = best ? gradeOf(t, best.id) : null;
  const lines = [base, ""];
  if (g?.diff.missing.length) lines.push(`Add what it lacks: ${g.diff.missing.join("; ")}.`);
  if (g?.diff.differs.length) lines.push(`Change: ${g.diff.differs.join("; ")}.`);
  if (t.noMatch) lines.push(`No installable component fits: ${t.noMatch.reason}`);
  lines.push(`Cover these states: ${t.states.map((s) => s.state).join(", ")}.`);
  const failing = t.a11y?.keyboard.filter((k) => !k.pass) ?? [];
  const rules = t.a11y?.axe?.rules ?? [];
  if (rules.length)
    lines.push(`Avoid the original's axe violations: ${rules.map((r) => r.id).join(", ")}.`);
  if (failing.length)
    lines.push(`Do better than the original here: ${failing.map((k) => k.check).join("; ")}.`);
  if (site && !site.copy.canCopyIntoClosedSource)
    lines.push(
      `${siteName} is ${site.licence}: read its source for behaviour, but don't copy its code into this project.`,
    );
  return lines.join("\n");
}

export interface PartDetailsProps {
  siteSlug: string;
  siteName: string;
  siteUrl: string;
  site: TeardownSite | null;
  part: PartView;
}

export function PartDetails({ siteSlug, siteName, siteUrl, site, part }: PartDetailsProps) {
  const t = part.teardown;
  const prompt = () =>
    teardownPrompt(
      buildPartPrompt({
        site: siteName,
        siteUrl,
        label: part.label,
        componentType: part.type,
        notes: part.notes,
        builtWith: part.builtWith,
        matches: part.matches.map((m) => ({
          library: m.library,
          title: m.title,
          install: m.install || null,
          licence: m.licence,
        })),
        kesaiUrl: canonicalUrl(siteConfig.SITE_URL, sitePath(siteSlug, part.key)),
      }),
      part,
      site,
      siteName,
    );

  return (
    <section aria-labelledby="part-title" className="flex min-w-0 flex-col gap-7">
      <header className="flex flex-col items-start gap-3">
        <h2
          id="part-title"
          className="text-2xl leading-tight font-medium tracking-[-0.03em] text-fg"
        >
          {part.label}
        </h2>
        <p className="-mt-1.5 text-meta text-fg-subtle">
          <Link
            to="/compare/$type"
            params={{ type: part.type }}
            className="inline-flex min-h-6 items-center text-fg-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
            title={`Compare every ${part.typeLabel.toLowerCase()}`}
          >
            {part.typeLabel}
          </Link>
          {t?.gate?.pass && <>, reviewed {captureDate(t.review?.at ?? t.gate.checkedAt)}</>}
        </p>
        {part.notes && <p className="text-sm leading-relaxed text-fg-muted">{part.notes}</p>}
        <button
          type="button"
          className={button("accent", "md", "mt-1")}
          data-tip="Copies a prompt for Claude or Cursor: this part, the match to install, what to change and the states to cover"
          onClick={() => copyText(prompt(), "Prompt copied")}
        >
          <Icon name="copy" size={15} />
          Build it like this
        </button>
      </header>

      <section aria-labelledby="part-source" className="flex flex-col gap-3">
        <H3 id="part-source">{`Where it lives in ${siteName}`}</H3>
        {t ? (
          <dl className="flex flex-col gap-3 text-sm">
            <div className="min-w-0">
              <dt className="sr-only">Source</dt>
              <dd>
                <SourceLink source={t.source} />
              </dd>
            </div>
            {site && (
              <div className="min-w-0">
                <dt className="sr-only">Licence</dt>
                <dd className="flex flex-col">
                  <LicenceNote licence={site.licence} copy={site.copy} />
                  <a
                    href={`${site.repo}/tree/${site.version.commit}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="truncate py-0.5 pl-5 text-meta text-fg-subtle hover:text-fg"
                    title="The commit this teardown was captured from"
                  >
                    {site.version.tag} at {shortCommit(site.version.commit)}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        ) : part.builtWith ? (
          <div>
            <Claim claim={part.builtWith} />
            {part.builtWith.note && (
              <p className="mt-1 text-meta text-fg-muted">{part.builtWith.note}</p>
            )}
          </div>
        ) : (
          <p className="text-sm text-fg-muted">Not traced to its source yet.</p>
        )}
      </section>

      {t?.a11y && <Behaviour a11y={t.a11y} />}
    </section>
  );
}

// ---------------------------------------------------------------------------------------------
// Match section: grade, same-scale side-by-side, diff, other candidates.

/**
 * The real part and the match at one shared scale: the part fits its pane at no more than its
 * real size, and the preview is drawn at that same scale, centred, so sizes compare honestly.
 * Thumbnail first; the live preview loads only when asked, inside the live-frame budget.
 */
/** The match capture is wider than the pane at shared scale: fade what the pane cuts off (a
 * full-width trigger, say) into the stage instead of ending it in hard bands at the edges. */
const EDGE_FADE: CSSProperties = {
  maskImage:
    "linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)",
  maskComposite: "intersect",
};

function SameScale({
  part,
  entry: e,
  siteName,
  right,
}: {
  part: PartView;
  entry: MatchEntry | null;
  siteName: string;
  /** Replaces the match pane (the "no match" state). */
  right?: React.ReactNode;
}) {
  const paneRef = useRef<HTMLDivElement>(null);
  const matchRef = useRef<HTMLDivElement>(null);
  const [pane, setPane] = useState({ w: 0, h: 0 });
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const theme = useDocumentTheme();
  const dark = theme === "dark";
  const slot = e ? `site:${part.key}:${e.id}` : "";

  useEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([r]) =>
      setPane({ w: r?.contentRect.width ?? 0, h: r?.contentRect.height ?? 0 }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    setLive(false);
    setReady(false);
    return () => {
      if (slot) releaseSlot(slot);
    };
  }, [slot]);

  const states = part.teardown?.states ?? [];
  const rep = states.find((s) => s.state === "open") ?? states[0];
  const v = rep
    ? pickVariant(rep, { dark, phone: false })
    : part.crop
      ? {
          image: dark && part.crop.dark ? part.crop.dark : part.crop.light,
          width: part.crop.width,
          height: part.crop.height,
        }
      : null;
  const realW = v ? v.width / CAPTURE_SCALE : 0;
  const realH = v ? v.height / CAPTURE_SCALE : 0;
  const k =
    pane.w && realW ? Math.min(1, (pane.w - 48) / realW, (pane.h - 48) / Math.max(realH, 1)) : 0;
  const pct = Math.round(k * 100);

  const src = e ? previewSrc(e.path, { mode: theme }) : "";
  const thumb = e ? (dark ? e.card.dark || e.card.light : e.card.light) : "";
  const tone = e?.tone
    ? ({ "--tone-dark": e.tone.dark, "--tone-light": e.tone.light } as CSSProperties)
    : undefined;
  const frameW = THUMB_CAPTURE_WIDTH;
  const frameH = Math.round(THUMB_CAPTURE_WIDTH * 0.625);
  const goLive = () => {
    const el = matchRef.current;
    if (!el || !src) return;
    const evict = () => {
      setLive(false);
      setReady(false);
    };
    if (acquire(slot, el, evict, true)) setLive(true);
  };
  const centred = (w: number, h: number): CSSProperties => ({
    width: w,
    height: h,
    left: "50%",
    top: "50%",
    transform: `translate(-50%, -50%) scale(${k})`,
  });

  const caption = "mb-2 flex min-w-0 items-baseline justify-between gap-3 text-meta";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <figure className="min-w-0">
        <figcaption className={caption}>
          <span className="truncate font-medium text-fg">{siteName}</span>
          {pct > 0 && (
            <span className="shrink-0 text-fg-subtle tabular-nums">{pct}% of real size</span>
          )}
        </figcaption>
        <div
          ref={paneRef}
          className={cn(
            "relative aspect-[4/3] overflow-hidden rounded-card bg-stage shadow-tile",
            tone && "tone-stage",
          )}
          style={tone}
        >
          {v && k > 0 && (
            <img
              src={v.image}
              alt={`${siteName} ${part.label}`}
              decoding="async"
              className="absolute max-w-none origin-center rounded-[6px]"
              style={centred(realW, realH)}
            />
          )}
        </div>
      </figure>
      <figure className="min-w-0">
        {right ?? (
          <>
            <figcaption className={caption}>
              <span className="truncate font-medium text-fg">{e?.library}</span>
              <span className="shrink-0 text-fg-subtle">{live ? "Live" : "Same scale"}</span>
            </figcaption>
            <div
              ref={matchRef}
              className="tone-stage relative aspect-[4/3] overflow-hidden rounded-card bg-stage shadow-tile"
              style={tone}
            >
              {e && thumb && k > 0 && (
                <div
                  className={cn(
                    "absolute inset-0 transition-opacity duration-300",
                    ready && "opacity-0",
                  )}
                  style={EDGE_FADE}
                >
                  <img
                    src={thumb}
                    alt={`${e.library} ${e.title}`}
                    decoding="async"
                    className="absolute max-w-none origin-center"
                    style={centred(frameW, frameH)}
                  />
                </div>
              )}
              {live && src && k > 0 && (
                <iframe
                  src={src}
                  title={`${e?.library} ${e?.title}, live preview`}
                  sandbox={PREVIEW_SANDBOX}
                  onLoad={() => setReady(true)}
                  className={cn(
                    "absolute origin-center border-0 transition-opacity duration-300",
                    ready ? "opacity-100" : "opacity-0",
                  )}
                  style={centred(frameW, frameH)}
                />
              )}
              {src && !live && (
                <button
                  type="button"
                  onClick={goLive}
                  className={button("primary", "sm", "absolute right-3 bottom-3 shadow-tile")}
                  data-tip="Load the real component here and try it"
                >
                  <Icon name="play" size={12} />
                  Try live
                </button>
              )}
              {live && !ready && (
                <span className="absolute right-3 bottom-3 inline-flex h-8 items-center rounded-full bg-surface-2 px-3 text-meta text-fg-muted shadow-tile">
                  Loading live
                </span>
              )}
            </div>
          </>
        )}
      </figure>
    </div>
  );
}

const DIFF_COLUMNS = [
  { key: "same", label: "Same", icon: "check" },
  { key: "missing", label: "Missing", icon: "x" },
  { key: "differs", label: "Differs", icon: "arrowRight" },
] as const;

function Diff({ graded }: { graded: GradedMatch }) {
  return (
    <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-3">
      {DIFF_COLUMNS.map((c) => {
        const items = graded.diff[c.key];
        return (
          <div key={c.key} className="min-w-0">
            <dt className="flex items-baseline gap-2 text-meta font-medium text-fg">
              {c.label}
              <span className="text-fg-subtle tabular-nums">{items.length}</span>
            </dt>
            {items.length ? (
              items.map((item) => (
                <dd key={item} className="mt-2 flex gap-2 text-sm text-fg-muted">
                  <Icon
                    name={c.icon}
                    size={13}
                    className={cn(
                      "mt-[3px] shrink-0",
                      c.key === "same" ? "text-ok" : "text-fg-subtle",
                    )}
                  />
                  {item}
                </dd>
              ))
            ) : (
              <dd className="mt-2 text-sm text-fg-subtle">Nothing</dd>
            )}
          </div>
        );
      })}
    </dl>
  );
}

function CandidateBody({ entry: e, graded }: { entry: MatchEntry; graded: GradedMatch | null }) {
  return (
    <>
      <LibMark name={e.library} logo={e.logo} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-fg">{e.library}</span>
        <span
          className="block truncate text-meta text-fg-subtle"
          title={`${e.title}, ${e.licence}`}
        >
          {e.title}, {e.licence}
        </span>
      </span>
      {graded && <GradeBadge grade={graded.grade} />}
    </>
  );
}

/**
 * The installable candidates, best first (the order `get_site` ranks them). With more than one,
 * they're a radio group: picking one swaps the side-by-side and the diff to it.
 */
function Candidates({
  part,
  picked,
  onPick,
}: {
  part: PartView;
  picked: string;
  onPick: (id: string) => void;
}) {
  const t = part.teardown;
  const open = (e: MatchEntry) => (
    <Link
      to="/c/$lib/$"
      params={{ lib: e.lib, _splat: e.item }}
      className={iconButton("ghost", "sm")}
      aria-label={`Open ${e.library} ${e.title}`}
      data-tip="Open its page"
    >
      <Icon name="arrowRight" size={14} />
    </Link>
  );
  if (part.matches.length === 1) {
    const e = part.matches[0] as MatchEntry;
    return (
      <div className="-mx-2 flex min-w-0 items-center gap-1">
        <div className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2">
          <CandidateBody entry={e} graded={gradeOf(t, e.id)} />
        </div>
        {open(e)}
      </div>
    );
  }
  return (
    <fieldset className="-mx-2 flex min-w-0 flex-col gap-0.5">
      <legend className="sr-only">Compare with</legend>
      {part.matches.map((e) => {
        const on = e.id === picked;
        return (
          <div key={e.id} className="flex min-w-0 items-center gap-1">
            <label
              className={cn(
                "flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-item px-2 py-2 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent",
                on ? "bg-surface-2" : "hover:bg-surface",
              )}
            >
              <input
                type="radio"
                name={`candidate-${part.key}`}
                value={e.id}
                checked={on}
                onChange={() => onPick(e.id)}
                className="sr-only"
              />
              <CandidateBody entry={e} graded={gradeOf(t, e.id)} />
            </label>
            {open(e)}
          </div>
        );
      })}
    </fieldset>
  );
}

export function MatchSection({ siteName, part }: { siteName: string; part: PartView }) {
  const t = part.teardown;
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = part.matches.find((m) => m.id === pickedId) ?? part.matches[0] ?? null;
  const graded = picked ? gradeOf(t, picked.id) : null;
  const typeLower = part.typeLabel.toLowerCase();
  const every = (
    <Link
      to="/compare/$type"
      params={{ type: part.type }}
      className="inline-flex min-h-6 shrink-0 items-center gap-1.5 text-meta font-medium text-fg-muted hover:text-fg"
    >
      Every {typeLower} compared
      <Icon name="arrowRight" size={13} />
    </Link>
  );

  return (
    <section aria-labelledby="part-match" className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="part-match" className="text-xl font-semibold tracking-[-0.025em]">
          {picked ? "Closest installable match" : "No open-source match"}
        </h2>
        {every}
      </div>

      {picked ? (
        <div className="mt-5 grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="min-w-0">
            <SameScale key={picked.id} part={part} entry={picked} siteName={siteName} />
            {graded ? (
              <div className="mt-8">
                <Diff graded={graded} />
              </div>
            ) : (
              <p className="mt-6 text-meta text-fg-subtle">
                Not graded yet: compare the two side by side.
              </p>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <Candidates part={part} picked={picked.id} onPick={setPickedId} />
            <CopyInstall entry={picked} />
          </div>
        </div>
      ) : (
        <div className="mt-5">
          <SameScale
            part={part}
            entry={null}
            siteName={siteName}
            right={
              <>
                <figcaption className="mb-2 text-meta font-medium text-fg">Installable</figcaption>
                <div className="flex aspect-[4/3] flex-col justify-end gap-3 rounded-card p-6 hairline sm:p-8">
                  <p className="max-w-sm text-ui font-medium text-fg">
                    {t?.noMatch
                      ? `Nothing in the catalogue builds this ${typeLower} yet.`
                      : `No live ${typeLower} previews yet.`}
                  </p>
                  {t?.noMatch && (
                    <p className="max-w-md text-sm leading-relaxed text-fg-muted">
                      {t.noMatch.reason}
                    </p>
                  )}
                  <p className="text-meta text-fg-subtle">
                    Build it from the source above; the prompt covers its states.
                  </p>
                </div>
              </>
            }
          />
        </div>
      )}
    </section>
  );
}

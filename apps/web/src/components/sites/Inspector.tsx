// The selected part's sections, each one job, each fact said once: what it is and the primary
// action (PartIntro), where it lives in the source as label/value rows (SourceRows), how it behaves
// (Behaviour), and the closest installable match (MatchSection). The page lays them out under one
// heading each; nothing here carries its own section heading.
import { acquire, type CompareEntry, releaseSlot, THUMB_CAPTURE_WIDTH } from "@cc/core";
import { BUILT_WITH_LABELS, type BuiltWithClaim, buildPartPrompt } from "@cc/core/sites";
import { button, chip, cn, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { PREVIEW_SANDBOX } from "../../lib/preview-sandbox.ts";
import { canonicalUrl } from "../../lib/seo.ts";
import { site as siteConfig } from "../../lib/site.ts";
import type { MatchEntry, PartView, ScreenView } from "../../lib/sites.server.ts";
import { captureDate, sitePath } from "../../lib/sites.ts";
import { copyText } from "../../lib/store.ts";
import {
  type GradedMatch,
  gradeOf,
  isVerified,
  licenceShort,
  licenceUrl,
  type PartA11y,
  pickVariant,
  shortCommit,
  type TeardownSite,
} from "../../lib/teardown.ts";
import { previewSrc } from "../CompareGrid.tsx";
import { CAPTURE_SCALE } from "./Crop.tsx";
import { Measured, ScreenReader } from "./Deep.tsx";
import { GradeBadge, PassMark } from "./Teardown.tsx";
import { useDocumentTheme } from "./useDocumentTheme.ts";

const EVIDENCE_TIP: Record<BuiltWithClaim["tag"], string> = {
  confirmed: "Confirmed from a primary source: the product's own code, design system or blog",
  likely: "Likely, from indirect evidence such as class names in the page or older open code",
  own: "Designed in house, with no public code",
};

/**
 * "@grafana/ui": the name links to its evidence. Confirmed is the expected case and stays in the
 * tooltip; Likely and In house are said, because they change how far to trust it.
 */
export function Claim({ claim }: { claim: BuiltWithClaim }) {
  const name = <span className="font-medium text-fg">{claim.name}</span>;
  return (
    <span className="inline-flex min-w-0 items-baseline gap-2" title={EVIDENCE_TIP[claim.tag]}>
      {claim.url ? (
        <a
          href={claim.url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-h-6 min-w-0 items-center gap-1 underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-fg"
        >
          {name}
          <Icon name="arrowUpRight" size={12} className="shrink-0 self-center text-fg-muted" />
        </a>
      ) : (
        name
      )}
      {claim.tag !== "confirmed" && (
        <span className="text-fg-muted">({BUILT_WITH_LABELS[claim.tag].toLowerCase()})</span>
      )}
    </span>
  );
}

/** One aligned label/value row; labels are readable, not a grey whisper. */
/**
 * Label/value rows as one grid: the label column is as wide as the longest label, then a 20px
 * gap, so short labels sit next to their values instead of across a fixed-width gutter.
 */
export function Rows({ children }: { children: ReactNode }) {
  return (
    <dl className="grid max-w-2xl grid-cols-[max-content_minmax(0,1fr)] items-baseline gap-x-5 gap-y-3">
      {children}
    </dl>
  );
}

/** One row of `Rows`; its cells join the parent grid. */
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="contents">
      <dt className="text-ui text-fg-muted">{label}</dt>
      <dd className="min-w-0 text-ui text-fg">{children}</dd>
    </div>
  );
}

const linkClass =
  "inline-flex min-h-6 max-w-full items-center gap-1 underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-fg";

/** The first sentence: the one line that says what the part is. The rest goes into the prompt. */
function firstSentence(text: string): string {
  const m = text.match(/^.*?[.!?](?=\s|$)/);
  return (m?.[0] ?? text).trim();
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

// ---------------------------------------------------------------------------------------------
// Part: what it is, and the one primary action.

export interface PartIntroProps {
  siteSlug: string;
  siteName: string;
  siteUrl: string;
  site: TeardownSite | null;
  part: PartView;
}

export function PartIntro({ siteSlug, siteName, siteUrl, site, part }: PartIntroProps) {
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
  // Each fact once: the type only when it isn't the part's own name ("Command menu" twice), and
  // "in review" only when the header hasn't already said it for the whole site.
  const showType = part.typeLabel.toLowerCase() !== part.label.toLowerCase();
  const status = t?.gate?.pass
    ? `reviewed ${captureDate(t.review?.at ?? t.gate.checkedAt)}`
    : t && isVerified(site?.gate)
      ? "in review"
      : "";
  return (
    <div className="flex flex-col items-start gap-4">
      {(showType || status) && (
        <p className="text-ui text-fg-muted">
          {showType && (
            <Link
              to="/compare/$type"
              params={{ type: part.type }}
              className="inline-flex min-h-6 items-center text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg"
              data-tip={`Every ${part.typeLabel.toLowerCase()} compared`}
            >
              {part.typeLabel}
            </Link>
          )}
          {showType && status
            ? `, ${status}`
            : status && status[0]?.toUpperCase() + status.slice(1)}
        </p>
      )}
      {/* Plain words up top; the technical note is in "How it's built". Older parts have
          only the note, so it stays here for them. */}
      {(part.summary ?? (t ? null : part.notes)) && (
        <p className="max-w-prose text-ui leading-relaxed text-fg">
          {part.summary ?? firstSentence(part.notes ?? "")}
        </p>
      )}
      {t?.kit ? (
        // The primary action, at the top: jump to the install command in "Get it".
        <a
          href="#get-it"
          className={button("accent", "md", "mt-2")}
          data-tip="The install command, its licence and what it fixes"
        >
          <Icon name="chevronDown" size={15} />
          Get it
        </a>
      ) : (
        <button
          type="button"
          className={button("accent", "md", "mt-2")}
          data-tip="Copies a prompt for Claude or Cursor with this part, the match to install, what to change and the states to cover"
          onClick={() => copyText(prompt(), "Prompt copied")}
        >
          <Icon name="copy" size={15} />
          Build it like this
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Source: label/value rows, each fact once.

export function SourceRows({
  site,
  part,
  screen,
}: {
  site: TeardownSite | null;
  part: PartView;
  screen: ScreenView;
}) {
  const t = part.teardown;
  if (!t) {
    // The header already says an earlier capture isn't traced to source; don't say it twice.
    return part.builtWith ? (
      <Rows>
        <Row label="Built with">
          <Claim claim={part.builtWith} />
        </Row>
      </Rows>
    ) : null;
  }
  const file = t.source.path.split("/").pop() ?? t.source.path;
  // With a kit, the licence is said in "Get it"; a copyleft original's code sits behind its
  // disclosure there, so it isn't one click away here.
  const gated = Boolean(t.kit && site && !site.copy.canCopyIntoClosedSource);
  return (
    <Rows>
      {part.notes && <Row label="Structure">{firstSentence(part.notes)}</Row>}
      <Row label="Component">
        {gated ? (
          <span className="font-medium [overflow-wrap:anywhere]">{t.source.component}</span>
        ) : (
          <a
            href={t.source.url}
            target="_blank"
            rel="noreferrer noopener"
            className={linkClass}
            title={`${t.source.path}:${t.source.line}`}
          >
            <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
              {t.source.component}
            </span>
            <Icon name="arrowUpRight" size={12} className="shrink-0 text-fg-muted" />
          </a>
        )}
      </Row>
      <Row label="File">
        <code
          className="block font-mono text-meta text-fg [overflow-wrap:anywhere]"
          title={t.source.path}
        >
          {file}:{t.source.line}
        </code>
      </Row>
      {site && (
        <>
          <Row label="Version">
            <a
              href={`${site.repo}/tree/${site.version.commit}`}
              target="_blank"
              rel="noreferrer noopener"
              className={linkClass}
            >
              {site.version.tag}, commit {shortCommit(site.version.commit)}
            </a>
          </Row>
          <Row label="Captured">
            {screen.route ? (
              <>
                {screen.title} at <code className="font-mono text-meta">{screen.route}</code>
              </>
            ) : (
              <a
                href={screen.sourceUrl}
                target="_blank"
                rel="noreferrer noopener"
                className={linkClass}
              >
                {screen.title}
              </a>
            )}
            {captureDate(screen.capturedAt) && `, ${captureDate(screen.capturedAt)}`}
          </Row>
          {!t.kit && (
            <Row label="Licence">
              <a
                href={licenceUrl(site.licence)}
                target="_blank"
                rel="noreferrer noopener"
                className={linkClass}
                title={site.copy.reason}
              >
                {licenceShort(site.licence)}
              </a>
              <span className="block text-fg-muted">
                {site.copy.canCopyIntoClosedSource
                  ? "Can be copied with its notice"
                  : site.copy.policy === "unknown"
                    ? "No licence stated: don't copy it"
                    : "Can't be copied into closed source: rebuild it"}
              </span>
            </Row>
          )}
        </>
      )}
      {t.a11y && (
        <Row label="Behaviour">
          <Behaviour a11y={t.a11y} />
        </Row>
      )}
      {t.deep?.screenReader && (
        <Row label="Screen reader">
          <ScreenReader steps={t.deep.screenReader} />
        </Row>
      )}
      {t.deep?.measured && (
        <Row label="Measured">
          <Measured measured={t.deep.measured} site={site} />
        </Row>
      )}
    </Rows>
  );
}

// ---------------------------------------------------------------------------------------------
// Behaviour: keyboard checks, then axe collapsed underneath.

/** "7 of 9 keyboard checks pass, no axe issues": the one line that summarises behaviour. */
export function behaviourLine(a11y: PartA11y): string {
  const pass = a11y.keyboard.filter((k) => k.pass).length;
  const count = a11y.axe?.violations ?? null;
  const axe =
    count === null
      ? "axe not run"
      : count === 0
        ? "no axe issues"
        : `${count} axe ${count === 1 ? "issue" : "issues"}`;
  return a11y.keyboard.length
    ? `${pass} of ${a11y.keyboard.length} keyboard checks pass, ${axe}`
    : axe.charAt(0).toUpperCase() + axe.slice(1);
}

/** Behaviour as one line that opens to the role, every check and the axe rules. */
export function Behaviour({ a11y }: { a11y: PartA11y }) {
  const rules = a11y.axe?.rules ?? [];
  return (
    <details className="group/b">
      <summary className="inline-flex min-h-6 cursor-pointer list-none items-center gap-2 rounded-mini outline-offset-2 [&::-webkit-details-marker]:hidden">
        <span>{behaviourLine(a11y)}</span>
        <Icon
          name="chevronDown"
          size={14}
          className="shrink-0 text-fg-muted transition-transform duration-150 group-open/b:rotate-180"
        />
      </summary>
      <div className="mt-4 flex max-w-prose flex-col gap-4">
        <p className="text-fg-muted">
          Role <code className="font-mono text-meta text-fg">{a11y.role}</code>
          {a11y.axe && <>, axe run {captureDate(a11y.axe.checkedAt)}</>}
        </p>
        <ul className="flex flex-col gap-3">
          {a11y.keyboard.map((k) => (
            <li key={k.check}>
              <PassMark pass={k.pass}>
                {k.check}
                {k.note && <span className="mt-1 block text-fg-muted">{k.note}</span>}
              </PassMark>
            </li>
          ))}
          {rules.map((r) => (
            <li key={r.id}>
              <PassMark pass={false}>
                {r.help ?? r.id}
                <span className="mt-1 block text-fg-muted">
                  Axe, {r.impact}, {r.nodes} {r.nodes === 1 ? "element" : "elements"},{" "}
                  <a
                    href={`https://dequeuniversity.com/rules/axe/latest/${r.id}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="font-mono text-meta underline decoration-line-strong underline-offset-4 hover:text-fg"
                  >
                    {r.id}
                  </a>
                </span>
              </PassMark>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

// ---------------------------------------------------------------------------------------------
// Closest match: which candidate, the same-scale side-by-side, the diff, then how to install it.

/** The match capture is wider than the pane at shared scale: fade what the pane cuts off (a
 * full-width trigger, say) into the stage instead of ending it in hard bands at the edges. */
const EDGE_FADE: CSSProperties = {
  maskImage:
    "linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)",
  maskComposite: "intersect",
};

/** A tall part cut off by its pane: fade the bottom instead of ending in a hard edge. */
const BOTTOM_FADE: CSSProperties = {
  maskImage: "linear-gradient(to bottom, #000 82%, transparent)",
};

/**
 * The real part and the match at one shared scale: the part fits its pane at no more than its
 * real size, and the preview is drawn at that same scale, centred, so sizes compare honestly.
 * Thumbnail first; the live preview loads only when asked, inside the live-frame budget.
 */
export function SameScale({
  part,
  entry: e,
  siteName,
  grade,
  right,
}: {
  part: PartView;
  entry: MatchEntry | null;
  siteName: string;
  grade?: GradedMatch | null;
  /** Replaces the match pane (the "no match" state). */
  right?: ReactNode;
}) {
  const paneRef = useRef<HTMLDivElement>(null);
  const matchRef = useRef<HTMLDivElement>(null);
  const [pane, setPane] = useState({ w: 0, h: 0 });
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  // The still that failed to load (a preview not yet uploaded), so the pane says so instead
  // of showing a broken image; keyed by URL so another match retries.
  const [failed, setBroken] = useState<string | null>(null);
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
  // A tall part (a docked side panel, say) fitted whole would be a sliver. Fit its width instead
  // and show its top, where it compares with the match; the cut-off bottom fades out.
  const tall = realH > realW * 1.3;
  const k =
    !pane.w || !realW
      ? 0
      : tall
        ? Math.min(1, (pane.w - 48) / realW)
        : Math.min(1, (pane.w - 48) / realW, (pane.h - 48) / Math.max(realH, 1));
  const pct = Math.round(k * 100);

  const src = e ? previewSrc(e.path, { mode: theme }) : "";
  const thumb = e ? (dark ? e.card.dark || e.card.light : e.card.light) : "";
  const broken = failed !== null && failed === thumb;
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
  // Where the match goes. With a measured box on a tall part, the component itself starts at the
  // top like the real part beside it, and everything above it (a blurred page trigger) is cut off.
  const box = tall && e?.cardBox ? (dark ? e.cardBox.dark : e.cardBox.light) : null;
  // Some cards are zoomed captures: a component wider than the pane at the shared scale is fitted
  // to it instead, and the caption says so rather than claiming the same scale.
  const km = box ? Math.min(k, (pane.w - 48) / (box.w * frameW)) : k;
  const fitted = km < k - 0.005;
  const matchStyle: CSSProperties = box
    ? {
        width: frameW,
        height: frameH,
        left: pane.w / 2 - (box.x + box.w / 2) * frameW * km,
        top: 24 - box.y * frameH * km,
        transformOrigin: "0 0",
        transform: `scale(${km})`,
      }
    : {};
  // Crop to the measured box: only the component shows, not the modal backdrop or page around it.
  const boxMask: CSSProperties | undefined = box
    ? (() => {
        const w = box.w * frameW * km;
        const h = box.h * frameH * km;
        const l = pane.w / 2 - w / 2;
        return {
          maskImage: `linear-gradient(to right, transparent ${l}px, #000 ${l}px, #000 ${l + w}px, transparent ${l + w}px), linear-gradient(to bottom, transparent 24px, #000 24px, #000 ${24 + h}px, transparent ${24 + h}px)`,
          maskComposite: "intersect",
        };
      })()
    : undefined;
  const centred = (w: number, h: number): CSSProperties => ({
    width: w,
    height: h,
    left: "50%",
    top: "50%",
    transform: `translate(-50%, -50%) scale(${k})`,
  });

  const caption = "mb-3 flex min-w-0 items-baseline justify-between gap-3 text-ui";
  return (
    <div className="grid max-w-5xl gap-x-4 gap-y-8 sm:grid-cols-2">
      <figure className="min-w-0">
        <figcaption className={caption}>
          <span className="truncate font-medium text-fg">{siteName}</span>
          {pct > 0 && (
            <span className="shrink-0 text-meta text-fg-muted tabular-nums">
              {pct}% of real size
            </span>
          )}
        </figcaption>
        <div
          ref={paneRef}
          className={cn(
            "relative overflow-hidden rounded-card bg-stage shadow-tile",
            tall ? "aspect-[3/4]" : "aspect-[4/3]",
            tone && "tone-stage",
          )}
          style={tone}
        >
          {v && k > 0 && (
            <div className="absolute inset-0" style={tall ? BOTTOM_FADE : undefined}>
              <img
                src={v.image}
                alt={`${siteName} ${part.label}`}
                decoding="async"
                className="absolute max-w-none rounded-item"
                style={
                  tall
                    ? {
                        width: realW,
                        height: realH,
                        left: "50%",
                        top: 24,
                        transformOrigin: "top center",
                        transform: `translateX(-50%) scale(${k})`,
                      }
                    : { ...centred(realW, realH), transformOrigin: "center" }
                }
              />
            </div>
          )}
        </div>
      </figure>
      <figure className="min-w-0">
        {right ?? (
          <>
            <figcaption className={caption}>
              <span className="truncate font-medium text-fg">{e?.library}</span>
              <span className="flex shrink-0 items-baseline gap-3">
                {grade && <GradeBadge grade={grade.grade} />}
                <span className="text-meta text-fg-muted">
                  {live ? "Live" : fitted ? "Scaled to fit" : "Same scale"}
                </span>
              </span>
            </figcaption>
            <div
              ref={matchRef}
              className={cn(
                "tone-stage relative overflow-hidden rounded-card bg-stage shadow-tile",
                tall ? "aspect-[3/4]" : "aspect-[4/3]",
              )}
              style={tone}
            >
              {e && thumb && k > 0 && !broken && (
                <div
                  className={cn(
                    "absolute inset-0 transition-opacity duration-300",
                    ready && "opacity-0",
                  )}
                  style={boxMask ?? EDGE_FADE}
                >
                  <img
                    ref={(img) => {
                      // An SSR'd image can fail before hydration, when onError isn't attached.
                      if (img?.complete && img.naturalWidth === 0) setBroken(thumb);
                    }}
                    onError={() => setBroken(thumb)}
                    src={thumb}
                    alt={`${e.library} ${e.title}`}
                    decoding="async"
                    className="absolute max-w-none origin-center"
                    style={box ? matchStyle : centred(frameW, frameH)}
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
                  style={
                    box
                      ? {
                          ...matchStyle,
                          // In frame pixels: hide the page above the component, as the thumbnail
                          // does; below it the live component may grow, so leave that open.
                          maskImage: `linear-gradient(to bottom, transparent ${Math.round(box.y * frameH)}px, #000 ${Math.round(box.y * frameH)}px)`,
                        }
                      : centred(frameW, frameH)
                  }
                />
              )}
              {broken && !live && (
                <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-ui text-fg-muted">
                  {src ? "No still of this one yet: try it live." : "No still of this one yet."}
                </p>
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

export function Diff({ graded }: { graded: GradedMatch }) {
  return (
    <dl className="grid max-w-5xl gap-x-8 gap-y-8 sm:grid-cols-3">
      {DIFF_COLUMNS.map((c) => {
        const items = graded.diff[c.key];
        return (
          <div key={c.key} className="min-w-0">
            <dt className="text-ui font-semibold text-fg">{c.label}</dt>
            {items.length ? (
              items.map((item) => (
                <dd key={item} className="mt-3 flex gap-2 text-ui text-fg">
                  <Icon
                    name={c.icon}
                    size={14}
                    className={cn("mt-1 shrink-0", c.key === "same" ? "text-ok" : "text-fg-muted")}
                  />
                  {item}
                </dd>
              ))
            ) : (
              <dd className="mt-3 text-ui text-fg-muted">Nothing</dd>
            )}
          </div>
        );
      })}
    </dl>
  );
}

/** Install command for the chosen match, with its page one click away. */
function Install({ entry: e }: { entry: CompareEntry }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-ui text-fg-muted">
        <Link
          to="/c/$lib/$"
          params={{ lib: e.lib, _splat: e.item }}
          className="inline-flex min-h-6 items-center font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg"
        >
          {e.library} {e.title.toLowerCase()}
        </Link>
        , {e.licence}
      </p>
      {e.install && (
        <div className="flex h-10 w-full max-w-2xl min-w-0 items-center gap-2 rounded-full bg-surface-2 pr-1 pl-4">
          <code className="min-w-0 flex-1 truncate font-mono text-meta text-fg" title={e.install}>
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
      )}
    </div>
  );
}

/** "Closest match" or "No open-source match": the section's one heading, decided by the data. */
export function matchHeading(part: PartView): string {
  return part.matches.length ? "Closest match" : "No open-source match";
}

export function MatchSection({ siteName, part }: { siteName: string; part: PartView }) {
  const t = part.teardown;
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = part.matches.find((m) => m.id === pickedId) ?? part.matches[0] ?? null;
  const graded = picked ? gradeOf(t, picked.id) : null;
  const typeLower = part.typeLabel.toLowerCase();

  if (!picked) {
    return (
      <SameScale
        part={part}
        entry={null}
        siteName={siteName}
        right={
          <>
            <figcaption className="mb-3 text-ui font-medium text-fg">Installable</figcaption>
            <div className="flex aspect-[4/3] flex-col justify-end gap-3 rounded-card p-6 hairline sm:p-8">
              <p className="max-w-sm text-ui font-medium text-fg">
                {t?.noMatch
                  ? `Nothing in the catalogue builds this ${typeLower} yet.`
                  : `No live ${typeLower} previews yet.`}
              </p>
              {t?.noMatch && (
                <p className="max-w-md text-ui leading-relaxed text-fg-muted">{t.noMatch.reason}</p>
              )}
            </div>
          </>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {part.matches.length > 1 && (
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Compare with</legend>
          {part.matches.map((e) => {
            const on = e.id === picked.id;
            return (
              <label
                key={e.id}
                className={cn(
                  chip(on),
                  "cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg",
                )}
              >
                <input
                  type="radio"
                  name={`candidate-${part.key}`}
                  value={e.id}
                  checked={on}
                  onChange={() => setPickedId(e.id)}
                  className="sr-only"
                />
                {e.library}
              </label>
            );
          })}
        </fieldset>
      )}
      <SameScale key={picked.id} part={part} entry={picked} siteName={siteName} grade={graded} />
      {graded ? (
        <Diff graded={graded} />
      ) : (
        <p className="text-ui text-fg-muted">Not graded yet: compare the two side by side.</p>
      )}
      <Install entry={picked} />
    </div>
  );
}

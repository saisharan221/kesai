// The selected part's sections, each one job, each fact said once: what it is and the primary
// action (PartIntro), where it lives in the source as label/value rows (SourceRows), how it behaves
// (Behaviour), and the closest installable match (MatchSection). The page lays them out under one
// heading each; nothing here carries its own section heading.
import { acquire, type CompareEntry, releaseSlot, THUMB_CAPTURE_WIDTH } from "@cc/core";
import { BUILT_WITH_LABELS, type BuiltWithClaim, buildPartPrompt } from "@cc/core/sites";
import { button, chip, cn, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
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
import { CopyCommand } from "./CopyCommand.tsx";
import { CAPTURE_SCALE } from "./Crop.tsx";
import { MeasuredTable, ScreenReaderSteps, screenReaderLine } from "./Deep.tsx";
import { GradeBadge, PassMark } from "./Teardown.tsx";
import { useDocumentTheme } from "./useDocumentTheme.ts";
import { kitDemoUrl } from "./useKitDemo.ts";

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
          className="inline-flex min-h-6 pointer-coarse:min-h-11 min-w-0 items-center gap-1 underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-fg"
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

/**
 * Label/value rows as one grid. Every section uses the same label column, so values start at the
 * same x down the page; on a phone the label sits above its value instead.
 */
export function Rows({ children }: { children: ReactNode }) {
  return (
    <dl className="grid max-w-5xl grid-cols-1 items-baseline gap-y-1 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-x-5 sm:gap-y-3 max-sm:[&>div+div>dt]:mt-5">
      {children}
    </dl>
  );
}

const ROW_LABEL = "text-meta text-fg-muted sm:text-ui";
const ROW_VALUE = "min-w-0 max-w-prose text-ui text-fg";

/** One row of `Rows`; its cells join the parent grid. */
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="contents">
      <dt className={ROW_LABEL}>{label}</dt>
      <dd className={ROW_VALUE}>{children}</dd>
    </div>
  );
}

/**
 * A row whose value is one line that opens to its detail: the whole line is the target (44px on
 * touch), and the detail opens under it in the value column, at that column's full width rather
 * than the line's measure.
 */
export function DisclosureRow({
  label,
  summary,
  children,
  defaultOpen = false,
}: {
  label: string;
  summary: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <div className="contents">
      <dt className={ROW_LABEL}>{label}</dt>
      <dd className="min-w-0 text-ui text-fg">
        <details className="group/row" open={defaultOpen}>
          <summary className="-mx-3 flex min-h-8 w-[calc(100%+1.5rem)] max-w-xl cursor-pointer list-none items-center justify-between gap-4 rounded-item px-3 transition-colors hover:bg-surface pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0">{summary}</span>
            <Icon
              name="chevronDown"
              size={16}
              className="shrink-0 text-fg-muted transition-transform duration-150 group-open/row:rotate-180"
            />
          </summary>
          <div className="pt-3 pb-2">{children}</div>
        </details>
      </dd>
    </div>
  );
}

const linkClass =
  "inline-flex min-h-6 pointer-coarse:min-h-11 max-w-full items-center gap-1 underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-fg";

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
  /** The kit's running demo can load here (so "Open live demo" is offered). */
  demo: boolean;
}

/** "9/9": a pass count as the scorecard says it. */
function score(b: { passed: number; total: number }): string {
  return `${b.passed}/${b.total}`;
}

/**
 * The verdict, in numbers, under the part's name: the kit's checks, the original's on the same
 * checks, and how alike they look. The detail behind each is in "Check it".
 */
function Scorecard({ part }: { part: PartView }) {
  const t = part.teardown;
  const v = t?.verification;
  if (!t || !v) return null;
  const keyboard = t.a11y?.keyboard ?? [];
  const original = v.original?.behaviour ?? {
    passed: keyboard.filter((k) => k.pass).length,
    total: keyboard.length,
  };
  const stats = [
    { value: score(v.behaviour), label: "Kit checks pass" },
    ...(original.total ? [{ value: score(original), label: "Original checks pass" }] : []),
    ...(v.visual ? [{ value: `${Math.round(v.visual.score * 100)}%`, label: "Looks alike" }] : []),
    // How close its rendered size is, apart from the look (the gate wants 95% or more).
    ...(v.visual?.size
      ? [{ value: `${Math.round(v.visual.size.score * 100)}%`, label: "Same size" }]
      : []),
  ];
  return (
    <dl className="grid w-full grid-cols-2 gap-x-6 gap-y-6 sm:flex sm:gap-x-12">
      {stats.map((s) => (
        <div key={s.label} className="flex min-w-0 flex-col-reverse gap-1">
          <dt className="text-caption text-fg-muted">{s.label}</dt>
          <dd className="text-3xl leading-none font-medium tracking-[-0.03em] text-fg tabular-nums">
            {s.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function PartIntro({ siteSlug, siteName, siteUrl, site, part, demo }: PartIntroProps) {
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
    ? `Reviewed ${captureDate(t.review?.at ?? t.gate.checkedAt)}`
    : t && isVerified(site?.gate)
      ? "In review"
      : "";
  const kit = t?.kit ?? null;
  const closest = part.matches[0] ?? null;
  return (
    <div className="flex flex-col items-start gap-6">
      {(part.summary ?? (t ? null : part.notes)) || showType || status ? (
        <div className="flex flex-col items-start gap-3">
          {/* Plain words up top; the technical note is in "How it's built". Older parts have
              only the note, so it stays here for them. */}
          {(part.summary ?? (t ? null : part.notes)) && (
            <p className="max-w-prose text-ui leading-relaxed text-fg">
              {part.summary ?? firstSentence(part.notes ?? "")}
            </p>
          )}
          {(showType || status) && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-caption text-fg-muted">
              {showType && (
                <Link
                  to="/compare/$type"
                  params={{ type: part.type }}
                  className={chip(false, "text-fg")}
                  data-tip={`Every ${part.typeLabel.toLowerCase()} compared`}
                >
                  {part.typeLabel}
                </Link>
              )}
              {status && <span>{status}</span>}
            </p>
          )}
        </div>
      ) : null}
      <Scorecard part={part} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {kit ? (
          <>
            <button
              type="button"
              className={button("accent", "md", "max-sm:min-h-11 pointer-coarse:min-h-11")}
              data-tip="Copies the shadcn command that adds this kit to your project"
              onClick={() => copyText(kit.installCmd, "Install command copied")}
            >
              <Icon name="copy" size={15} />
              Copy install command
            </button>
            {demo && (
              <a
                href={kitDemoUrl(kit) ?? undefined}
                target="_blank"
                rel="noreferrer noopener"
                className={linkClass}
              >
                Open live demo
                <Icon name="arrowUpRight" size={12} className="shrink-0 text-fg-muted" />
              </a>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              className={button("accent", "md", "max-sm:min-h-11 pointer-coarse:min-h-11")}
              data-tip="Copies a prompt for Claude or Cursor with this part, the match to install, what to change and the states to cover"
              onClick={() => copyText(prompt(), "Prompt copied")}
            >
              <Icon name="copy" size={15} />
              Copy build prompt
            </button>
            {t && (
              <p className="text-ui text-fg-muted">
                No kit yet
                {closest && (
                  <>
                    {". Closest match: "}
                    <span className="font-medium text-fg">{closest.library}</span>
                  </>
                )}
              </p>
            )}
          </>
        )}
      </div>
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
  // The component and its file:line said once: the file alone when it's named after the component.
  const sourceName =
    file.replace(/\.[^.]+$/, "") === t.source.component
      ? `${file}:${t.source.line}`
      : `${t.source.component}, ${file}:${t.source.line}`;
  // With a kit, the licence is said in "Get it"; a copyleft original's code sits behind its
  // disclosure there, so it isn't one click away here.
  const gated = Boolean(t.kit && site && !site.copy.canCopyIntoClosedSource);
  // With a kit check, each keyboard check is listed in "Check it" beside the kit's result.
  const checked = Boolean(t.kit && t.verification);
  return (
    <Rows>
      {part.notes && <Row label="Structure">{firstSentence(part.notes)}</Row>}
      <Row label="Source">
        {gated ? (
          <span className="font-medium [overflow-wrap:anywhere]">{sourceName}</span>
        ) : (
          <a
            href={t.source.url}
            target="_blank"
            rel="noreferrer noopener"
            className={linkClass}
            title={t.source.path}
          >
            <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{sourceName}</span>
            <Icon name="arrowUpRight" size={12} className="shrink-0 text-fg-muted" />
          </a>
        )}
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
      {t.a11y &&
        (checked ? (
          // Each check, original against kit, is in "Check it"; here, what the checks don't say.
          <Row label="Behaviour">
            Role <code className="font-mono text-meta">{t.a11y.role}</code>, {axeLine(t.a11y)}
            <AxeRules a11y={t.a11y} />
          </Row>
        ) : (
          <DisclosureRow label="Behaviour" summary={behaviourLine(t.a11y)} defaultOpen>
            <BehaviourDetail a11y={t.a11y} />
          </DisclosureRow>
        ))}
      {t.deep?.screenReader &&
        (t.deep.recording ? (
          // Key by key, with the recording, in the stage's Keyboard replay: here only the gist.
          <Row label="Screen reader">{screenReaderLine(t.deep.screenReader)}</Row>
        ) : (
          <DisclosureRow label="Screen reader" summary={screenReaderLine(t.deep.screenReader)}>
            <ScreenReaderSteps steps={t.deep.screenReader} />
          </DisclosureRow>
        ))}
      {t.deep?.measured && (
        <DisclosureRow
          label="Measured"
          summary={`${t.deep.measured.total} values, ${t.deep.measured.linked} linked to source`}
        >
          <MeasuredTable measured={t.deep.measured} site={site} />
        </DisclosureRow>
      )}
    </Rows>
  );
}

// ---------------------------------------------------------------------------------------------
// Behaviour: keyboard checks, then axe collapsed underneath.

/** "no axe issues", "2 axe issues", "axe not run". */
function axeLine(a11y: PartA11y): string {
  const count = a11y.axe?.violations ?? null;
  return count === null
    ? "axe not run"
    : count === 0
      ? "no axe issues"
      : `${count} axe ${count === 1 ? "issue" : "issues"}`;
}

/** "7 of 9 keyboard checks pass, no axe issues": the one line that summarises behaviour. */
export function behaviourLine(a11y: PartA11y): string {
  const pass = a11y.keyboard.filter((k) => k.pass).length;
  const axe = axeLine(a11y);
  return a11y.keyboard.length
    ? `${pass} of ${a11y.keyboard.length} keyboard checks pass, ${axe}`
    : axe.charAt(0).toUpperCase() + axe.slice(1);
}

/** The axe rules the original breaks, each with its impact and rule page. */
function AxeRules({ a11y }: { a11y: PartA11y }) {
  const rules = a11y.axe?.rules ?? [];
  if (!rules.length) return null;
  return (
    <ul className="mt-3 flex flex-col gap-3">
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
  );
}

/** The role, every keyboard check and the axe rules. */
export function BehaviourDetail({ a11y }: { a11y: PartA11y }) {
  return (
    <div className="flex max-w-prose flex-col gap-4">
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
      </ul>
      <AxeRules a11y={a11y} />
    </div>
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
  onBroken,
}: {
  part: PartView;
  entry: MatchEntry | null;
  siteName: string;
  grade?: GradedMatch | null;
  /** Replaces the match pane (the "no match" state). */
  right?: ReactNode;
  /** The match's still failed to load (so the picker can open on another). */
  onBroken?: (id: string) => void;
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
  // No still to compare (none captured, or it failed to load): a short pane with "Try live".
  const noStill = Boolean(e) && (!thumb || broken);
  useEffect(() => {
    if (broken && e) onBroken?.(e.id);
  }, [broken, e, onBroken]);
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
                {(live || !noStill) && (
                  <span className="text-meta text-fg-muted">
                    {live ? "Live" : fitted ? "Scaled to fit" : "Same scale"}
                  </span>
                )}
              </span>
            </figcaption>
            <div
              ref={matchRef}
              className={cn(
                "tone-stage relative overflow-hidden rounded-card bg-stage shadow-tile",
                // Nothing to show and nothing to load: a short pane, not a tall empty one.
                noStill && !live ? "min-h-40" : tall ? "aspect-[3/4]" : "aspect-[4/3]",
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
              {noStill && !live && !src && (
                <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-ui text-fg-muted">
                  No still of this one yet
                </p>
              )}
              {src && !live && (
                <button
                  type="button"
                  onClick={goLive}
                  className={button(
                    noStill ? "secondary" : "primary",
                    noStill ? "md" : "sm",
                    noStill
                      ? "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                      : "absolute right-3 bottom-3 shadow-tile",
                  )}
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
          className="inline-flex min-h-6 pointer-coarse:min-h-11 items-center font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg"
        >
          {e.library} {e.title.toLowerCase()}
        </Link>
        , {e.licence}
      </p>
      {e.install && <CopyCommand cmd={e.install} what="Install command" />}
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
  // Stills that failed to load here, so the default moves on to one that shows.
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set());
  const markBroken = useCallback(
    (id: string) => setBroken((b) => (b.has(id) ? b : new Set(b).add(id))),
    [],
  );
  // Open on the first match with a still to compare, so the pane never opens empty; a match the
  // reader picked stays picked.
  const picked =
    part.matches.find((m) => m.id === pickedId) ??
    part.matches.find((m) => m.card.light && !broken.has(m.id)) ??
    part.matches[0] ??
    null;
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
      <SameScale
        key={picked.id}
        part={part}
        entry={picked}
        siteName={siteName}
        grade={graded}
        onBroken={markBroken}
      />
      {graded ? (
        <Diff graded={graded} />
      ) : (
        <p className="text-ui text-fg-muted">Not graded yet: compare the two side by side.</p>
      )}
      <Install entry={picked} />
    </div>
  );
}

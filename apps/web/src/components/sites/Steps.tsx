// The part page's last two steps. "Get it": the kit's install command, what it is and what its
// licence means for your app, what it fixes, and the catalogue component it's built on (the full
// comparison with that component waits behind a disclosure). "Check it": the original and the
// kit side by side in the selected state, at the same scale, with that state's score, then the
// totals and the command to check it yourself. Both render only when the part has a kit; a part
// without one shows no placeholder.
import { copyVerdict } from "@cc/core/sites";
import { button, chip, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { type CSSProperties, type ReactNode, useState } from "react";
import type { PartView } from "../../lib/sites.server.ts";
import { copyText } from "../../lib/store.ts";
import {
  gradeOf,
  type KitRender,
  licenceShort,
  type PartKit,
  type PartState,
  type StateImage,
  stateLabel,
  type TeardownSite,
} from "../../lib/teardown.ts";
import { CAPTURE_SCALE, MAT, MAT_PX, MAX_REAL_SCALE, matStyle, SPECIMEN } from "./Crop.tsx";
import { behaviourLine, Diff, Row, Rows, SameScale } from "./Inspector.tsx";
import { PassMark } from "./Teardown.tsx";
import { useDocumentTheme } from "./useDocumentTheme.ts";
import { useRovingRow } from "./useRovingRow.ts";

/** A command in a pill with a Copy button: the thing to paste into a terminal. */
export function CopyCommand({ cmd, what }: { cmd: string; what: string }) {
  return (
    <div className="flex h-10 w-full max-w-2xl min-w-0 items-center gap-2 rounded-full bg-surface-2 pr-1 pl-4">
      <code className="min-w-0 flex-1 truncate font-mono text-meta text-fg" title={cmd}>
        {cmd}
      </code>
      <button
        type="button"
        onClick={() => copyText(cmd, `${what} copied`)}
        className={button("ghost", "sm", "shrink-0 text-fg")}
        data-tip={`Copy the ${what.toLowerCase()}`}
      >
        <Icon name="copy" size={14} />
        Copy
      </button>
    </div>
  );
}

/** A disclosure whose summary is one plain line. */
function More({
  summary,
  children,
  wide,
}: {
  summary: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <details className="group/more">
      <summary className="inline-flex min-h-6 cursor-pointer list-none items-center gap-2 rounded-mini text-ui text-fg outline-offset-2 [&::-webkit-details-marker]:hidden">
        <span>{summary}</span>
        <Icon
          name="chevronDown"
          size={14}
          className="shrink-0 text-fg-muted transition-transform duration-150 group-open/more:rotate-180"
        />
      </summary>
      <div className={wide ? "mt-6" : "mt-3 max-w-prose"}>{children}</div>
    </details>
  );
}

/**
 * What the kit is, said so the two kinds can't be confused: the product's own code, or new code
 * written from a spec by someone who never saw it.
 */
function kindLine(kit: PartKit, siteName: string, site: TeardownSite | null) {
  if (kit.kind === "extracted") {
    const v = site?.version.tag ? ` ${site.version.tag}` : "";
    const n = kit.fixes.length;
    // With fixes it's no longer exactly the original's code: say so in the same line.
    const fixed = n ? `, with ${n} ${n === 1 ? "fix" : "fixes"}` : "";
    return `Extracted: ${siteName}'s own code${v}, made standalone${fixed} (${licenceShort(kit.licence)})`;
  }
  return kit.cleanRoom
    ? `Clean-room rebuild: written from a spec, no ${siteName} code (${licenceShort(kit.licence)})`
    : `Rebuild (${licenceShort(kit.licence)})`;
}

/** What the kit's licence means for the reader's own app, in one line. */
function licenceMeaning(spdx: string): string {
  const v = copyVerdict(spdx);
  if (v.canCopyIntoClosedSource)
    return "Fine in any app, open or closed source; keep its licence notice.";
  if (v.policy === "unknown") return "No licence stated: don't ship it until there is one.";
  return `Your app must be released under ${licenceShort(spdx)} too.`;
}

/** A check id's plain wording, from the part's own a11y record (falls back to the id). */
function checkLabel(t: NonNullable<PartView["teardown"]>, id: string): string {
  return t.a11y?.keyboard.find((k) => k.id === id)?.check ?? id;
}

const inlineLink =
  "text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg";

export function GetIt({
  siteName,
  site,
  part,
}: {
  siteName: string;
  site: TeardownSite | null;
  part: PartView;
}) {
  const t = part.teardown;
  const kit = t?.kit;
  if (!t || !kit) return null;
  const basisId = kit.basis ? `${kit.basis.library}/${kit.basis.item}` : null;
  const basis = basisId ? (part.matches.find((m) => m.id === basisId) ?? null) : null;
  const graded = basis ? gradeOf(t, basis.id) : null;
  const basisName = basis
    ? `${basis.library} ${basis.title.toLowerCase()}`
    : kit.basis
      ? `${kit.basis.library} ${kit.basis.item}`
      : null;
  const copyleft = site && !site.copy.canCopyIntoClosedSource && site.copy.policy !== "unknown";
  return (
    <div className="flex flex-col gap-4">
      <CopyCommand cmd={kit.installCmd} what="Install command" />
      <Rows>
        <Row label="What it is">
          {kindLine(kit, siteName, site)}
          <span className="block text-fg-muted">{licenceMeaning(kit.licence)}</span>
        </Row>
        {basisName && (
          <Row label="Built on">
            <Link
              to="/compare/$type"
              params={{ type: part.type }}
              className={`inline-flex min-h-6 items-center ${inlineLink}`}
              data-tip={`Every library's ${part.typeLabel.toLowerCase()}, compared`}
            >
              {basisName}
            </Link>
          </Row>
        )}
        {kit.fixes.length === 0 && kit.kind === "extracted" && t.a11y && (
          // The original's code, so the original's behaviour, gaps included.
          <Row label="Behaviour">Same as the original: {behaviourLine(t.a11y)}</Row>
        )}
        {kit.fixes.length > 0 && (
          <Row label="Fixes">
            <More
              summary={`Fixes ${kit.fixes.length} ${kit.fixes.length === 1 ? "issue" : "issues"} in the original`}
            >
              <ul className="flex flex-col gap-3">
                {kit.fixes.map((f) => (
                  <li key={f.check}>
                    <PassMark pass>
                      {checkLabel(t, f.check)}
                      <span className="mt-1 block text-fg-muted">{f.note}</span>
                    </PassMark>
                  </li>
                ))}
              </ul>
            </More>
          </Row>
        )}
        {copyleft && site && (
          <Row label="Original">
            <More
              summary={`${licenceShort(site.licence)}: your app must be ${licenceShort(site.licence).split("-")[0]} too`}
            >
              <p className="text-fg-muted">
                {siteName}'s own code is {licenceShort(site.licence)}. Copy it and your app must be
                released under the same licence.{" "}
                {kit.cleanRoom
                  ? `This kit was written from a spec without that code, so it's ${licenceShort(kit.licence)}.`
                  : ""}
              </p>
              <a
                href={t.source.url}
                target="_blank"
                rel="noreferrer noopener"
                className={`mt-3 inline-flex min-h-6 items-center gap-1 ${inlineLink}`}
              >
                Open the original source
                <Icon name="arrowUpRight" size={12} className="text-fg-muted" />
              </a>
            </More>
          </Row>
        )}
      </Rows>
      {basis && (
        // For someone weighing the plain component instead of the kit: worth a screen, so asked for.
        <div className="mt-4">
          <More summary={`Compare with plain ${basis.library}`} wide>
            <div className="flex flex-col gap-6">
              <SameScale part={part} entry={basis} siteName={siteName} grade={graded} />
              {graded && <Diff graded={graded} />}
            </div>
          </More>
        </div>
      )}
    </div>
  );
}

const VARIANT_WORD: Record<string, string> = { light: "light", dark: "dark", phone: "phone" };

function pct(score: number): string {
  return `${Math.round(score * 100)}%`;
}

/**
 * Side by side, both images sit at 100% scale, top-aligned, in the same window this tall
 * (≈520px panes with their 24px padding), so the same rows line up; "Show full height"
 * lifts the window on both at once.
 */
const PAIR_WINDOW_H = 472;

/**
 * One side of the proof pair: a label, then the image on the stage colour. Stacked on phones,
 * each image scales to the column; side by side, both are at real size in a shared window.
 */
function ProofPane({
  label,
  note,
  image,
  alt,
  scale,
  clip,
  children,
}: {
  label: string;
  /** Said beside the label, muted (a placeholder image says so here). */
  note?: string;
  image: StateImage | null;
  alt: string;
  /** Real-size scale shared by both panes, so they compare at the same scale. */
  scale: number;
  /** Side by side, clip both to the shared window (top-aligned) instead of full height. */
  clip: boolean;
  children?: ReactNode;
}) {
  const real = image ? (image.width / CAPTURE_SCALE) * scale : 0;
  const width = {
    "--real": `${Math.round(real) + MAT_PX}px`,
    "--window": `${PAIR_WINDOW_H}px`,
  } as CSSProperties;
  return (
    <figure className="flex min-w-0 flex-col gap-3">
      <figcaption className="flex min-w-0 items-baseline justify-between gap-4 text-ui">
        <span className="min-w-0 truncate text-fg" title={note ? `${label}, ${note}` : label}>
          {label}
          {note && <span className="text-fg-muted">, {note}</span>}
        </span>
      </figcaption>
      <div className="flex min-h-80 flex-1 justify-center overflow-hidden rounded-card bg-stage p-6 shadow-tile">
        <div
          className={`flex min-w-0 flex-1 items-start justify-center overflow-hidden ${clip ? "md:max-h-(--window)" : ""}`}
          style={width}
        >
          {image ? (
            <img
              key={image.image}
              src={image.image}
              alt={alt}
              width={image.width}
              height={image.height}
              decoding="async"
              {...SPECIMEN}
              className={`h-auto w-[min(100%,var(--real))] min-w-0 rounded-item shadow-tile ${MAT}`}
              style={matStyle(image.tone)}
            />
          ) : null}
          {children}
        </div>
      </div>
    </figure>
  );
}

export function CheckIt({
  siteSlug,
  siteName,
  part,
  current,
  onCurrent,
}: {
  siteSlug: string;
  siteName: string;
  part: PartView;
  /** The state selected in "See it"; picking one here moves both. */
  current: string;
  onCurrent: (state: string) => void;
}) {
  const t = part.teardown;
  const v = t?.verification;
  const pageTheme = useDocumentTheme();
  const [fullHeight, setFullHeight] = useState(false);
  // Scores per state and variant (light, dark, phone); one chip per state.
  const scored = (v?.visual?.perState ?? []).filter((s) =>
    t?.states.some((x) => x.state === s.state),
  );
  const keys: string[] = [...new Set(scored.map((s) => s.state))];
  const { ref, onKeyDown } = useRovingRow<HTMLDivElement>(
    keys,
    keys.includes(current) ? current : (keys[0] ?? ""),
    onCurrent,
  );
  if (!t?.kit || !v) return null;

  const keyboard = t.a11y?.keyboard ?? [];
  const original = v.original?.behaviour ?? {
    passed: keyboard.filter((k) => k.pass).length,
    total: keyboard.length,
  };
  // The pair follows "See it"; on "On screen" (or a state the check didn't score) it shows the
  // first scored state, in the page's theme when that variant was scored, else light.
  const state = keys.includes(current) ? current : keys[0];
  const variants = scored.filter((s) => s.state === state);
  const pick =
    variants.find((s) => s.variant === (pageTheme === "dark" ? "dark" : "light")) ??
    variants.find((s) => s.variant === "light") ??
    variants[0] ??
    null;
  const originalImage = pick
    ? (t.states
        .find((s) => s.state === pick.state)
        ?.variants.find((x) => x.variant === pick.variant) ?? null)
    : null;
  const render: KitRender | null = pick
    ? (t.kitRenders.find((r) => r.state === pick.state && r.variant === pick.variant) ?? null)
    : null;
  // Same scale for both: tall parts at 1×, small ones up to the stage's real-size cap.
  const scale =
    originalImage && originalImage.height > originalImage.width * 1.3 ? 1 : MAX_REAL_SCALE;
  const stateName = pick ? stateLabel(pick.state).toLowerCase() : "";
  // Side by side, both at real size; a part taller than the window is clipped until expanded.
  const realH = (img: StateImage | null) =>
    img ? (img.height / CAPTURE_SCALE) * scale + MAT_PX : 0;
  const tall = Math.max(realH(originalImage), realH(render)) > PAIR_WINDOW_H;
  const clip = tall && !fullHeight;

  return (
    <div className="flex flex-col gap-8">
      {pick && (
        <div className="flex max-w-5xl flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <ProofPane
              label={siteName}
              image={originalImage}
              alt={`${siteName} ${part.label}, ${stateName}`}
              scale={scale}
              clip={clip}
            />
            <ProofPane
              label="Kit"
              note={
                render?.placeholder
                  ? `placeholder: ${siteName}'s capture until it's rendered`
                  : undefined
              }
              image={render}
              alt={`The kit's ${part.label.toLowerCase()}, ${stateName}`}
              scale={scale}
              clip={clip}
            >
              {!render && (
                <p className="max-w-xs self-center text-center text-ui text-fg-muted">
                  Not reached: the check couldn't get the kit to this state.
                </p>
              )}
            </ProofPane>
          </div>
          {tall && (
            <div className="hidden md:block">
              <button
                type="button"
                aria-expanded={fullHeight}
                onClick={() => setFullHeight((x) => !x)}
                className={button("ghost", "sm", "text-fg")}
              >
                <Icon name="chevronDown" size={14} className={fullHeight ? "rotate-180" : ""} />
                {fullHeight ? "Show less" : "Show full height"}
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
            <div
              ref={ref}
              role="toolbar"
              aria-label="States checked"
              onKeyDown={onKeyDown}
              className="flex min-w-0 flex-wrap gap-2"
            >
              {keys.map((k) => {
                const on = k === pick.state;
                return (
                  <button
                    key={k}
                    type="button"
                    data-key={k}
                    aria-pressed={on}
                    tabIndex={on ? 0 : -1}
                    onClick={() => onCurrent(k)}
                    className={chip(on)}
                  >
                    {stateLabel(k as PartState)}
                  </button>
                );
              })}
            </div>
            <p className="text-ui text-fg" aria-live="polite">
              {/* Every scored variant of this state, as measured: phone scores are low and
                  shown as they are. */}
              Like the original:{" "}
              {variants
                .map((s) => {
                  const reached = t.kitRenders.some(
                    (r) => r.state === s.state && r.variant === s.variant,
                  );
                  return `${VARIANT_WORD[s.variant]} ${reached ? pct(s.score) : "not reached"}`;
                })
                .join(", ")}
            </p>
          </div>
        </div>
      )}
      <Rows>
        <Row label="Behaviour">
          {original.total > 0 && `Original ${original.passed} of ${original.total}, `}
          kit {v.behaviour.passed} of {v.behaviour.total} checks pass
        </Row>
        {v.visual && (
          <Row label="Looks">
            {pct(v.visual.score)} like the original overall
            {v.original?.visual && (
              <span className="text-fg-muted">
                {" "}
                (the original against its own capture: {pct(v.original.visual.score)})
              </span>
            )}
          </Row>
        )}
      </Rows>
      <CopyCommand
        cmd={`bunx @kesai/verify ${siteSlug}/${part.slug} --url http://localhost:5173/<your-page>`}
        what="Verify command"
      />
    </div>
  );
}

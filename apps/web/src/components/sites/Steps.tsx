// The part page's last two steps. "Get it": the kit's install command, what it is and what its
// licence means for your app, what it fixes, and the catalogue component it's built on (the full
// comparison with that component waits behind a disclosure). "Check it": the original and the
// kit in the selected state at the same scale, then every check on both, and the command to run
// the same checks on your own page. Both render only when the part has a kit.
import { humanizeSlug } from "@cc/core";
import { copyVerdict } from "@cc/core/sites";
import { button, cn, Icon, SegmentedControl } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { type CSSProperties, type ReactNode, useState } from "react";
import type { PartView } from "../../lib/sites.server.ts";
import { captureDate } from "../../lib/sites.ts";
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
import { CopyCommand } from "./CopyCommand.tsx";
import { CAPTURE_SCALE, MAT, MAT_PX, MAX_REAL_SCALE, matStyle, SPECIMEN } from "./Crop.tsx";
import { behaviourLine, Diff, DisclosureRow, Row, Rows, SameScale } from "./Inspector.tsx";
import { More } from "./More.tsx";
import { PassMark } from "./Teardown.tsx";
import { useDocumentTheme } from "./useDocumentTheme.ts";

/** An install command that points at a kit server on this machine, not a public registry. */
const LOCAL_REGISTRY = /\/\/(localhost|127\.0\.0\.1)[:/]/;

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
    ? `${basis.library} ${basis.title}`
    : kit.basis
      ? `${kit.basis.library} ${humanizeSlug(kit.basis.item)}`
      : null;
  const copyleft = site && !site.copy.canCopyIntoClosedSource && site.copy.policy !== "unknown";
  const n = kit.fixes.length;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <CopyCommand cmd={kit.installCmd} what="Install command" />
        {LOCAL_REGISTRY.test(kit.installCmd) && (
          <p className="text-caption text-fg-muted">
            Local dev registry: works only while Kesai's kit server runs on this machine.
          </p>
        )}
      </div>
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
              className={`inline-flex min-h-6 pointer-coarse:min-h-11 items-center ${inlineLink}`}
              data-tip={`Every library's ${part.typeLabel.toLowerCase()}, compared`}
            >
              {basisName}
            </Link>
          </Row>
        )}
        {n === 0 && kit.kind === "extracted" && t.a11y && (
          // The original's code, so the original's behaviour, gaps included.
          <Row label="Behaviour">Same as the original: {behaviourLine(t.a11y)}</Row>
        )}
        {n > 0 && (
          <DisclosureRow
            label="Fixes"
            summary={`${n} ${n === 1 ? "issue" : "issues"} in the original`}
          >
            <ul className="flex max-w-prose flex-col gap-3">
              {kit.fixes.map((f) => (
                <li key={f.check}>
                  <PassMark pass>
                    {checkLabel(t, f.check)}
                    <span className="mt-1 block text-fg-muted">{f.note}</span>
                  </PassMark>
                </li>
              ))}
            </ul>
          </DisclosureRow>
        )}
        {copyleft && site && (
          <DisclosureRow
            label="Original"
            summary={`${licenceShort(site.licence)}: your app must be ${licenceShort(site.licence).split("-")[0]} too`}
          >
            <p className="max-w-prose text-fg-muted">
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
              className={`mt-3 inline-flex min-h-11 items-center gap-1 ${inlineLink}`}
            >
              Open the original source
              <Icon name="arrowUpRight" size={12} className="text-fg-muted" />
            </a>
          </DisclosureRow>
        )}
      </Rows>
      {basis && (
        // For someone weighing the plain component instead of the kit: worth a screen, so asked for.
        <More summary={`Compare with plain ${basis.library}`} wide>
          <div className="flex flex-col gap-6">
            <SameScale part={part} entry={basis} siteName={siteName} grade={graded} />
            {graded && <Diff graded={graded} />}
          </div>
        </More>
      )}
    </div>
  );
}

const VARIANT_WORD: Record<string, string> = { light: "light", dark: "dark", phone: "phone" };

function pct(score: number): string {
  return `${Math.round(score * 100)}%`;
}

/**
 * Side by side, both images sit at real scale, top-aligned, in the same window this tall
 * (≈520px panes with their 24px padding), so the same rows line up; "Show full height"
 * lifts the window on both at once.
 */
const PAIR_WINDOW_H = 472;

/**
 * One side of the proof pair: a label, then the image on the stage colour, at the shared scale.
 * Each image is laid out at its own size, so a render a few pixels off the original's shows as it
 * is rather than stretched to match.
 */
function ProofPane({
  label,
  image,
  alt,
  scale,
  clip,
  className,
  children,
}: {
  label: string;
  image: StateImage | null;
  alt: string;
  /** Real-size scale shared by both panes, so they compare at the same scale. */
  scale: number;
  /** Clip to the shared window (top-aligned) instead of full height. */
  clip: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const real = image ? (image.width / CAPTURE_SCALE) * scale : 0;
  const width = {
    "--real": `${Math.round(real) + MAT_PX}px`,
    "--window": `${PAIR_WINDOW_H}px`,
  } as CSSProperties;
  return (
    <figure className={cn("flex min-w-0 flex-col gap-3", className)}>
      <figcaption className="text-ui font-medium text-fg">{label}</figcaption>
      <div className="flex min-h-80 flex-1 justify-center overflow-hidden rounded-card bg-stage p-6 shadow-tile">
        <div
          className={cn(
            "flex min-w-0 flex-1 items-start justify-center overflow-hidden",
            clip && "max-h-(--window)",
          )}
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

/**
 * The original and the kit in one state, at one scale. Side by side from 768px; below that, one
 * pane with an Original | Kit switch, so the two are compared in the same place, not a screen
 * apart.
 *
 * Mount point: `CompareSlider` (one pane with a divider and a difference view) replaces this
 * component when it lands; it takes the same props.
 */
function ProofPair({
  siteName,
  original,
  kit,
  unreached,
  alt,
}: {
  siteName: string;
  original: StateImage | null;
  kit: KitRender | null;
  /** The kit couldn't be driven into this state: its pane says so instead of an image. */
  unreached: { note: string | null } | null;
  /** "<part>, <state>", for both images' alt text. */
  alt: { original: string; kit: string };
}) {
  const [fullHeight, setFullHeight] = useState(false);
  const [side, setSide] = useState<"original" | "kit">("kit");
  // Same scale for both: tall parts at 1×, small ones up to the stage's real-size cap.
  const scale = original && original.height > original.width * 1.3 ? 1 : MAX_REAL_SCALE;
  // A part taller than the window is clipped until expanded, on both at once.
  const realH = (img: StateImage | null) =>
    img ? (img.height / CAPTURE_SCALE) * scale + MAT_PX : 0;
  const tall = Math.max(realH(original), realH(kit)) > PAIR_WINDOW_H;
  const clip = tall && !fullHeight;
  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl
        label="Show"
        value={side}
        onChange={setSide}
        options={[
          { value: "original", label: siteName },
          { value: "kit", label: "Kit" },
        ]}
        className="self-start md:hidden"
      />
      <div className="grid gap-4 md:grid-cols-2">
        <ProofPane
          label={siteName}
          image={original}
          alt={alt.original}
          scale={scale}
          clip={clip}
          className={side === "original" ? "" : "max-md:hidden"}
        />
        <ProofPane
          label="Kit"
          image={unreached ? null : kit}
          alt={alt.kit}
          scale={scale}
          clip={clip}
          className={side === "kit" ? "" : "max-md:hidden"}
        >
          {unreached && (
            <div className="flex max-w-sm flex-col gap-2 self-center text-center">
              <p className="text-ui font-medium text-fg">Not reached</p>
              {unreached.note && <p className="text-ui text-fg-muted">{unreached.note}</p>}
            </div>
          )}
        </ProofPane>
      </div>
      {tall && (
        <button
          type="button"
          aria-expanded={fullHeight}
          onClick={() => setFullHeight((x) => !x)}
          className={button("ghost", "sm", "self-start text-fg")}
        >
          <Icon name="chevronDown" size={14} className={fullHeight ? "rotate-180" : ""} />
          {fullHeight ? "Show less" : "Show full height"}
        </button>
      )}
    </div>
  );
}

/** A pass or a fail in a table cell, said in words for screen readers. */
function Verdict({ pass }: { pass: boolean | null }) {
  if (pass === null) return <span className="text-fg-muted">Not run</span>;
  return (
    <span className={cn("inline-flex items-center", pass ? "text-ok" : "text-warn")}>
      <Icon name={pass ? "check" : "x"} size={16} />
      <span className="sr-only">{pass ? "Passes" : "Fails"}</span>
    </span>
  );
}

const KIND_LABEL = { keyboard: "Keyboard", axe: "Axe" } as const;

/**
 * Every check, the original against the kit, grouped by how it ran (keyboard script or axe rule);
 * within a group, the original's failures first.
 */
function CheckTable({ part, siteName }: { part: PartView; siteName: string }) {
  const t = part.teardown;
  const v = t?.verification;
  if (!t || !v) return null;
  const originalChecks =
    v.original?.behaviour.checks ??
    (t.a11y?.keyboard ?? []).map((k) => ({ id: k.id, pass: k.pass, note: k.note }));
  const byId = new Map(originalChecks.map((c) => [c.id, c]));
  const rows = v.behaviour.checks
    .map((kit) => ({
      id: kit.id,
      kind: kit.kind ?? "keyboard",
      kit,
      original: byId.get(kit.id) ?? null,
    }))
    .sort((a, b) => Number(a.original?.pass ?? true) - Number(b.original?.pass ?? true));
  const groups = (["keyboard", "axe"] as const)
    .map((kind) => ({ kind, rows: rows.filter((r) => r.kind === kind) }))
    .filter((g) => g.rows.length > 0);
  const col = "w-20 text-center sm:w-32";
  return (
    <table className="w-full max-w-3xl text-left text-ui">
      <caption className="sr-only">Checks, {siteName} against the kit</caption>
      <thead>
        <tr className="text-caption text-fg-muted">
          <th scope="col" className="pb-3 font-normal">
            Check
          </th>
          <th scope="col" className={cn(col, "pb-3 font-normal")}>
            {siteName}
          </th>
          <th scope="col" className={cn(col, "pb-3 font-normal")}>
            Kit
          </th>
        </tr>
      </thead>
      {groups.map((g) => (
        <tbody key={g.kind}>
          {groups.length > 1 && (
            <tr>
              <th scope="colgroup" colSpan={3} className="pt-6 pb-2 font-medium text-fg">
                {KIND_LABEL[g.kind]}
              </th>
            </tr>
          )}
          {g.rows.map((r) => {
            const note =
              r.original && !r.original.pass ? r.original.note : !r.kit.pass ? r.kit.note : null;
            return (
              <tr key={r.id} className="border-t border-line">
                <th scope="row" className="py-3 pr-4 align-top font-normal text-fg">
                  {checkLabel(t, r.id)}
                  {note && <span className="mt-1 block text-caption text-fg-muted">{note}</span>}
                </th>
                <td className={cn(col, "py-3 align-top")}>
                  <Verdict pass={r.original?.pass ?? null} />
                </td>
                <td className={cn(col, "py-3 align-top")}>
                  <Verdict pass={r.kit.pass} />
                </td>
              </tr>
            );
          })}
        </tbody>
      ))}
    </table>
  );
}

export function CheckIt({
  siteName,
  part,
  current,
  onCurrent,
}: {
  siteName: string;
  part: PartView;
  /** The state selected in "See it"; picking one here moves both. */
  current: string;
  onCurrent: (state: string) => void;
}) {
  const t = part.teardown;
  const v = t?.verification;
  const pageTheme = useDocumentTheme();
  // Scores per state and variant (light, dark, phone) that have a kit render to show. A state
  // without a render says nothing rather than "not reached".
  // A state the kit couldn't be driven into is kept and said: "Not reached", with why.
  const scored = (v?.visual?.perState ?? []).filter(
    (s) =>
      t?.states.some((x) => x.state === s.state) &&
      (s.reached === false ||
        t.kitRenders.some((r) => r.state === s.state && r.variant === s.variant)),
  );
  const keys: string[] = [...new Set(scored.map((s) => s.state))];
  if (!t?.kit || !v) return null;

  // The portable behaviour spec the kit installs: the same checks, runnable on your page.
  const spec = t.kit.files.find((f) => f.endsWith(".kesai.spec.ts")) ?? null;
  // Transcribed from the capture rather than run now (Excalidraw's keyboard checks).
  const recorded = v.original?.origin === "recorded";
  const checked = captureDate(v.checkedAt);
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
  const stateName = pick ? stateLabel(pick.state).toLowerCase() : "";
  const unreached = pick?.reached === false ? { note: pick.note ?? null } : null;
  // States the check lists but couldn't score (no original screenshot): said, not hidden.
  const missing = v.visual?.missing ?? [];

  return (
    <div className="flex max-w-5xl flex-col gap-10">
      {pick && (
        <div className="flex flex-col gap-4">
          {keys.length > 1 && (
            <SegmentedControl
              label="State checked"
              value={pick.state}
              onChange={onCurrent}
              options={keys.map((k) => ({ value: k, label: stateLabel(k as PartState) }))}
              className="max-w-full self-start overflow-x-auto [scrollbar-width:none]"
            />
          )}
          <ProofPair
            key={`${pick.state}.${pick.variant}`}
            siteName={siteName}
            original={originalImage}
            kit={render}
            unreached={unreached}
            alt={{
              original: `${siteName} ${part.label}, ${stateName}`,
              kit: `The kit's ${part.label.toLowerCase()}, ${stateName}`,
            }}
          />
          <p className="text-ui text-fg" aria-live="polite">
            {/* Every rendered variant of this state, as measured: low phone scores are shown
                as they are. The overall figure is in the scorecard. */}
            Looks alike in this state:{" "}
            {variants
              .map((s) =>
                s.reached === false
                  ? `${VARIANT_WORD[s.variant]} not reached`
                  : `${VARIANT_WORD[s.variant]} ${pct(s.score)}`,
              )
              .join(", ")}
          </p>
          {missing.length > 0 && (
            <p className="text-caption text-fg-muted">
              Not scored:{" "}
              {missing
                .map(
                  (m) =>
                    `${stateLabel(m.state).toLowerCase()} (${VARIANT_WORD[m.variant]}), ${m.why}`,
                )
                .join("; ")}
            </p>
          )}
        </div>
      )}
      <div className="flex flex-col gap-3">
        <CheckTable part={part} siteName={siteName} />
        <p className="text-caption text-fg-muted">
          {[
            checked && `Checked ${checked}`,
            recorded && `${siteName}'s results recorded from the capture, not re-run`,
          ]
            .filter(Boolean)
            .join(". ")}
          {(checked || recorded) && "."}
        </p>
      </div>
      {spec && (
        <div className="flex flex-col gap-3">
          <p className="text-ui text-fg">Run the same checks on your page</p>
          <CopyCommand
            cmd={`KESAI_URL=<your page> npx playwright test ${spec}`}
            what="Test command"
          />
        </div>
      )}
    </div>
  );
}

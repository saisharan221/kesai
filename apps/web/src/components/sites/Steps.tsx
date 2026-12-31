// The part's Details, kit side. KitRows: the component the kit is built on, its fixes, and what
// a copyleft original's licence means (the install line and licence are above, on the page).
// CheckIt: the original and the kit in the selected state at the same scale, then every check on
// both, and the command to run the same checks on your own page. Both render only with a kit.
import { humanizeSlug, midSentence } from "@cc/core";
import { cn, Icon, SegmentedControl } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import type { PartView } from "../../lib/sites.server.ts";
import { captureDate } from "../../lib/sites.ts";
import {
  gradeOf,
  type KitRender,
  licenceShort,
  type PartState,
  stateLabel,
  type TeardownSite,
} from "../../lib/teardown.ts";
import { CompareSlider } from "./CompareSlider.tsx";
import { CopyCommand } from "./CopyCommand.tsx";
import { CAPTURE_SCALE, PHONE_CAPTURE_SCALE } from "./Crop.tsx";
import { Diff, DisclosureRow, Row, Rows, SameScale } from "./Inspector.tsx";
import { More } from "./More.tsx";
import { PassMark } from "./Teardown.tsx";
import { useDocumentTheme } from "./useDocumentTheme.ts";

/** A check id's plain wording, from the part's own a11y record (falls back to the id). */
function checkLabel(t: NonNullable<PartView["teardown"]>, id: string): string {
  return t.a11y?.keyboard.find((k) => k.id === id)?.check ?? id;
}

const inlineLink =
  "text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg";

/**
 * What the kit adds beyond its install line, as rows for Details: the component it's built on,
 * its fixes, and (for a copyleft original) what copying the original's code would mean.
 */
export function KitRows({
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
      <Rows>
        {basisName && (
          <Row label="Built on">
            <Link
              to="/compare/$type"
              params={{ type: part.type }}
              className={`inline-flex min-h-6 touch:min-h-11 items-center ${inlineLink}`}
              data-tip={`Every library's ${midSentence(part.typeLabel)}, compared`}
            >
              {basisName}
            </Link>
          </Row>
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
          {originalImage && (
            // One instance across states, so the mode and divider position carry over.
            <CompareSlider
              productName={siteName}
              original={{
                src: originalImage.image,
                alt: `${siteName} ${part.label}, ${stateName}`,
                width: originalImage.width,
                height: originalImage.height,
                tone: originalImage.tone,
              }}
              kit={
                render && !unreached
                  ? {
                      src: render.image,
                      alt: `The kit's ${midSentence(part.label)}, ${stateName}`,
                      width: render.width,
                      height: render.height,
                    }
                  : null
              }
              notReached={unreached?.note ?? null}
              captureScale={pick.variant === "phone" ? PHONE_CAPTURE_SCALE : CAPTURE_SCALE}
            >
              {keys.length > 1 && (
                <SegmentedControl
                  label="State checked"
                  value={pick.state}
                  onChange={onCurrent}
                  options={keys.map((k) => ({ value: k, label: stateLabel(k as PartState) }))}
                  className="max-w-full self-start overflow-x-auto [scrollbar-width:none]"
                />
              )}
            </CompareSlider>
          )}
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

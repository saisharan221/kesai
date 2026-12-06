// The part page's last two steps. "Get it": the kit's install command, what it is and what its
// licence means for your app, what it fixes, and what it's built on. "Check it": the kit against
// the original, and the command to check it yourself. Both render only when the part has a kit;
// a part without one shows no placeholder.
import { copyVerdict } from "@cc/core/sites";
import { button, Icon } from "@cc/ui";
import type { ReactNode } from "react";
import type { PartView } from "../../lib/sites.server.ts";
import { copyText } from "../../lib/store.ts";
import {
  gradeOf,
  licenceShort,
  type PartKit,
  stateLabel,
  type TeardownSite,
} from "../../lib/teardown.ts";
import { Diff, Row, SameScale } from "./Inspector.tsx";
import { PassMark } from "./Teardown.tsx";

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
function More({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="group/more">
      <summary className="inline-flex min-h-6 cursor-pointer list-none items-center gap-2 rounded-mini text-fg outline-offset-2 [&::-webkit-details-marker]:hidden">
        <span>{summary}</span>
        <Icon
          name="chevronDown"
          size={14}
          className="shrink-0 text-fg-muted transition-transform duration-150 group-open/more:rotate-180"
        />
      </summary>
      <div className="mt-3 max-w-prose">{children}</div>
    </details>
  );
}

/** "Clean-room rebuild on shadcn/ui, MIT" / "Extracted from Excalidraw (MIT)". */
function kindLine(kit: PartKit, siteName: string, site: TeardownSite | null, basisName?: string) {
  if (kit.kind === "extracted") {
    return `Extracted from ${siteName} (${licenceShort(site?.licence ?? kit.licence)})`;
  }
  const on = basisName ? ` on ${basisName}` : "";
  return `${kit.cleanRoom ? "Clean-room rebuild" : "Rebuild"}${on}, ${licenceShort(kit.licence)}`;
}

/** What the kit's licence means for the reader's own app, in one line. */
function licenceMeaning(spdx: string): string {
  const v = copyVerdict(spdx);
  if (v.canCopyIntoClosedSource)
    return "Fine in any app, open or closed source; keep its licence notice.";
  if (v.policy === "unknown") return "No licence stated: don't ship it until there is one.";
  return `Your app must be released under ${licenceShort(spdx)} too.`;
}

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
  const basis = kit.basis
    ? (part.matches.find((m) => m.id === `${kit.basis?.library}/${kit.basis?.item}`) ?? null)
    : null;
  const graded = basis ? gradeOf(t, basis.id) : null;
  const copyleft = site && !site.copy.canCopyIntoClosedSource && site.copy.policy !== "unknown";
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <CopyCommand cmd={kit.installCmd} what="Install command" />
        <dl className="flex max-w-2xl flex-col gap-3">
          <Row label="What it is">
            {kindLine(kit, siteName, site, basis?.library ?? kit.basis?.library)}
            <span className="block text-fg-muted">{licenceMeaning(kit.licence)}</span>
          </Row>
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
                  {siteName}'s own code is {licenceShort(site.licence)}. Copy it and your app must
                  be released under the same licence.{" "}
                  {kit.cleanRoom
                    ? `This kit was written from a spec without that code, so it's ${licenceShort(kit.licence)}.`
                    : ""}
                </p>
                <a
                  href={t.source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-3 inline-flex min-h-6 items-center gap-1 text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg"
                >
                  Open the original source
                  <Icon name="arrowUpRight" size={12} className="text-fg-muted" />
                </a>
              </More>
            </Row>
          )}
        </dl>
      </div>
      {basis && (
        <div className="flex flex-col gap-6">
          <h3 className="text-ui font-semibold text-fg">Built on</h3>
          <SameScale part={part} entry={basis} siteName={siteName} grade={graded} />
          {graded && <Diff graded={graded} />}
        </div>
      )}
    </div>
  );
}

function pct(score: number): string {
  return `${Math.round(score * 100)}%`;
}

/** A check id's plain wording, from the part's own a11y record (falls back to the id). */
function checkLabel(t: NonNullable<PartView["teardown"]>, id: string): string {
  return t.a11y?.keyboard.find((k) => k.id === id)?.check ?? id;
}

export function CheckIt({ part }: { part: PartView }) {
  const t = part.teardown;
  const v = t?.verification;
  if (!t?.kit || !v) return null;
  const keyboard = t.a11y?.keyboard ?? [];
  const original = v.original?.behaviour ?? {
    passed: keyboard.filter((k) => k.pass).length,
    total: keyboard.length,
  };
  const visual = v.visual;
  const states = (visual?.perState ?? [])
    .map((s) => `${stateLabel(s.state).toLowerCase()} ${pct(s.score)}`)
    .join(", ");
  return (
    <div className="flex flex-col gap-4">
      <dl className="flex max-w-2xl flex-col gap-3">
        <Row label="Behaviour">
          {original.total > 0 && `Original ${original.passed} of ${original.total}, `}
          kit {v.behaviour.passed} of {v.behaviour.total} checks pass
        </Row>
        {visual && (
          <Row label="Looks">
            {pct(visual.score)} like the original
            {states && <span className="block text-fg-muted">By state: {states}</span>}
          </Row>
        )}
      </dl>
      <CopyCommand cmd={`bunx @kesai/verify ${t.kit.registryUrl}`} what="Verify command" />
    </div>
  );
}

// Under the hero, the three things people act on, each said once: how to get it (the install
// command, or a build prompt when there's no kit), its licence and origin in one line, and the
// proof in one row. Everything else waits in Details.
import { copyVerdict } from "@cc/core/sites";
import { button, cn, Icon } from "@cc/ui";
import type { PartView } from "../../lib/sites.server.ts";
import { licenceShort, type PartKit, type TeardownSite } from "../../lib/teardown.ts";
import { CopyCommand } from "./CopyCommand.tsx";

/** What the licence means for the reader's app, for the licence line's tooltip. */
function licenceTip(spdx: string): string {
  const v = copyVerdict(spdx);
  if (v.canCopyIntoClosedSource) return "Fine in any app, open or closed source. Keep the notice.";
  if (v.policy === "unknown") return "No licence stated: don't ship it until there is one.";
  return `Your app must be released under ${licenceShort(spdx)} too.`;
}

/** "MIT, extracted from Excalidraw v0.18.1" or "MIT, clean-room rebuild". */
export function licenceLine(
  kit: Pick<PartKit, "kind" | "licence" | "cleanRoom">,
  siteName: string,
  site: TeardownSite | null,
): string {
  const licence = licenceShort(kit.licence);
  if (kit.kind === "extracted") {
    const v = site?.version.tag ? ` ${site.version.tag}` : "";
    return `${licence}, extracted from ${siteName}${v}`;
  }
  return `${licence}, ${kit.cleanRoom ? "clean-room rebuild" : "rebuild"}`;
}

interface Proof {
  label: string;
  value: string;
  pass?: boolean;
  tip: string;
}

/** The kit's proof (or, with no kit, the original's): keyboard, accessibility, look. */
export function proofOf(part: PartView): Proof[] {
  const t = part.teardown;
  if (!t) return [];
  const v = t.verification;
  const out: Proof[] = [];
  if (t.kit && v) {
    const keys = v.behaviour.checks.filter((c) => (c.kind ?? "keyboard") === "keyboard");
    const axe = v.behaviour.checks.filter((c) => c.kind === "axe");
    if (keys.length)
      out.push({
        label: "Keyboard",
        value: `${keys.filter((c) => c.pass).length}/${keys.length}`,
        tip: "Keyboard checks the kit passes",
      });
    if (axe.length) {
      const fails = axe.filter((c) => !c.pass).length;
      out.push({
        label: "Accessibility",
        value: fails ? `${fails} ${fails === 1 ? "issue" : "issues"}` : "Passes",
        pass: fails === 0,
        tip: "Axe rules on the kit",
      });
    }
    if (v.visual)
      out.push({
        label: "Match",
        value: `${Math.round(v.visual.score * 100)}%`,
        tip: `How alike the kit looks to the original, across its states`,
      });
    return out;
  }
  const a11y = t.a11y;
  if (a11y?.keyboard.length)
    out.push({
      label: "Keyboard",
      value: `${a11y.keyboard.filter((k) => k.pass).length}/${a11y.keyboard.length}`,
      tip: "Keyboard checks the original passes",
    });
  if (a11y?.axe) {
    const n = a11y.axe.violations;
    out.push({
      label: "Accessibility",
      value: n ? `${n} ${n === 1 ? "issue" : "issues"}` : "Passes",
      pass: n === 0,
      tip: "Axe rules on the original",
    });
  }
  return out;
}

export function PartFacts({
  part,
  siteName,
  site,
  onCopyPrompt,
}: {
  part: PartView;
  siteName: string;
  site: TeardownSite | null;
  /** Copies the build prompt (offered when there's no kit). */
  onCopyPrompt: () => void;
}) {
  const kit = part.teardown?.kit ?? null;
  const proof = proofOf(part);
  const licence = kit
    ? { text: licenceLine(kit, siteName, site), tip: licenceTip(kit.licence) }
    : site
      ? {
          text: `${licenceShort(site.licence)} licence, the original`,
          tip: licenceTip(site.licence),
        }
      : null;
  return (
    <div className="flex flex-col gap-5">
      {kit ? (
        <CopyCommand cmd={kit.installCmd} what="Install command" />
      ) : (
        <div>
          <button
            type="button"
            className={button("primary", "md", "max-sm:min-h-11 pointer-coarse:min-h-11")}
            data-tip="A prompt for Claude or Cursor with this part, what to install and the states to cover"
            onClick={onCopyPrompt}
          >
            <Icon name="copy" size={15} />
            Copy build prompt
          </button>
        </div>
      )}
      {(licence || proof.length > 0) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-10">
          {licence && (
            <p className="text-ui text-fg">
              <span data-tip={licence.tip} className="cursor-help">
                {licence.text}
              </span>
            </p>
          )}
          {proof.length > 0 && (
            <ul aria-label="Checks" className="flex flex-wrap gap-x-6 gap-y-2 text-ui">
              {proof.map((p) => (
                <li key={p.label} data-tip={p.tip} className="inline-flex items-baseline gap-2">
                  <span className="text-fg-muted">{p.label}</span>
                  <span className="inline-flex items-center gap-1 font-medium text-fg tabular-nums">
                    {p.pass !== undefined && (
                      <Icon
                        name={p.pass ? "check" : "x"}
                        size={14}
                        className={cn("self-center", p.pass ? "text-ok" : "text-warn")}
                      />
                    )}
                    {p.value}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

// The small marks every teardown surface shares (part view, product header, /sites, /compare):
// one import each, so a grade, a source link or a licence warning reads the same everywhere.

import type { CopyVerdict } from "@cc/core/sites";
import { badge, cn, Icon } from "@cc/ui";
import {
  GRADE_LABEL,
  GRADE_TIP,
  licenceShort,
  licenceUrl,
  type MatchGrade,
  type PartSource,
} from "../../lib/teardown.ts";

/**
 * How well an installable component matches the real part. Confidence reads as fill weight:
 * Exact is cobalt, Close is a neutral fill, Adapt is an outline. Never a status colour: a weak
 * match is not an error.
 */
export function GradeBadge({ grade, className }: { grade: MatchGrade; className?: string }) {
  return (
    <span
      className={cn(
        badge,
        "shrink-0",
        grade === "exact" && "bg-accent-soft text-accent-ink",
        grade === "close" && "text-fg",
        grade === "adapt" &&
          "bg-transparent text-fg-muted shadow-[inset_0_0_0_1px_var(--line-strong)]",
        className,
      )}
      title={GRADE_TIP[grade]}
    >
      {GRADE_LABEL[grade]}
    </span>
  );
}

/** `InternalDatePicker` with its file and line, pinned to the captured commit. */
export function SourceLink({
  source,
  showPath = true,
  className,
}: {
  source: PartSource;
  showPath?: boolean;
  className?: string;
}) {
  const file = source.path.split("/").pop() ?? source.path;
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noreferrer noopener"
      className={cn(
        "group/src inline-flex min-w-0 max-w-full flex-col rounded-mini outline-offset-2",
        className,
      )}
      title={`${source.path}:${source.line}`}
    >
      <span className="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-fg">
        <Icon name="code" size={14} className="shrink-0 text-fg-subtle" />
        <span className="truncate underline decoration-transparent underline-offset-4 transition-colors group-hover/src:decoration-line-strong">
          {source.component}
        </span>
        <Icon name="arrowUpRight" size={12} className="shrink-0 text-fg-subtle" />
      </span>
      {showPath && (
        <span className="mt-0.5 truncate pl-5 font-mono text-meta text-fg-subtle">
          {file}:{source.line}
        </span>
      )}
    </a>
  );
}

/**
 * The product's licence, said as what it means for the reader: copyleft products can be studied
 * and rebuilt, not pasted into closed-source code.
 */
export function LicenceNote({
  licence,
  copy,
  className,
}: {
  licence: string;
  /** `copyVerdict(licence)` from `@cc/core/sites`: the reason is the tooltip. */
  copy: CopyVerdict;
  className?: string;
}) {
  const short = licenceShort(licence);
  const canCopy = copy.canCopyIntoClosedSource;
  return (
    <a
      href={licenceUrl(licence)}
      target="_blank"
      rel="noreferrer noopener"
      className={cn(
        "group/lic inline-flex min-h-6 min-w-0 max-w-full items-start gap-1.5 py-0.5 rounded-mini text-sm outline-offset-2",
        className,
      )}
      title={copy.reason}
    >
      <Icon name="lock" size={14} className="mt-[3px] shrink-0 text-fg-subtle" />
      <span className="min-w-0 text-fg underline decoration-transparent underline-offset-4 transition-colors group-hover/lic:decoration-line-strong">
        {canCopy
          ? `Can copy with credit: ${short}`
          : copy.policy === "unknown"
            ? "No licence: don't copy"
            : `Can't copy into closed source: ${short}`}
      </span>
    </a>
  );
}

/** A check or a cross, then the label. Fail is quiet (never red): it's a finding, not an error. */
export function PassMark({ pass, children }: { pass: boolean; children: React.ReactNode }) {
  return (
    <span className="flex min-w-0 items-start gap-2">
      <Icon
        name={pass ? "check" : "x"}
        size={14}
        className={cn("mt-[3px] shrink-0", pass ? "text-ok" : "text-warn")}
      />
      <span className="sr-only">{pass ? "Passes:" : "Fails:"}</span>
      <span className={cn("min-w-0", pass ? "text-fg-muted" : "text-fg")}>{children}</span>
    </span>
  );
}

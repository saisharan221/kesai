// A's deep capture in "How it's built": what a screen reader said per key, and the values
// measured off the running part with the source line each came from. The page shows each as one
// line that opens to these.
import { button } from "@cc/ui";
import { useState } from "react";
import {
  type DeepView,
  MEASURED_ORDER,
  type MeasuredView,
  type SpokenStep,
  type TeardownSite,
} from "../../lib/teardown.ts";

const MOVES = /^Arrow(Up|Down|Left|Right)$/;

/** The one line: the failure in plain words when the highlight moves silently. */
export function screenReaderLine(steps: readonly SpokenStep[]): string {
  const moves = steps.filter((s) => MOVES.test(s.key));
  const silent = steps.filter((s) => s.spoken.length === 0);
  if (moves.length && moves.every((s) => s.spoken.length === 0)) {
    return "Says nothing as the highlight moves";
  }
  if (!silent.length) return "Announces every key";
  return `Says nothing for ${silent.length} of ${steps.length} keys`;
}

/** What was said for each key, in order; silence is said as such. */
export function ScreenReaderSteps({ steps }: { steps: readonly SpokenStep[] }) {
  return (
    <ol className="flex max-w-3xl flex-col gap-2">
      {steps.map((s, i) => (
        <li key={i} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-4">
          <kbd className="font-mono text-meta text-fg">{s.key}</kbd>
          <span className={s.spoken.length ? "text-fg" : "text-fg-muted"}>
            {s.spoken.length ? s.spoken.join(" · ") : "(nothing)"}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Rows shown before "Show all". */
const FIRST = 12;

/** The measured values grouped, each linked to its source line; the first dozen until asked. */
export function MeasuredTable({
  measured,
  site,
}: {
  measured: NonNullable<DeepView["measured"]>;
  site: TeardownSite | null;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? measured.values : measured.values.slice(0, FIRST);
  const groups = MEASURED_ORDER.flatMap((g) => {
    const rows = shown.filter((v) => v.group === g);
    return rows.length ? [{ group: g, rows }] : [];
  });
  const href = (v: MeasuredView) =>
    v.source && site
      ? `${site.repo}/blob/${site.version.commit}/${v.source.path}#L${v.source.line}`
      : null;
  return (
    <div>
      <div className="max-w-full overflow-x-auto">
        <table className="w-full text-left text-ui">
          {groups.map(({ group, rows }) => (
            <tbody key={group}>
              <tr>
                <th
                  scope="colgroup"
                  colSpan={3}
                  className="pt-4 pb-2 font-medium text-fg first:pt-0"
                >
                  {group}
                </th>
              </tr>
              {rows.map((v, i) => {
                const url = href(v);
                const file = v.source?.path.split("/").pop();
                return (
                  <tr
                    key={`${v.element}-${v.property}-${i}`}
                    className="align-baseline max-sm:grid max-sm:grid-cols-[auto_minmax(0,1fr)] max-sm:gap-x-4 max-sm:pb-2"
                  >
                    <td className="py-1 pr-5 text-fg-muted max-sm:col-span-2 max-sm:pb-0">
                      {v.element} {v.property}
                    </td>
                    <td className="py-1 pr-5 font-mono text-meta whitespace-nowrap text-fg">
                      {v.value}
                    </td>
                    <td className="py-1 font-mono text-meta whitespace-nowrap max-sm:truncate">
                      {url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-fg-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
                          title={`${v.source?.path}:${v.source?.line}`}
                        >
                          {file}:{v.source?.line}
                        </a>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
      {measured.values.length > FIRST && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll((x) => !x)}
          className={button("ghost", "sm", "mt-3 text-fg")}
        >
          {all ? "Show fewer" : "Show all"}
        </button>
      )}
    </div>
  );
}

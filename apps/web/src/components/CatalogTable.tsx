// The table of a catalogue page: its rows on one quiet surface. The first cell of a row starts, and
// the last one ends, at the edge of the text around the table.
import type { ReactNode } from "react";

export const tableRow = "align-top *:py-3.5 md:*:align-baseline";

export function CatalogTable({
  label,
  head,
  children,
}: {
  /** The id of the heading it belongs to. */
  label: string;
  /** The `<th>`s, with the widths of their columns. */
  head: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="rounded-card bg-surface shadow-tile">
      <table className="w-full table-fixed text-left text-sm" aria-labelledby={label}>
        <thead className="text-meta text-fg-subtle">
          <tr className="*:py-3 *:align-baseline *:font-medium">{head}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

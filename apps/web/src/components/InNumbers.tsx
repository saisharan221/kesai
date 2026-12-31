// What a comparison comes down to: every component on it by its size, with what it is built on, how
// many packages it adds and its licence. All rows are in the page from the start, for a search
// engine or an agent that reads it without a script. A long list opens on request.
import { type CompareEntry, midSentence } from "@cc/core";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { bySize, comparisonFacts, kindOf } from "../lib/compare-metadata.ts";
import { CatalogTable, tableRow } from "./CatalogTable.tsx";
import { GroupHeading } from "./GroupHeading.tsx";
import { ShowMore, useProgressive } from "./ShowMore.tsx";

/** Rows to start with: about one screen. */
const STEP = 12;

const base = ({ adapter, facts }: CompareEntry) =>
  facts.primitives.join(" + ") || (adapter === "html" ? "Plain HTML" : "Plain React");

export function InNumbers({
  label,
  entries,
  children,
}: {
  /** The type they all are, "Date picker". */
  label: string;
  entries: readonly CompareEntry[];
  /** Said below the table. */
  children?: ReactNode;
}) {
  const pages = useProgressive(label, STEP);
  const rows = bySize(entries);
  return (
    <section className="frame mt-24" aria-labelledby="in-numbers">
      <GroupHeading id="in-numbers">{kindOf(label, entries)} components by size</GroupHeading>
      <p className="mb-8 max-w-3xl text-ui leading-relaxed text-fg-muted">
        {comparisonFacts(label, entries).join(" ")}
      </p>
      <CatalogTable
        label="in-numbers"
        head={
          <>
            <th className="pr-2 pl-5 md:pr-4">Library</th>
            <th className="w-19 px-2 md:w-32 md:px-4">Gzipped</th>
            <th className="w-27 pr-5 pl-2 md:w-44 md:px-4">Built on</th>
            <th className="w-32 px-4 max-lg:hidden">Packages</th>
            <th className="w-48 pr-5 pl-4 max-md:hidden">Licence</th>
          </>
        }
      >
        {rows.map((e, i) => (
          <tr key={e.id} hidden={i >= pages.limit} className={tableRow}>
            <td className="pr-2 pl-5 [overflow-wrap:anywhere] md:pr-4">
              <Link
                to="/c/$lib/$"
                params={{ lib: e.lib, _splat: e.item }}
                className="font-medium text-fg hover:underline hover:decoration-line-strong hover:underline-offset-4"
              >
                {e.library}
              </Link>{" "}
              <span className="text-fg-muted max-md:block md:ml-2">{e.title}</span>
            </td>
            <td className="px-2 text-fg tabular-nums md:px-4">
              {e.sizeKB ? `${e.sizeKB} KB` : "Unknown"}
            </td>
            <td className="pr-5 pl-2 text-fg-muted md:px-4">{base(e)}</td>
            <td className="px-4 text-fg-muted tabular-nums max-lg:hidden">
              {e.facts.packages.length || "None"}
            </td>
            <td className="pr-5 pl-4 text-fg-muted max-md:hidden">{e.licence}</td>
          </tr>
        ))}
      </CatalogTable>
      <ShowMore
        shown={Math.min(pages.limit, rows.length)}
        total={rows.length}
        page={STEP}
        noun={`${midSentence(label)} components`}
        onMore={pages.more}
        onAll={pages.all}
      />
      {children}
    </section>
  );
}

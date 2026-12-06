// "How real products build it", under the compare grid: real parts of this type, one plain row
// each: the part, what the product builds it with (pinned source for teardowns, the evidence link
// otherwise), and the closest component in this comparison with its grade. The licence lives on
// the part page, said once there.
import { Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import type { SeenInPart } from "../../lib/sites.server.ts";
import { LibMark } from "../CompareGrid.tsx";
import { CropStage } from "./Crop.tsx";
import { Claim } from "./Inspector.tsx";
import { SiteLogo } from "./SiteLogo.tsx";
import { GradeBadge, SourceLink } from "./Teardown.tsx";

const COLS =
  "sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]";

/** A cell's label: visible on phones (stacked rows), read by screen readers everywhere. */
export function CellLabel({ children }: { children: string }) {
  return <span className="mb-1 block text-meta text-fg-muted lg:sr-only">{children}</span>;
}

export function SeenIn({ parts, typeLabel }: { parts: readonly SeenInPart[]; typeLabel: string }) {
  // Teardowns only: earlier public-page captures are behind a link on the pattern page.
  const rows = parts.filter((p) => !p.legacy);
  if (!rows.length) return null;
  return (
    <section aria-labelledby="seen-in" className="frame mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="seen-in" className="text-xl font-semibold tracking-[-0.025em]">
          How real products build it
        </h2>
        <Link
          to="/sites/patterns/$type"
          params={{ type: rows[0]?.type ?? "" }}
          className="tip-end inline-flex min-h-6 items-center gap-2 text-ui text-fg-muted hover:text-fg"
          data-tip={`Every product's ${typeLabel.toLowerCase()}, side by side`}
        >
          See it in real products
          <Icon name="arrowRight" size={13} />
        </Link>
      </div>

      <div
        aria-hidden="true"
        className={`mt-8 hidden gap-x-8 pb-3 text-meta text-fg-muted lg:grid ${COLS}`}
      >
        <span />
        <span>Part</span>
        <span>Built with</span>
        <span>Closest here</span>
      </div>
      <ul className="mt-6 flex flex-col gap-8 lg:mt-0 lg:gap-6">
        {rows.map((p) => {
          const t = p.teardown;
          return (
            <li
              key={`${p.site}/${p.key}`}
              className={`grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 sm:gap-x-8 ${COLS}`}
            >
              <Link
                to="/sites/$slug"
                params={{ slug: p.site }}
                search={{ part: p.key }}
                tabIndex={-1}
                aria-hidden="true"
                className="self-center"
              >
                <CropStage
                  crop={p.crop}
                  alt=""
                  pad="p-2"
                  className="aspect-[4/3] rounded-item shadow-tile"
                />
              </Link>
              <div className="min-w-0">
                <Link
                  to="/sites/$slug"
                  params={{ slug: p.site }}
                  search={{ part: p.key }}
                  className="group/part block min-w-0 rounded-mini"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <SiteLogo name={p.siteName} logo={p.siteLogo} size={16} />
                    <span className="truncate text-ui font-medium text-fg group-hover/part:underline group-hover/part:decoration-line-strong group-hover/part:underline-offset-4">
                      {p.siteName}
                    </span>
                  </span>
                  <span className="mt-1 block truncate text-ui text-fg-muted" title={p.label}>
                    {p.label}
                  </span>
                </Link>
              </div>
              <div className="col-span-2 min-w-0 sm:col-span-1">
                <CellLabel>Built with</CellLabel>
                {t?.source ? (
                  <SourceLink source={t.source} />
                ) : p.builtWith ? (
                  <Claim claim={p.builtWith} />
                ) : (
                  <span className="text-ui text-fg-muted">Not traced yet</span>
                )}
              </div>
              <div className="col-span-2 min-w-0 sm:col-start-2 lg:col-span-1 lg:col-start-auto">
                <CellLabel>Closest here</CellLabel>
                {p.match ? (
                  <span className="flex min-w-0 items-center gap-2">
                    <LibMark name={p.match.library} logo={p.match.logo} size="sm" />
                    <Link
                      to="/c/$lib/$"
                      params={{ lib: p.match.lib, _splat: p.match.item }}
                      className="block min-w-0 truncate py-0.5 text-ui text-fg hover:underline hover:decoration-line-strong hover:underline-offset-4"
                      title={`${p.match.library} ${p.match.title}`}
                    >
                      {p.match.library}
                    </Link>
                    {t?.grade && <GradeBadge grade={t.grade} />}
                  </span>
                ) : (
                  <span className="text-ui text-fg-muted">No open-source match</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

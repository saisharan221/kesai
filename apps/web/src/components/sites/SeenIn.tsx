// "How real products build it", under the compare grid: real parts of this type, one row each,
// with the same columns everywhere: the part, what the product builds it with (pinned source for
// teardowns, the evidence link otherwise), the closest component in this comparison with its
// grade, and whether the product's own code may be copied. Same question as the grid above,
// answered from shipped products.
import { Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import type { SeenInPart } from "../../lib/sites.server.ts";
import { LibMark } from "../CompareGrid.tsx";
import { CropStage } from "./Crop.tsx";
import { Claim } from "./Inspector.tsx";
import { SiteLogo } from "./SiteLogo.tsx";
import { GradeBadge, LicenceNote, SourceLink } from "./Teardown.tsx";

const COLS =
  "sm:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[8rem_minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]";

/** A cell's label: visible on phones (stacked rows), read by screen readers everywhere. */
function CellLabel({ children }: { children: string }) {
  return <span className="mb-1 block text-meta text-fg-subtle lg:sr-only">{children}</span>;
}

export function SeenIn({ parts, typeLabel }: { parts: readonly SeenInPart[]; typeLabel: string }) {
  if (!parts.length) return null;
  const lower = typeLabel.toLowerCase();
  // Teardowns (traced to source) first: they answer more.
  const rows = [...parts].sort((a, b) => Number(Boolean(b.teardown)) - Number(Boolean(a.teardown)));
  return (
    <section aria-labelledby="seen-in" className="frame mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="seen-in" className="text-xl font-semibold tracking-[-0.025em]">
          How real products build it
        </h2>
        <Link
          to="/sites"
          search={{ type: rows[0]?.type }}
          className="inline-flex min-h-6 items-center gap-1.5 text-meta font-medium text-fg-muted hover:text-fg"
        >
          Every real {lower}
          <Icon name="arrowRight" size={13} />
        </Link>
      </div>

      <div
        aria-hidden="true"
        className={`mt-6 hidden gap-x-6 px-3 pb-2 text-meta text-fg-subtle lg:grid ${COLS}`}
      >
        <span />
        <span>Part</span>
        <span>Built with</span>
        <span>Closest here</span>
        <span>Their code</span>
      </div>
      <ul className="mt-4 flex flex-col gap-2 lg:mt-0">
        {rows.map((p) => {
          const t = p.teardown;
          return (
            <li
              key={`${p.site}/${p.key}`}
              className={`grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-card bg-surface p-3 sm:gap-x-6 ${COLS}`}
            >
              <Link
                to="/sites/$slug"
                params={{ slug: p.site }}
                search={{ part: p.key }}
                tabIndex={-1}
                aria-hidden="true"
                className="self-center"
              >
                <CropStage crop={p.crop} alt="" pad="p-2" className="aspect-[4/3] rounded-item" />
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
                    <span className="truncate text-sm font-medium text-fg group-hover/part:underline group-hover/part:decoration-line-strong group-hover/part:underline-offset-4">
                      {p.siteName}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-meta text-fg-subtle" title={p.label}>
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
                  <span className="text-sm text-fg-subtle">Not traced yet</span>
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
                      className="block min-w-0 truncate py-0.5 text-sm text-fg hover:underline hover:decoration-line-strong hover:underline-offset-4"
                      title={`${p.match.library} ${p.match.title}`}
                    >
                      {p.match.library}
                    </Link>
                    {t?.grade && <GradeBadge grade={t.grade} />}
                  </span>
                ) : (
                  <span className="text-sm text-fg-muted">No open-source match</span>
                )}
              </div>
              <div className="col-span-2 min-w-0 sm:col-span-1 lg:col-span-1">
                <CellLabel>Their code</CellLabel>
                {t ? (
                  <LicenceNote licence={t.licence} canCopy={t.canCopyIntoClosedSource} />
                ) : (
                  <span className="text-sm text-fg-subtle">Licence not checked</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

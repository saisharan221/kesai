// Long lists open a step at a time.
import { button } from "@cc/ui";
import { useState } from "react";

/** Items rendered per step in long grids and lists. */
const PAGE_SIZE = 48;

/**
 * Progressive rendering for long lists: the first `page` items, then more on request. The limit
 * resets whenever `key` changes (new filters), without an extra render pass.
 */
export function useProgressive(key: string, page = PAGE_SIZE) {
  const [state, setState] = useState({ key, limit: page });
  const limit = state.key === key ? state.limit : page;
  return {
    limit,
    more: () => setState({ key, limit: limit + page }),
    all: () => setState({ key, limit: Number.POSITIVE_INFINITY }),
  };
}

/** "Show 48 more (120 remaining)" + "Show all" under a progressively rendered list. */
export function ShowMore({
  shown,
  total,
  page = PAGE_SIZE,
  noun,
  onMore,
  onAll,
}: {
  shown: number;
  total: number;
  page?: number;
  noun: string;
  onMore: () => void;
  onAll: () => void;
}) {
  const remaining = total - shown;
  if (remaining <= 0) return null;
  const next = Math.min(page, remaining);
  return (
    <div className="mt-10 flex flex-col items-center gap-3">
      <p className="text-meta text-fg-subtle tabular-nums">
        Showing {shown.toLocaleString("en")} of {total.toLocaleString("en")} {noun}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className={button("secondary", "md")} onClick={onMore}>
          Show {next} more
        </button>
        {remaining > next && (
          <button type="button" className={button("ghost", "md")} onClick={onAll}>
            Show all
          </button>
        )}
      </div>
    </div>
  );
}

import type { ReactNode } from "react";

/** The heading of one group on a catalogue page: its name, and how many it has or the way to them. */
export function GroupHeading({
  id,
  count,
  more,
  children,
}: {
  id: string;
  count?: number | string;
  /** A link to all of the group, when only a part of it is shown. */
  more?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col items-start gap-x-4 gap-y-1 sm:mb-10 sm:flex-row sm:items-baseline lg:mb-6">
      <h2
        id={id}
        className="text-3xl font-semibold tracking-[-0.04em] text-balance lg:text-xl lg:tracking-[-0.02em]"
      >
        {children}
        {/* The count goes with the last word when the name takes two lines. */}
        {count !== undefined && (
          <span className="ml-1.5 font-mono text-meta font-normal tracking-normal text-fg-subtle tabular-nums">
            {"\u00a0"}
            {count}
          </span>
        )}
      </h2>
      {more}
    </div>
  );
}

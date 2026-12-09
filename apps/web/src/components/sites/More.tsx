import { Icon } from "@cc/ui";
import type { ReactNode } from "react";

/** A disclosure whose summary is one plain line. */
export function More({
  summary,
  children,
  wide,
}: {
  summary: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <details className="group/more">
      <summary className="inline-flex min-h-8 cursor-pointer pointer-coarse:min-h-11 list-none items-center gap-2 rounded-mini text-ui text-fg outline-offset-2 [&::-webkit-details-marker]:hidden">
        <span>{summary}</span>
        <Icon
          name="chevronDown"
          size={14}
          className="shrink-0 text-fg-muted transition-transform duration-150 group-open/more:rotate-180"
        />
      </summary>
      <div className={wide ? "mt-6" : "mt-3 max-w-prose"}>{children}</div>
    </details>
  );
}

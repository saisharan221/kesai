import type { ReactNode } from "react";

/** One real part inside a scene. `scene-app` outlines it and tells the page when it is picked. */
export function Take({
  part,
  className,
  children,
}: {
  /** `<site>/<part>`, as in tools/kits/items. */
  part: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div data-take={part} className={className}>
      {children}
    </div>
  );
}

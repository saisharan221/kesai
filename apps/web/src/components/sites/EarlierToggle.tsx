// Earlier (legacy) captures are hidden by default on /sites and pattern pages; this quiet link
// shows them, with how many there are. The choice lives in the URL (?earlier=1), so it can be shared.
import { Link } from "@tanstack/react-router";

/** The quiet switch for hidden earlier captures, with how many there are. */
export function EarlierToggle({ shown, count }: { shown: boolean; count: number }) {
  return (
    <Link
      to="."
      search={(prev: Record<string, unknown>) => ({ ...prev, earlier: shown ? undefined : true })}
      resetScroll={false}
      replace
      className="inline-flex min-h-6 pointer-coarse:min-h-11 items-center gap-2 text-ui text-fg-muted underline decoration-line-strong underline-offset-4 hover:text-fg hover:decoration-fg"
    >
      {shown ? "Hide earlier captures" : `Show earlier captures (${count})`}
    </Link>
  );
}

// A command to paste into a terminal, shown whole: it wraps rather than hiding its end behind an
// ellipsis, because the end (the URL, the file) is the part people check before running it.
import { button, Icon } from "@cc/ui";
import { copyText } from "../../lib/store.ts";
import { track } from "../../lib/track.ts";

export function CopyCommand({ cmd, what }: { cmd: string; what: string }) {
  return (
    <div className="flex w-full max-w-3xl min-w-0 items-start gap-2 rounded-item bg-surface-2 py-1.5 pr-1.5 pl-4">
      <code className="min-w-0 flex-1 py-1.5 font-mono text-meta break-all whitespace-pre-wrap text-fg">
        {cmd}
      </code>
      <button
        type="button"
        onClick={() => {
          copyText(cmd, `${what} copied`);
          track("copy_part", { placement: "teardown" });
        }}
        className={button("ghost", "sm", "shrink-0 text-fg")}
        data-tip={`Copy the ${what.toLowerCase()}`}
      >
        <Icon name="copy" size={14} />
        Copy
      </button>
    </div>
  );
}

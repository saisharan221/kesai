// The page's one action: the command that adds the skill.
import { button, cn, Icon } from "@cc/ui";
import { SKILL_COMMAND } from "../../content/skill-page.ts";
import { POSTHOG_ENABLED, posthog } from "../../lib/posthog.ts";
import { track } from "../../lib/track.ts";
import { useCopied } from "../mcp-ui.ts";

/** Copies the command and counts it, from wherever on the page it is asked for. */
export function useSkillCommand() {
  const { copied, copy } = useCopied();
  return {
    copied: copied === "skill",
    copy: () => {
      copy("skill", SKILL_COMMAND, "Skill command copied");
      track("copy_skill", { placement: "skill" });
      if (POSTHOG_ENABLED) {
        posthog.capture("mcp_setup_copied", { surface: "skill", client: "skill" });
      }
    },
  };
}

/** The one long word of the command may only break here, after its slash. */
const BREAK = SKILL_COMMAND.indexOf("/") + 1;

export function Command({ className }: { className?: string }) {
  const { copied, copy } = useSkillCommand();
  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex min-h-14 items-center gap-3 rounded-[1.75rem] bg-surface-2 py-1.5 pr-2 pl-6">
        <code className="min-w-0 flex-1 font-mono text-meta text-fg [overflow-wrap:anywhere]">
          {SKILL_COMMAND.slice(0, BREAK)}
          <wbr />
          {SKILL_COMMAND.slice(BREAK)}
        </code>
        <button
          type="button"
          className={button("primary", "md", "min-w-24")}
          aria-label={copied ? undefined : "Copy the command that adds the skill"}
          onClick={copy}
        >
          {copied && <Icon name="check" size={15} />}
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <p className="mt-3 pl-6 text-caption text-fg-muted">
        Free, for Claude Code, Cursor, Codex and 70 more agents
      </p>
    </div>
  );
}

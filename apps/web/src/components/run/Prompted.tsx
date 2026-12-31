// The start and the end of the run on one screen: what was asked, and what came out of it.
import { button, Icon } from "@cc/ui";
import { RUN, RUN_PROMPT } from "../../content/run.ts";
import { track } from "../../lib/track.ts";
import { ClientMark } from "../ClientMark.tsx";
import { useCopied } from "../mcp-ui.ts";
import { Assembly } from "./Assembly.tsx";

export function Prompted() {
  return (
    <section aria-labelledby="run-title" className="frame page-hero">
      <div className="page-hero-head">
        <div>
          <h1 id="run-title" className="page-title page-rise">
            From one prompt to a finished screen
          </h1>
          <p className="page-lede page-rise mt-5 [--step:1]">
            {RUN.agent} built this dashboard with Kesai in {RUN.minutes} minutes. These are the
            steps it took.
          </p>
        </div>
        <figure className="run-prompt page-rise [--step:2]">
          <blockquote>{RUN_PROMPT[0]}</blockquote>
          <figcaption>
            <span className="flex min-w-0 items-center gap-2.5">
              <ClientMark id="claude-code" size={22} className="rounded-[6px]" />
              <span className="truncate">{RUN.agent}</span>
            </span>
            <CopyPrompt variant="primary" />
          </figcaption>
        </figure>
      </div>
      <Assembly />
    </section>
  );
}

/** Copies the whole prompt, not only the paragraph shown. */
export function CopyPrompt({ variant }: { variant: "primary" | "secondary" }) {
  const { copied, copy } = useCopied();
  return (
    <button
      type="button"
      className={button(variant, "md", "min-w-32")}
      onClick={() => {
        copy("prompt", RUN_PROMPT.join("\n\n"), "Prompt copied");
        track("copy_prompt", { placement: "design" });
      }}
    >
      {copied && <Icon name="check" size={15} />}
      <span aria-live="polite">{copied ? "Copied" : "Copy prompt"}</span>
    </button>
  );
}

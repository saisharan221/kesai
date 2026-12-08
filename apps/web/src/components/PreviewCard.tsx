import type { CompareEntry } from "@cc/core";
import { cn, Icon } from "@cc/ui";
import { usePostHog } from "@posthog/react";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { componentAgentPrompt } from "../lib/agent-prompts.ts";
import { POSTHOG_ENABLED } from "../lib/posthog.ts";
import { site } from "../lib/site.ts";
import { copyText } from "../lib/store.ts";
import { LibMark } from "./CompareGrid.tsx";

/** One previewed component in a grid: its thumbnail, library, title, and 1-click agent prompt. */
export function PreviewCard({
  entry: e,
  showLibrary = true,
  eager = false,
}: {
  entry: CompareEntry;
  showLibrary?: boolean;
  eager?: boolean;
}) {
  const posthog = usePostHog();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copyPrompt = () => {
    const prompt = componentAgentPrompt(e, {
      siteUrl: site.SITE_URL,
      mcpUrl: site.MCP_URL,
      githubRepo: site.GITHUB_REPO,
    });
    copyText(prompt, `Agent prompt copied for ${e.library} ${e.title}`);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
    if (POSTHOG_ENABLED) {
      posthog?.capture("agent_prompt_copied", {
        surface: "preview_card",
        lib: e.lib,
        item: e.item,
      });
    }
  };

  const toneStyle = e.tone
    ? ({ "--tone-dark": e.tone.dark, "--tone-light": e.tone.light } as Record<string, string>)
    : undefined;
  // The card image is already 16:10 with the component centred; the plain thumbnail is cropped
  // to the component, so a short one (a marquee, a ticker) would be blown up to fill the tile.
  const image = e.thumbs.card || e.thumbs.light;
  return (
    <div className="group flex min-w-0 flex-col gap-3.5 rounded-card">
      <Link
        to="/c/$lib/$"
        params={{ lib: e.lib, _splat: e.item }}
        className="block rounded-card outline-none"
      >
        <div
          className="tone-stage relative aspect-[16/10] overflow-hidden rounded-card bg-stage shadow-tile ring-1 ring-transparent transition-[box-shadow,transform] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:shadow-lift group-hover:ring-line-strong group-focus-visible:ring-2 group-focus-visible:ring-accent group-active:translate-y-0 group-active:shadow-tile motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
          style={toneStyle}
        >
          {image ? (
            <img
              src={image}
              alt={`${e.library} ${e.title}`}
              loading={eager ? "eager" : "lazy"}
              fetchPriority={eager ? "high" : "auto"}
              decoding="async"
              width={1280}
              height={800}
              className={`size-full object-cover text-transparent ${e.thumbs.card ? "" : "object-top"}`}
            />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center text-meta text-fg-subtle">
              {e.title}
            </span>
          )}
        </div>
      </Link>
      <div className="flex min-w-0 items-center gap-2.5 px-1">
        <Link
          to="/c/$lib/$"
          params={{ lib: e.lib, _splat: e.item }}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-mini outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {showLibrary && <LibMark name={e.library} logo={e.logo} size="sm" />}
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-ui font-medium text-fg">
              {showLibrary ? e.library : e.title}
            </h3>
            <p className="truncate text-meta text-fg-subtle">
              {showLibrary ? e.title : e.adapterLabel}
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={copyPrompt}
          aria-label={
            copied ? "Agent prompt copied" : `Copy agent prompt for ${e.library} ${e.title}`
          }
          title="Copy prompt for your coding agent"
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-surface px-2.5 text-2xs font-medium text-fg-muted ring-1 ring-line/70 transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <Icon
            name={copied ? "check" : "sparkle"}
            size={12}
            className={cn(copied && "text-accent-ink")}
          />
          <span>{copied ? "Copied" : "Prompt"}</span>
        </button>
      </div>
    </div>
  );
}

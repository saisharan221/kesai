import { bundleSource, type CompareEntry, type SourceFile } from "@cc/core";
import { button, cn, Icon, iconButton, menuItem } from "@cc/ui";
import { usePostHog } from "@posthog/react";
import { useEffect, useRef, useState } from "react";
import { componentAgentPrompt } from "../lib/agent-prompts.ts";
import { POSTHOG_ENABLED } from "../lib/posthog.ts";
import { site } from "../lib/site.ts";
import { copyText, shortlist, toast } from "../lib/store.ts";
import { track } from "../lib/track.ts";
import { creditOf, loadSourceFiles } from "./CompareGrid.tsx";

/** The self-onboarding prompt that hands this component to a coding agent through Kesai MCP. */
export function mcpPrompt(e: Pick<CompareEntry, "lib" | "item" | "library" | "title">): string {
  return componentAgentPrompt(e, {
    siteUrl: site.SITE_URL,
    mcpUrl: site.MCP_URL,
    githubRepo: site.GITHUB_REPO,
  });
}

/**
 * Primary actions on a component page: Copy install, Copy code, Copy for Claude, Copy MCP prompt,
 * Shortlist.
 */
export function ComponentActions({ entry: e }: { entry: CompareEntry }) {
  const posthog = usePostHog();
  const ids = shortlist.use();
  const picked = ids.includes(e.id);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (ev: Event) => {
      if (!menuRef.current?.contains(ev.target as Node)) setMenu(false);
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setMenu(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);
  const credit = creditOf(e);
  const lang = e.adapter === "html" ? "html" : "js";
  const hasSource = Boolean(e.sourceFile);

  const withFiles = async (fn: (files: SourceFile[]) => Promise<unknown> | unknown) => {
    setBusy(true);
    try {
      await fn(await loadSourceFiles(e));
    } catch {
      toast("Couldn't load the code.");
    } finally {
      setBusy(false);
    }
  };
  const forClaude = (files: SourceFile[]) =>
    [
      `Add the "${e.title}" component from ${e.library}${e.author ? ` (by ${e.author})` : ""} to this project.`,
      `Licence: ${e.licence}. Keep the credit header at the top of each file.`,
      e.adapter === "html" || !e.install
        ? "It is plain source code."
        : `Preferred install: ${e.install}`,
      "If the install command can't run here, create these files instead:",
      "",
      bundleSource(credit, files, site.SITE_NAME, lang),
    ].join("\n");

  const eventProps = { lib: e.lib, item: e.item, adapter: e.adapter };
  const taken = () => track("copy_part", { part: e.id, placement: "component" });
  const htmlOnly = e.adapter === "html" || !e.install;
  const primary = () => {
    if (htmlOnly) {
      return withFiles((f) => {
        copyText(bundleSource(credit, f, site.SITE_NAME, lang), "Code copied with credit");
        taken();
        if (POSTHOG_ENABLED) {
          posthog?.capture("component_source_copied", { ...eventProps, copy_type: "source" });
        }
      });
    }
    copyText(e.install, "Install command copied");
    taken();
    if (POSTHOG_ENABLED) posthog?.capture("component_install_copied", eventProps);
  };

  const star = (
    <button
      type="button"
      className={iconButton("secondary", e.install ? "md" : "lg", cn(picked && "text-star"))}
      aria-pressed={picked}
      aria-label={picked ? "Remove from shortlist" : "Shortlist"}
      data-tip={picked ? "Shortlisted" : "Shortlist"}
      onClick={() => {
        const added = shortlist.toggle(e.id);
        if (POSTHOG_ENABLED) {
          posthog?.capture(added ? "shortlist_item_added" : "shortlist_item_removed", eventProps);
        }
        toast(added ? "Shortlisted" : "Removed", "ok");
      }}
    >
      <Icon name="star" size={16} filled={picked} />
    </button>
  );

  return (
    <div className="flex flex-col gap-3">
      {e.install && (
        <div className="flex items-center gap-2">
          <code
            className="min-w-0 flex-1 truncate rounded-full bg-surface-2 px-4 py-3 font-mono text-meta text-fg-muted"
            title={e.install}
          >
            {e.install}
          </code>
          {star}
        </div>
      )}
      <div className="relative flex gap-2" ref={menuRef}>
        <button
          type="button"
          className={button("accent", "lg", "flex-1")}
          disabled={busy || (htmlOnly && !hasSource)}
          onClick={primary}
        >
          <Icon name={htmlOnly ? "code" : "terminal"} size={16} />
          {htmlOnly ? "Copy code" : "Copy install"}
        </button>
        <button
          type="button"
          className={iconButton("secondary", "lg")}
          aria-label="More copy options"
          aria-haspopup="menu"
          aria-expanded={menu}
          disabled={!hasSource}
          onClick={() => setMenu(!menu)}
        >
          <Icon
            name="chevronDown"
            size={16}
            className={cn("transition-transform duration-200", menu && "rotate-180")}
          />
        </button>
        {!e.install && star}
        {menu && (
          <div
            role="menu"
            className="absolute top-14 right-0 left-0 z-20 rounded-tile bg-bg-raised p-1.5 shadow-pop animate-[pop-in_0.15s_var(--ease-out)]"
          >
            {!htmlOnly && (
              <button
                type="button"
                role="menuitem"
                className={menuItem}
                onClick={() => {
                  setMenu(false);
                  withFiles((f) => {
                    copyText(
                      bundleSource(credit, f, site.SITE_NAME, lang),
                      "Code copied with credit",
                    );
                    taken();
                    if (POSTHOG_ENABLED) {
                      posthog?.capture("component_source_copied", {
                        ...eventProps,
                        copy_type: "source",
                      });
                    }
                  });
                }}
              >
                <Icon name="code" size={15} />
                Copy code
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              className={menuItem}
              onClick={() => {
                setMenu(false);
                withFiles((f) => {
                  copyText(forClaude(f), "Prompt copied for Claude");
                  taken();
                  if (POSTHOG_ENABLED) {
                    posthog?.capture("component_source_copied", {
                      ...eventProps,
                      copy_type: "agent_prompt",
                    });
                  }
                });
              }}
            >
              <Icon name="copy" size={15} />
              Copy for Claude
            </button>
          </div>
        )}
      </div>
      <button
        type="button"
        className={button("secondary", "md", "w-full")}
        onClick={() => {
          copyText(mcpPrompt(e), "Agent prompt copied");
          taken();
          if (POSTHOG_ENABLED) {
            posthog?.capture("component_mcp_prompt_copied", eventProps);
            posthog?.capture("agent_prompt_copied", { surface: "component_page", ...eventProps });
          }
        }}
        data-tip="Paste into Claude Code, Cursor or any coding agent"
      >
        <Icon name="copy" size={15} />
        Copy agent prompt
      </button>
    </div>
  );
}

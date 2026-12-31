// ⌘K: keyboard-first search over the catalog (GET /api/search), recent terms remembered locally.
// Empty query: recent searches, popular comparisons and the site's pages. Typing filters the local
// entries instantly while the catalog search runs behind a 150ms debounce (a newer keystroke
// aborts the request in flight); previous results stay on screen until fresh ones land, so the
// list never flickers. While searching, a last row (and ⌘↵) opens the shareable `/search?q=` page.
import { cn, Icon, type IconName, kbd } from "@cc/ui";
import { useRouter } from "@tanstack/react-router";
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SearchHit, SearchKind } from "../lib/catalog.server.ts";
import {
  BROWSE,
  CONNECT,
  hasPage,
  type NavFlags,
  type NavKey,
  PAGES,
  RESOURCES,
  SHORTLIST,
  SUBMIT,
} from "../lib/nav.ts";
import { recents } from "../lib/store.ts";
import { LibMark } from "./LibMark.tsx";
import { Modal } from "./Modal.tsx";
import { SiteLogo } from "./sites/SiteLogo.tsx";

type GroupKey = "recent" | "popular" | SearchKind | "page" | "all";

interface Hit {
  id: string;
  group: GroupKey;
  title: string;
  /** Beside the title: what tells it from the rows around it. */
  detail?: string;
  url?: string;
  icon: IconName;
  /** Extra words the local filter matches on. */
  keywords?: string;
  /** Recent searches fill the input instead of navigating. */
  term?: string;
  logo?: SearchHit["logo"];
}

const GROUP_LABEL: Record<Exclude<GroupKey, "all">, string> = {
  recent: "Recent searches",
  popular: "Popular comparisons",
  compare: "Comparisons",
  library: "Libraries",
  component: "Components",
  site: "Teardowns",
  page: "Pages",
};
const EMPTY_ORDER: GroupKey[] = ["recent", "popular", "page"];
// Comparisons and live components lead; libraries (live first, then indexed only) follow.
const SEARCH_ORDER: GroupKey[] = ["compare", "component", "site", "library", "page", "all"];

const KIND_ICON: Record<SearchKind, IconName> = {
  compare: "layers",
  library: "book",
  component: "grid",
  site: "desktop",
};

const POPULAR: Hit[] = (
  [
    ["dialog", "Dialog", "modal popup overlay"],
    ["date-picker", "Date picker", "calendar datepicker"],
    ["button", "Button", "cta"],
    ["tabs", "Tabs", "tab panel"],
    ["select", "Select", "dropdown combobox listbox"],
  ] as const
).map(([type, title, keywords]) => ({
  id: `compare:${type}`,
  group: "popular",
  title,
  url: `/compare/${type}`,
  icon: "layers",
  keywords,
}));

/** Words people use for a page that its name and hint in the menus don't have. */
const KEYWORDS: Partial<Record<NavKey, string>> = {
  mcp: "ai agent claude cursor codex mcp server install oauth skill model context protocol",
  design: "design workflow references playbook check_design ai slop not ai looking",
  skill: "agent skill claude code cursor codex npx skills add design skill",
  docs: "documentation quickstart mcp tools reference troubleshooting auth",
  sites: "teardown real products twenty cal.com umami plane medusa docmost parts install",
  compare: "side by side comparison",
  components: "types catalog",
  libraries: "directory design systems",
  sections: "landing page hero bento footer testimonials cta source extract",
  tells: "ai slop tells catalogue dots accent stripe eyebrow icon tiles gradient generated ui",
  blog: "articles posts guides news engineering rss",
  shortlist: "starred saved favourites favorites",
  submit: "add claim opt out correct",
};

/** The site's pages, by the names the menus give them: only the ones this deployment has. */
function pages(flags: NavFlags): Hit[] {
  return [CONNECT, ...PAGES, ...BROWSE.items, ...RESOURCES.items, SHORTLIST, SUBMIT]
    .filter((item) => hasPage(item.key, flags))
    .map((item) => ({
      id: `page:${item.key}`,
      group: "page",
      title: item.label,
      detail: item.hint,
      url: item.hash ? `${item.to}#${item.hash}` : item.to,
      icon: item.icon,
      keywords: KEYWORDS[item.key],
    }));
}

function matches(hit: Hit, q: string): boolean {
  return `${hit.title} ${hit.detail ?? ""} ${hit.keywords ?? ""}`.toLowerCase().includes(q);
}

const startsWith = (hit: Hit, q: string) => hit.title.toLowerCase().startsWith(q);

function toHit({ id, kind, title, detail, url, logo }: SearchHit): Hit {
  return { id, group: kind, title, detail, url, logo, icon: KIND_ICON[kind] };
}

/** The shareable results page for a query. */
export function searchPageUrl(query: string): string {
  const q = query.trim();
  return q ? `/search?q=${encodeURIComponent(q)}` : "/search";
}

/** Open the menu from anywhere (e.g. the header search button). */
export function openCommandMenu(): void {
  window.dispatchEvent(new CustomEvent("cc:search"));
}

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return Boolean(el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)));
}

export function CommandMenu({ flags }: { flags: NavFlags }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  /** Highlighted row id; null means "the first row", so fresh results keep the top highlighted. */
  const [activeId, setActiveId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const recentTerms = recents.use();

  const show = useCallback(() => setOpen(true), []);
  const hide = useCallback(() => {
    setOpen(false);
    setQuery("");
    setResults([]);
    setActiveId(null);
  }, []);

  // ⌘K / Ctrl+K toggles; "/" opens when not typing.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) hide();
        else show();
      } else if (e.key === "/" && !open && !isTypingTarget(e.target)) {
        e.preventDefault();
        show();
      }
    };
    const onOpen = () => show();
    document.addEventListener("keydown", onKey);
    window.addEventListener("cc:search", onOpen);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("cc:search", onOpen);
    };
  }, [open, show, hide]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Debounced fetch; a newer keystroke aborts the request in flight. Results from the previous
  // query stay visible until the new ones arrive.
  useEffect(() => {
    const q = query.trim();
    if (!open || !q) {
      setResults([]);
      setLoading(false);
      setFailed(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
          headers: { accept: "application/json" },
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { results?: SearchHit[] };
        if (controller.signal.aborted) return;
        setResults(Array.isArray(data.results) ? data.results : []);
        setFailed(false);
      } catch (error) {
        if ((error as Error).name === "AbortError" || controller.signal.aborted) return;
        setResults([]);
        setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const q = query.trim().toLowerCase();
  const groups = useMemo(() => {
    let hits: Hit[];
    let order: GroupKey[];
    if (!q) {
      order = EMPTY_ORDER;
      hits = [
        ...recentTerms.map(
          (term): Hit => ({
            id: `recent:${term}`,
            group: "recent",
            title: term,
            term,
            icon: "reload",
          }),
        ),
        ...POPULAR,
        ...pages(flags),
      ];
    } else {
      order = SEARCH_ORDER;
      const remote = results.map(toHit);
      const seen = new Set(remote.map((h) => h.url));
      // Popular comparisons match instantly, before the catalog answers; dedupe once it does.
      const localCompare = POPULAR.filter((h) => matches(h, q) && !seen.has(h.url)).map(
        (h): Hit => ({ ...h, group: "compare" }),
      );
      const local = pages(flags).filter((h) => matches(h, q));
      // Somebody who types a page's name ("docs", "mcp") is on their way there.
      const named = q.length > 2 && local.some((h) => h.id === `page:${q}` || startsWith(h, q));
      if (named) order = ["page", ...SEARCH_ORDER.filter((g) => g !== "page")];
      const term = query.trim();
      const all: Hit = {
        id: "all:search",
        group: "all",
        title: `See all results for “${term}”`,
        url: searchPageUrl(term),
        icon: "search",
      };
      hits = [...remote, ...localCompare, ...local];
      // Nothing found here is nothing found there.
      if (hits.length || loading) hits.push(all);
    }
    return order
      .map((group) => ({ group, hits: hits.filter((h) => h.group === group) }))
      .filter((g) => g.hits.length);
  }, [q, query, results, loading, recentTerms, flags]);

  const flat = useMemo(() => groups.flatMap((g) => g.hits), [groups]);
  /** Rows that are actual matches (everything but the "See all results" row). */
  const matchCount = flat.filter((h) => h.group !== "all").length;
  const active = Math.max(activeId ? flat.findIndex((h) => h.id === activeId) : -1, 0);

  // A new query always starts from the top row.
  useEffect(() => setActiveId(null), [q]);
  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (hit: Hit) => {
    if (hit.term) {
      setQuery(hit.term);
      inputRef.current?.focus();
      return;
    }
    if (!hit.url) return;
    if (query.trim()) recents.push(query);
    hide();
    const url = hit.url;
    void router.navigate({ href: url }).then(() => {
      // Same-page hash links (e.g. `/#mcp` from `/`) don't change the path; scroll explicitly.
      const hash = url.split("#")[1];
      if (hash) document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" });
    });
  };

  const move = (to: number) => {
    if (!flat.length) return;
    const i = (to + flat.length) % flat.length;
    setActiveId(flat[i]?.id ?? null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(active + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(active - 1);
    } else if ((e.key === "Home" || e.key === "End") && e.ctrlKey) {
      e.preventDefault();
      move(e.key === "Home" ? 0 : flat.length - 1);
    } else if (e.key === "Enter") {
      // ⌘↵ / Ctrl+↵ (or ↵ with nothing else to pick) opens the full results page.
      const all = flat.find((h) => h.group === "all");
      const hit = all && (e.metaKey || e.ctrlKey || !matchCount) ? all : flat[active];
      if (hit) {
        e.preventDefault();
        go(hit);
      }
    }
  };

  if (!open) return null;
  const pending = Boolean(q) && loading;
  const all = groups.find((g) => g.group === "all");
  const row = (h: Hit) => {
    const i = flat.indexOf(h);
    const selected = i === active;
    return (
      <div
        key={h.id}
        id={`cmdk-${i}`}
        data-index={i}
        role="option"
        tabIndex={-1}
        aria-selected={selected}
        onMouseMove={() => {
          if (!selected) setActiveId(h.id);
        }}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => go(h)}
        onKeyDown={(e) => {
          if (e.key === "Enter") go(h);
        }}
        className={cn(
          // The scroll margins keep a group's name in sight when its first row is reached.
          "flex h-11 scroll-mt-12 scroll-mb-4 cursor-pointer items-center gap-3 rounded-tile px-3",
          selected && "bg-surface-2",
        )}
      >
        <RowMark hit={h} />
        <span className="flex min-w-0 flex-1 items-baseline gap-2.5">
          <span className="truncate text-ui text-fg">{h.title}</span>
          {h.detail && (
            <span
              className={cn(
                "text-meta text-fg-muted",
                // A page's name says enough where there is no room for the rest.
                h.group === "page"
                  ? "min-w-0 flex-1 truncate max-sm:hidden"
                  : "max-w-1/2 shrink-0 truncate",
              )}
            >
              {h.detail}
            </span>
          )}
        </span>
        {h.group === "all" ? (
          <span className="flex shrink-0 gap-1 touch:hidden" aria-hidden="true">
            <span className={kbd}>⌘</span>
            <span className={kbd}>↵</span>
          </span>
        ) : (
          selected && (
            <span className={cn(kbd, "shrink-0 touch:hidden")} aria-hidden="true">
              ↵
            </span>
          )
        )}
      </div>
    );
  };
  return (
    <Modal
      label="Search"
      onClose={hide}
      place="items-start justify-center px-4 pt-[12vh] max-sm:pt-4"
      className="max-w-[640px] overflow-hidden"
    >
      <div className="flex h-15 items-center gap-3 border-b border-line/60 pr-4 pl-5">
        <span className="flex size-7 shrink-0 items-center justify-center">
          <Icon
            name="search"
            size={18}
            className={cn(
              "transition-colors",
              pending ? "animate-pulse text-accent-ink" : "text-fg-subtle",
            )}
          />
        </span>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search components"
          className="h-full min-w-0 flex-1 bg-transparent text-ui text-fg outline-none placeholder:text-fg-subtle"
          role="combobox"
          aria-expanded="true"
          aria-controls="cmdk-list"
          aria-activedescendant={flat[active] ? `cmdk-${active}` : undefined}
          aria-autocomplete="list"
          aria-busy={pending}
          spellCheck={false}
          maxLength={64}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="tap flex size-6 shrink-0 items-center justify-center rounded-full text-fg-subtle transition-colors hover:bg-surface-2 hover:text-fg"
          >
            <Icon name="x" size={14} />
          </button>
        )}
        <button
          type="button"
          onClick={hide}
          aria-label="Close search"
          className="tap shrink-0 rounded-mini text-ui text-fg-muted hover:text-fg"
        >
          <span className={cn(kbd, "touch:hidden")}>esc</span>
          <span className="hidden touch:inline">Close</span>
        </button>
      </div>
      {q && !matchCount && (
        <p role="status" className="px-6 py-10 text-center text-ui text-fg-muted">
          {failed
            ? "Search isn't answering right now. Try again in a minute."
            : pending
              ? "Searching…"
              : `Nothing for “${query.trim()}”. Try a component like “dialog”, or a library.`}
        </p>
      )}
      <div id="cmdk-list" role="listbox" aria-label="Results">
        {matchCount > 0 && (
          <div
            ref={listRef}
            role="presentation"
            className="flex max-h-[min(60vh,520px)] flex-col gap-5 overflow-y-auto overscroll-contain px-2 py-4"
          >
            {groups.map(
              (g) =>
                g.group !== "all" && (
                  <div key={g.group} role="presentation">
                    <div className="meta-label px-3 pb-1.5" aria-hidden="true">
                      {GROUP_LABEL[g.group]}
                    </div>
                    {g.hits.map(row)}
                  </div>
                ),
            )}
          </div>
        )}
        {all && (
          <div role="presentation" className="border-t border-line/60 p-2">
            {all.hits.map(row)}
          </div>
        )}
      </div>
    </Modal>
  );
}

/** Whose it is, or what kind of page it opens. All of them take the same room, so names line up. */
function RowMark({ hit: h }: { hit: Hit }) {
  if (h.group === "library") return <LibMark name={h.title} logo={h.logo?.url} size="sm" />;
  if (h.group === "component")
    return <LibMark name={h.detail ?? h.title} logo={h.logo?.url} size="sm" />;
  return (
    <span className="flex size-7 shrink-0 items-center justify-center text-fg-muted">
      {h.logo ? (
        <SiteLogo name={h.title} logo={h.logo} size={24} />
      ) : (
        <Icon name={h.icon} size={17} />
      )}
    </span>
  );
}

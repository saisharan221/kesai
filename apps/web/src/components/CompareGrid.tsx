// The compare grid: the same component from many libraries, side by side. Desktop/Phone scaled to
// fit with a width + zoom badge, Open all / Close all over postMessage, dark mode reloads previews
// with ?mode=dark, and shortlist starring. A tile is as tall as its component needs (`restingStage`
// in @cc/core) and grows when something opens in it. Tiles start as thumbnails and go live on hover
// or focus, a few at a time (see `live-frames` in @cc/core).
import {
  acquire,
  bundleSource,
  type CompareEntry,
  type CompareView,
  FRAME_HEIGHT,
  factsLine,
  followsSystemTheme,
  MIN_STAGE,
  placePicture,
  releaseSlot,
  restingStage,
  STAGE_PAD,
  stageCap,
  THUMB_CAPTURE_WIDTH,
  unpinAll,
  VIEW_WIDTH,
} from "@cc/core";
import { button, chip, chipCount, cn, Icon, toggle } from "@cc/ui";
import { usePostHog } from "@posthog/react";
import { Link } from "@tanstack/react-router";
import { Children, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { componentAgentPrompt } from "../lib/agent-prompts.ts";
import { runsOff } from "../lib/collage.ts";
import { POSTHOG_ENABLED } from "../lib/posthog.ts";
import { PREVIEW_SANDBOX } from "../lib/preview-sandbox.ts";
import {
  heldMode,
  liveMode,
  type PreviewMode,
  stagePictures,
  stageTone,
} from "../lib/preview-theme.ts";
import { site } from "../lib/site.ts";
import { CLOSE_LIFT, closeUp, PHONE_STAGE } from "../lib/stage.ts";
import { copyText, shortlist, toast } from "../lib/store.ts";
import { track } from "../lib/track.ts";
import { ShortlistToggle } from "./ShortlistButton.tsx";
import { useDocumentTheme } from "./sites/useDocumentTheme.ts";
import { encodeTheme, type PreviewTheme } from "./ThemePopover.tsx";
import { useSystemTheme } from "./useSystemTheme.ts";
import { ViewMenu } from "./ViewMenu.tsx";

export type SourceFilter = "all" | "registry" | "npm" | "html";

export interface CompareState {
  view: CompareView;
  /** Undefined follows the page's theme. */
  mode?: PreviewMode;
  filter: SourceFilter;
  only: boolean;
  pick: string[];
}

export const DEFAULT_COMPARE_STATE: CompareState = {
  view: "desktop",
  filter: "all",
  only: false,
  pick: [],
};

const FILTERS: { value: SourceFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "registry", label: "shadcn registry" },
  { value: "npm", label: "npm package" },
  { value: "html", label: "HTML/CSS" },
];

type FrameMessage = "cmp:open" | "cmp:close";

export interface CompareGridProps {
  entries: CompareEntry[];
  typeLabel: string;
  previewOrigin?: string;
  /** "stage": compact mini-compare (no filters, URL state or shortlist bar). */
  variant?: "page" | "stage";
  /** Page variant: state owned by the router's search params. */
  state?: CompareState;
  onStateChange?: (patch: Partial<CompareState>) => void;
  /** Stage variant: link to the full comparison. */
  fullHref?: { type: string };
  /** Stage variant: heading shown in the same row as the controls. */
  stageTitle?: string;
  /** Stage variant: how many libraries the full comparison has, shown beside the heading. */
  stageCount?: number;
}

function originOf(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
}

/** Tiles shown before "Show more" on a full comparison. */
const COMPARE_PAGE = 16;

/** How long the pointer rests on a tile before it loads live. */
const HOVER_INTENT_MS = 140;

const reducedMotion = () =>
  typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Preserve the reader's scroll position while frames focus themselves (opening a picker). */
function holdScroll(): void {
  const y = window.scrollY;
  const hold = () => window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
  window.addEventListener("scroll", hold);
  setTimeout(() => window.removeEventListener("scroll", hold), 500);
}

export function CompareGrid({
  entries,
  typeLabel,
  previewOrigin = site.PREVIEW_ORIGIN,
  variant = "page",
  state: controlled,
  onStateChange,
  fullHref,
  stageTitle,
  stageCount,
}: CompareGridProps) {
  const stage = variant === "stage";
  const [local, setLocal] = useState<CompareState>(DEFAULT_COMPARE_STATE);
  const state = !stage && controlled ? controlled : local;
  const update = useCallback(
    (patch: Partial<CompareState>) => {
      if (!stage && controlled && onStateChange) onStateChange(patch);
      else setLocal((s) => ({ ...s, ...patch }));
    },
    [stage, controlled, onStateChange],
  );
  const { view, mode, filter, only } = state;
  const pageTheme = useDocumentTheme();
  const systemTheme = useSystemTheme();
  const dark = (mode ?? pageTheme) === "dark";
  const origin = originOf(previewOrigin);

  const [theme, setTheme] = useState<PreviewTheme | null>(null);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [openSignal, setOpenSignal] = useState(0);
  const [opened, setOpened] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const gridRef = useRef<HTMLUListElement>(null);
  const saved = shortlist.use();

  // Picks from a shared link join the visitor's shortlist, so the link round-trips.
  const initialPick = useRef(state.pick);
  useEffect(() => {
    const ids = new Set(entries.map((e) => e.id));
    const missing = initialPick.current.filter((id) => ids.has(id) && !shortlist.has(id));
    if (missing.length) shortlist.replace([...shortlist.get(), ...missing]);
    setHydrated(true);
  }, [entries]);

  const picks = useMemo(
    () => entries.filter((e) => saved.includes(e.id)).map((e) => e.id),
    [saved, entries],
  );
  const pickSet = useMemo(() => new Set(picks), [picks]);

  // Shortlisted ids on this page live in the URL (?pick=), so "Copy link" shares them.
  const pickKey = picks.join(",");
  const urlPickKey = state.pick.join(",");
  useEffect(() => {
    if (!hydrated || stage || !controlled) return;
    if (pickKey !== urlPickKey) update({ pick: pickKey ? pickKey.split(",") : [] });
  }, [hydrated, stage, controlled, pickKey, urlPickKey, update]);

  const counts = useMemo(() => {
    const c: Record<SourceFilter, number> = { all: entries.length, registry: 0, npm: 0, html: 0 };
    for (const e of entries) if (e.adapter in c) c[e.adapter as SourceFilter] += 1;
    return c;
  }, [entries]);
  const matching = entries.filter(
    (e) => (filter === "all" || e.adapter === filter) && (!only || pickSet.has(e.id)),
  );
  // Big fields open with the first rows and grow on request, so the page stays scannable.
  const pages = useProgressive(`${typeLabel}:${filter}:${only}`, COMPARE_PAGE);
  const visible = stage ? matching : matching.slice(0, pages.limit);
  // The tallest a tile starts out (from all entries, so filters and paging don't change it).
  const cap = useMemo(() => stageCap(entries, view), [entries, view]);

  // Heights reported by live previews (cmp:height); thumbnails fall back to the measured height.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origin || event.data?.type !== "cmp:height") return;
      const height = Number(event.data.height);
      if (!Number.isFinite(height)) return;
      const frames = Array.from(gridRef.current?.querySelectorAll("iframe") ?? []);
      const frame = frames.find((f) => f.contentWindow === event.source);
      const id = frame?.closest<HTMLElement>("[data-entry]")?.dataset.entry;
      if (!id) return;
      const key = `${id}:${view}`;
      setHeights((h) => (h[key] === height ? h : { ...h, [key]: height }));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [origin, view]);

  // A preview frame that takes focus on its own (a demo calling focus() as it boots) would steal
  // the keyboard from the page, so arrows and space stop scrolling. Focus a frame only gets from
  // the reader (pointer over its tile, or Tab) stays; anything else is handed back to the page.
  useEffect(() => {
    let lastTab = 0;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Tab") lastTab = performance.now();
    };
    const onBlur = () => {
      setTimeout(() => {
        const el = document.activeElement;
        if (!(el instanceof HTMLIFrameElement) || !gridRef.current?.contains(el)) return;
        const tile = el.closest<HTMLElement>("[data-entry]");
        if (tile?.matches(":hover") || performance.now() - lastTab < 400) return;
        holdScroll();
        el.blur();
      }, 0);
    };
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  const post = useCallback(
    (type: FrameMessage) => {
      if (!origin) return;
      holdScroll();
      for (const frame of gridRef.current?.querySelectorAll<HTMLIFrameElement>("iframe[src]") ??
        []) {
        frame.contentWindow?.postMessage({ type }, origin);
      }
    },
    [origin],
  );

  const doOpenAll = () => {
    setOpened(true);
    // Bring the grid into view first, so there are visible tiles to open.
    const grid = gridRef.current;
    const top = grid?.getBoundingClientRect().top ?? 0;
    if (grid && top > window.innerHeight * 0.55) {
      window.scrollBy({ top: top - 140, behavior: reducedMotion() ? "auto" : "smooth" });
      setTimeout(() => setOpenSignal((n) => n + 1), reducedMotion() ? 50 : 450);
    } else setOpenSignal((n) => n + 1);
  };
  const doCloseAll = useCallback(() => {
    post("cmp:close");
    unpinAll();
    setOpened(false);
  }, [post]);

  // Esc closes every open preview.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && opened) doCloseAll();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [opened, doCloseAll]);

  const openToggle = (
    <button
      type="button"
      className={opened ? button("secondary", "md") : button(stage ? "primary" : "accent", "md")}
      aria-pressed={opened}
      onClick={opened ? doCloseAll : doOpenAll}
      data-tip={opened ? "Close every open preview (Esc)" : "Open every visible preview at once"}
    >
      <Icon name={opened ? "collapse" : "expand"} size={15} />
      {opened ? "Close all" : "Open all"}
    </button>
  );
  const phoneToggle = (
    <button
      type="button"
      // On a phone the tiles are a phone's already. Only a shared link can still ask for the view.
      className={toggle(
        view === "phone",
        "md",
        view === "phone" ? "max-sm:aspect-square max-sm:px-0" : "max-sm:hidden",
      )}
      aria-pressed={view === "phone"}
      aria-label="Phone"
      onClick={() => update({ view: view === "phone" ? "desktop" : "phone" })}
      data-tip={
        view === "phone" ? "Back to desktop width (768px)" : "Preview at phone width (390px)"
      }
    >
      <Icon name="phone" size={15} />
      <span className="max-sm:sr-only">Phone</span>
    </button>
  );

  const copyLink = () => {
    copyText(
      window.location.href,
      picks.length ? `Link copied with ${picks.length} picks` : "Link copied",
    );
  };

  const themeParam = theme ? encodeTheme(theme) : null;

  return (
    <div>
      {stage && (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          {stageTitle && (
            <h2 className="mr-auto flex w-full items-baseline gap-3 pl-1 text-xl font-semibold tracking-[-0.03em] text-fg sm:w-auto">
              {stageTitle}
              {stageCount ? (
                <span className="text-ui font-medium tracking-normal text-fg-subtle tabular-nums">
                  {stageCount} libraries
                </span>
              ) : null}
            </h2>
          )}
          {phoneToggle}
          {openToggle}
          {fullHref && (
            <Link
              to="/compare/$type"
              params={{ type: fullHref.type }}
              className={button("ghost", "md", cn("max-sm:hidden", !stageTitle && "ml-auto"))}
            >
              Full comparison
              <Icon name="arrowRight" size={15} />
            </Link>
          )}
        </div>
      )}

      {!stage && (
        <div className="tips-below top-[var(--header-h)] max-sm:static sm:sticky z-30 -mx-[var(--frame-x)] mb-8 bg-bg/85 px-[var(--frame-x)] py-3 backdrop-blur-xl">
          {/* One line where it fits. On a small laptop the link button gives up its label for that,
              and below that the sources take a line of their own, as they do on a phone. */}
          <div className="@container flex flex-wrap items-center gap-3">
            {openToggle}
            {phoneToggle}
            <button
              type="button"
              className={toggle(dark, "md", "max-sm:aspect-square max-sm:px-0")}
              aria-pressed={dark}
              aria-label="Dark"
              onClick={() => update({ mode: dark ? "light" : "dark" })}
              data-tip={
                dark ? "Show every preview in light mode" : "Show every preview in dark mode"
              }
            >
              <Icon name="moon" size={15} />
              <span className="max-sm:sr-only">Dark</span>
            </button>
            <fieldset
              className="flex min-w-0 items-center gap-2 @max-[56rem]:order-last @max-[56rem]:-mx-[var(--frame-x)] @max-[56rem]:w-[calc(100%+var(--frame-x)*2)] @max-[56rem]:overflow-x-auto @max-[56rem]:px-[var(--frame-x)] @max-[56rem]:[scrollbar-width:none] @min-[56rem]:ml-4"
              aria-label="Filter by source"
            >
              {FILTERS.filter((f) => f.value === "all" || counts[f.value]).map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={filter === f.value}
                  className={chip(filter === f.value)}
                  onClick={() => update({ filter: f.value })}
                >
                  {f.label}
                  <span className={chipCount(filter === f.value)}>{counts[f.value]}</span>
                </button>
              ))}
            </fieldset>
            <div className="ml-auto flex shrink-0 items-center gap-3">
              {theme && (
                <span className="inline-flex h-9 items-center rounded-full bg-accent-soft px-4 text-meta font-medium whitespace-nowrap text-accent-ink max-xl:hidden">
                  Your theme
                </span>
              )}
              <ViewMenu
                only={only}
                onOnly={(value) => update({ only: value })}
                picks={picks.length}
                theme={theme}
                onTheme={setTheme}
              />
              <button
                type="button"
                className={button(
                  "secondary",
                  "md",
                  "tip-end max-sm:aspect-square max-sm:px-0 @min-[56rem]:@max-[62rem]:aspect-square @min-[56rem]:@max-[62rem]:px-0",
                )}
                onClick={copyLink}
                data-tip="Copy a link with this view and your picks"
                aria-label="Copy link"
              >
                <Icon name="link" size={15} />
                <span className="max-sm:hidden @min-[56rem]:@max-[62rem]:hidden">Copy link</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ul
        ref={gridRef}
        aria-label={`${typeLabel} previews`}
        // Each tile spans its own header, stage and fact rows on a shared subgrid, so tiles in a
        // row line up in plain CSS: right from the server render, with no measuring after load.
        className={cn(
          "grid grid-cols-1",
          stage ? "gap-x-4 gap-y-6" : view === "desktop" ? "gap-x-6 gap-y-14" : "gap-x-5 gap-y-12",
          view === "desktop"
            ? "lg:grid-cols-2"
            : stage
              ? "sm:grid-cols-2 lg:grid-cols-4"
              : "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
        )}
      >
        {visible.map((e, i) => (
          <Tile
            key={e.id}
            entry={e}
            index={i}
            view={view}
            mode={mode}
            pageTheme={pageTheme}
            systemTheme={systemTheme}
            reported={heights[`${e.id}:${view}`]}
            cap={cap}
            origin={origin}
            themeParam={e.adapter === "registry" ? themeParam : null}
            themeOn={Boolean(theme)}
            openSignal={openSignal}
            typeLabel={typeLabel}
            compact={stage}
          />
        ))}
      </ul>
      {!stage && (
        <ShowMore
          shown={visible.length}
          total={matching.length}
          page={COMPARE_PAGE}
          noun="libraries"
          onMore={pages.more}
          onAll={pages.all}
        />
      )}
      {!visible.length && (
        <div className="flex flex-col items-center gap-4 rounded-card bg-surface py-20 text-center shadow-tile">
          <p className="text-ui text-fg-muted">
            {only ? "Nothing shortlisted here yet" : "No entries for this filter"}
          </p>
          <button
            type="button"
            className={button("secondary", "md")}
            onClick={() => update({ only: false, filter: "all" })}
          >
            Show all
          </button>
        </div>
      )}
    </div>
  );
}

/** The library's own mark, or its initials on a quiet disc when it has none. */
export function LibMark({
  name,
  logo,
  size = "md",
}: {
  name: string;
  logo?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const cls =
    size === "lg"
      ? "size-16 rounded-tile"
      : size === "md"
        ? "size-9 rounded-item"
        : "size-7 rounded-mini";
  if (logo) {
    return (
      <img
        src={logo}
        alt=""
        width={size === "lg" ? 64 : 36}
        height={size === "lg" ? 64 : 36}
        loading="lazy"
        decoding="async"
        className={cn("shrink-0 bg-surface-2 object-cover", cls)}
      />
    );
  }
  const letters = name
    .replace(/[^A-Za-z0-9 ]/g, "")
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center bg-surface-2 font-mono text-fg-muted",
        size === "lg" ? "text-base" : "text-meta",
        cls,
      )}
    >
      {letters || "?"}
    </span>
  );
}

/** Class for a link inside `Breadcrumbs`. */
export const crumbLink =
  "inline-flex min-h-6 shrink-0 items-center transition-colors hover:text-fg";

/** "Compare / Dialog" trail: `trail` is the linked ancestors, `current` the page itself. */
export function Breadcrumbs({
  trail,
  current,
  className,
}: {
  trail: ReactNode[];
  current: string;
  className?: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0 text-meta text-fg-subtle", className)}>
      <ol className="flex min-w-0 items-center gap-2">
        {Children.map(trail, (node) => (
          <li className="flex shrink-0 items-center gap-2">
            {node}
            <span aria-hidden="true" className="text-fg-subtle">
              /
            </span>
          </li>
        ))}
        <li aria-current="page" className="min-w-0 truncate text-fg-muted">
          {current}
        </li>
      </ol>
    </nav>
  );
}

/** Items rendered per step in long grids and lists. */
export const PAGE_SIZE = 48;

/**
 * Progressive rendering for long lists: the first `page` items, then more on request. The limit
 * resets whenever `key` changes (new filters), without an extra render pass.
 */
export function useProgressive(key: string, page = PAGE_SIZE) {
  const [state, setState] = useState({ key, limit: page });
  const limit = state.key === key ? state.limit : page;
  return {
    limit,
    more: () => setState({ key, limit: limit + page }),
    all: () => setState({ key, limit: Number.POSITIVE_INFINITY }),
  };
}

/** "Show 48 more (120 remaining)" + "Show all" under a progressively rendered list. */
export function ShowMore({
  shown,
  total,
  page = PAGE_SIZE,
  noun,
  onMore,
  onAll,
}: {
  shown: number;
  total: number;
  page?: number;
  noun: string;
  onMore: () => void;
  onAll: () => void;
}) {
  const remaining = total - shown;
  if (remaining <= 0) return null;
  const next = Math.min(page, remaining);
  return (
    <div className="mt-10 flex flex-col items-center gap-3">
      <p className="text-meta text-fg-subtle tabular-nums">
        Showing {shown.toLocaleString("en")} of {total.toLocaleString("en")} {noun}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className={button("secondary", "md")} onClick={onMore}>
          Show {next} more
        </button>
        {remaining > next && (
          <button type="button" className={button("ghost", "md")} onClick={onAll}>
            Show all
          </button>
        )}
      </div>
    </div>
  );
}

/** Live preview URL with mode/theme params, or "" when the entry has no preview path. */
export function previewSrc(
  path: string,
  params: Record<string, string | null | undefined>,
): string {
  if (!path) return "";
  try {
    const url = new URL(path);
    for (const [k, v] of Object.entries(params)) if (v) url.searchParams.set(k, v);
    return url.toString();
  } catch {
    return "";
  }
}

/** Fetch an entry's source files (JSON `{ files: [{ path, content }] }` on the preview origin). */
export async function loadSourceFiles(
  entry: Pick<CompareEntry, "sourceFile">,
): Promise<{ path: string; content: string }[]> {
  if (!entry.sourceFile) throw new Error("no source file");
  const res = await fetch(entry.sourceFile);
  if (!res.ok) throw new Error(`source fetch failed: ${res.status}`);
  const data = (await res.json()) as { files?: { path: string; content: string }[] };
  if (!Array.isArray(data.files) || !data.files.length) throw new Error("no files");
  return data.files;
}

export function creditOf(e: CompareEntry) {
  return {
    library: e.library,
    author: e.author,
    licence: e.licence,
    source: e.homepage,
    item: e.title,
  };
}

const OPEN_LICENCE = /MIT|Apache|BSD|ISC|MPL/i;
const factPill =
  "inline-block h-6 max-w-[12rem] truncate rounded-full bg-surface-2 px-2.5 text-meta leading-6";

/** How long a live preview may load before we offer Retry instead of waiting forever. */
export const STALL_MS = 10_000;

/** True once `waiting` has held for STALL_MS; resets whenever `waiting` or `attempt` changes. */
export function useStalled(waiting: boolean, attempt: unknown): boolean {
  const [stalled, setStalled] = useState(false);
  useEffect(() => {
    setStalled(false);
    if (!waiting) return;
    const timer = setTimeout(() => setStalled(true), STALL_MS);
    return () => clearTimeout(timer);
  }, [waiting, attempt]);
  return stalled;
}

/**
 * The only chrome on a live-capable stage: "Try it" for touch and keyboard readers before the frame
 * loads, and "Didn't load" with Retry when it stalls. Nothing while it loads or once it's live.
 */
export function LiveCue({
  live,
  ready,
  onActivate,
  stalled = false,
  onRetry,
  href,
  className,
}: {
  live: boolean;
  ready: boolean;
  onActivate?: () => void;
  /** Live but never reported ready: offer Retry and the standalone preview. */
  stalled?: boolean;
  onRetry?: () => void;
  href?: string;
  className?: string;
}) {
  if (live && !ready && stalled) {
    return (
      <div
        role="status"
        className={cn(
          "absolute bottom-3 left-3 z-10 inline-flex h-8 items-center gap-1 rounded-full bg-bg/90 pr-1 pl-3 text-meta font-medium text-fg-muted shadow-tile backdrop-blur-md",
          className,
        )}
      >
        Didn't load
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="ml-1 inline-flex h-6 items-center gap-1 rounded-full bg-surface-2 px-2.5 text-fg transition-colors hover:bg-surface-3"
          >
            <Icon name="reload" size={11} />
            Retry
          </button>
        )}
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-fg transition-colors hover:bg-surface-2"
          >
            Open
            <Icon name="arrowUpRight" size={11} />
          </a>
        )}
      </div>
    );
  }
  // No badge on a working preview: it is plainly interactive, and a "live" pill is noise. The one
  // cue left is for readers who can't hover (touch) or are on the keyboard: a plain "Try it".
  // One element throughout, so keyboard focus survives the switch to the live frame.
  return (
    <button
      type="button"
      // Still listening once live: Tab starts the frame, and Enter then opens the stage up.
      onClick={onActivate}
      tabIndex={live ? -1 : 0}
      aria-label={live ? undefined : "Try this preview live"}
      className={cn(
        live
          ? "sr-only"
          : "absolute bottom-3 left-3 z-10 inline-flex h-7 items-center rounded-full bg-bg/90 px-3 text-meta font-medium text-fg opacity-0 shadow-tile focus-visible:opacity-100 [@media(hover:none)]:opacity-100",
        className,
      )}
    >
      {live ? (ready ? "" : "Loading preview") : "Try it"}
    </button>
  );
}

interface TileProps {
  entry: CompareEntry;
  index: number;
  view: CompareView;
  mode: PreviewMode | undefined;
  pageTheme: PreviewMode;
  systemTheme: PreviewMode;
  /** Height the live frame last reported (logical px). Used only once the reader interacts. */
  reported?: number;
  /** The tallest a tile starts out in this comparison (logical px). */
  cap: number;
  origin: string;
  themeParam: string | null;
  themeOn: boolean;
  openSignal: number;
  typeLabel: string;
  compact?: boolean;
}

function Tile({
  entry: e,
  index,
  view,
  mode,
  pageTheme,
  systemTheme,
  reported,
  cap,
  origin,
  themeParam,
  themeOn,
  openSignal,
  typeLabel,
  compact = false,
}: TileProps) {
  const posthog = usePostHog();
  const ref = useRef<HTMLLIElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const [width, setWidth] = useState(0);
  const [copying, setCopying] = useState(false);
  const [copiedInstall, setCopiedInstall] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const promptTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pendingOpen = useRef(false);
  const readyRef = useRef(false);
  readyRef.current = ready;
  // Bumped by Retry: remounts the frame so it loads from scratch.
  const [attempt, setAttempt] = useState(0);
  const stalled = useStalled(live && !ready, attempt);
  // The stage keeps its build-time size until the reader works the preview (clicks into it, tabs
  // in, or opens it): a frame booting up must never resize tiles and move the page under them.
  // From then on this holds the height the stage had (real px): it grows downwards from there, and
  // the component stays where the reader found it.
  const [anchor, setAnchor] = useState<number | null>(null);
  const touch = useCallback(
    () => setAnchor((held) => held ?? stageRef.current?.clientHeight ?? null),
    [],
  );
  // A new view is a new, untouched stage.
  useEffect(() => setAnchor(null), [view]);
  // Clicking or tabbing into a frame fires nothing on this page. Its new height does arrive when
  // something opens in it, and while it has the focus that was the reader's doing.
  useEffect(() => {
    if (reported && document.activeElement === frameRef.current) touch();
  }, [reported, touch]);

  const held = heldMode(e, mode);
  const running = liveMode(e, mode, pageTheme, systemTheme);
  const src = previewSrc(e.path, { mode: running, theme: themeParam });
  const canGoLive = Boolean(src && origin);

  const goLive = useCallback(
    (pinned = false) => {
      if (!ref.current || !canGoLive) return false;
      const ok = acquire(
        e.id,
        ref.current,
        () => {
          setLive(false);
          setReady(false);
        },
        pinned,
      );
      if (ok) setLive(true);
      return ok;
    },
    [e.id, canGoLive],
  );

  useEffect(() => () => releaseSlot(e.id), [e.id]);
  useEffect(
    () => () => {
      clearTimeout(copiedTimer.current);
      clearTimeout(promptTimer.current);
    },
    [],
  );

  // Live on hover intent or focus only. Tiles never swap on their own while the page scrolls:
  // a pointer resting for a beat means interest, one passing over on the way down doesn't.
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);
  const onPointerEnter = () => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => goLive(), HOVER_INTENT_MS);
  };
  const onPointerLeave = () => clearTimeout(hoverTimer.current);

  // Stage width → scale.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // A new src (mode/theme change) reloads the frame; wait for its ready message again.
  useEffect(() => {
    setReady(false);
  }, [src]);

  // "Open all": visible tiles go live (pinned), then open once the preview says it's ready.
  useEffect(() => {
    if (!openSignal || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    if (!goLive(true)) return;
    touch();
    if (readyRef.current) {
      frameRef.current?.contentWindow?.postMessage({ type: "cmp:open" }, origin);
      pendingOpen.current = false;
    } else pendingOpen.current = true;
  }, [openSignal, goLive, touch, origin]);

  useEffect(() => {
    let revealTimer: ReturnType<typeof setTimeout> | undefined;
    const onMessage = (event: MessageEvent) => {
      if (
        event.origin !== origin ||
        event.source !== frameRef.current?.contentWindow ||
        event.data?.type !== "cmp:ready"
      ) {
        return;
      }
      // The thumbnail showed this overlay open, so trigger cmp:open before revealing the iframe
      // (avoids flashing the closed trigger button between the open thumbnail and open frame).
      if (e.autoOpen && view === "desktop") pendingOpen.current = true;
      if (pendingOpen.current) {
        pendingOpen.current = false;
        frameRef.current?.contentWindow?.postMessage({ type: "cmp:open" }, origin);
        revealTimer = setTimeout(() => setReady(true), 320);
      } else {
        setReady(true);
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(revealTimer);
    };
  }, [origin, view, e.autoOpen]);

  // On a phone the live preview lays itself out for one, at the size its close-up picture has.
  const close = view === "desktop" && width > 0 && width <= PHONE_STAGE;
  const frameView = close ? "phone" : view;
  const frameWidth = VIEW_WIDTH[frameView];
  const scale = width ? Math.min(1, width / frameWidth) : 1;
  const pictures = stagePictures(e, view, held);
  // Phone captures only come in light: their stage does too, until the preview itself is up.
  const tone = stageTone(
    e,
    ready && followsSystemTheme(e.lib) ? running : view === "phone" && !ready ? "light" : held,
  );
  // Sized in CSS (container query units) so server HTML has the right geometry before hydration.
  const scaled = (px: number, page = VIEW_WIDTH[view]): string =>
    px < 0
      ? `calc(-1 * ${scaled(-px, page)})`
      : `min(${px}px, ${((px / page) * 100).toFixed(3)}cqw)`;
  // The component goes in the middle of the stage, however tall its row makes it. One that is
  // taller than the stage starts below the padding instead, so its top is never cut off.
  const centre = anchor === null ? "50%" : `${anchor / 2}px`;
  const content = view === "desktop" ? e.content : undefined;
  const pageMiddle = (shown: CompareView) =>
    Math.min(FRAME_HEIGHT, Math.max(48, e.height[shown] ?? MIN_STAGE)) / 2;
  const place = placePicture(content);
  const pictureTop = content
    ? `max(${scaled(STAGE_PAD / 2 - place.top)}, calc(${centre} - ${scaled(place.middle)}))`
    : `max(0px, calc(${centre} - ${scaled(pageMiddle(view))}))`;
  // The live frame is never shrunk to fit: it lays itself out for its own width.
  const lift = close ? CLOSE_LIFT : 0;
  const frame =
    content && !close
      ? { top: STAGE_PAD / 2 - content.top, middle: content.top + content.height / 2 }
      : { top: 0, middle: pageMiddle(frameView) };
  const frameTop = `max(${scaled(frame.top, frameWidth)}, calc(${centre} - ${lift}px - ${scaled(frame.middle, frameWidth)}))`;
  const resting = restingStage(e, view, cap);
  const opened =
    anchor !== null && reported
      ? Math.max(frame.top, (anchor / 2 - lift) / scale - frame.middle) + reported + STAGE_PAD / 2
      : 0;
  const stageH = Math.min(FRAME_HEIGHT, Math.max(resting, opened));
  const pictureWidth = view === "phone" ? VIEW_WIDTH.phone : THUMB_CAPTURE_WIDTH * place.scale;
  const pictureLeft = (view === "phone" ? 0 : place.left) - VIEW_WIDTH[view] / 2;
  const stage: Record<`--${string}`, string> = {
    "--room": `max(7.5rem, ${scaled(stageH)})`,
    "--top": pictureTop,
    "--left": `calc(50% + ${scaled(pictureLeft)})`,
    "--width": scaled(pictureWidth),
    ...(content && closeUp(content, { centre, from: runsOff(e) })),
  };
  if (close && opened) {
    const grown = `${Math.round(Math.min(FRAME_HEIGHT, opened) * scale)}px`;
    stage["--close-height"] = `max(${grown}, ${stage["--close-height"] ?? "7.5rem"})`;
  }
  const headless = factsLine(e)[0];
  const openLicence = OPEN_LICENCE.test(e.licence);

  const taken = () =>
    track("copy_part", { part: e.id, placement: compact ? "shortlist" : "compare" });

  const copyCode = async () => {
    setCopying(true);
    try {
      const files = await loadSourceFiles(e);
      await copyText(
        bundleSource(creditOf(e), files, site.SITE_NAME, e.adapter === "html" ? "html" : "js"),
        "Code copied with credit",
      );
      taken();
    } catch {
      toast("Couldn't load the code. Try the component page.");
    } finally {
      setCopying(false);
    }
  };

  const copyInstall = async () => {
    if (!e.install) return;
    if (!(await copyText(e.install, "Install command copied"))) return;
    taken();
    setCopiedInstall(true);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopiedInstall(false), 1600);
  };

  const copyPrompt = async () => {
    const prompt = componentAgentPrompt(e, {
      siteUrl: site.SITE_URL,
      mcpUrl: site.MCP_URL,
      githubRepo: site.GITHUB_REPO,
    });
    if (!(await copyText(prompt, "Agent prompt copied"))) return;
    taken();
    if (POSTHOG_ENABLED) {
      posthog?.capture("agent_prompt_copied", {
        surface: "component_card",
        lib: e.lib,
        item: e.item,
      });
    }
    setCopiedPrompt(true);
    clearTimeout(promptTimer.current);
    promptTimer.current = setTimeout(() => setCopiedPrompt(false), 1600);
  };

  return (
    <li
      ref={ref}
      data-entry={e.id}
      aria-label={`${e.library}: ${e.title}`}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      // Keyboard only. A tap focuses "Try it" too, and starting the frame then hides the button
      // before the click it is about to get.
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) goLive();
      }}
      className={cn(
        // No container-type here: its layout containment would switch the subgrid off.
        "group/tile grid min-w-0 grid-rows-subgrid gap-y-0",
        compact ? "row-span-2 rounded-tile" : "row-span-3 rounded-card",
      )}
    >
      <header
        className={cn("flex items-center", compact ? "gap-2.5 px-0.5 pb-2.5" : "gap-3 px-1 pb-3.5")}
      >
        <LibMark name={e.library} logo={e.logo} size={compact ? "sm" : "md"} />
        <div className="min-w-0 flex-1">
          <Link
            to="/libraries/$slug"
            params={{ slug: e.lib }}
            className={cn(
              "block truncate font-semibold tracking-[-0.01em] text-fg transition-colors hover:text-accent-ink",
              // 24px tall at least, the WCAG 2.2 minimum target.
              compact ? "text-sm leading-6" : "text-ui leading-6",
            )}
          >
            {e.library}
          </Link>
          {!compact && (
            <Link
              to="/c/$lib/$"
              params={{ lib: e.lib, _splat: e.item }}
              className="block truncate text-meta leading-6 text-fg-subtle transition-colors hover:text-fg-muted"
            >
              {e.title}
            </Link>
          )}
        </div>
        <ShortlistToggle id={e.id} name={e.library} className="tip-end" />
      </header>

      <div
        ref={stageRef}
        className={cn(
          "relative overflow-hidden shadow-tile ring-1 ring-transparent transition-shadow duration-300 [container-type:inline-size] ease-out group-hover/tile:shadow-lift group-hover/tile:ring-line-strong group-focus-within/tile:ring-line-strong motion-reduce:transition-none",
          tone.className,
          compact ? "rounded-tile" : "rounded-card",
        )}
        style={tone.style}
      >
        <div className="contents" style={stage}>
          {/* Sets the stage height in the stage's width units; the row stretches it to its tallest. */}
          <div
            aria-hidden="true"
            className="stage-room transition-[height] duration-300 ease-out motion-reduce:transition-none"
          />
          {pictures.map((p) => (
            <img
              key={p.src}
              src={p.src}
              alt={`${e.library} ${typeLabel.toLowerCase()}`}
              // Lazy even at the top: the hidden theme's picture is then never downloaded.
              loading="lazy"
              fetchPriority={index < 4 ? "high" : "auto"}
              decoding="async"
              // Desktop cards are 2× captures; the intrinsic size reserves their ratio before load.
              {...(view === "desktop" ? { width: 1280, height: 800 } : {})}
              draggable={false}
              className={cn(
                "stage-picture pointer-events-none absolute h-auto max-w-none text-transparent select-none transition-opacity duration-300",
                ready ? "opacity-0" : "opacity-100",
                p.className,
              )}
            />
          ))}
        </div>
        {!pictures.length && !live && (
          <span className="absolute inset-0 flex items-center justify-center text-meta text-fg-subtle">
            Preview loads on hover
          </span>
        )}
        {live && src && (
          <iframe
            key={attempt}
            ref={frameRef}
            src={src}
            title={`${e.library} ${typeLabel.toLowerCase()}, live preview`}
            sandbox={PREVIEW_SANDBOX}
            loading="eager"
            className={cn(
              "absolute origin-top-left border-0 transition-opacity duration-300",
              ready ? "opacity-100" : "opacity-0",
            )}
            style={{
              top: frameTop,
              width: frameWidth,
              height:
                e.autoOpen && view === "desktop"
                  ? Math.min(FRAME_HEIGHT, Math.max(stageH, 540))
                  : FRAME_HEIGHT,
              transform: `scale(${scale})`,
              left: width ? Math.max(0, (width - frameWidth * scale) / 2) : 0,
            }}
          />
        )}
        {!compact && (
          <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-bg/75 px-2.5 py-1 font-mono text-meta text-fg-muted opacity-0 backdrop-blur-md transition-opacity group-hover/tile:opacity-100">
            {frameWidth}px{scale < 1 ? `  ${Math.round(scale * 100)}%` : ""}
          </span>
        )}
        {canGoLive && (
          <LiveCue
            live={live}
            ready={ready}
            onActivate={() => {
              touch();
              goLive(true);
            }}
            stalled={stalled}
            onRetry={() => {
              setReady(false);
              setAttempt((n) => n + 1);
            }}
            href={src ?? undefined}
          />
        )}
        {themeOn && e.adapter !== "registry" && (
          <span className="absolute top-3 left-3 rounded-full bg-bg/80 px-2.5 py-1 text-meta text-fg-muted backdrop-blur-md">
            Theme not available
          </span>
        )}
      </div>

      {!compact && (
        // Facts and install share the last subgrid row, so opening Details only grows this tile.
        <div className="flex min-w-0 flex-col [container-type:inline-size]">
          <div className="flex items-start gap-3 px-1 pt-4">
            <details className="group min-w-0 flex-1 text-meta">
              <summary className="flex min-h-8 min-w-0 cursor-pointer list-none items-center gap-3 text-fg-muted transition-colors hover:text-fg [&::-webkit-details-marker]:hidden">
                <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <span className={cn(factPill, "font-medium text-fg")} title="Headless base">
                    {headless}
                  </span>
                  <span
                    className={cn(factPill, openLicence && "bg-accent-soft text-accent-ink")}
                    title={`Licence: ${e.licence}`}
                  >
                    {e.licence}
                  </span>
                  {e.sizeKB ? (
                    <span className={cn(factPill, "font-mono tabular-nums")} title="Gzipped size">
                      {e.sizeKB} KB
                    </span>
                  ) : null}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-fg-subtle group-hover:text-fg-muted">
                  <span className="@max-[18rem]:sr-only">Details</span>
                  <Icon
                    name="chevronDown"
                    size={14}
                    className="transition-transform duration-200 group-open:rotate-180"
                  />
                </span>
              </summary>
              <div className="mt-3 rounded-tile bg-surface p-4 shadow-tile">
                <EntryFacts entry={e} />
                <button
                  type="button"
                  className={button("secondary", "sm", "mt-4")}
                  onClick={copyCode}
                  disabled={copying || !e.sourceFile}
                  data-tip="Copies every file, with a credit header"
                >
                  <Icon name="code" size={14} />
                  Copy code
                </button>
              </div>
            </details>
          </div>
          {e.install ? (
            <div className="mx-1 mt-2.5 flex min-h-9 min-w-0 items-center gap-1.5 rounded-item border border-line/70 bg-surface py-1 pr-1 pl-3">
              <span
                aria-hidden="true"
                className="shrink-0 font-mono text-meta text-fg-subtle select-none"
              >
                $
              </span>
              <code
                className="min-w-0 flex-1 truncate font-mono text-meta text-fg"
                title={e.install}
              >
                {e.install}
              </code>
              <button
                type="button"
                onClick={copyPrompt}
                aria-label={
                  copiedPrompt
                    ? "Agent prompt copied"
                    : `Copy agent prompt for ${e.library} ${e.title}`
                }
                title="Copy prompt for your coding agent"
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2 text-meta font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
              >
                <Icon
                  name={copiedPrompt ? "check" : "copy"}
                  size={12}
                  className={cn(copiedPrompt && "text-accent-ink")}
                />
                <span>{copiedPrompt ? "Copied" : "Prompt"}</span>
              </button>
              <button
                type="button"
                onClick={copyInstall}
                aria-label={
                  copiedInstall ? "Install command copied" : `Copy install command: ${e.install}`
                }
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-fg-subtle transition-colors hover:bg-surface-2 hover:text-fg"
              >
                <Icon
                  name={copiedInstall ? "check" : "copy"}
                  size={13}
                  className={cn(copiedInstall && "text-accent-ink")}
                />
              </button>
            </div>
          ) : (
            <div className="mx-1 mt-2.5 flex items-center">
              <button
                type="button"
                onClick={copyPrompt}
                className={button("secondary", "sm", "w-full")}
                data-tip="Paste into Claude Code, Cursor or any coding agent"
              >
                <Icon name={copiedPrompt ? "check" : "copy"} size={13} />
                {copiedPrompt ? "Prompt copied" : "Copy agent prompt"}
              </button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** The measured facts for one entry, as a definition list. */
export function EntryFacts({ entry: e }: { entry: CompareEntry }) {
  const packages = e.facts.packages.length
    ? e.facts.packages
        .map((p) => `${p}${e.facts.versions[p] ? `@${e.facts.versions[p]}` : ""}`)
        .join(", ")
    : "None";
  return (
    <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-2 text-fg-muted">
      {e.facts.filesAdded ? (
        <>
          <dt className="text-fg-subtle">Files</dt>
          <dd className="tabular-nums">{e.facts.filesAdded}</dd>
        </>
      ) : null}
      <dt className="text-fg-subtle">Engine</dt>
      <dd>{e.facts.engines.join(", ") || "None"}</dd>
      <dt className="text-fg-subtle">Packages</dt>
      <dd className="break-words">{packages}</dd>
      <dt className="text-fg-subtle">Size</dt>
      <dd className="tabular-nums">{e.sizeKB ? `${e.sizeKB} KB gzipped` : "Not measured"}</dd>
      <dt className="text-fg-subtle">Licence</dt>
      <dd>{e.licence}</dd>
      <dt className="text-fg-subtle">Registry item</dt>
      <dd className="font-mono text-meta break-all">{e.item}</dd>
      {e.author && (
        <>
          <dt className="text-fg-subtle">Author</dt>
          <dd>{e.author}</dd>
        </>
      )}
      {e.install && (
        <>
          <dt className="text-fg-subtle">Install</dt>
          <dd className="font-mono text-meta break-all">{e.install}</dd>
        </>
      )}
      {e.homepage && (
        <>
          <dt className="text-fg-subtle">Source</dt>
          <dd>
            <a
              href={e.homepage}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent"
            >
              {hostOf(e.homepage)}
              <Icon name="arrowUpRight" size={12} />
            </a>
          </dd>
        </>
      )}
    </dl>
  );
}

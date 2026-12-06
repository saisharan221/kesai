// SPDX-License-Identifier: MIT
// Behaviour modelled on Twenty (AGPL-3.0); no Twenty code
//
// A docked, non-modal command menu: a right-hand side panel holding a search
// field above grouped, filterable commands. Built on shadcn/ui `command` (cmdk).

import { Command as CommandPrimitive, useCommandState } from "cmdk";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  EllipsisVertical,
  MessageCirclePlus,
  X,
} from "lucide-react";
import * as React from "react";

import { Command, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";

import {
  buildView,
  type CommandMenuEntry,
  type CommandMenuGroup,
  type CommandMenuIcon,
  type CommandMenuItem,
  type CommandMenuPrompt,
  type CommandMenuSection,
  defaultHighlight,
  isMacPlatform,
  PROMPT_VALUE,
  spellShortcut,
} from "./twenty-command-menu-data";

export type {
  CommandMenuGroup,
  CommandMenuIcon,
  CommandMenuItem,
  CommandMenuItemKind,
  CommandMenuPrompt,
} from "./twenty-command-menu-data";

export interface CommandMenuProps {
  groups: CommandMenuGroup[];
  items: CommandMenuItem[];
  /** Adds the "Ask AI · “query”" row while a query is present (⌘↵ runs it). */
  prompt?: CommandMenuPrompt;
  /** Controlled open state. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Panel width on desktop, px (default 400, clamped to 320–600). */
  width?: number;
  placeholder?: string;
  /** Accessible name of the panel. */
  label?: string;
  /** Bind ⌘K / Ctrl+K globally to toggle the menu (default true). */
  hotkey?: boolean;
  /** Called with the run value (item key, or "__prompt") after any row runs. */
  onRun?: (value: string, detail: { query: string }) => void;
  className?: string;
}

/** Colour tokens from the spec (light / `.dark` on <html>). */
const THEME = cn(
  "[--cm-bg:#ffffff] [--cm-bg2:#fcfcfc] [--cm-bg3:#f1f1f1] [--cm-bg4:#ebebeb] [--cm-border:#ebebeb]",
  "[--cm-primary:#333333] [--cm-secondary:#666666] [--cm-tertiary:#999999] [--cm-light:#b3b3b3]",
  "[--cm-tint:rgba(0,0,0,0.039)] [--cm-tint-lighter:rgba(0,0,0,0.02)]",
  "dark:[--cm-bg:#171717] dark:[--cm-bg2:#1b1b1b] dark:[--cm-bg3:#1d1d1d] dark:[--cm-bg4:#222222] dark:[--cm-border:#222222]",
  "dark:[--cm-primary:#ebebeb] dark:[--cm-secondary:#b3b3b3] dark:[--cm-tertiary:#818181] dark:[--cm-light:#666666]",
  "dark:[--cm-tint:rgba(255,255,255,0.059)] dark:[--cm-tint-lighter:rgba(255,255,255,0.031)]",
);

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-[#3e63dd]";
const SQUIRCLE = "[corner-shape:squircle]";

function renderIcon(icon: CommandMenuIcon | undefined, className = "size-4") {
  if (!icon) return null;
  if (React.isValidElement(icon)) return icon;
  const Icon = icon as React.ComponentType<{
    className?: string;
    strokeWidth?: number;
    "aria-hidden"?: boolean;
  }>;
  return <Icon className={className} strokeWidth={1.6} aria-hidden />;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

/* -------------------------------------------------------------------------- */
/* Small parts                                                                */
/* -------------------------------------------------------------------------- */

function ShortcutHint({ steps }: { steps: string[] }) {
  return (
    <span
      role="img"
      aria-label={spellShortcut(steps)}
      className="ml-auto flex shrink-0 items-center gap-1 pr-1 text-[11.96px] whitespace-nowrap text-(--cm-light)"
    >
      {steps.map((step, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span>then</span>}
          <kbd className="font-[inherit] text-[inherit]">{step}</kbd>
        </React.Fragment>
      ))}
    </span>
  );
}

function IconTile({ icon }: { icon?: CommandMenuIcon }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-[4px] bg-(--cm-tint) p-1 text-(--cm-secondary)",
        "supports-[corner-shape:squircle]:rounded-[8px]",
        SQUIRCLE,
      )}
    >
      {renderIcon(icon)}
    </span>
  );
}

/**
 * cmdk keeps `aria-activedescendant` in sync for its own navigation; when the
 * highlight is set from outside (filter defaults, focus, toggles) its cached id
 * can lag one step. This child re-derives it from the DOM after every commit so
 * the input and listbox always point at the row carrying aria-selected="true".
 */
function ActiveDescendantSync({
  inputRef,
  listRef,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  listRef: React.RefObject<HTMLDivElement | null>;
}) {
  const value = useCommandState((s) => s.value);
  const selectedItemId = useCommandState((s) => s.selectedItemId);
  const lastScrolled = React.useRef<string | null>(null);

  const sync = React.useCallback(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[cmdk-item][aria-selected="true"]') ?? null;
    for (const node of [inputRef.current, list]) {
      if (!node) continue;
      const current = node.getAttribute("aria-activedescendant");
      if (active && current !== active.id) node.setAttribute("aria-activedescendant", active.id);
      else if (!active && current !== null) node.removeAttribute("aria-activedescendant");
    }
    if (active && lastScrolled.current !== active.id) {
      active.scrollIntoView({ block: "nearest", behavior: "auto" });
    }
    lastScrolled.current = active?.id ?? null;
  }, [inputRef, listRef]);

  // After every commit…
  React.useLayoutEffect(sync);

  // …and whenever the DOM changes underneath us (cmdk writes its own cached id
  // on later renders; rows mount and unmount while filtering).
  React.useEffect(() => {
    const list = listRef.current;
    const input = inputRef.current;
    if (!list) return;
    const observer = new MutationObserver(sync);
    observer.observe(list, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-selected", "aria-activedescendant"],
    });
    if (input)
      observer.observe(input, { attributes: true, attributeFilter: ["aria-activedescendant"] });
    sync();
    return () => observer.disconnect();
  }, [sync, inputRef, listRef]);

  // Re-render on store changes so the effect above runs.
  void value;
  void selectedItemId;
  return null;
}

/* -------------------------------------------------------------------------- */
/* CommandMenu                                                                */
/* -------------------------------------------------------------------------- */

export function CommandMenu({
  groups,
  items,
  prompt,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  width = 400,
  placeholder = "Type anything...",
  label = "Command menu",
  hotkey = true,
  onRun,
  className,
}: CommandMenuProps) {
  const panelWidth = Math.min(600, Math.max(320, width));
  const isMac = React.useMemo(isMacPlatform, []);

  /* ---- open state (controlled or not) ---- */
  const [openState, setOpenState] = React.useState(defaultOpen);
  const isOpen = openProp ?? openState;
  const openRef = React.useRef(isOpen);
  openRef.current = isOpen;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  /* ---- query, per-query toggles, highlight ---- */
  const [query, setQuery] = React.useState("");
  const [toggles, setToggles] = React.useState<{ query: string; map: Record<string, boolean> }>({
    query: "",
    map: {},
  });
  const toggled = toggles.query === query ? toggles.map : undefined;

  const view = React.useMemo(
    () => buildView({ groups, items, query, toggled, prompt }),
    [groups, items, query, toggled, prompt],
  );
  const viewRef = React.useRef(view);
  viewRef.current = view;

  const [highlight, setHighlightState] = React.useState(() => defaultHighlight(view, ""));
  const highlightRef = React.useRef(highlight);
  const setHighlight = React.useCallback((value: string) => {
    highlightRef.current = value;
    setHighlightState(value);
  }, []);
  // Bumped to make cmdk re-read the controlled value when it drifted on its own.
  const [nonce, setNonce] = React.useState(0);
  const userNavRef = React.useRef(false);

  const applyQuery = React.useCallback(
    (next: string) => {
      setQuery(next);
      const nextView = buildView({ groups, items, query: next, prompt });
      setHighlight(defaultHighlight(nextView, next));
    },
    [groups, items, prompt, setHighlight],
  );

  const applyQueryRef = React.useRef(applyQuery);
  applyQueryRef.current = applyQuery;

  /* ---- mount / animation ---- */
  const [mounted, setMounted] = React.useState(isOpen);
  const [shown, setShown] = React.useState(isOpen);
  const panelRef = React.useRef<HTMLElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const returnFocusRef = React.useRef<HTMLElement | null>(null);
  const prevOpen = React.useRef(isOpen);

  React.useLayoutEffect(() => {
    if (prevOpen.current === isOpen) return;
    prevOpen.current = isOpen;
    if (isOpen) {
      // Remember where focus was (trigger, or wherever ⌘K was pressed).
      const active = document.activeElement as HTMLElement | null;
      returnFocusRef.current = active && active !== document.body ? active : null;
      applyQueryRef.current("");
      setToggles({ query: "", map: {} });
      setMounted(true);
      if (prefersReducedMotion()) {
        setShown(true);
        return;
      }
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setShown(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    // Closing: hand focus back before the panel goes away.
    const panel = panelRef.current;
    const active = document.activeElement;
    const focusWasInside = !active || active === document.body || !!panel?.contains(active);
    if (focusWasInside) {
      const target = returnFocusRef.current;
      const fallback = document.querySelector<HTMLElement>("[data-kesai-trigger]");
      const destination = target?.isConnected && !panel?.contains(target) ? target : fallback;
      destination?.focus({ preventScroll: true });
    }
    returnFocusRef.current = null;
    setShown(false);
    if (prefersReducedMotion()) {
      setMounted(false);
      return;
    }
    const timer = window.setTimeout(() => setMounted(false), 320);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only open/close transitions matter
  }, [isOpen]);

  // Focus the field once the panel is in the DOM.
  React.useEffect(() => {
    if (isOpen && mounted) inputRef.current?.focus({ preventScroll: true });
  }, [isOpen, mounted]);

  /* ---- global ⌘K / Ctrl+K ---- */
  React.useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key?.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey)
        return;
      e.preventDefault();
      setOpen(!openRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey, setOpen]);

  /* ---- running ---- */
  const close = React.useCallback(() => setOpen(false), [setOpen]);

  const toggleGroup = React.useCallback(
    (section: CommandMenuSection) => {
      const q = query;
      setToggles((prev) => ({
        query: q,
        map: { ...(prev.query === q ? prev.map : {}), [section.group.key]: !section.expanded },
      }));
      if (section.headingValue) setHighlight(section.headingValue);
    },
    [query, setHighlight],
  );

  const dispatchRun = React.useCallback(
    (value: string) => {
      panelRef.current?.dispatchEvent(
        new CustomEvent("kesai:run", { bubbles: true, detail: { value, query: query.trim() } }),
      );
      onRun?.(value, { query: query.trim() });
    },
    [onRun, query],
  );

  const runEntry = React.useCallback(
    (entry: CommandMenuEntry) => {
      if (entry.type === "prompt") {
        if (!prompt) return;
        dispatchRun(PROMPT_VALUE);
        prompt.run(entry.query);
        close();
        return;
      }
      const { item } = entry;
      if (item.disabled || !item.run) return;
      dispatchRun(item.key);
      item.run();
      if (!item.opensSubpage && item.closeOnRun !== false) close();
    },
    [prompt, dispatchRun, close],
  );

  const runPrompt = React.useCallback(() => {
    if (!view.promptValue) return;
    runEntry({ type: "prompt", value: PROMPT_VALUE, query: query.trim() });
  }, [view.promptValue, runEntry, query]);

  /* ---- cmdk highlight bridge ---- */
  const handleValueChange = React.useCallback(
    (value: string) => {
      if (userNavRef.current) {
        userNavRef.current = false;
        setHighlight(value);
        return;
      }
      // cmdk auto-picked a row (after a search change or a remount). Keep ours
      // if it is still on screen; otherwise follow cmdk.
      const desired = highlightRef.current;
      if (value === desired) return;
      if (desired === "" || viewRef.current.selectable.includes(desired)) setNonce((n) => n + 1);
      else setHighlight(value);
    },
    [setHighlight],
  );

  const markUserNav = () => {
    userNavRef.current = true;
    window.setTimeout(() => {
      userNavRef.current = false;
    }, 0);
  };

  const onCommandKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const inField = target === inputRef.current;

    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      if (query.trim() && view.promptValue) {
        e.preventDefault();
        runPrompt();
      }
      return;
    }

    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      // Keep DOM focus in the field (combobox pattern).
      if (!inField && target.hasAttribute("cmdk-item"))
        inputRef.current?.focus({ preventScroll: true });
      if (!highlightRef.current && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        const first = viewRef.current.selectable[0];
        if (first) setHighlight(first);
        return;
      }
      markUserNav();
      return;
    }

    if (e.key === " " && !inField && target.hasAttribute("cmdk-item")) {
      e.preventDefault();
      target.click();
    }
  };

  // Two-stage Escape, ahead of other listeners.
  const onPanelKeyDownCapture = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Escape" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    e.stopPropagation();
    if (query !== "") {
      applyQuery("");
      inputRef.current?.focus({ preventScroll: true });
    } else {
      close();
    }
  };

  if (!mounted) return null;

  const cmdkValue = highlight + (nonce % 2 ? " " : "");
  const submitHint = isMac ? "⌘↵" : "Ctrl↵";

  return (
    <div
      data-state={shown ? "open" : "closed"}
      style={{ "--cm-w": `${panelWidth}px` } as React.CSSProperties}
      className={cn(
        THEME,
        "group/cm shrink-0",
        // desktop: docked in the flex row, width animates 0 ↔ panel width
        "md:relative md:h-full md:w-0 md:overflow-hidden md:transition-[width] md:duration-300 md:ease-[ease] md:data-[state=open]:w-(--cm-w)",
        // phone: full-screen layer
        "max-md:pointer-events-none max-md:fixed max-md:inset-0 max-md:z-50 max-md:data-[state=open]:pointer-events-auto",
        "motion-reduce:transition-none",
        className,
      )}
    >
      <aside
        ref={panelRef}
        aria-label={label}
        data-kesai-part={isOpen ? "command-menu" : undefined}
        onKeyDownCapture={onPanelKeyDownCapture}
        className={cn(
          "flex h-full w-(--cm-w) flex-col border-l border-(--cm-border) bg-(--cm-bg) text-[13px] leading-normal text-(--cm-secondary)",
          "font-[Inter,ui-sans-serif,system-ui,sans-serif]",
          "max-md:w-full max-md:translate-x-full max-md:shadow-[2px_4px_16px_rgba(0,0,0,0.161),0_2px_4px_rgba(0,0,0,0.078)]",
          "max-md:transition-transform max-md:duration-300 max-md:ease-out max-md:group-data-[state=open]/cm:translate-x-0",
          "motion-reduce:transition-none",
        )}
      >
        <Command
          shouldFilter={false}
          loop={false}
          vimBindings={false}
          disablePointerSelection
          value={cmdkValue}
          onValueChange={handleValueChange}
          onKeyDown={onCommandKeyDown}
          label="Search"
          className="flex min-h-0 flex-1 flex-col rounded-none! bg-transparent p-0 text-inherit outline-none"
        >
          {/* Top bar */}
          <div className="flex h-12 shrink-0 items-center gap-4 border-b border-(--cm-border) bg-(--cm-bg2) px-2 max-md:h-[52px]">
            <CommandPrimitive.Input
              ref={inputRef}
              value={query}
              onValueChange={applyQuery}
              placeholder={placeholder}
              aria-label="Search"
              data-kesai-input=""
              className="h-full min-w-0 flex-1 border-none bg-transparent text-[13px] font-normal text-(--cm-primary) outline-none placeholder:text-(--cm-light) focus-visible:outline-none"
            />
            <button
              type="button"
              onClick={close}
              aria-label="Close side panel"
              title="Close side panel"
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-[8px] border border-(--cm-tint) bg-(--cm-tint-lighter) text-(--cm-secondary)",
                "transition-[background-color] duration-100 ease-[ease] hover:bg-(--cm-bg3) active:bg-(--cm-bg4)",
                "supports-[corner-shape:squircle]:rounded-[16px]",
                SQUIRCLE,
                FOCUS_RING,
              )}
            >
              <X className="size-4" strokeWidth={1.6} aria-hidden />
            </button>
          </div>

          {/* List */}
          <CommandList
            ref={listRef}
            label="Commands"
            onClickCapture={markUserNav}
            className={cn(
              "max-h-none min-h-0 flex-1 scroll-py-0 overflow-y-auto p-2",
              "*:[[cmdk-list-sizer]]:flex *:[[cmdk-list-sizer]]:flex-col *:[[cmdk-list-sizer]]:gap-3",
            )}
          >
            {view.sections.map((section) => (
              <Section
                key={section.group.key}
                section={section}
                submitHint={submitHint}
                promptLabel={prompt?.label ?? "Ask AI"}
                promptIcon={prompt?.icon ?? MessageCirclePlus}
                onRun={runEntry}
                onToggle={toggleGroup}
                onRowFocus={setHighlight}
              />
            ))}
          </CommandList>
          <ActiveDescendantSync inputRef={inputRef} listRef={listRef} />
        </Command>
        <div aria-live="polite" className="sr-only">
          {query.trim()
            ? `${view.resultCount} ${view.resultCount === 1 ? "result" : "results"}`
            : ""}
        </div>
      </aside>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Sections and rows                                                          */
/* -------------------------------------------------------------------------- */

function HeadingContent({ group }: { group: CommandMenuGroup }) {
  return (
    <>
      <span
        aria-hidden
        className="flex w-6 shrink-0 items-center justify-center text-(--cm-secondary)"
      >
        {renderIcon(group.icon)}
      </span>
      <span
        className="truncate text-[13px] font-medium text-(--cm-primary)"
        title={headingText(group)}
      >
        {headingText(group)}
      </span>
    </>
  );
}

const headingText = (group: CommandMenuGroup) =>
  group.context ? `${group.title}: ${group.context}` : group.title;

// shadcn's item uses presence variants (`data-selected:`) that match every cmdk row,
// so the row paints from two variables that only our state rules change.
const ROW = cn(
  "group/row relative flex min-h-8 w-full cursor-pointer items-center gap-2 rounded-[4px] px-1 py-0 text-[13px] font-normal select-none",
  "[--row-bg:transparent] [--row-fg:var(--cm-secondary)] bg-(--row-bg) text-(--row-fg)",
  "data-selected:bg-(--row-bg) data-selected:text-(--row-fg) data-selected:*:[svg]:text-(--cm-light)",
  "hover:[--row-bg:var(--cm-tint)] data-[selected=true]:[--row-bg:var(--cm-tint)]",
  "data-[disabled=true]:cursor-default data-[disabled=true]:opacity-100 data-[disabled=true]:[--row-fg:var(--cm-tertiary)]",
  "transition-[background-color] duration-75 ease-[ease]",
  "supports-[corner-shape:squircle]:rounded-[12px]",
  SQUIRCLE,
  "outline-none",
  FOCUS_RING,
  "[&>svg:last-child]:hidden", // shadcn's built-in check mark
);

function Section({
  section,
  submitHint,
  promptLabel,
  promptIcon,
  onRun,
  onToggle,
  onRowFocus,
}: {
  section: CommandMenuSection;
  submitHint: string;
  promptLabel: string;
  promptIcon: CommandMenuIcon;
  onRun: (entry: CommandMenuEntry) => void;
  onToggle: (section: CommandMenuSection) => void;
  onRowFocus: (value: string) => void;
}) {
  const { group, collapsible, expanded } = section;
  const text = headingText(group);
  const toggleLabel = `${expanded ? "Collapse" : "Expand"} ${group.title}`;

  return (
    <CommandGroup
      value={group.key}
      heading={
        collapsible ? (
          <span className="sr-only">{text}</span>
        ) : (
          <div className="flex h-8 items-center gap-2 border-b border-(--cm-border) pl-1 select-none">
            <HeadingContent group={group} />
          </div>
        )
      }
      className={cn(
        "overflow-visible p-0 text-inherit",
        "**:[[cmdk-group-items]]:flex **:[[cmdk-group-items]]:flex-col **:[[cmdk-group-items]]:gap-0.5",
        collapsible
          ? "**:[[cmdk-group-heading]]:p-0"
          : "**:[[cmdk-group-heading]]:mb-2 **:[[cmdk-group-heading]]:p-0",
      )}
    >
      {collapsible && (
        <CommandItem
          value={section.headingValue}
          onSelect={() => onToggle(section)}
          aria-label={expanded ? `${text}, expanded` : `${text}, collapsed: ${section.preview}`}
          tabIndex={-1}
          data-kesai-group={group.key}
          className={cn(
            ROW,
            "h-8 rounded-none border-b border-(--cm-border) pl-1 hover:[--row-bg:transparent] data-[selected=true]:[--row-bg:var(--cm-tint)]",
            "data-[selected=true]:rounded-[4px] supports-[corner-shape:squircle]:data-[selected=true]:rounded-[8px]",
            expanded && "mb-1.5",
          )}
        >
          <HeadingContent group={group} />
          {section.preview && (
            <span className="min-w-0 flex-1 truncate text-[13px] font-normal text-(--cm-light)">
              {section.preview}
            </span>
          )}
          <button
            type="button"
            tabIndex={-1}
            data-kesai-expand=""
            aria-expanded={expanded}
            aria-label={toggleLabel}
            title={toggleLabel}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              onToggle(section);
            }}
            className={cn(
              "ml-auto flex size-6 shrink-0 items-center justify-center rounded-[4px] text-(--cm-secondary) hover:bg-(--cm-tint)",
              "supports-[corner-shape:squircle]:rounded-[8px]",
              SQUIRCLE,
            )}
          >
            {expanded ? (
              <ChevronUp className="size-4" strokeWidth={1.6} aria-hidden />
            ) : (
              <ChevronDown className="size-4" strokeWidth={1.6} aria-hidden />
            )}
          </button>
        </CommandItem>
      )}

      {expanded &&
        section.entries.map((entry, index) => (
          <Row
            key={entry.value}
            entry={entry}
            first={index === 0}
            submitHint={submitHint}
            promptLabel={promptLabel}
            promptIcon={promptIcon}
            onRun={onRun}
            onRowFocus={onRowFocus}
          />
        ))}
    </CommandGroup>
  );
}

function Row({
  entry,
  first,
  submitHint,
  promptLabel,
  promptIcon,
  onRun,
  onRowFocus,
}: {
  entry: CommandMenuEntry;
  first: boolean;
  submitHint: string;
  promptLabel: string;
  promptIcon: CommandMenuIcon;
  onRun: (entry: CommandMenuEntry) => void;
  onRowFocus: (value: string) => void;
}) {
  const isPrompt = entry.type === "prompt";
  const item = isPrompt ? undefined : entry.item;
  const runnable = isPrompt || (!!item && !item.disabled && typeof item.run === "function");
  const title = isPrompt ? promptLabel : item?.title;
  const detail = isPrompt ? `“${entry.query}”` : item?.detail;
  const icon = isPrompt ? promptIcon : item?.icon;
  const keys = isPrompt ? [submitHint] : item?.keys;

  return (
    <CommandItem
      value={entry.value}
      disabled={!runnable}
      onSelect={() => onRun(entry)}
      onFocus={runnable ? () => onRowFocus(entry.value) : undefined}
      tabIndex={runnable ? 0 : undefined}
      data-kesai-item={runnable ? "" : undefined}
      className={cn(ROW, first && "scroll-mt-12")}
    >
      <IconTile icon={icon} />
      <span className="flex min-w-0 flex-1 items-center gap-1">
        <span className="truncate" title={title}>
          {title}
        </span>
        {detail && (
          <>
            <span aria-hidden className="shrink-0 text-(--cm-light)">
              ·
            </span>
            <span className="truncate text-(--cm-light)">{detail}</span>
          </>
        )}
      </span>
      {keys && keys.length > 0 && <ShortcutHint steps={keys} />}
      {item?.opensSubpage && (
        <ChevronRight
          aria-hidden
          className="size-3.5 shrink-0 text-(--cm-light)"
          strokeWidth={1.6}
        />
      )}
    </CommandItem>
  );
}

/* -------------------------------------------------------------------------- */
/* Trigger                                                                    */
/* -------------------------------------------------------------------------- */

export interface CommandMenuTriggerProps extends React.ComponentProps<"button"> {
  /** Current open state, reflected as aria-expanded. */
  open?: boolean;
}

/** 24×24 outline icon button marked with `data-kesai-trigger`. Focus returns here on close. */
export function CommandMenuTrigger({
  open,
  className,
  children,
  ...props
}: CommandMenuTriggerProps) {
  const shortcut = isMacPlatform() ? "⌘K" : "Ctrl+K";
  return (
    <button
      type="button"
      data-kesai-trigger=""
      data-kesai-open-key="ControlOrMeta+k"
      aria-label="Command Menu"
      aria-expanded={open}
      aria-keyshortcuts={isMacPlatform() ? "Meta+K" : "Control+K"}
      title={`Command menu (${shortcut})`}
      className={cn(
        THEME,
        "flex size-6 shrink-0 items-center justify-center rounded-[8px] border border-(--cm-border) bg-(--cm-bg) text-(--cm-secondary)",
        "transition-[background-color] duration-100 ease-[ease] hover:bg-(--cm-bg3) active:bg-(--cm-bg4)",
        FOCUS_RING,
        className,
      )}
      {...props}
    >
      {children ?? <EllipsisVertical className="size-4" strokeWidth={1.6} aria-hidden />}
    </button>
  );
}

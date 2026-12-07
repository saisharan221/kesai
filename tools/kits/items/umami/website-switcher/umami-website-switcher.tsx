"use client";

// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2022 Umami Software, Inc. <hello@umami.is>
//
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software
// and associated documentation files (the "Software"), to deal in the Software without
// restriction, including without limitation the rights to use, copy, modify, merge, publish,
// distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
// Software is furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all copies or
// substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
// BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
// DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
//
// Source: src/components/input/WebsiteSelect.tsx (the switcher, nearly as is) and the English
// labels (src/components/messages.ts, public/intl/messages/en-US.json). zen's Select, ListItem
// and SearchField (@umami/react-zen 0.255.0, MIT) are Base UI's Select used directly, with zen's
// classes. Made standalone: the websites come in as a prop (Umami fetches them), no i18n, no
// react-zen, zen's design tokens as --umami-* variables, Inter (Umami's font) from Fontsource.
// Fixed, otherwise Umami's own code:
// - empty-announced: "No results found" sits in a polite live region, so a screen reader says
//   it as the list empties. Umami shows it in a plain div.
// - search-reachable: from a website, Shift+Tab goes back to the search field, and a letter
//   types into it. In Umami, Shift+Tab leaves the list for the switcher and a letter jumps to a
//   website by name, so once focus is in the list the search can't be reached.
// Also: the search field takes focus once the list has opened, as well as on mount. In Umami,
// zen's autoFocus races Base UI's focus on the current website, and an open made just after the
// page loads can land on a website (the capture saw one in eight).
//
// Usage:
//
//   import { WebsiteSwitcher } from "@/components/umami-website-switcher";
//   <WebsiteSwitcher websites={[{ id, name }, …]} websiteId={current} onChange={(id) => …} />
//
// It filters the list by name itself. To search on your server as Umami does, pass `onSearch`
// (called with the query, debounced by `searchDelay`) and the results as `websites`.
import "@fontsource-variable/inter";
import { Select } from "@base-ui/react/select";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";

export interface Website {
  id: string;
  name: string;
}

export type UmamiTheme = "umami" | "host";

const LABELS = {
  selectWebsite: "Select website",
  search: "Search",
  clearSearch: "Clear search",
  noResultsFound: "No results found",
  loading: "Loading",
};

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** The --umami-* tokens. "umami": Umami's own colours (light, and dark under `.dark`). */
const umamiTheme = (theme: UmamiTheme) =>
  theme === "host"
    ? cx(
        "[--umami-surface:var(--popover)] [--umami-fg:var(--popover-foreground)]",
        "[--umami-edge:var(--border)] [--umami-interactive:var(--accent)]",
        "[--umami-interactive-hover:var(--muted)] [--umami-fg-muted:var(--muted-foreground)]",
        "[--umami-focus-ring:var(--ring)] [--umami-font:inherit]",
      )
    : cx(
        "[--umami-surface:#ffffff] [--umami-fg:#171717] [--umami-edge:#d4d4d4]",
        "[--umami-interactive:#f5f5f5] [--umami-interactive-hover:#e5e5e5]",
        "[--umami-fg-muted:#737373] [--umami-focus-ring:#a1a1a1]",
        "dark:[--umami-surface:#171717] dark:[--umami-fg:#f5f5f5] dark:[--umami-edge:#404040]",
        "dark:[--umami-interactive:#262626] dark:[--umami-interactive-hover:#404040]",
        "dark:[--umami-fg-muted:#a1a1a1] dark:[--umami-focus-ring:#737373]",
        "[--umami-font:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif]",
      );

const ring =
  "focus-visible:border-(--umami-focus-ring) focus-visible:ring-[3px] focus-visible:ring-(--umami-focus-ring)/50";

const Svg = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <svg
    aria-hidden="true"
    className={cx("size-4 shrink-0", className)}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    viewBox="0 0 24 24"
  >
    {children}
  </svg>
);

const Globe = () => (
  <Svg>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
    <path d="M2 12h20" />
  </Svg>
);
const ChevronDown = () => (
  <Svg>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);
const Search = () => (
  <Svg>
    <path d="m21 21-4.34-4.34" />
    <circle cx="11" cy="11" r="8" />
  </Svg>
);
const Check = () => (
  <Svg>
    <path d="M20 6 9 17l-5-5" />
  </Svg>
);
const X = () => (
  <Svg>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </Svg>
);

export interface WebsiteSwitcherProps {
  /** The websites to list (all of them, or the results of `onSearch`). */
  websites: Website[];
  /** The current website. */
  websiteId?: string | null;
  onChange?: (id: string) => void;
  /** Search on your side: called with the query; `websites` should then be the results. */
  onSearch?: (query: string) => void;
  /** Milliseconds to wait after typing before calling `onSearch`. */
  searchDelay?: number;
  isLoading?: boolean;
  placeholder?: string;
  /** Icon only, as in Umami's collapsed sidebar. */
  isCollapsed?: boolean;
  /** "umami": Umami's own colours. "host": your shadcn tokens. */
  theme?: UmamiTheme;
  className?: string;
  /** Own the open state, or start open with `defaultOpen`. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function WebsiteSwitcher({
  websites,
  websiteId,
  onChange,
  onSearch,
  searchDelay = 0,
  isLoading,
  placeholder,
  isCollapsed,
  theme = "umami",
  className,
  open,
  defaultOpen,
  onOpenChange,
}: WebsiteSwitcherProps) {
  const [search, setSearch] = useState("");
  // The current website's name, kept when a search leaves it out of `websites`.
  const [name, setName] = useState<string | undefined>(
    () => websites.find((w) => w.id === websiteId)?.name,
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const found = websites.find((w) => w.id === websiteId)?.name;
    if (found) setName(found);
    else if (!websiteId) setName(undefined);
  }, [websites, websiteId]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const runSearch = (value: string, immediate = false) => {
    setSearch(value);
    if (!onSearch) return;
    clearTimeout(timer.current);
    if (immediate || searchDelay === 0 || value === "") onSearch(value);
    else timer.current = setTimeout(() => onSearch(value), searchDelay);
  };

  const items = useMemo(() => {
    if (onSearch || !search) return websites;
    const q = search.toLowerCase();
    return websites.filter((w) => w.name.toLowerCase().includes(q));
  }, [websites, search, onSearch]);
  const isEmpty = !isLoading && items.length === 0;
  const tokens = umamiTheme(theme);

  return (
    <Select.Root
      value={websiteId ?? null}
      items={websites.map((w) => ({ value: w.id, label: w.name }))}
      onValueChange={(id) => {
        if (typeof id !== "string") return;
        setName(websites.find((w) => w.id === id)?.name);
        onChange?.(id);
      }}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => {
        if (!next) runSearch("", true);
        onOpenChange?.(next);
      }}
      onOpenChangeComplete={(next) => {
        if (next) inputRef.current?.focus();
      }}
    >
      <Select.Trigger
        data-kesai-trigger=""
        className={cx(
          tokens,
          "relative flex h-9 w-[200px] min-w-[200px] max-w-[200px] cursor-pointer items-center justify-between gap-0 rounded border border-transparent bg-transparent px-3 py-0",
          "whitespace-nowrap font-(family-name:--umami-font) text-sm text-(--umami-fg) shadow-none outline-none transition-[color,box-shadow,border-color]",
          "hover:bg-(--umami-interactive) active:bg-(--umami-interactive-hover)",
          ring,
          isCollapsed && "justify-start",
          className,
        )}
      >
        <span className="truncate text-start">
          {isCollapsed ? null : (
            <span className="flex flex-row items-center gap-3">
              <Globe />
              <span className={cx("truncate text-sm", !name && "text-(--umami-fg-muted)")}>
                {name || placeholder || LABELS.selectWebsite}
              </span>
            </span>
          )}
        </span>
        <Select.Icon className="flex shrink-0 items-center justify-center text-(--umami-fg-muted)">
          <ChevronDown />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          align="start"
          sideOffset={4}
          alignItemWithTrigger={false}
          className="z-50"
        >
          <Select.Popup
            data-kesai-part="website-switcher"
            className={cx(
              tokens,
              "relative flex max-h-(--available-height) min-w-(--anchor-width) flex-col overflow-hidden outline-none",
              "rounded-md border border-(--umami-edge) bg-(--umami-surface) shadow-lg",
              "font-(family-name:--umami-font) text-sm/[1.5] text-(--umami-fg) antialiased",
            )}
          >
            {/* zen's SearchField, as WebsiteSelect turns it on (allowSearch). */}
            {/* biome-ignore lint/a11y/useSemanticElements: zen's markup; <search> isn't in every React's types */}
            <div
              role="search"
              className="relative flex h-9 w-auto shrink-0 items-center rounded-t-md border-b border-(--umami-edge) bg-(--umami-surface)"
            >
              <input
                ref={inputRef}
                data-kesai-input=""
                type="search"
                // biome-ignore lint/a11y/noAutofocus: the list opens to search, as in Umami
                autoFocus
                aria-label={LABELS.search}
                value={search}
                onChange={(e) => runSearch(e.target.value)}
                onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                  // Keys that move or choose go on to the list; letters stay in the field, so
                  // they search and don't jump to a website by its first letter.
                  if (
                    ![
                      "Escape",
                      "Tab",
                      "Enter",
                      "ArrowUp",
                      "ArrowDown",
                      "PageUp",
                      "PageDown",
                    ].includes(e.key)
                  )
                    e.stopPropagation();
                  if (e.key === "Enter") runSearch(e.currentTarget.value, true);
                }}
                className="h-auto w-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-3 py-1 text-sm text-(--umami-fg) shadow-none outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              <div className="order-first flex h-auto shrink-0 cursor-text select-none items-center justify-center py-0 ps-3 text-(--umami-fg-muted)">
                <Search />
              </div>
              {search && (
                <div className="-me-1.5 flex h-auto shrink-0 items-center justify-center py-0 pe-3 text-(--umami-fg-muted)">
                  <button
                    type="button"
                    aria-label={LABELS.clearSearch}
                    onClick={() => {
                      runSearch("", true);
                      inputRef.current?.focus();
                    }}
                    className={cx(
                      "inline-flex size-6 cursor-pointer items-center justify-center rounded border border-transparent bg-transparent outline-none hover:bg-(--umami-interactive)",
                      ring,
                    )}
                  >
                    <X />
                  </button>
                </div>
              )}
            </div>
            {isLoading && (
              <div
                className="flex items-center justify-center gap-1 py-8 text-(--umami-fg-muted)"
                aria-label={LABELS.loading}
                role="status"
              >
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="size-1.5 animate-pulse rounded-full bg-current"
                    style={{ animationDelay: `${i * 150}ms` }}
                  />
                ))}
              </div>
            )}
            {/* Always mounted, so the message is announced as it appears. */}
            <div role="status" aria-live="polite" className={cx(!isEmpty && "sr-only")}>
              {isEmpty && (
                <div className="px-2 py-8 text-center text-sm text-(--umami-fg-muted)">
                  {LABELS.noResultsFound}
                </div>
              )}
            </div>
            <div
              className="relative min-h-0 flex-1 overflow-hidden"
              style={{ display: isLoading || isEmpty ? "none" : undefined }}
            >
              <div className="max-h-[480px] overflow-y-auto overscroll-contain [scrollbar-width:none]">
                <Select.List
                  className="grid w-[280px] gap-1 overflow-visible p-1 outline-none"
                  onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
                    // From a website, Shift+Tab goes back to the search, and a letter searches
                    // there rather than jumping to a website by its first letter.
                    const letter =
                      e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey;
                    if (!(e.key === "Tab" && e.shiftKey) && !letter) return;
                    e.preventDefault();
                    e.stopPropagation();
                    if (letter) runSearch(search + e.key);
                    inputRef.current?.focus();
                  }}
                >
                  {items.map((w) => (
                    <Select.Item
                      key={w.id}
                      value={w.id}
                      data-kesai-item=""
                      className={cx(
                        "flex min-w-[120px] cursor-pointer items-center justify-between gap-3 rounded px-3 py-2 text-sm text-(--umami-fg) outline-none",
                        "data-[highlighted]:bg-(--umami-interactive) focus-visible:bg-(--umami-interactive) data-[selected]:font-semibold",
                      )}
                    >
                      <Select.ItemText>{w.name}</Select.ItemText>
                      <Select.ItemIndicator className="flex shrink-0 items-center justify-center">
                        <Check />
                      </Select.ItemIndicator>
                    </Select.Item>
                  ))}
                </Select.List>
              </div>
            </div>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

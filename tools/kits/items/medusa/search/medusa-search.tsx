"use client";

// SPDX-License-Identifier: MIT
// From Medusa v2.23.2 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2023 Medusajs (Medusa UI, packages/design-system/ui)
// Copyright (c) 2021 Medusajs (Medusa, the rest of the repository)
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
// Source: the Medusa admin's search (packages/admin/dashboard/src/components/search/search.tsx),
// its ⌘K toggle (providers/search-provider/search-provider.tsx) and the sidebar's Search button
// (components/layout/main-layout/main-layout.tsx), with Medusa UI's DropdownMenu
// (packages/design-system/ui/src/components/dropdown-menu/dropdown-menu.tsx) for the area menu.
// A Radix dialog holding a cmdk palette: with no query it lists the static groups (Jump to,
// Settings, Commands) with their key sequences, filtered by match-sorter as you type; the store's
// records come from you (`results`, for the current `query` and `area`).
// Made standalone: react-router, react-i18next and the admin's search hooks are props; the
// thumbnail and "Show more"/"Load more" rows are left to `results`. The palette's shadcn classes
// (bg-popover, text-popover-foreground, text-muted-foreground) are dropped: the admin defines no
// such colours, so they paint nothing there, but in a shadcn app they would.
// Fixed, otherwise Medusa's own code:
// - The area badge is a <button>: Medusa renders the DropdownMenu trigger as a <span> Badge, which
//   has no tab stop (so the area could only be changed with the pointer) and carries
//   aria-expanded, which a span may not (axe aria-allowed-attr).
// - focus-visible: Medusa's search field draws no focus indicator (outline-hidden, nothing in its
//   place). When Tab brings focus back to the field, its row shows Medusa's interactive ring; on
//   open, where focus lands there by itself, the caret is the indicator, as in the admin.
// - escape-restores-focus: in the admin, focus falls to the page body after Escape, even when the
//   Search button had it. Here closing hands focus back to whatever had it when the search
//   opened (or `returnFocus`).
// - Each result runs through `onSelect` and a `kesai:run` event (detail.value = its label).
// The dialog's content carries `medusa-ui` (Medusa's hairline colour) and the kit's hooks:
// data-kesai-part="search", data-kesai-input, data-kesai-item; SearchButton carries
// data-kesai-trigger and data-kesai-open-key="ControlOrMeta+k".
//
// Usage:
//
//   const [open, setOpen] = useState(false);
//   useSearchShortcut(setOpen);                     // ⌘K / Ctrl+K toggles it from anywhere
//   <SearchButton onClick={() => setOpen(true)} />
//   <MedusaSearch open={open} onOpenChange={setOpen} groups={STATIC} areas={AREAS}
//     results={hits} onQueryChange={(q, area) => …} onSelect={(item) => navigate(item.to)} />
import {
  ArrowUturnLeft,
  EllipseMiniSolid,
  MagnifyingGlass,
  Spinner,
  TriangleDownMini,
} from "@medusajs/icons";
import { Command } from "cmdk";
import { matchSorter } from "match-sorter";
import { Dialog as RadixDialog, DropdownMenu as RadixDropdownMenu } from "radix-ui";
import * as React from "react";
import { Button, badgeVariants, clx, IconButton, Kbd, Text } from "@/components/medusa-ui";

export interface SearchItem {
  /** Unique within its group. */
  id: string;
  label: string;
  /** Shown muted after the label (a SKU, an email). */
  subtitle?: string;
  /** A key sequence shown on the right, e.g. ["G", "O"] reads "G then O". */
  keys?: string[];
  /** Anything you need back in onSelect (a route, a record id). */
  to?: string;
}

export interface SearchGroup {
  /** The area this group belongs to (an `areas` value), so choosing the area shows only it. */
  area: string;
  title: string;
  items: SearchItem[];
}

export interface SearchArea {
  value: string;
  label: string;
  /** Draw a separator above this area in the menu (Medusa sets one above Commands). */
  separatorBefore?: boolean;
}

export interface MedusaSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Destinations and commands, always present and filtered locally (Jump to, Settings…). */
  groups: SearchGroup[];
  /** The area menu. The first entry is "All areas" (value "all"). */
  areas: SearchArea[];
  /** Records found for the current query and area, grouped (Products, Product Variants…). */
  results?: SearchGroup[];
  /** The query or area changed: fetch `results` for them. */
  onQueryChange?: (query: string, area: string) => void;
  /** Results are on their way: shows the spinner (and skeleton rows when nothing is listed). */
  loading?: boolean;
  onSelect?: (item: SearchItem, group: SearchGroup) => void;
  placeholder?: string;
  /** Static group areas: which `areas` value shows which static groups. */
  staticAreas?: Record<string, string[]>;
  /** Where focus goes on close; default: whatever had it when the search opened. */
  returnFocus?: HTMLElement | null;
}

/** ⌘K / Ctrl+K toggles the search from anywhere on the page, as in the admin. */
export function useSearchShortcut(setOpen: React.Dispatch<React.SetStateAction<boolean>>) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [setOpen]);
}

/** The sidebar's Search button, with its ⌘K hint. */
export const SearchButton = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<"button">
>(({ className, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    data-kesai-trigger
    data-kesai-open-key="ControlOrMeta+k"
    aria-keyshortcuts="Meta+K Control+K"
    className={clx(
      "flex w-full items-center gap-x-2.5 rounded-md bg-ui-bg-subtle px-2 py-1 text-ui-fg-subtle outline-hidden",
      "hover:bg-ui-bg-subtle-hover",
      "focus-visible:shadow-borders-focus",
      className,
    )}
    {...props}
  >
    <MagnifyingGlass />
    <div className="flex-1 text-start">
      <Text as="span" size="small" leading="compact" weight="plus">
        Search
      </Text>
    </div>
    <Text as="span" size="small" leading="compact" className="text-ui-fg-muted">
      ⌘K
    </Text>
  </button>
));
SearchButton.displayName = "SearchButton";

const ALL = "all";

export function MedusaSearch({
  open,
  onOpenChange,
  groups,
  areas,
  results = [],
  onQueryChange,
  loading = false,
  onSelect,
  placeholder = "Jump to or find anything...",
  staticAreas = {},
  returnFocus,
}: MedusaSearchProps) {
  const [area, setArea] = React.useState(ALL);
  const [search, setSearch] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const opener = React.useRef<HTMLElement | null>(null);

  // Remember what had focus as the search opens, to hand it back on close.
  if (open && !opener.current && typeof document !== "undefined") {
    const el = document.activeElement as HTMLElement | null;
    opener.current = el && el !== document.body ? el : null;
  }

  const reset = () => {
    setArea(ALL);
    setSearch("");
    onQueryChange?.("", ALL);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleSelect = (item: SearchItem, group: SearchGroup) => {
    handleOpenChange(false);
    document.dispatchEvent(new CustomEvent("kesai:run", { detail: { value: item.label } }));
    onSelect?.(item, group);
  };

  const changeArea = (next: string) => {
    setArea(next);
    onQueryChange?.(search, next);
  };

  const handleSearch = (q: string) => {
    setSearch(q);
    onQueryChange?.(q, area);
    listRef.current?.scrollTo({ top: 0 });
  };

  const handleBack = () => {
    reset();
    inputRef.current?.focus();
  };

  const staticShown = React.useMemo(() => {
    const shown: SearchGroup[] = [];
    for (const group of groups) {
      if (area !== ALL && !(staticAreas[area] ?? [area]).includes(group.area)) continue;
      const items = matchSorter(group.items, search, { keys: ["label"] });
      if (items.length) shown.push({ ...group, items });
    }
    return shown;
  }, [groups, search, area, staticAreas]);

  const dynamicShown = results.filter((g) => area === ALL || g.area === area);
  const showLoading = loading && !dynamicShown.length && !staticShown.length;

  return (
    <RadixDialog.Root open={open} onOpenChange={handleOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 bg-ui-bg-overlay" />
        <RadixDialog.Content
          data-kesai-part="search"
          onOpenAutoFocus={(e) => {
            // The search field, not the area button that now comes first in tab order.
            e.preventDefault();
            inputRef.current?.focus();
          }}
          onCloseAutoFocus={(e) => {
            const to = returnFocus ?? opener.current;
            opener.current = null;
            if (to?.isConnected) {
              e.preventDefault();
              to.focus();
            }
          }}
          className="medusa-ui fixed left-[50%] top-[50%] flex max-h-[calc(100%-16px)] w-[calc(100%-16px)] min-w-0 max-w-2xl translate-x-[-50%] translate-y-[-50%] flex-col overflow-hidden rounded-xl bg-ui-bg-base p-0 shadow-elevation-modal"
        >
          <RadixDialog.Title className="sr-only">Search</RadixDialog.Title>
          <RadixDialog.Description className="sr-only">
            Search your entire store, including orders, products, customers, and more.
          </RadixDialog.Description>
          <Command
            shouldFilter={false}
            className="flex h-full w-full flex-col overflow-hidden rounded-md **:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:font-medium [&_[cmdk-group]:not([hidden])_~[cmdk-group]]:pt-0"
          >
            <SearchInput
              ref={inputRef}
              area={area}
              areas={areas}
              setArea={changeArea}
              loading={loading}
              value={search}
              onValueChange={handleSearch}
              onBack={area !== ALL ? handleBack : undefined}
              placeholder={placeholder}
            />
            <Command.List
              ref={listRef}
              className="h-[300px] overflow-y-auto overflow-x-hidden px-2 pb-4"
            >
              {showLoading && <SearchLoading />}
              {[...dynamicShown, ...staticShown].map((group) => (
                <Command.Group
                  key={`${group.area}:${group.title}`}
                  heading={group.title}
                  className="overflow-hidden text-ui-fg-base **:[[cmdk-group-heading]]:txt-compact-xsmall-plus **:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:pb-1 **:[[cmdk-group-heading]]:pt-3 **:[[cmdk-group-heading]]:text-ui-fg-muted **:[[cmdk-item]]:py-2"
                >
                  {group.items.map((item) => (
                    <Command.Item
                      key={item.id}
                      value={`${group.area}:${group.title}:${item.id}`}
                      data-kesai-item
                      onSelect={() => handleSelect(item, group)}
                      className="txt-compact-small relative flex cursor-pointer select-none items-center justify-between gap-x-3 rounded-md p-2 outline-hidden focus-visible:bg-ui-bg-base-hover aria-selected:bg-ui-bg-base-hover data-[disabled=true]:pointer-events-none data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50 [&>svg]:text-ui-fg-subtle"
                    >
                      <div className="flex items-center gap-x-3">
                        <span>{item.label}</span>
                        {item.subtitle && <span className="text-ui-fg-muted">{item.subtitle}</span>}
                      </div>
                      {item.keys && (
                        <div className="flex items-center gap-x-1.5">
                          {item.keys.map((key, index) => (
                            <div className="flex items-center gap-x-1" key={index}>
                              <Kbd>{key}</Kbd>
                              {index < (item.keys?.length ?? 0) - 1 && (
                                <span className="txt-compact-xsmall text-ui-fg-subtle">then</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
              {!showLoading && (
                <Command.Empty className="py-6 text-center text-sm">
                  <div className="flex min-h-[236px] flex-col items-center justify-center gap-y-3 text-ui-fg-subtle">
                    <MagnifyingGlass className="text-ui-fg-subtle" />
                    <div className="flex flex-col items-center justify-center gap-y-1">
                      <Text size="small" weight="plus" leading="compact">
                        {search ? "No results found" : "Type to search"}
                      </Text>
                      <Text size="small" className="text-ui-fg-muted">
                        {search
                          ? "We couldn't find anything that matched your search."
                          : "Enter a keyword or phrase to explore."}
                      </Text>
                    </div>
                  </div>
                </Command.Empty>
              )}
            </Command.List>
          </Command>
          <div className="flex items-center justify-end border-t bg-ui-bg-field px-4 py-3 text-ui-fg-subtle">
            <div className="flex items-center gap-x-3">
              <div className="flex items-center gap-x-2">
                <Text size="xsmall" leading="compact">
                  Navigation
                </Text>
                <div className="flex items-center gap-x-1">
                  <Kbd className="bg-ui-bg-field-component">↓</Kbd>
                  <Kbd className="bg-ui-bg-field-component">↑</Kbd>
                </div>
              </div>
              <div className="h-3 w-px bg-ui-border-strong" />
              <div className="flex items-center gap-x-2">
                <Text size="xsmall" leading="compact">
                  Open result
                </Text>
                <Kbd className="bg-ui-bg-field-component">↵</Kbd>
              </div>
            </div>
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

// Radix's asChild, passed by spread: in an app whose shadcn style is Base UI, `shadcn add`
// rewrites every JSX `asChild` attribute into Base UI's `render` prop, which Radix doesn't take.
const AS_CHILD = { asChild: true } as const;

const MENU_ITEM =
  "bg-ui-bg-component txt-compact-small relative flex cursor-pointer select-none items-center rounded-md py-1.5 pl-[31px] pr-2 outline-hidden transition-colors focus-visible:bg-ui-bg-component-hover focus:bg-ui-bg-component-hover active:bg-ui-bg-component-hover data-[disabled]:text-ui-fg-disabled data-[disabled]:pointer-events-none data-[state=checked]:txt-compact-small-plus";

const SearchInput = React.forwardRef<
  HTMLInputElement,
  {
    value: string;
    onValueChange: (q: string) => void;
    area: string;
    areas: SearchArea[];
    setArea: (area: string) => void;
    loading: boolean;
    onBack?: () => void;
    placeholder: string;
  }
>(({ value, onValueChange, area, areas, setArea, loading, onBack, placeholder }, ref) => {
  const innerRef = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle<HTMLInputElement | null, HTMLInputElement | null>(
    ref,
    () => innerRef.current,
  );
  // Tab (or Shift+Tab) brought focus to the field: show the ring. Focus moved there by the
  // search itself (on open, after choosing an area) keeps the admin's plain caret.
  const [keyed, setKeyed] = React.useState(false);
  const tabbing = React.useRef(false);
  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "Tab") tabbing.current = true;
    };
    const up = () => {
      tabbing.current = false;
    };
    document.addEventListener("keydown", down, true);
    document.addEventListener("keyup", up, true);
    return () => {
      document.removeEventListener("keydown", down, true);
      document.removeEventListener("keyup", up, true);
    };
  }, []);
  const label = areas.find((a) => a.value === area)?.label ?? area;

  return (
    <div className="flex flex-col border-b">
      <div className="px-4 pt-4">
        <RadixDropdownMenu.Root>
          <RadixDropdownMenu.Trigger {...AS_CHILD}>
            <button
              type="button"
              aria-label={`Search in: ${label}`}
              className={clx(
                badgeVariants({ size: "2xsmall" }),
                "cursor-pointer outline-hidden transition-fg hover:bg-ui-bg-base-pressed focus-visible:shadow-borders-interactive-with-active",
              )}
            >
              {label}
              <TriangleDownMini className="text-ui-fg-muted" />
            </button>
          </RadixDropdownMenu.Trigger>
          <RadixDropdownMenu.Portal>
            <RadixDropdownMenu.Content
              align="start"
              sideOffset={8}
              collisionPadding={8}
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                innerRef.current?.focus();
              }}
              className="medusa-ui z-50 h-full max-h-[360px] min-w-[220px] overflow-auto rounded-lg bg-ui-bg-component p-1 text-ui-fg-base shadow-elevation-flyout"
            >
              <RadixDropdownMenu.RadioGroup value={area} onValueChange={setArea}>
                {areas.map((a, i) => (
                  <React.Fragment key={a.value}>
                    {a.separatorBefore && <MenuSeparator />}
                    <RadixDropdownMenu.RadioItem value={a.value} className={MENU_ITEM}>
                      <span className="absolute left-2 flex size-[15px] items-center justify-center">
                        <RadixDropdownMenu.ItemIndicator>
                          <EllipseMiniSolid className="text-ui-fg-base" />
                        </RadixDropdownMenu.ItemIndicator>
                      </span>
                      {a.label}
                    </RadixDropdownMenu.RadioItem>
                    {i === 0 && <MenuSeparator />}
                  </React.Fragment>
                ))}
              </RadixDropdownMenu.RadioGroup>
            </RadixDropdownMenu.Content>
          </RadixDropdownMenu.Portal>
        </RadixDropdownMenu.Root>
      </div>
      <div className="relative flex items-center gap-x-2 px-4 py-3">
        {onBack && (
          <IconButton
            type="button"
            size="small"
            variant="transparent"
            aria-label="Back to all areas"
            onClick={onBack}
          >
            <ArrowUturnLeft className="text-ui-fg-muted" />
          </IconButton>
        )}
        <div
          className={clx(
            "-mx-2 flex flex-1 rounded-md px-2",
            keyed && "shadow-borders-interactive-with-active",
          )}
        >
          <Command.Input
            ref={innerRef}
            value={value}
            onValueChange={onValueChange}
            placeholder={placeholder}
            data-kesai-input
            onFocus={() => setKeyed(tabbing.current)}
            onBlur={() => setKeyed(false)}
            className="flex h-6! w-full rounded-md bg-transparent text-sm outline-hidden placeholder:text-ui-fg-muted disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
        <div className="absolute inset-e-4 top-1/2 flex -translate-y-1/2 items-center justify-end gap-x-2">
          {loading && <Spinner className="animate-spin text-ui-fg-muted" />}
          {value && (
            <Button
              variant="transparent"
              size="small"
              className="text-ui-fg-muted hover:text-ui-fg-subtle"
              type="button"
              onClick={() => {
                onValueChange("");
                innerRef.current?.focus();
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>
    </div>
  );
});
SearchInput.displayName = "SearchInput";

const MenuSeparator = () => (
  <RadixDropdownMenu.Separator className="-mx-1 my-1 h-0.5 border-t border-b border-t-ui-border-menu-top border-b-ui-border-menu-bot bg-ui-border-component" />
);

const SearchLoading = () => (
  <Command.Loading className="flex flex-col bg-ui-bg-base">
    <div className="w-full px-2 pt-3 pb-1">
      <div className="h-5 w-10 animate-pulse rounded-[4px] bg-ui-bg-component" aria-hidden />
    </div>
    {Array.from({ length: 7 }).map((_, index) => (
      <div key={index} className="w-full p-2">
        <div className="h-5 w-full animate-pulse rounded-[4px] bg-ui-bg-component" aria-hidden />
      </div>
    ))}
  </Command.Loading>
);

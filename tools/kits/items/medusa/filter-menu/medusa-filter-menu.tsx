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
// Source: the admin's data table "Add filter" menu (packages/admin/dashboard/src/components/table/
// data-table/data-table-filter/data-table-filter.tsx): a secondary Add filter button opening a
// 300px list of the fields that can be filtered on. Medusa UI's Button for the trigger.
// Fixed, otherwise Medusa's own code: Medusa builds it from a Radix Popover holding
// `div role="menuitem"` rows with only a click handler, so the rows take no focus, the arrow keys
// and Enter do nothing, and axe flags menuitems outside a menu (aria-required-parent) and an
// unnamed dialog. Here it is a Radix DropdownMenu with the same look:
// - open-focuses-first: opening puts focus on the first field.
// - arrow-down-moves / arrow-up-moves: the arrow keys move between fields (and wrap).
// - enter-runs: Enter (or Space) adds the focused field, through `onSelect` and a `kesai:run`
//   event (detail.value = its label).
// The highlighted field takes the hover colour, as Medusa UI's own DropdownMenu items do on focus
// (Medusa's rows declared focus-visible:bg-ui-bg-base-pressed, which never showed: they took no
// focus).
// The menu carries `medusa-ui` (Medusa's hairline colour) and the kit's hooks:
// data-kesai-part="filter-menu", data-kesai-item on every field, data-kesai-trigger on the button.
//
// Usage:
//
//   <FilterMenu filters={[{ key: "status", label: "Status" }, …]}
//     onSelect={(filter) => addFilter(filter)} />
import { DropdownMenu as RadixDropdownMenu } from "radix-ui";
import { Button, clx } from "@/components/medusa-ui";

export interface FilterOption {
  key: string;
  label: string;
  disabled?: boolean;
}

export interface FilterMenuProps {
  /** The fields that can still be filtered on. */
  filters: FilterOption[];
  onSelect: (filter: FilterOption) => void;
  /** The button's text. */
  label?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

// Radix's asChild, passed by spread: in an app whose shadcn style is Base UI, `shadcn add`
// rewrites every JSX `asChild` attribute into Base UI's `render` prop, which Radix doesn't take.
const AS_CHILD = { asChild: true } as const;

export function FilterMenu({
  filters,
  onSelect,
  label = "Add filter",
  open,
  onOpenChange,
  className,
}: FilterMenuProps) {
  if (filters.length === 0) return null;
  return (
    <RadixDropdownMenu.Root open={open} onOpenChange={onOpenChange}>
      <RadixDropdownMenu.Trigger {...AS_CHILD}>
        <Button size="small" variant="secondary" data-kesai-trigger className={className}>
          {label}
        </Button>
      </RadixDropdownMenu.Trigger>
      <RadixDropdownMenu.Portal>
        <RadixDropdownMenu.Content
          data-kesai-part="filter-menu"
          align="start"
          sideOffset={8}
          collisionPadding={8}
          className="medusa-ui z-1 h-full max-h-[200px] w-[300px] overflow-auto rounded-lg bg-ui-bg-base p-1 text-ui-fg-base shadow-elevation-flyout outline-hidden"
        >
          {filters.map((filter) => (
            <RadixDropdownMenu.Item
              key={filter.key}
              data-kesai-item
              disabled={filter.disabled}
              onSelect={() => {
                document.dispatchEvent(
                  new CustomEvent("kesai:run", { detail: { value: filter.label } }),
                );
                onSelect(filter);
              }}
              className={clx(
                "txt-compact-small relative flex cursor-pointer select-none items-center rounded-md bg-ui-bg-base px-2 py-1.5 text-ui-fg-base outline-hidden transition-colors hover:bg-ui-bg-base-hover data-highlighted:bg-ui-bg-base-hover data-disabled:pointer-events-none data-disabled:text-ui-fg-disabled",
              )}
            >
              {filter.label}
            </RadixDropdownMenu.Item>
          ))}
        </RadixDropdownMenu.Content>
      </RadixDropdownMenu.Portal>
    </RadixDropdownMenu.Root>
  );
}

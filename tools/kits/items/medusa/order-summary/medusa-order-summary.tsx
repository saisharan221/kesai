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
// Source: the Medusa admin's order Summary card (packages/admin/dashboard/src/routes/orders/
// order-detail/components/order-summary-section/order-summary-section.tsx): the header with its
// action menu, each line (thumbnail, title, SKU, options; unit price × quantity; total), the cost
// breakdown with shipping folded under its subtotal, the discount totals, and what was paid;
// the admin's Thumbnail (components/common/thumbnail) and Medusa UI's Container, Heading, Text,
// IconButton and DropdownMenu for its pieces.
// Made standalone: amounts arrive formatted (format them with your locale and currency); the
// order-edit, return, claim and exchange flows, reservations, inventory kits and payment buttons
// are left out, and the header's menu entries are props. Any cost row can carry a breakdown.
// Fixes (each check fails on the admin and passes here):
//   toggle-focusable, toggle-with-keyboard: a folded breakdown opens from a <button>, not a
//     clickable <div>, so Tab reaches it and Enter or Space opens it.
//   toggle-state-exposed: the button carries aria-expanded and aria-controls.
//   lines-structured: the lines are a list (<ul>), each line one <li>.
// One colour change: in dark, a breakdown's amounts use Medusa's subtle grey, not its muted grey,
// which falls short of 4.5:1 on the dark card (axe color-contrast).
// The card carries `medusa-ui` (Medusa's hairline colour) and the kit's hooks:
// data-kesai-part="order-summary" and data-kesai-expand on each breakdown toggle.
//
// Usage:
//
//   <OrderSummary
//     lines={[{ id: "1", title: "Basalt Dinner Plate", sku: "HM-BASDINPLA-2", options: "28 cm",
//       unitPrice: "€31.00", quantity: 1, total: "€31.00" }]}
//     sections={[[{ label: "Item Subtotal", value: "€31.00" },
//       { label: "Shipping Subtotal", value: "€6.00",
//         breakdown: [{ label: "Standard delivery", value: "€6.00" }] }]]} />
import { EllipsisHorizontal, Photo, TriangleDownMini } from "@medusajs/icons";
import { DropdownMenu as RadixDropdownMenu } from "radix-ui";
import * as React from "react";
import { clx, Heading, IconButton, Text } from "@/components/medusa-ui";

export interface OrderLine {
  id: string;
  title: string;
  sku?: string;
  /** The variant's option values, joined: "28 cm", "Large · Oak". */
  options?: string;
  thumbnail?: string;
  /** Formatted amounts. */
  unitPrice: string;
  quantity: number;
  total: string;
}

export interface OrderCost {
  label: string;
  value: string;
  /** Rows folded under this one (shipping methods, tax codes, discounts): a toggle opens them. */
  breakdown?: { label: string; value: string }[];
}

export type OrderMenuEntry =
  | { label: string; icon?: React.ReactNode; onSelect?: () => void; disabled?: boolean }
  | "separator";

export interface OrderSummaryProps extends React.ComponentPropsWithoutRef<"section"> {
  /** The card's heading. */
  heading?: string;
  lines: OrderLine[];
  /** Cost rows, one group per dashed-divided block (subtotals; discounts; paid). */
  sections: OrderCost[][];
  /** The header's menu (Edit order, Request return, …); no entries, no menu. */
  actions?: OrderMenuEntry[];
}

const AS_CHILD = { asChild: true } as const;

const MENU_ITEM =
  "bg-ui-bg-component text-ui-fg-base txt-compact-small relative flex cursor-pointer select-none items-center rounded-md px-2 py-1.5 outline-hidden transition-colors focus-visible:bg-ui-bg-component-hover focus:bg-ui-bg-component-hover active:bg-ui-bg-component-hover data-[disabled]:text-ui-fg-disabled data-[disabled]:pointer-events-none gap-x-2 [&>svg]:text-ui-fg-subtle";

export const OrderSummary = React.forwardRef<HTMLElement, OrderSummaryProps>(
  ({ heading = "Summary", lines, sections, actions = [], className, ...props }, ref) => {
    const headingId = React.useId();
    return (
      <section
        ref={ref}
        aria-labelledby={headingId}
        data-kesai-part="order-summary"
        {...props}
        className={clx(
          "medusa-ui w-full divide-y divide-dashed divide-ui-border-base rounded-lg bg-ui-bg-base p-0 text-ui-fg-base shadow-elevation-card-rest",
          className,
        )}
      >
        <div className="flex items-center justify-between px-6 py-4">
          <Heading level="h2" id={headingId}>
            {heading}
          </Heading>
          {actions.length > 0 && <ActionMenu entries={actions} />}
        </div>
        <ul aria-label="Items">
          {lines.map((line) => (
            <Line key={line.id} line={line} />
          ))}
        </ul>
        {sections.map((rows, i) => (
          <div key={i} className="flex flex-col gap-y-2 px-6 py-4 text-ui-fg-subtle">
            {rows.map((row) => (
              <CostRow key={row.label} cost={row} />
            ))}
          </div>
        ))}
      </section>
    );
  },
);
OrderSummary.displayName = "OrderSummary";

/** One line: thumbnail and names on the left; unit price, quantity and total on the right. */
function Line({ line }: { line: OrderLine }) {
  return (
    <li className="grid grid-cols-2 items-center gap-x-4 px-6 py-4 text-ui-fg-subtle">
      <div className="flex justify-between gap-x-2">
        <div className="flex items-start gap-x-4">
          <Thumbnail src={line.thumbnail} />
          <div>
            <Text size="small" leading="compact" className="text-ui-fg-base">
              {line.title}
            </Text>
            {line.sku && <Text size="small">{line.sku}</Text>}
            {line.options && <Text size="small">{line.options}</Text>}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 items-center gap-x-4">
        <div className="flex items-center justify-end gap-x-4">
          <Text size="small">
            <span className="sr-only">Unit price </span>
            {line.unitPrice}
          </Text>
        </div>
        <div className="flex items-center gap-x-2">
          <div className="w-fit min-w-[27px]">
            <Text size="small">
              <span className="sr-only">Quantity </span>
              <span className="tabular-nums">{line.quantity}</span>x
            </Text>
          </div>
        </div>
        <div className="flex items-center justify-end">
          <Text size="small" className="pt-px">
            <span className="sr-only">Total </span>
            {line.total}
          </Text>
        </div>
      </div>
    </li>
  );
}

/** The admin's Thumbnail: the product image, or a photo glyph on a bordered tile. */
function Thumbnail({ src }: { src?: string }) {
  return (
    <div className="flex h-8 w-6 items-center justify-center overflow-hidden rounded-sm border border-ui-border-base bg-ui-bg-component">
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover object-center" />
      ) : (
        <Photo className="text-ui-fg-subtle" />
      )}
    </div>
  );
}

/** A cost row; with a breakdown, its label is a toggle that folds the rows open beneath it. */
function CostRow({ cost }: { cost: OrderCost }) {
  const [open, setOpen] = React.useState(false);
  const panelId = React.useId();
  const folds = !!cost.breakdown?.length;
  return (
    <>
      <div className="grid grid-cols-3 items-center">
        <Text size="small" leading="compact" as="div">
          {folds ? (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              data-kesai-expand=""
              onClick={() => setOpen((o) => !o)}
              className="-mx-1 flex cursor-pointer items-center gap-1 rounded-sm px-1 text-left outline-hidden focus-visible:shadow-borders-focus"
            >
              <span>{cost.label}</span>
              <TriangleDownMini aria-hidden style={{ transform: `rotate(${open ? 0 : -90}deg)` }} />
            </button>
          ) : (
            cost.label
          )}
        </Text>
        <div />
        <div className="text-right">
          <Text size="small" leading="compact">
            {cost.value}
          </Text>
        </div>
      </div>
      {folds && open && (
        <ul id={panelId} aria-label={cost.label} className="flex flex-col gap-1 pl-5">
          {cost.breakdown?.map((b) => (
            <li key={b.label} className="flex items-center justify-between gap-x-2">
              <span className="txt-small">{b.label}</span>
              <div aria-hidden className="relative flex-1">
                <div className="absolute h-px w-full border-ui-border-base border-b border-dashed" />
              </div>
              <span className="txt-small text-ui-fg-muted dark:text-ui-fg-subtle">{b.value}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** The header's ⋯ menu: Medusa UI's DropdownMenu behind a transparent IconButton. */
function ActionMenu({ entries }: { entries: OrderMenuEntry[] }) {
  return (
    <RadixDropdownMenu.Root>
      <RadixDropdownMenu.Trigger {...AS_CHILD}>
        <IconButton size="small" variant="transparent" aria-label="Order actions">
          <EllipsisHorizontal />
        </IconButton>
      </RadixDropdownMenu.Trigger>
      <RadixDropdownMenu.Portal>
        <RadixDropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="medusa-ui z-50 min-w-[220px] overflow-hidden rounded-lg bg-ui-bg-component p-1 text-ui-fg-base shadow-elevation-flyout"
        >
          {entries.map((e, i) =>
            e === "separator" ? (
              <RadixDropdownMenu.Separator
                key={i}
                className="-mx-1 my-1 h-0.5 border-t border-b border-t-ui-border-menu-top border-b-ui-border-menu-bot bg-ui-border-component"
              />
            ) : (
              <RadixDropdownMenu.Item
                key={e.label}
                disabled={e.disabled}
                onSelect={() => {
                  e.onSelect?.();
                  document.dispatchEvent(
                    new CustomEvent("kesai:run", { detail: { value: e.label } }),
                  );
                }}
                className={MENU_ITEM}
              >
                {e.icon}
                {e.label}
              </RadixDropdownMenu.Item>
            ),
          )}
        </RadixDropdownMenu.Content>
      </RadixDropdownMenu.Portal>
    </RadixDropdownMenu.Root>
  );
}

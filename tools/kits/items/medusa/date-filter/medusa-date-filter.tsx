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
// Source: the Medusa admin's date filter (packages/admin/dashboard/src/components/table/
// data-table/data-table-filter/date-filter.tsx and filter-chip.tsx): a chip naming the filter
// and its value, and a popover of presets (Today … Last 12 months) and Custom, which shows From
// and To dates beneath; the chosen one is marked with a dot. Medusa UI's DatePicker field
// (components/date-picker) for the look of the dates.
// Made standalone: the URL search-param state and the table it filters are yours (`value` and
// `onChange`); the date fields are typed (MM/DD/YYYY), without Medusa's calendar popover; the
// presets are props, with the admin's five as the default.
// Fixes (each check fails on the admin and passes here):
//   selected-exposed: each preset carries aria-pressed (Custom, aria-expanded), so the chosen one
//     is announced, not only dotted.
//   custom-dates-labelled: From and To label their date fields (role="group" with
//     aria-labelledby), not plain text above them.
//   focus-visible: a focused preset shows Medusa's focus ring as well as the darker background.
// The popover carries `medusa-ui` (Medusa's hairline colour) and the kit's hooks:
// data-kesai-part="date-filter", data-kesai-trigger on the chip's button, data-kesai-item on
// every preset and on Custom, data-kesai-expand on Custom.
//
// Usage:
//
//   const [value, setValue] = useState<DateFilterValue | null>(null);
//   <DateFilter label="Created" value={value} onChange={setValue} onRemove={() => setValue(null)} />
import { CalendarMini, EllipseMiniSolid, XMarkMini } from "@medusajs/icons";
import { Popover as RadixPopover } from "radix-ui";
import * as React from "react";
import { clx, Text } from "@/components/medusa-ui";

export interface DatePreset {
  label: string;
  /** Days back from the start of today (0: today). */
  days: number;
}

/** A preset's label, or a custom range; dates are YYYY-MM-DD. */
export type DateFilterValue = { preset: string } | { from?: string; to?: string };

export interface DateFilterProps {
  /** The filter's name on its chip: "Created". */
  label: string;
  value: DateFilterValue | null;
  onChange: (value: DateFilterValue | null) => void;
  /** The chip's ✕. */
  onRemove?: () => void;
  presets?: DatePreset[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const DEFAULT_PRESETS: DatePreset[] = [
  { label: "Today", days: 0 },
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
  { label: "Last 12 months", days: 365 },
];

const AS_CHILD = { asChild: true } as const;

const PRESET =
  "txt-compact-small relative flex w-full cursor-pointer select-none items-center rounded-md bg-ui-bg-base px-2 py-1.5 text-ui-fg-base outline-hidden transition-colors hover:bg-ui-bg-base-hover focus-visible:bg-ui-bg-base-pressed focus-visible:shadow-borders-focus";

/** "MM/DD/YYYY" ⇄ "YYYY-MM-DD". */
const toIso = (s: string) => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s.trim());
  return m ? `${m[3]}-${m[1]?.padStart(2, "0")}-${m[2]?.padStart(2, "0")}` : undefined;
};
const fromIso = (s?: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? "");
  return m ? `${m[2]}/${m[3]}/${m[1]}` : "";
};

export function DateFilter({
  label,
  value,
  onChange,
  onRemove,
  presets = DEFAULT_PRESETS,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
}: DateFilterProps) {
  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const setOpen = (o: boolean) => {
    setOpenState(o);
    onOpenChange?.(o);
  };
  const [custom, setCustom] = React.useState(!!value && !("preset" in value));
  const customId = React.useId();
  const chosen = value && "preset" in value ? value.preset : null;
  const display = chosen
    ? chosen
    : value && !("preset" in value)
      ? [fromIso(value.from), fromIso(value.to)].filter(Boolean).join(" - ")
      : "";

  return (
    <RadixPopover.Root modal open={open} onOpenChange={setOpen}>
      <div className="medusa-ui flex cursor-default select-none items-stretch overflow-hidden rounded-md bg-ui-bg-field text-ui-fg-subtle shadow-borders-base transition-fg">
        <RadixPopover.Trigger {...AS_CHILD}>
          <button
            type="button"
            data-kesai-trigger=""
            aria-label={display ? `${label}: ${display}` : label}
            className={clx(
              "flex items-center whitespace-nowrap outline-hidden hover:bg-ui-bg-field-hover focus-visible:shadow-borders-focus data-[state=open]:bg-ui-bg-field-hover",
            )}
          >
            <span className={clx("px-2 py-1", { "border-r": !!display })}>
              <Text as="span" size="small" weight="plus" leading="compact">
                {label}
              </Text>
            </span>
            {display && (
              <span className="truncate px-2 py-1">
                <Text as="span" size="small" weight="plus" leading="compact">
                  {display}
                </Text>
              </span>
            )}
          </button>
        </RadixPopover.Trigger>
        {display && onRemove && (
          <button
            type="button"
            aria-label={`Remove ${label} filter`}
            onClick={onRemove}
            className="flex items-center justify-center border-l p-1 text-ui-fg-muted outline-hidden transition-fg hover:bg-ui-bg-subtle-hover focus-visible:shadow-borders-focus active:bg-ui-bg-subtle-pressed active:text-ui-fg-base"
          >
            <XMarkMini />
          </button>
        )}
      </div>
      <RadixPopover.Portal>
        <RadixPopover.Content
          data-kesai-part="date-filter"
          aria-label={`${label} filter`}
          align="start"
          sideOffset={8}
          collisionPadding={24}
          onOpenAutoFocus={(e) => {
            // Focus the popover itself, so Tab starts at Today without a ring already on it.
            e.preventDefault();
            (e.currentTarget as HTMLElement | null)?.focus();
          }}
          className="medusa-ui z-50 h-full outline-hidden max-h-(--radix-popper-available-height) w-[300px] overflow-auto rounded-lg bg-ui-bg-base text-ui-fg-base shadow-elevation-flyout"
        >
          <ul className="w-full p-1">
            {presets.map((p) => (
              <li key={p.label}>
                <PresetButton
                  label={p.label}
                  pressed={!custom && chosen === p.label}
                  onClick={() => {
                    setCustom(false);
                    onChange({ preset: p.label });
                    document.dispatchEvent(
                      new CustomEvent("kesai:run", { detail: { value: p.label } }),
                    );
                  }}
                />
              </li>
            ))}
            <li>
              <PresetButton
                label="Custom"
                pressed={custom}
                expands={customId}
                onClick={() => {
                  setCustom(true);
                  onChange(value && !("preset" in value) ? value : {});
                }}
              />
            </li>
          </ul>
          {custom && (
            <div id={customId} className="border-t px-1 pt-1 pb-3">
              <DateField
                label="From"
                value={value && !("preset" in value) ? value.from : undefined}
                onChange={(from) =>
                  onChange({ ...(value && !("preset" in value) ? value : {}), from })
                }
              />
              <DateField
                label="To"
                value={value && !("preset" in value) ? value.to : undefined}
                onChange={(to) => onChange({ ...(value && !("preset" in value) ? value : {}), to })}
              />
            </div>
          )}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}

/** A preset (aria-pressed), or Custom, which shows the dates (aria-expanded). */
function PresetButton({
  label,
  pressed,
  expands,
  onClick,
}: {
  label: string;
  pressed: boolean;
  /** The id of what this button shows: Custom's date fields. */
  expands?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      {...(expands
        ? { "aria-expanded": pressed, "aria-controls": expands, "data-kesai-expand": "" }
        : { "aria-pressed": pressed })}
      data-kesai-item=""
      className={PRESET}
      onClick={onClick}
    >
      <span
        aria-hidden
        className={clx("flex h-5 w-5 items-center justify-center transition-fg", {
          "[&_svg]:invisible": !pressed,
        })}
      >
        <EllipseMiniSolid />
      </span>
      {label}
    </button>
  );
}

/** From or To: Medusa's date-picker field, typed as MM/DD/YYYY. */
function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string;
  onChange: (iso: string | undefined) => void;
}) {
  const id = React.useId();
  const [text, setText] = React.useState(fromIso(value));
  const invalid = text !== "" && !toIso(text);
  return (
    <div>
      <div className="px-2 py-1">
        <Text as="div" id={`${id}-label`} size="xsmall" leading="compact" weight="plus">
          {label}
        </Text>
      </div>
      <div className="px-2 py-1">
        <fieldset
          aria-labelledby={`${id}-label`}
          className={clx(
            "txt-compact-small grid h-fit grid-cols-[32px_1fr] items-center gap-2 overflow-hidden rounded-md bg-ui-bg-field pr-2 text-ui-fg-base shadow-borders-base transition-fg focus-within:shadow-borders-interactive-with-active",
            { "shadow-borders-error": invalid },
          )}
        >
          <span
            aria-hidden
            className="flex size-8 items-center justify-center border-r text-ui-fg-muted"
          >
            <CalendarMini />
          </span>
          <input
            aria-labelledby={`${id}-label`}
            aria-invalid={invalid || undefined}
            inputMode="numeric"
            placeholder="MM/DD/YYYY"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              const iso = toIso(e.target.value);
              if (iso || e.target.value === "") onChange(iso);
            }}
            className="w-full bg-transparent py-1.5 text-ui-fg-base tabular-nums outline-hidden placeholder:text-ui-fg-muted placeholder:uppercase"
          />
        </fieldset>
      </div>
    </div>
  );
}

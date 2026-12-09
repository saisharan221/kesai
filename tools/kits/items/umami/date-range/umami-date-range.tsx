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
// Source: src/components/metrics/DatePickerForm.tsx (the form, nearly as is), the custom range
// modal of src/components/input/DateFilter.tsx, getMaxSelectableDate from src/lib/date.ts, and
// the English labels (src/components/messages.ts, public/intl/messages/en-US.json). zen's Modal,
// Dialog, ToggleGroup and Button are Base UI used directly, with zen's classes (see
// umami-calendar.tsx). Made standalone: no i18n, no react-zen.
// Fixed, otherwise Umami's own code:
// - dialog-named / aria-dialog-name: the dialog is named by a visually hidden title, "Custom
//   range" (zen's Dialog does this when given a title or aria-label; Umami passes neither).
// - escape-closes: the open state is wired both ways (onOpenChange), so Escape and a click on the
//   backdrop close it. Umami renders <Modal isOpen={true}> with no onOpenChange.
// - cancel-restores-focus: closing returns focus to the element that had it before opening (the
//   date filter), or to `returnFocus`. Umami's dialog trigger is a hidden button, so focus fell
//   to the page body.
// - color-contrast: Apply and the picked days use #155dfc (5.0:1 with their white text) in place
//   of #2b7fff (3.6:1).
//
// Usage:
//
//   import { DateRangePicker } from "@/components/umami-date-range";
//   <DateRangePicker startDate={from} endDate={to} onChange={({ startDate, endDate }) => …} />
//
// or open the dialog from your own control (a "Custom range" option, say):
//
//   <DateRangeDialog open={open} onOpenChange={setOpen} startDate={from} endDate={to}
//     onChange={({ startDate, endDate }) => …} />
import { Dialog } from "@base-ui/react/dialog";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import {
  addMonths,
  endOfDay,
  endOfYear,
  format,
  isAfter,
  isBefore,
  isSameDay,
  isValid,
  max,
  min,
  startOfDay,
  subMonths,
} from "date-fns";
import { type RefObject, useEffect, useRef, useState } from "react";
import { Calendar, type UmamiTheme, umamiButton, umamiTheme } from "./umami-calendar";

const FILTER_DAY = "filter-day";
const FILTER_RANGE = "filter-range";

const LABELS = {
  customRange: "Custom range",
  singleDay: "Single day",
  dateRange: "Date range",
  cancel: "Cancel",
  apply: "Apply",
};

export interface DateRange {
  startDate: Date;
  endDate: Date;
}

/** Umami's upper bound: the end of this year, or six months ahead if that is later. */
export function getMaxSelectableDate(now = new Date()) {
  return max([endOfYear(now), addMonths(now, 6)]);
}

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function DatePickerForm({
  startDate: defaultStartDate,
  endDate: defaultEndDate,
  minDate,
  maxDate,
  onChange,
  onClose,
  theme = "umami",
}: {
  startDate: Date;
  endDate: Date;
  minDate?: Date;
  maxDate?: Date;
  /** The picked range, from the start of its first day to the end of its last. */
  onChange: (range: DateRange, value: string) => void;
  onClose: () => void;
  theme?: UmamiTheme;
}) {
  const [selected, setSelected] = useState<string[]>([
    isValid(defaultStartDate) &&
    isValid(defaultEndDate) &&
    isSameDay(defaultStartDate, defaultEndDate)
      ? FILTER_DAY
      : FILTER_RANGE,
  ]);
  const [date, setDate] = useState<Date | undefined>(
    isValid(defaultStartDate) ? defaultStartDate : new Date(),
  );
  const [startDate, setStartDate] = useState<Date | undefined>(
    isValid(defaultStartDate) ? defaultStartDate : new Date(),
  );
  const [endDate, setEndDate] = useState<Date | undefined>(
    isValid(defaultEndDate) ? defaultEndDate : new Date(),
  );
  const rangeEndDate = endDate ?? startDate;

  const isInvalidDate = !date || !isValid(date);
  const isInvalidRange =
    !startDate ||
    !rangeEndDate ||
    !isValid(startDate) ||
    !isValid(rangeEndDate) ||
    isAfter(startDate, rangeEndDate);

  const disabled = selected.includes(FILTER_DAY)
    ? isInvalidDate ||
      Boolean(minDate && date && isBefore(startOfDay(date), startOfDay(minDate))) ||
      Boolean(maxDate && date && isAfter(startOfDay(date), startOfDay(maxDate)))
    : isInvalidRange ||
      Boolean(minDate && startDate && isBefore(startOfDay(startDate), startOfDay(minDate))) ||
      Boolean(maxDate && rangeEndDate && isAfter(startOfDay(rangeEndDate), startOfDay(maxDate)));

  const commit = (from: Date, to: Date) => {
    const range = { startDate: startOfDay(from), endDate: endOfDay(to) };
    onChange(range, `range:${range.startDate.getTime()}:${range.endDate.getTime()}`);
  };

  const handleSave = () => {
    if (disabled) return;
    if (selected.includes(FILTER_DAY)) {
      if (date && isValid(date)) commit(date, date);
    } else if (startDate && rangeEndDate && isValid(startDate) && isValid(rangeEndDate)) {
      commit(startDate, rangeEndDate);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-row justify-center">
        <ToggleGroup
          value={selected}
          onValueChange={(value) => {
            if (value.length) setSelected(value as string[]);
          }}
          className="group/toggle-group inline-flex w-fit flex-row items-center gap-0 overflow-hidden rounded border border-(--umami-edge) bg-(--umami-surface) shadow-sm"
        >
          {[
            [FILTER_DAY, LABELS.singleDay],
            [FILTER_RANGE, LABELS.dateRange],
          ].map(([value, label]) => (
            <Toggle
              key={value}
              value={value}
              className={cx(
                "inline-flex h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap px-2",
                "rounded-none border border-transparent bg-transparent text-sm font-medium outline-none",
                "transition-[color,background-color,box-shadow,border-color] hover:bg-(--umami-interactive-hover)",
                "data-pressed:bg-(--umami-interactive) data-pressed:text-(--umami-fg)",
                "focus:z-10 focus-visible:z-10 focus-visible:border-(--umami-focus-ring) focus-visible:ring-[3px] focus-visible:ring-(--umami-focus-ring)/50",
                "[&:not(:first-child)]:border-l [&:not(:first-child)]:border-l-(--umami-edge)",
              )}
            >
              {label}
            </Toggle>
          ))}
        </ToggleGroup>
      </div>
      <div className="flex flex-col">
        {selected.includes(FILTER_DAY) && (
          <Calendar
            theme={theme}
            mode="single"
            selected={date}
            defaultMonth={date}
            minValue={minDate}
            maxValue={maxDate}
            onSelect={setDate}
            required
            className="mx-auto"
          />
        )}
        {selected.includes(FILTER_RANGE) && (
          <Calendar
            theme={theme}
            mode="range"
            numberOfMonths={2}
            resetOnSelect
            selected={{ from: startDate, to: endDate }}
            defaultMonth={subMonths(min([rangeEndDate ?? new Date(), new Date()]), 1)}
            showOutsideDays={false}
            minValue={minDate}
            maxValue={maxDate}
            onSelect={(range) => {
              setStartDate(range?.from);
              setEndDate(range?.to);
            }}
            required
            className="mx-auto"
          />
        )}
      </div>
      <div className="flex flex-row justify-end gap-3">
        <button
          type="button"
          className={cx(umamiButton(), "h-9 px-4 py-2 text-sm")}
          onClick={onClose}
        >
          {LABELS.cancel}
        </button>
        <button
          type="button"
          className={cx(umamiButton("primary"), "h-9 px-4 py-2 text-sm")}
          onClick={handleSave}
          disabled={disabled}
        >
          {LABELS.apply}
        </button>
      </div>
    </div>
  );
}

export interface DateRangeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  startDate: Date;
  endDate: Date;
  /** Defaults to 1 January 2000, as in Umami. */
  minDate?: Date;
  /** Defaults to Umami's getMaxSelectableDate(). */
  maxDate?: Date;
  onChange: (range: DateRange, value: string) => void;
  /** Where focus goes on close; defaults to the element focused before it opened. */
  returnFocus?: RefObject<HTMLElement | null>;
  /** "umami": Umami's own colours; "host": your shadcn tokens. */
  theme?: UmamiTheme;
}

/** The custom range modal: Umami's DatePickerForm in a named, closable dialog. */
export function DateRangeDialog({
  open,
  onOpenChange,
  startDate,
  endDate,
  minDate = new Date(2000, 0, 1),
  maxDate,
  onChange,
  returnFocus,
  theme = "umami",
}: DateRangeDialogProps) {
  // The element focused before opening (Umami's own trigger is hidden, so focus had nowhere
  // to go). Tracked while closed; the dialog returns focus there.
  const lastFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (open) return;
    const track = (e: FocusEvent) => {
      if (e.target instanceof HTMLElement) lastFocus.current = e.target;
    };
    if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      lastFocus.current = document.activeElement;
    }
    document.addEventListener("focusin", track);
    return () => document.removeEventListener("focusin", track);
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/80 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <Dialog.Popup
            data-kesai-part="date-range"
            data-kesai-theme={theme}
            finalFocus={() => returnFocus?.current ?? lastFocus.current ?? true}
            className={cx(
              umamiTheme(theme),
              "relative isolate max-h-[calc(100dvh-2rem)] overflow-auto rounded border border-(--umami-edge)",
              "bg-(--umami-surface) p-6 font-(family-name:--umami-font) text-sm/[21px] text-(--umami-fg) shadow-xl outline-none",
            )}
          >
            <Dialog.Title className="sr-only">{LABELS.customRange}</Dialog.Title>
            {open && (
              <DatePickerForm
                startDate={startDate}
                endDate={endDate}
                minDate={minDate}
                maxDate={maxDate ?? getMaxSelectableDate()}
                theme={theme}
                onChange={(range, value) => {
                  onChange(range, value);
                  onOpenChange(false);
                }}
                onClose={() => onOpenChange(false)}
              />
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const rangeLabel = ({ startDate, endDate }: DateRange) =>
  isSameDay(startDate, endDate)
    ? format(startDate, "MMM d, yyyy")
    : `${format(startDate, "MMM d, yyyy")} – ${format(endDate, "MMM d, yyyy")}`;

/**
 * A button showing the range that opens the dialog: the simplest way in. Umami opens the same
 * dialog from the "Custom range" option of its date filter.
 */
export function DateRangePicker({
  startDate,
  endDate,
  onChange,
  className,
  ...props
}: Omit<DateRangeDialogProps, "open" | "onOpenChange" | "returnFocus"> & { className?: string }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={trigger}
        type="button"
        data-kesai-trigger=""
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={cx(
          umamiTheme(props.theme),
          umamiButton("default"),
          "h-9 px-4 py-2 font-(family-name:--umami-font) text-sm",
          className,
        )}
      >
        {rangeLabel({ startDate, endDate })}
      </button>
      <DateRangeDialog
        {...props}
        open={open}
        onOpenChange={setOpen}
        startDate={startDate}
        endDate={endDate}
        returnFocus={trigger}
        onChange={onChange}
      />
    </>
  );
}

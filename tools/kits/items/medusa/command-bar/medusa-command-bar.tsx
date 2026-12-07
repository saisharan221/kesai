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
// Source: Medusa UI's CommandBar (packages/design-system/ui/src/components/command-bar/
// command-bar.tsx), the admin's bulk actions on a table: select rows and a dark pill rises from
// the bottom edge with the count and the commands, each with its key. A non-modal Radix Popover
// anchored to the bottom centre of the window; each command's key works from anywhere on the
// page except a text field.
// Fixed, otherwise Medusa's own code:
// - count-announced: CommandBar.Value is a role="status" live region, so "2 selected" is spoken
//   as the selection changes.
// - shortcut-exposed: each Command carries aria-keyshortcuts with its key; Medusa shows the key
//   in a <kbd> only.
// - command-focus-visible: a focused Command shows an inset ring in Medusa's interactive blue as
//   well as its lighter background (the background alone is a small step on the dark pill).
// - A command's key no longer fires with ⌘, Ctrl or Alt held (Medusa's R also ran on ⌘R, the
//   browser's reload), and `disabled` reaches the button (Medusa read it but never passed it on).
// - Each command's action also fires a `kesai:run` event (detail.value = its label).
// The bar carries the kit's hooks: data-kesai-part="command-bar" and data-kesai-item on every
// command. Give the row checkbox that starts a selection data-kesai-trigger and
// data-kesai-open-key="Space".
//
// Usage:
//
//   <CommandBar open={selected.length > 0}>
//     <CommandBar.Bar>
//       <CommandBar.Value>{selected.length} selected</CommandBar.Value>
//       <CommandBar.Seperator />
//       <CommandBar.Command label="Remove" shortcut="r" action={remove} />
//     </CommandBar.Bar>
//   </CommandBar>
import { Popover, Portal } from "radix-ui";
import * as React from "react";
import { clx, Kbd } from "@/components/medusa-ui";

export interface CommandBarProps extends React.PropsWithChildren {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
  /** Keep focus where it is when the bar appears (default), as Medusa does. */
  disableAutoFocus?: boolean;
}

const Root = ({
  open = false,
  onOpenChange,
  defaultOpen = false,
  disableAutoFocus = true,
  children,
}: CommandBarProps) => (
  <Popover.Root open={open} onOpenChange={onOpenChange} defaultOpen={defaultOpen}>
    <Portal.Root>
      <Popover.Anchor className="fixed bottom-8 left-1/2 h-px w-px -translate-x-1/2" />
    </Portal.Root>
    <Popover.Portal>
      <Popover.Content
        side="top"
        sideOffset={0}
        onOpenAutoFocus={(e) => {
          if (disableAutoFocus) e.preventDefault();
        }}
        className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2"
      >
        {children}
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>
);
Root.displayName = "CommandBar";

/** The selection count, a polite live region. */
const Value = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      role="status"
      aria-live="polite"
      className={clx("txt-compact-small-plus px-3 py-2.5 text-ui-contrast-fg-secondary", className)}
      {...props}
    />
  ),
);
Value.displayName = "CommandBar.Value";

const Bar = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      data-kesai-part="command-bar"
      className={clx(
        "relative flex items-center overflow-hidden rounded-full bg-ui-contrast-bg-base px-1",
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-full after:shadow-elevation-flyout after:content-['']",
        className,
      )}
      {...props}
    />
  ),
);
Bar.displayName = "CommandBar.Bar";

const Seperator = React.forwardRef<
  HTMLDivElement,
  Omit<React.ComponentPropsWithoutRef<"div">, "children">
>(({ className, ...props }, ref) => (
  <div ref={ref} className={clx("h-10 w-px bg-ui-contrast-border-base", className)} {...props} />
));
Seperator.displayName = "CommandBar.Seperator";

// Text entry only: a key typed into a field is text, not a command. Medusa also skipped every
// <input>, so R did nothing while focus sat on a native row checkbox.
const TEXT_INPUTS =
  /^(text|search|email|url|tel|password|number|date|datetime-local|month|time|week)$/;
const isInputElement = (element: Element | null): boolean =>
  element instanceof HTMLElement &&
  (element.isContentEditable ||
    (element instanceof HTMLInputElement && TEXT_INPUTS.test(element.type)) ||
    element.tagName === "TEXTAREA" ||
    element.tagName === "SELECT");

export interface CommandProps
  extends Omit<React.ComponentPropsWithoutRef<"button">, "children" | "onClick"> {
  action: () => void | Promise<void>;
  label: string;
  /** One key, pressed on its own anywhere outside a text field. */
  shortcut: string;
}

const Command = React.forwardRef<HTMLButtonElement, CommandProps>(
  ({ className, type = "button", label, action, shortcut, disabled, ...props }, ref) => {
    const run = React.useCallback(() => {
      document.dispatchEvent(new CustomEvent("kesai:run", { detail: { value: label } }));
      return action();
    }, [action, label]);

    React.useEffect(() => {
      const handleKeyDown = (event: KeyboardEvent) => {
        if (isInputElement(document.activeElement)) return;
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.key.toLowerCase() === shortcut.toLowerCase()) {
          event.preventDefault();
          event.stopPropagation();
          void run();
        }
      };
      if (!disabled) document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }, [run, shortcut, disabled]);

    return (
      <button
        ref={ref}
        data-kesai-item
        aria-keyshortcuts={shortcut.toUpperCase()}
        className={clx(
          "txt-compact-small-plus flex items-center gap-x-2 bg-ui-contrast-bg-base px-3 py-2.5 text-ui-contrast-fg-primary outline-hidden transition-fg",
          "focus-visible:bg-ui-contrast-bg-highlight hover:bg-ui-contrast-bg-base-hover focus-visible:hover:bg-ui-contrast-bg-base-hover active:bg-ui-contrast-bg-base-pressed focus-visible:active:bg-ui-contrast-bg-base-pressed disabled:!bg-ui-bg-disabled disabled:!text-ui-fg-disabled",
          "focus-visible:shadow-[inset_0_0_0_1px_var(--color-ui-fg-interactive)]",
          "last-of-type:-mr-1 last-of-type:pr-4",
          className,
        )}
        type={type}
        disabled={disabled}
        onClick={() => void run()}
        {...props}
      >
        <span>{label}</span>
        <Kbd className="border-ui-contrast-border-base bg-ui-contrast-bg-subtle text-ui-contrast-fg-secondary">
          {shortcut.toUpperCase()}
        </Kbd>
      </button>
    );
  },
);
Command.displayName = "CommandBar.Command";

export const CommandBar = Object.assign(Root, { Command, Value, Bar, Seperator });

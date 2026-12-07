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
// Source: Medusa UI's Button (packages/design-system/ui/src/components/button/button.tsx), its
// Heading (components/heading/heading.tsx) and clx (utils/clx.ts), shared by the Medusa kits.
// Made standalone: class-variance-authority in place of the `cva` beta, and the `*-gradient`
// after-element utilities dropped (Medusa UI's Tailwind 4 preset no longer defines them, so they
// render nothing in the admin either). The classes are Medusa UI's own; the kit's registry entry
// adds the tokens they use (`--color-ui-*`, `--shadow-*`, the `txt-*` utilities). Inter 400 and
// 500 come from @fontsource/inter, as the admin bundles those two weights itself.
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import { Spinner } from "@medusajs/icons";
import { cva, type VariantProps } from "class-variance-authority";
import { type ClassValue, clsx } from "clsx";
import { Slot } from "radix-ui";
import * as React from "react";
import { twMerge } from "tailwind-merge";

export function clx(...args: ClassValue[]) {
  return twMerge(clsx(...args));
}

export const buttonVariants = cva(
  clx(
    "transition-fg relative inline-flex w-fit items-center justify-center overflow-hidden rounded-md outline-hidden",
    "disabled:bg-ui-bg-disabled disabled:border-ui-border-base disabled:text-ui-fg-disabled disabled:shadow-buttons-neutral disabled:after:hidden",
    "after:transition-fg after:absolute after:inset-0 after:content-['']",
  ),
  {
    variants: {
      variant: {
        primary: clx(
          "shadow-buttons-inverted text-ui-contrast-fg-primary bg-ui-button-inverted",
          "hover:bg-ui-button-inverted-hover",
          "active:bg-ui-button-inverted-pressed",
          "focus-visible:!shadow-buttons-inverted-focus",
        ),
        secondary: clx(
          "shadow-buttons-neutral text-ui-fg-base bg-ui-button-neutral",
          "hover:bg-ui-button-neutral-hover",
          "active:bg-ui-button-neutral-pressed",
          "focus-visible:shadow-buttons-neutral-focus",
        ),
        transparent: clx(
          "after:hidden",
          "text-ui-fg-base bg-ui-button-transparent",
          "hover:bg-ui-button-transparent-hover",
          "active:bg-ui-button-transparent-pressed",
          "focus-visible:shadow-buttons-neutral-focus focus-visible:bg-ui-bg-base",
          "disabled:!bg-transparent disabled:!shadow-none",
        ),
        danger: clx(
          "shadow-buttons-colored shadow-buttons-danger text-ui-fg-on-color bg-ui-button-danger",
          "hover:bg-ui-button-danger-hover",
          "active:bg-ui-button-danger-pressed",
          "focus-visible:shadow-buttons-danger-focus",
        ),
      },
      size: {
        small: "txt-compact-small-plus gap-x-1.5 px-2 py-1",
        base: "txt-compact-small-plus gap-x-1.5 px-3 py-1.5",
        large: "txt-compact-medium-plus gap-x-1.5 px-4 py-2.5",
        xlarge: "txt-compact-large-plus gap-x-1.5 px-5 py-3.5",
      },
    },
    defaultVariants: { size: "base", variant: "primary" },
  },
);

export interface ButtonProps
  extends React.ComponentPropsWithoutRef<"button">,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "base",
      className,
      asChild = false,
      children,
      isLoading = false,
      disabled,
      ...props
    },
    ref,
  ) => {
    const Component = asChild ? Slot.Root : "button";
    return (
      <Component
        ref={ref}
        {...props}
        className={clx(buttonVariants({ variant, size }), className)}
        disabled={disabled || isLoading}
      >
        {isLoading ? (
          <span className="pointer-events-none">
            <div className="absolute inset-0 flex items-center justify-center rounded-md bg-ui-bg-disabled">
              <Spinner className="animate-spin" />
            </div>
            {children}
          </span>
        ) : (
          children
        )}
      </Component>
    );
  },
);
Button.displayName = "Button";

const headingVariants = cva("font-sans font-medium", {
  variants: { level: { h1: "h1-core", h2: "h2-core", h3: "h3-core" } },
  defaultVariants: { level: "h1" },
});

export interface HeadingProps
  extends VariantProps<typeof headingVariants>,
    React.HTMLAttributes<HTMLHeadingElement> {}

export const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(
  ({ level = "h1", className, ...props }, ref) => {
    const Component = level || "h1";
    return (
      <Component ref={ref} className={clx(headingVariants({ level }), className)} {...props} />
    );
  },
);
Heading.displayName = "Heading";

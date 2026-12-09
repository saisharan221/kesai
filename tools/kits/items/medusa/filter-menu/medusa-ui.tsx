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
// Source: Medusa UI's shared building blocks, used by every Medusa kit: Button
// (packages/design-system/ui/src/components/button/button.tsx), IconButton (icon-button), Heading
// (heading), Text (text), Kbd (kbd), Badge (badge) and clx (utils/clx.ts). Each Medusa kit ships
// this same file. Made standalone: class-variance-authority in place of the `cva` beta, and the
// `*-gradient` after-element utilities dropped (Medusa UI's Tailwind 4 preset no longer defines
// them, so they render nothing in the admin either). The classes are Medusa UI's own; each kit's
// registry entry adds the tokens they use (`--color-ui-*`, `--shadow-*`, the `txt-*`
// utilities). Inter 400 and 500 come from @fontsource/inter 4.5 (Inter 3.19), the version and the two
// weights the admin bundles; Inter 4 sets about 3% narrower and wraps lines differently.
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

export const iconButtonVariants = cva(
  clx(
    "transition-fg inline-flex w-fit items-center justify-center overflow-hidden rounded-md outline-hidden",
    "disabled:bg-ui-bg-disabled disabled:shadow-buttons-neutral disabled:text-ui-fg-disabled",
  ),
  {
    variants: {
      variant: {
        primary: clx(
          "shadow-buttons-neutral text-ui-fg-subtle bg-ui-button-neutral",
          "hover:bg-ui-button-neutral-hover",
          "active:bg-ui-button-neutral-pressed",
          "focus-visible:shadow-buttons-neutral-focus",
        ),
        transparent: clx(
          "text-ui-fg-subtle bg-ui-button-transparent",
          "hover:bg-ui-button-transparent-hover",
          "active:bg-ui-button-transparent-pressed",
          "focus-visible:shadow-buttons-neutral-focus focus-visible:bg-ui-bg-base",
          "disabled:!bg-transparent disabled:!shadow-none",
        ),
      },
      size: {
        "2xsmall": "h-5 w-5",
        xsmall: "h-6 w-6 p-1",
        small: "h-7 w-7 p-1",
        base: "h-8 w-8 p-1.5",
        large: "h-10 w-10 p-2.5",
        xlarge: "h-12 w-12 p-3.5",
      },
    },
    defaultVariants: { variant: "primary", size: "base" },
  },
);

export interface IconButtonProps
  extends React.ComponentPropsWithoutRef<"button">,
    VariantProps<typeof iconButtonVariants> {}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ variant = "primary", size = "base", className, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      {...props}
      className={clx(iconButtonVariants({ variant, size }), className)}
    />
  ),
);
IconButton.displayName = "IconButton";

const TEXT_STYLES = {
  xsmall: { normal: "txt-xsmall", compact: "txt-compact-xsmall" },
  small: { normal: "txt-small", compact: "txt-compact-small" },
  base: { normal: "txt-medium", compact: "txt-compact-medium" },
  large: { normal: "txt-large", compact: "txt-compact-large" },
  xlarge: { normal: "txt-xlarge", compact: "txt-compact-xlarge" },
} as const;

export interface TextProps extends React.ComponentPropsWithoutRef<"p"> {
  as?: "p" | "span" | "div";
  size?: keyof typeof TEXT_STYLES;
  leading?: "normal" | "compact";
  weight?: "regular" | "plus";
}

/** Medusa UI's Text: its size × leading pairs map to the preset's `txt-*` styles. */
export const Text = React.forwardRef<HTMLParagraphElement, TextProps>(
  (
    {
      as: Component = "p",
      size = "base",
      leading = "normal",
      weight = "regular",
      className,
      ...props
    },
    ref,
  ) => (
    <Component
      ref={ref}
      className={clx(
        "font-sans",
        TEXT_STYLES[size][leading],
        weight === "plus" ? "font-medium" : "font-normal",
        className,
      )}
      {...props}
    />
  ),
);
Text.displayName = "Text";

export const Kbd = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<"kbd">>(
  ({ className, ...props }, ref) => (
    <kbd
      ref={ref}
      {...props}
      className={clx(
        "inline-flex h-5 w-fit min-w-[20px] items-center justify-center rounded-md border border-ui-tag-neutral-border bg-ui-tag-neutral-bg px-1 text-ui-tag-neutral-text",
        "txt-compact-xsmall-plus",
        className,
      )}
    />
  ),
);
Kbd.displayName = "Kbd";

export const badgeVariants = cva("box-border inline-flex items-center gap-x-0.5 border", {
  variants: {
    color: {
      green:
        "bg-ui-tag-green-bg text-ui-tag-green-text [&_svg]:text-ui-tag-green-icon border-ui-tag-green-border",
      red: "bg-ui-tag-red-bg text-ui-tag-red-text [&_svg]:text-ui-tag-red-icon border-ui-tag-red-border",
      blue: "bg-ui-tag-blue-bg text-ui-tag-blue-text [&_svg]:text-ui-tag-blue-icon border-ui-tag-blue-border",
      orange:
        "bg-ui-tag-orange-bg text-ui-tag-orange-text [&_svg]:text-ui-tag-orange-icon border-ui-tag-orange-border",
      grey: "bg-ui-tag-neutral-bg text-ui-tag-neutral-text [&_svg]:text-ui-tag-neutral-icon border-ui-tag-neutral-border",
      purple:
        "bg-ui-tag-purple-bg text-ui-tag-purple-text [&_svg]:text-ui-tag-purple-icon border-ui-tag-purple-border",
    },
    size: {
      "2xsmall": "txt-compact-xsmall-plus h-5",
      xsmall: "txt-compact-xsmall-plus h-6 py-px",
      small: "txt-compact-xsmall-plus h-7 py-[3px]",
      base: "txt-compact-small-plus h-8 py-[5px]",
      large: "txt-compact-medium-plus h-10 py-[7px]",
    },
    rounded: { base: "rounded-md", full: "rounded-full" },
  },
  compoundVariants: [
    { size: "2xsmall", rounded: "full", className: "px-1.5" },
    { size: "2xsmall", rounded: "base", className: "px-1" },
    { size: "xsmall", rounded: "full", className: "px-2" },
    { size: "xsmall", rounded: "base", className: "px-1.5" },
    { size: "small", rounded: "full", className: "px-2.5" },
    { size: "small", rounded: "base", className: "px-2" },
    { size: "base", rounded: "full", className: "px-3" },
    { size: "base", rounded: "base", className: "px-2.5" },
    { size: "large", rounded: "full", className: "px-3.5" },
    { size: "large", rounded: "base", className: "px-3" },
  ],
  defaultVariants: { color: "grey", size: "base", rounded: "base" },
});

export interface BadgeProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, "color">,
    VariantProps<typeof badgeVariants> {}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, size, rounded, color, ...props }, ref) => (
    <span
      ref={ref}
      className={clx(badgeVariants({ color, size, rounded }), className)}
      {...props}
    />
  ),
);
Badge.displayName = "Badge";

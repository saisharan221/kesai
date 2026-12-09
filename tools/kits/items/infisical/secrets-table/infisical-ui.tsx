"use client";

// SPDX-License-Identifier: MIT
// From Infisical v0.167.23 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2022 Infisical Inc.
// shadcn/ui, which Infisical's v3 components started from: Copyright (c) 2023 shadcn (MIT, the
// terms below).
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
// Source: the pieces of Infisical's v3 components the kits share (frontend/src/components/v3/
// generic: Button, IconButton, Checkbox, and utils cn). Every Infisical kit ships this same
// file. The classes are Infisical's own with its colour tokens renamed to --color-inf-*, so
// they don't collide with your theme. IBM Plex Sans comes from @fontsource, as the dashboard
// bundles it; its headings use a licensed font that isn't shipped, so they take the fallback.
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import { type ClassValue, clsx } from "clsx";
import { Check } from "lucide-react";
import { Checkbox as RadixCheckbox } from "radix-ui";
import type { ComponentProps } from "react";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const HEADING =
  "font-[-apple-system,BlinkMacSystemFont,'Segoe_UI',Roboto,Helvetica,Arial,sans-serif]";

const BUTTON =
  "inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap border outline-0 focus-visible:ring-2 focus-visible:ring-inf-ring disabled:pointer-events-none disabled:opacity-50";

const VARIANTS = {
  ghost: "border-transparent text-inf-foreground hover:bg-inf-foreground/10",
  muted: "border-transparent text-inf-muted hover:bg-inf-foreground/10 hover:text-inf-foreground",
  outline:
    "border-inf-border text-inf-foreground hover:border-inf-foreground/20 hover:bg-inf-foreground/10",
  project:
    "border-inf-project/25 bg-inf-project/10 text-inf-foreground hover:border-inf-project/30 hover:bg-inf-project/15",
};

export type ButtonProps = ComponentProps<"button"> & { variant?: keyof typeof VARIANTS };

export function Button({ variant = "outline", className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(BUTTON, "h-9 gap-2 rounded-[6px] px-3 text-sm", VARIANTS[variant], className)}
      {...props}
    />
  );
}

export function IconButton({ variant = "ghost", className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        BUTTON,
        "size-7 rounded-[4px] [&>svg]:size-4 [&>svg]:stroke-[1.75]",
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}

export function Checkbox({ className, ...props }: ComponentProps<typeof RadixCheckbox.Root>) {
  return (
    <RadixCheckbox.Root
      className={cn(
        "relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border border-inf-foreground/15 text-inf-foreground outline-none hover:border-inf-foreground/20 hover:bg-inf-foreground/10 focus-visible:ring-[3px] focus-visible:ring-inf-ring/50 data-[state=checked]:border-inf-project/25 data-[state=checked]:bg-inf-project/10",
        className,
      )}
      {...props}
    >
      <RadixCheckbox.Indicator className="grid place-content-center">
        <Check className="size-3.5" />
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  );
}

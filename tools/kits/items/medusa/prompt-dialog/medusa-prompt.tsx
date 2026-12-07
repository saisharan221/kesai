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
// Source: Medusa UI's Prompt (packages/design-system/ui/src/components/prompt/prompt.tsx) and
// its imperative usePrompt (hooks/use-prompt/use-prompt.tsx, render-prompt.tsx), as the admin's
// product page asks "Are you sure?" before a delete. Medusa UI's Input and Label are inlined for
// the optional "type the name to confirm" field.
// Fixed, otherwise Medusa's own code:
// - escape-restores-focus: usePrompt renders the prompt into a detached React root and unmounts it
//   on close, so nothing handed focus back and it fell to the page body. The kit remembers what
//   had focus when prompt() was called (or `returnFocus`) and focuses it again after closing.
// - Escape is handled once, by Radix (onOpenChange), not also by a document keydown listener.
// - Title, Action and Cancel take plain heading and button attributes (they always render
//   asChild), which type-checks against radix-ui 1.8 and React 19's types.
// The prompt's content carries `medusa-ui` (Medusa's hairline colour) and the kit's hooks:
// data-kesai-part="prompt-dialog".
//
// Usage:
//
//   const prompt = usePrompt();
//   const ok = await prompt({ title: "Are you sure?", description: "…", confirmText: "Delete" });
//
// or compose <Prompt open onOpenChange>…</Prompt> yourself from the parts below.
import { AlertDialog as RadixAlertDialog, Label as RadixLabel } from "radix-ui";
import * as React from "react";
import { createRoot } from "react-dom/client";
import { Button, clx, Heading } from "@/components/medusa-button";

type PromptVariant = "danger" | "confirmation";

// Radix's asChild, passed by spread: in an app whose shadcn style is Base UI, `shadcn add`
// rewrites every JSX `asChild` attribute into Base UI's `render` prop, which Radix doesn't take.
const AS_CHILD = { asChild: true } as const;

const PromptContext = React.createContext<{ variant: PromptVariant }>({ variant: "danger" });

const Root = ({
  variant = "danger",
  ...props
}: React.ComponentPropsWithoutRef<typeof RadixAlertDialog.Root> & { variant?: PromptVariant }) => (
  <PromptContext.Provider value={{ variant }}>
    <RadixAlertDialog.Root {...props} />
  </PromptContext.Provider>
);
Root.displayName = "Prompt";

const Overlay = React.forwardRef<
  React.ElementRef<typeof RadixAlertDialog.Overlay>,
  React.ComponentPropsWithoutRef<typeof RadixAlertDialog.Overlay>
>(({ className, ...props }, ref) => (
  <RadixAlertDialog.Overlay
    ref={ref}
    className={clx(
      "bg-ui-bg-overlay fixed inset-0",
      "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className,
    )}
    {...props}
  />
));
Overlay.displayName = "Prompt.Overlay";

const Title = React.forwardRef<
  React.ElementRef<typeof RadixAlertDialog.Title>,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, children, ...props }, ref) => (
  <RadixAlertDialog.Title ref={ref} className={clx(className)} {...props} {...AS_CHILD}>
    <Heading level="h2" className="text-ui-fg-base">
      {children}
    </Heading>
  </RadixAlertDialog.Title>
));
Title.displayName = "Prompt.Title";

const Content = React.forwardRef<
  React.ElementRef<typeof RadixAlertDialog.Content>,
  React.ComponentPropsWithoutRef<typeof RadixAlertDialog.Content>
>(({ className, ...props }, ref) => (
  <RadixAlertDialog.Portal>
    <Overlay />
    <RadixAlertDialog.Content
      ref={ref}
      data-kesai-part="prompt-dialog"
      className={clx(
        "medusa-ui bg-ui-bg-base shadow-elevation-flyout fixed inset-0 m-auto flex h-fit w-full max-w-[400px] flex-col rounded-lg border focus-visible:outline-hidden",
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 duration-200",
        className,
      )}
      {...props}
    />
  </RadixAlertDialog.Portal>
));
Content.displayName = "Prompt.Content";

const Description = React.forwardRef<
  React.ElementRef<typeof RadixAlertDialog.Description>,
  React.ComponentPropsWithoutRef<typeof RadixAlertDialog.Description>
>(({ className, ...props }, ref) => (
  <RadixAlertDialog.Description
    ref={ref}
    className={clx("text-ui-fg-subtle txt-compact-medium", className)}
    {...props}
  />
));
Description.displayName = "Prompt.Description";

const Action = React.forwardRef<
  React.ElementRef<typeof RadixAlertDialog.Action>,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, children, type, ...props }, ref) => {
  const { variant } = React.useContext(PromptContext);
  return (
    <RadixAlertDialog.Action ref={ref} className={className} {...props} {...AS_CHILD}>
      <Button size="small" type={type} variant={variant === "danger" ? "danger" : "primary"}>
        {children}
      </Button>
    </RadixAlertDialog.Action>
  );
});
Action.displayName = "Prompt.Action";

const Cancel = React.forwardRef<
  React.ElementRef<typeof RadixAlertDialog.Cancel>,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, children, ...props }, ref) => (
  <RadixAlertDialog.Cancel ref={ref} className={clx(className)} {...props} {...AS_CHILD}>
    <Button size="small" variant="secondary">
      {children}
    </Button>
  </RadixAlertDialog.Cancel>
));
Cancel.displayName = "Prompt.Cancel";

const Header = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={clx("flex flex-col gap-y-1 px-6 pt-6", className)} {...props} />
);
Header.displayName = "Prompt.Header";

const Footer = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={clx("flex items-center justify-end gap-x-2 p-6", className)} {...props} />
);
Footer.displayName = "Prompt.Footer";

export const Prompt = Object.assign(Root, {
  Trigger: RadixAlertDialog.Trigger,
  Content,
  Title,
  Description,
  Action,
  Cancel,
  Header,
  Footer,
});

export interface RenderPromptProps {
  open: boolean;
  title: string;
  description: string;
  variant?: PromptVariant;
  /** Ask the user to type this before Confirm is enabled. */
  verificationText?: string;
  verificationInstruction?: string;
  cancelText?: string;
  confirmText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const RenderPrompt = ({
  open,
  variant = "danger",
  title,
  description,
  verificationText,
  verificationInstruction = "Please type {val} to confirm:",
  cancelText = "Cancel",
  confirmText = "Confirm",
  onConfirm,
  onCancel,
}: RenderPromptProps) => {
  const [userInput, setUserInput] = React.useState("");
  const validInput = !verificationText || userInput === verificationText;

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (verificationText && validInput) onConfirm();
  };

  let instructionParts = verificationInstruction.includes("{val}")
    ? verificationInstruction.split("{val}")
    : ["Please type", "to confirm:"];
  if (instructionParts.length !== 2) instructionParts = ["Please type", "to confirm:"];

  return (
    <Prompt
      open={open}
      variant={variant}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <Prompt.Content>
        <form onSubmit={handleFormSubmit}>
          <Prompt.Header>
            <Prompt.Title>{title}</Prompt.Title>
            <Prompt.Description>{description}</Prompt.Description>
          </Prompt.Header>
          {verificationText && (
            <div className="mt-6 flex flex-col gap-y-4 border-y border-ui-border-base p-6">
              <RadixLabel.Root
                htmlFor="verificationText"
                className="font-sans txt-compact-medium font-normal text-ui-fg-subtle"
              >
                {instructionParts[0]}{" "}
                <span className="txt-compact-medium-plus text-ui-fg-base">{verificationText}</span>{" "}
                {instructionParts[1]}
              </RadixLabel.Root>
              <input
                // biome-ignore lint/a11y/noAutofocus: Medusa focuses the verification field on open
                autoFocus
                autoComplete="off"
                id="verificationText"
                placeholder={verificationText}
                onChange={(e) => setUserInput(e.target.value)}
                className={clx(
                  "caret-ui-fg-base bg-ui-bg-field hover:bg-ui-bg-field-hover shadow-borders-base placeholder-ui-fg-muted text-ui-fg-base transition-fg relative w-full appearance-none rounded-md outline-hidden",
                  "focus-visible:shadow-borders-interactive-with-active",
                  "txt-compact-small h-8 px-2 py-1.5",
                )}
              />
            </div>
          )}
          <Prompt.Footer>
            <Prompt.Cancel onClick={onCancel}>{cancelText}</Prompt.Cancel>
            <Prompt.Action
              disabled={!validInput}
              type={verificationText ? "submit" : "button"}
              onClick={verificationText ? undefined : onConfirm}
            >
              {confirmText}
            </Prompt.Action>
          </Prompt.Footer>
        </form>
      </Prompt.Content>
    </Prompt>
  );
};
RenderPrompt.displayName = "RenderPrompt";

export type UsePromptProps = Omit<RenderPromptProps, "onConfirm" | "onCancel" | "open"> & {
  /** Where focus goes after the prompt closes; defaults to whatever had focus when it opened. */
  returnFocus?: HTMLElement | null;
};

/** Ask for confirmation: resolves true on Confirm, false on Cancel, Escape or a click outside. */
export function usePrompt() {
  const current = React.useRef<Promise<boolean> | null>(null);

  return async ({ returnFocus, ...props }: UsePromptProps): Promise<boolean> => {
    if (current.current) return current.current;
    const opener = returnFocus ?? (document.activeElement as HTMLElement | null);

    const promise = new Promise<boolean>((resolve) => {
      const mountRoot = createRoot(document.createElement("div"));
      const close = (result: boolean) => {
        mountRoot.unmount();
        resolve(result);
        current.current = null;
        // Medusa's fix for Radix menus leaving pointer-events: none on the body.
        document.body.style.pointerEvents = "auto";
        // The fix: hand focus back to where it was (Medusa leaves it on the body).
        if (opener?.isConnected) requestAnimationFrame(() => opener.focus());
      };
      mountRoot.render(
        <RenderPrompt
          open
          onConfirm={() => close(true)}
          onCancel={() => close(false)}
          {...props}
        />,
      );
    });

    current.current = promise;
    return promise;
  };
}

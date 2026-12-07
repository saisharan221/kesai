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
// Source: the admin's Create product modal (packages/admin/dashboard/src/routes/products/
// product-create/): Medusa UI's FocusModal (packages/design-system/ui/src/components/focus-modal/
// focus-modal.tsx) with ProgressTabs (progress-tabs/progress-tabs.tsx) as its header, and the
// Details step (product-create-details-form/ and its general, media and variant sections) built
// from Input, Textarea, Label, Hint, Switch, Tooltip and Divider, the admin's Form label (with
// "(Optional)" and an info tooltip), HandleInput, SwitchBox and FileUpload drop zone.
// Made standalone: react-hook-form, react-router and the admin's data hooks are left to you. The
// form is uncontrolled (name every field, read it on submit); Organize and Variants are slots.
// Fixed, otherwise Medusa's own code:
// - escape-restores-focus: the admin opens this modal as a route and navigates away on close, so
//   focus falls to the page body. Here it is a dialog you open from your button, and Radix hands
//   focus back to that button on Escape, Cancel or Close.
// The modal carries `medusa-ui` (Medusa's hairline colour) and the kit's hook
// data-kesai-part="create-product"; give the button that opens it data-kesai-trigger.
//
// Usage:
//
//   <CreateProductModal open={open} onOpenChange={setOpen}
//     onSubmit={(data, intent) => save(data, intent)} />
import {
  ArrowDownTray,
  CheckCircleSolid,
  CircleDottedLine,
  CircleHalfSolid,
  InformationCircleSolid,
  XMark,
} from "@medusajs/icons";
import {
  Dialog as RadixDialog,
  Label as RadixLabel,
  Switch as RadixSwitch,
  Tabs as RadixTabs,
  Tooltip as RadixTooltip,
} from "radix-ui";
import * as React from "react";
import { Button, clx, Heading, IconButton, Kbd, Text } from "@/components/medusa-ui";

// Radix's asChild, passed by spread: in an app whose shadcn style is Base UI, `shadcn add`
// rewrites every JSX `asChild` attribute into Base UI's `render` prop, which Radix doesn't take.
const AS_CHILD = { asChild: true } as const;

/* ---------------------------------------------------------------- FocusModal */

const FocusModalContent = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Content>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Content>
>(({ className, ...props }, ref) => (
  <RadixDialog.Portal>
    <RadixDialog.Overlay className="fixed inset-0 bg-ui-bg-overlay data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
    <RadixDialog.Content
      ref={ref}
      className={clx(
        "medusa-ui fixed inset-2 flex flex-col overflow-hidden rounded-lg border bg-ui-bg-base shadow-elevation-modal outline-hidden",
        "duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-in-from-bottom-2 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-0",
        className,
      )}
      {...props}
    />
  </RadixDialog.Portal>
));
FocusModalContent.displayName = "FocusModal.Content";

const FocusModalHeader = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ children, className, ...props }, ref) => (
    <div
      ref={ref}
      className={clx(
        "flex items-center justify-between gap-x-4 border-ui-border-base border-b px-4 py-2",
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-x-2">
        <RadixDialog.Close {...AS_CHILD}>
          <IconButton size="small" type="button" variant="transparent" aria-label="Close">
            <XMark />
          </IconButton>
        </RadixDialog.Close>
        <Kbd>esc</Kbd>
      </div>
      {children}
    </div>
  ),
);
FocusModalHeader.displayName = "FocusModal.Header";

const FocusModalFooter = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={clx(
        "flex items-center justify-end gap-x-2 border-ui-border-base border-t p-4",
        className,
      )}
      {...props}
    />
  ),
);
FocusModalFooter.displayName = "FocusModal.Footer";

export const FocusModal = Object.assign(
  (props: RadixDialog.DialogProps) => <RadixDialog.Root {...props} />,
  {
    Trigger: RadixDialog.Trigger,
    Close: RadixDialog.Close,
    Title: RadixDialog.Title,
    Description: RadixDialog.Description,
    Content: FocusModalContent,
    Header: FocusModalHeader,
    Body: ({ className, ...props }: React.ComponentPropsWithoutRef<"div">) => (
      <div className={clx("flex-1", className)} {...props} />
    ),
    Footer: FocusModalFooter,
  },
);

/* -------------------------------------------------------------- ProgressTabs */

export type ProgressStatus = "not-started" | "in-progress" | "completed";

const ProgressIndicator = ({ status }: { status: ProgressStatus }) => {
  const Icon =
    status === "in-progress"
      ? CircleHalfSolid
      : status === "completed"
        ? CheckCircleSolid
        : CircleDottedLine;
  return (
    <span className="text-ui-fg-muted group-data-[state=active]/trigger:text-ui-fg-interactive">
      <Icon />
    </span>
  );
};

const ProgressTabsTrigger = React.forwardRef<
  React.ElementRef<typeof RadixTabs.Trigger>,
  Omit<React.ComponentPropsWithoutRef<typeof RadixTabs.Trigger>, "asChild"> & {
    status?: ProgressStatus;
  }
>(({ className, children, status = "not-started", ...props }, ref) => (
  <RadixTabs.Trigger
    ref={ref}
    className={clx(
      "txt-compact-small-plus inline-flex h-[52px] w-full max-w-[200px] flex-1 items-center gap-x-2 border-r border-r-ui-border-base bg-ui-bg-subtle px-4 text-left text-ui-fg-muted outline-hidden transition-fg",
      "group/trigger overflow-hidden text-ellipsis whitespace-nowrap",
      "disabled:bg-ui-bg-disabled disabled:text-ui-fg-muted",
      "hover:bg-ui-bg-subtle-hover",
      "focus:z-[1] focus-visible:bg-ui-bg-base",
      "data-[state=active]:bg-ui-bg-base data-[state=active]:text-ui-fg-base",
      className,
    )}
    {...props}
  >
    <ProgressIndicator status={status} />
    {children}
  </RadixTabs.Trigger>
));
ProgressTabsTrigger.displayName = "ProgressTabs.Trigger";

export const ProgressTabs = Object.assign(
  (props: RadixTabs.TabsProps) => <RadixTabs.Root {...props} />,
  {
    List: ({ className, ...props }: React.ComponentPropsWithoutRef<typeof RadixTabs.List>) => (
      <RadixTabs.List className={clx("flex items-center", className)} {...props} />
    ),
    Trigger: ProgressTabsTrigger,
    Content: ({
      className,
      ...props
    }: React.ComponentPropsWithoutRef<typeof RadixTabs.Content>) => (
      <RadixTabs.Content className={clx("outline-hidden", className)} {...props} />
    ),
  },
);

/* -------------------------------------------------------------------- Fields */

const INPUT_BASE = [
  "caret-ui-fg-base bg-ui-bg-field hover:bg-ui-bg-field-hover shadow-borders-base placeholder-ui-fg-muted text-ui-fg-base transition-fg relative w-full appearance-none rounded-md outline-hidden",
  "focus-visible:shadow-borders-interactive-with-active",
  "disabled:text-ui-fg-disabled disabled:!bg-ui-bg-disabled disabled:placeholder-ui-fg-disabled disabled:cursor-not-allowed",
  "aria-[invalid=true]:!shadow-borders-error invalid:!shadow-borders-error",
];

export const Input = React.forwardRef<HTMLInputElement, React.ComponentPropsWithoutRef<"input">>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={clx(INPUT_BASE, "txt-compact-small h-8 px-2 py-1.5", className)}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentPropsWithoutRef<"textarea">
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={clx(INPUT_BASE, "txt-small min-h-[60px] w-full px-2 py-1.5", className)}
    {...props}
  />
));
Textarea.displayName = "Textarea";

/** The admin's form label: Medusa UI's Label, an info tooltip, and "(Optional)". */
export function FieldLabel({
  htmlFor,
  id,
  optional,
  tooltip,
  children,
}: {
  htmlFor?: string;
  id?: string;
  optional?: boolean;
  tooltip?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-x-1">
      <RadixLabel.Root
        id={id}
        htmlFor={htmlFor}
        className="txt-compact-small font-medium font-sans"
      >
        {children}
      </RadixLabel.Root>
      {tooltip && (
        <RadixTooltip.Root delayDuration={100}>
          <RadixTooltip.Trigger {...AS_CHILD}>
            <InformationCircleSolid className="text-ui-fg-muted" />
          </RadixTooltip.Trigger>
          <RadixTooltip.Portal>
            <RadixTooltip.Content
              side="top"
              sideOffset={4}
              className="medusa-ui txt-compact-xsmall z-50 max-w-[220px] rounded-lg bg-ui-bg-base px-2.5 py-1 text-ui-fg-subtle shadow-elevation-tooltip"
            >
              {tooltip}
            </RadixTooltip.Content>
          </RadixTooltip.Portal>
        </RadixTooltip.Root>
      )}
      {optional && (
        <Text size="small" leading="compact" className="text-ui-fg-muted">
          (Optional)
        </Text>
      )}
    </div>
  );
}

/** Medusa UI's Switch, base size. */
export const Switch = React.forwardRef<
  React.ElementRef<typeof RadixSwitch.Root>,
  React.ComponentPropsWithoutRef<typeof RadixSwitch.Root>
>(({ className, ...props }, ref) => (
  <RadixSwitch.Root
    ref={ref}
    className={clx(
      "group relative inline-flex h-[18px] w-[32px] items-center rounded-full bg-ui-bg-switch-off outline-hidden transition-all before:absolute before:inset-0 before:rounded-full before:shadow-details-switch-background before:content-[''] after:absolute after:inset-0 after:rounded-full after:content-[''] hover:bg-ui-bg-switch-off-hover focus-visible:shadow-details-switch-background-focus disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-ui-bg-interactive",
      className,
    )}
    {...props}
  >
    <RadixSwitch.Thumb className="pointer-events-none h-[14px] w-[14px] rounded-full bg-ui-fg-on-color shadow-details-switch-handle transition-transform data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0.5" />
  </RadixSwitch.Root>
));
Switch.displayName = "Switch";

/** The admin's FileUpload drop zone: a dashed button that opens the file chooser. */
export function FileDropZone({
  label,
  hint,
  formats = ["image/*"],
  multiple = true,
  onFiles,
}: {
  label: string;
  hint?: string;
  formats?: string[];
  multiple?: boolean;
  onFiles?: (files: File[]) => void;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [over, setOver] = React.useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDragEnter={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          onFiles?.(Array.from(e.dataTransfer.files));
        }}
        className={clx(
          "group flex w-full flex-col items-center gap-y-2 rounded-lg border border-ui-border-strong border-dashed bg-ui-bg-component p-8 transition-fg",
          "hover:border-ui-border-interactive focus:border-ui-border-interactive",
          "outline-hidden focus:border-solid focus:shadow-borders-focus",
          over && "border-ui-border-interactive!",
        )}
      >
        <div className="flex items-center gap-x-2 text-ui-fg-subtle group-disabled:text-ui-fg-disabled">
          <ArrowDownTray />
          <Text>{label}</Text>
        </div>
        {hint && (
          <Text
            size="small"
            leading="compact"
            className="text-ui-fg-muted group-disabled:text-ui-fg-disabled"
          >
            {hint}
          </Text>
        )}
      </button>
      <input
        hidden
        ref={inputRef}
        type="file"
        accept={formats.join(",")}
        multiple={multiple}
        onChange={(e) => onFiles?.(Array.from(e.target.files ?? []))}
      />
    </div>
  );
}

/* ----------------------------------------------------------- The modal itself */

export type CreateProductStep = "details" | "organize" | "variants";

export interface CreateProductModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The form's values, and whether Save as draft or the last step's Publish sent it. */
  onSubmit?: (data: FormData, intent: "draft" | "publish") => void;
  /** Files dropped or chosen in Media. */
  onFiles?: (files: File[]) => void;
  /** The Organize and Variants steps' content. */
  organize?: React.ReactNode;
  variants?: React.ReactNode;
}

const STEPS: { value: CreateProductStep; label: string }[] = [
  { value: "details", label: "Details" },
  { value: "organize", label: "Organize" },
  { value: "variants", label: "Variants" },
];

export function CreateProductModal({
  open,
  onOpenChange,
  onSubmit,
  onFiles,
  organize,
  variants,
}: CreateProductModalProps) {
  const [step, setStep] = React.useState<CreateProductStep>("details");
  const [done, setDone] = React.useState<CreateProductStep[]>([]);
  const formRef = React.useRef<HTMLFormElement>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const [titleInvalid, setTitleInvalid] = React.useState(false);
  const ids = React.useId();
  const id = (name: string) => `${ids}-${name}`;

  React.useEffect(() => {
    if (!open) {
      setStep("details");
      setDone([]);
      setTitleInvalid(false);
    }
  }, [open]);

  const status = (s: CreateProductStep): ProgressStatus =>
    done.includes(s) ? "completed" : s === step ? "in-progress" : "not-started";

  /** Title is required: mark it and focus it when empty, as the admin's form does. */
  const valid = () => {
    const title = formRef.current?.elements.namedItem("title") as HTMLInputElement | null;
    if (title && !title.value.trim()) {
      setTitleInvalid(true);
      setStep("details");
      title.focus();
      return false;
    }
    return true;
  };

  /** Move on only when the required fields are filled. */
  const go = (next: CreateProductStep) => {
    if (!valid()) return;
    if (STEPS.findIndex((s) => s.value === next) > STEPS.findIndex((s) => s.value === step)) {
      setDone((d) => (d.includes(step) ? d : [...d, step]));
    }
    setStep(next);
  };

  const submit = (intent: "draft" | "publish") => {
    const form = formRef.current;
    if (!form || !valid()) return;
    onSubmit?.(new FormData(form), intent);
  };

  const last = step === "variants";
  const nextStep = STEPS[STEPS.findIndex((s) => s.value === step) + 1]?.value;

  return (
    <FocusModal open={open} onOpenChange={onOpenChange}>
      <FocusModal.Content
        data-kesai-part="create-product"
        onOpenAutoFocus={(e) => {
          // Focus the modal itself, as the admin does, not its first button (Close).
          e.preventDefault();
          opener.current = document.activeElement as HTMLElement | null;
          (e.currentTarget as HTMLElement | null)?.focus();
        }}
        onCloseAutoFocus={(e) => {
          // Radix returns focus only to its own Trigger; hand it back to whatever opened us.
          const to = opener.current;
          opener.current = null;
          if (to?.isConnected && to !== document.body) {
            e.preventDefault();
            to.focus();
          }
        }}
      >
        <FocusModal.Title {...AS_CHILD}>
          <span className="sr-only">Create Product</span>
        </FocusModal.Title>
        <FocusModal.Description {...AS_CHILD}>
          <span className="sr-only">Create a new product.</span>
        </FocusModal.Description>
        <RadixTooltip.Provider>
          <form
            ref={formRef}
            className="flex h-full flex-col"
            onSubmit={(e) => {
              e.preventDefault();
              submit("draft");
            }}
            onKeyDown={(e) => {
              // Enter moves to the next step rather than saving a draft; ⌘/Ctrl+Enter submits.
              if (e.key !== "Enter") return;
              if (e.target instanceof HTMLTextAreaElement && !(e.metaKey || e.ctrlKey)) return;
              if (e.target instanceof HTMLButtonElement) return;
              e.preventDefault();
              if (e.metaKey || e.ctrlKey) {
                if (nextStep) go(nextStep);
                else submit("publish");
              }
            }}
          >
            <ProgressTabs
              value={step}
              onValueChange={(v) => go(v as CreateProductStep)}
              className="flex h-full flex-col overflow-hidden"
            >
              <FocusModal.Header>
                <div className="-my-2 w-full border-l">
                  <ProgressTabs.List className="flex w-full items-center justify-start">
                    {STEPS.map((s) => (
                      <ProgressTabs.Trigger
                        key={s.value}
                        value={s.value}
                        status={status(s.value)}
                        className="max-w-[200px] truncate"
                      >
                        {s.label}
                      </ProgressTabs.Trigger>
                    ))}
                  </ProgressTabs.List>
                </div>
              </FocusModal.Header>
              <FocusModal.Body className="size-full overflow-hidden">
                <ProgressTabs.Content
                  tabIndex={-1}
                  value="details"
                  forceMount
                  className="size-full overflow-y-auto data-[state=inactive]:hidden"
                >
                  <div className="flex flex-col items-center p-16">
                    <div className="flex w-full max-w-[720px] flex-col gap-y-8">
                      <div className="flex flex-col">
                        <Heading>General</Heading>
                      </div>
                      <div className="flex flex-col gap-y-6">
                        <div className="flex flex-col gap-y-6">
                          <div className="flex flex-col gap-y-2">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                              <div className="flex flex-col gap-y-2">
                                <FieldLabel htmlFor={id("title")}>Title</FieldLabel>
                                <Input
                                  id={id("title")}
                                  name="title"
                                  aria-required="true"
                                  aria-invalid={titleInvalid || undefined}
                                  onInput={() => setTitleInvalid(false)}
                                  placeholder="Winter jacket"
                                />
                              </div>
                              <div className="flex flex-col gap-y-2">
                                <FieldLabel htmlFor={id("subtitle")} optional>
                                  Subtitle
                                </FieldLabel>
                                <Input
                                  id={id("subtitle")}
                                  name="subtitle"
                                  placeholder="Warm and cosy"
                                />
                              </div>
                              <div className="flex flex-col gap-y-2">
                                <FieldLabel
                                  htmlFor={id("handle")}
                                  optional
                                  tooltip="The handle is used to reference the product in your storefront. If not specified, the handle will be generated from the product title."
                                >
                                  Handle
                                </FieldLabel>
                                <div className="relative">
                                  <div className="absolute inset-y-0 left-0 z-10 flex w-8 items-center justify-center border-r">
                                    <Text
                                      size="small"
                                      leading="compact"
                                      weight="plus"
                                      className="text-ui-fg-muted"
                                    >
                                      /
                                    </Text>
                                  </div>
                                  <Input
                                    id={id("handle")}
                                    name="handle"
                                    placeholder="winter-jacket"
                                    className="pl-10"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col gap-y-2">
                            <FieldLabel htmlFor={id("description")} optional>
                              Description
                            </FieldLabel>
                            <Textarea
                              id={id("description")}
                              name="description"
                              placeholder="A warm and cozy jacket"
                            />
                          </div>
                        </div>
                        {/* The admin's (empty) form-extension zone sits here and keeps its gap. */}
                        <div className="flex flex-col gap-y-2 pt-6">
                          <FieldLabel optional>Media</FieldLabel>
                          <FileDropZone
                            label="Upload images"
                            hint="Drag and drop images here or click to upload."
                            onFiles={onFiles}
                          />
                        </div>
                      </div>
                      <hr className="m-0 w-full border-0 border-ui-border-base border-t" />
                      <div className="flex flex-col gap-y-6">
                        <Heading level="h2">Variants</Heading>
                        <div className="flex items-start gap-x-3 rounded-lg bg-ui-bg-component p-3 shadow-elevation-card-rest">
                          <Switch
                            id={id("has-variants")}
                            name="has_variants"
                            aria-describedby={id("has-variants-hint")}
                          />
                          <div>
                            <FieldLabel htmlFor={id("has-variants")}>
                              Yes, this is a product with variants
                            </FieldLabel>
                            <p id={id("has-variants-hint")} className="txt-small text-ui-fg-subtle">
                              When unchecked, we will create a default variant for you
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </ProgressTabs.Content>
                <ProgressTabs.Content
                  tabIndex={-1}
                  value="organize"
                  className="size-full overflow-y-auto"
                >
                  <div className="flex flex-col items-center p-16">
                    <div className="flex w-full max-w-[720px] flex-col gap-y-8">
                      <Heading>Organize</Heading>
                      {organize}
                    </div>
                  </div>
                </ProgressTabs.Content>
                <ProgressTabs.Content
                  tabIndex={-1}
                  value="variants"
                  className="size-full overflow-y-auto"
                >
                  <div className="flex flex-col items-center p-16">
                    <div className="flex w-full max-w-[720px] flex-col gap-y-8">
                      <Heading>Variants</Heading>
                      {variants}
                    </div>
                  </div>
                </ProgressTabs.Content>
              </FocusModal.Body>
            </ProgressTabs>
            <FocusModal.Footer>
              <div className="flex items-center justify-end gap-x-2">
                <FocusModal.Close {...AS_CHILD}>
                  <Button variant="secondary" size="small" type="button">
                    Cancel
                  </Button>
                </FocusModal.Close>
                <Button size="small" type="submit" className="whitespace-nowrap">
                  Save as draft
                </Button>
                <Button
                  size="small"
                  type="button"
                  onClick={() => (nextStep ? go(nextStep) : submit("publish"))}
                >
                  {last ? "Publish" : "Continue"}
                </Button>
              </div>
            </FocusModal.Footer>
          </form>
        </RadixTooltip.Provider>
      </FocusModal.Content>
    </FocusModal>
  );
}

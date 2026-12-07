import * as Dialog from "@radix-ui/react-dialog";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Cal.com (AGPL-3.0); no Cal.com code
//
// "How do you want to add it to your site?": a wide dialog with one card per way to embed a
// booking page (inline, a floating button, a pop-up on click, an email). Each card is a button
// with a small line drawing of the embed. Built from a written spec.
//
// Usage — works with no props at all (an "Embed" button that opens the dialog):
//
//   import { EmbedDialog } from "@/components/calcom-embed-dialog";
//
//   <EmbedDialog onSelect={(value) => showEmbedCode(value)} />
//
// Controlled: pass `open` and `onOpenChange`, and `trigger={null}` to open it from your own UI
// (focus then returns to whatever had it when the dialog opened). Choosing a card (click, Enter or
// Space) dispatches a bubbling `kesai:run` CustomEvent ({ detail: { value } }) on `document`,
// calls `onSelect(value)` and closes the dialog; pass `closeOnSelect={false}` to keep it open.
//
// Styling ships with the kit (a scoped <style> keyed on `.ked`): Cal.com's measured look, light
// and `.dark` on <html>. Pass theme="host" to use the host's shadcn tokens instead.

import * as React from "react";

export type EmbedDialogTheme = "calcom" | "host";
/** A captured state the kit's demo can point a checker at. */
export type EmbedDialogTargetState = "focus" | "hover";
export type EmbedArt = "inline" | "floating-popup" | "element-click" | "email";

export interface EmbedOption {
  value: string;
  title: string;
  description: string;
  /** One of the built-in drawings, or your own node (drawn in the 198x171 frame). */
  art?: EmbedArt | React.ReactNode;
}

export interface EmbedDialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * The content of the button that opens the dialog (a bordered secondary button).
   * Default: "Embed". null: no button; open it with `open`.
   */
  trigger?: React.ReactNode;
  /** Extra class names for the trigger button. */
  triggerClassName?: string;
  /** Default: "How do you want to add Cal.com to your site?" */
  title?: React.ReactNode;
  /** Default: "Choose one of the following ways to put Cal.com on your site." */
  description?: React.ReactNode;
  /** The cards, in order. Default: the four embed types. */
  options?: EmbedOption[];
  /** A card was chosen. */
  onSelect?: (value: string) => void;
  /** Close the dialog after a choice (default true). */
  closeOnSelect?: boolean;
  /**
   * Demo/verification only: marks a card (by value) with `data-kesai-target` so a checker can
   * drive a captured state.
   */
  targets?: { focus?: string; hover?: string };
  /** "calcom" (default): the measured Cal.com look. "host": the host's shadcn tokens. */
  theme?: EmbedDialogTheme;
  className?: string;
}

export const defaultEmbedOptions: EmbedOption[] = [
  {
    value: "inline",
    title: "Inline embed",
    description: "Loads your event type directly inline with your other website content.",
    art: "inline",
  },
  {
    value: "floating-popup",
    title: "Floating pop-up button",
    description: "Puts a floating button on your site that triggers a modal with your event type.",
    art: "floating-popup",
  },
  {
    value: "element-click",
    title: "Pop up via element click",
    description: "Open your calendar as a dialog when someone clicks an element.",
    art: "element-click",
  },
  {
    value: "email",
    title: "Email embed",
    description: "Select a few available times and embed them in your email",
    art: "email",
  },
];

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers. Every colour reads from a --ked-* variable.

const VARS_LIGHT = `
  --ked-bg: #ffffff;
  --ked-overlay: rgba(38, 38, 38, 0.7);
  --ked-title: #070a0d;
  --ked-muted: #6b7280;
  --ked-card: #f6f7f9;
  --ked-card-hover: #eeeff1;
  --ked-ring: #858585;
  --ked-art-bg: #ffffff;
  --ked-art-edge: rgba(7, 10, 13, 0.12);
  --ked-art-block: #f3f5f7;
  --ked-art-panel: #f7f9f9;
  --ked-art-dot: #c8c8c8;
  --ked-art-line: #e4e6e9;
  --ked-art-ink: #3f3f3f;
  --ked-art-on-ink: #ffffff;
  --ked-trigger: #ffffff;
  --ked-trigger-border: #d1d5db;
  --ked-trigger-text: #3c3e44;
  --ked-trigger-hover: #f3f4f6;
  --ked-trigger-ring: #6b7280;
  --ked-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);`;

const VARS_DARK = `
  --ked-bg: #0f0f0f;
  --ked-overlay: rgba(38, 38, 38, 0.8);
  --ked-title: #fafafa;
  --ked-muted: #a3a3a3;
  --ked-card: #171717;
  --ked-card-hover: #262626;
  --ked-ring: #737373;
  --ked-art-bg: #000000;
  --ked-art-edge: rgba(250, 250, 250, 0.08);
  --ked-art-block: #0c0c0c;
  --ked-art-panel: #070707;
  --ked-art-dot: #373737;
  --ked-art-line: #1f1f1f;
  --ked-art-ink: #bdbdbd;
  --ked-art-on-ink: #000000;
  --ked-trigger: #0f0f0f;
  --ked-trigger-border: #4d4d4d;
  --ked-trigger-text: #d4d4d4;
  --ked-trigger-hover: #262626;
  --ked-trigger-ring: #a3a3a3;
  --ked-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);`;

const VARS_HOST = `
  --ked-bg: var(--background, #fff);
  --ked-overlay: rgba(0, 0, 0, 0.5);
  --ked-title: var(--foreground, #0a0a0a);
  --ked-muted: var(--muted-foreground, #737373);
  --ked-card: var(--muted, #f5f5f5);
  --ked-card-hover: var(--accent, #ebebeb);
  --ked-ring: var(--ring, #a1a1a1);
  --ked-art-bg: var(--background, #fff);
  --ked-art-edge: var(--border, #e5e5e5);
  --ked-art-block: var(--muted, #f5f5f5);
  --ked-art-panel: var(--background, #fff);
  --ked-art-dot: var(--border, #e5e5e5);
  --ked-art-line: var(--border, #e5e5e5);
  --ked-art-ink: var(--foreground, #0a0a0a);
  --ked-art-on-ink: var(--background, #fff);
  --ked-trigger: var(--background, #fff);
  --ked-trigger-border: var(--input, #e5e5e5);
  --ked-trigger-text: var(--foreground, #0a0a0a);
  --ked-trigger-hover: var(--accent, #f5f5f5);
  --ked-trigger-ring: var(--ring, #a1a1a1);
  --ked-font: var(--font-sans, inherit);
  --ked-display: var(--font-sans, inherit);`;

const KED = `:is(.ked, .ked-overlay, .ked-trigger)`;
const CALCOM = `${KED}:not([data-kesai-theme="host"])`;

const KIT_CSS = `
${KED} {${VARS_LIGHT}
  --ked-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --ked-display: "Cal Sans", "Inter Display", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark ${CALCOM} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${CALCOM} {${VARS_DARK}
  }
}
${KED}[data-kesai-theme="host"] {${VARS_HOST}
}

.ked-overlay { position: fixed; inset: 0; z-index: 50; background: var(--ked-overlay); }

.ked {
  position: fixed; z-index: 50; left: 50%; top: 50%; transform: translate(-50%, -50%);
  box-sizing: border-box; width: 1120px; max-width: calc(100vw - 20px);
  max-height: calc(100dvh - 20px); overflow-y: auto; padding: 40px;
  background: var(--ked-bg); border-radius: 10px; box-shadow: var(--ked-shadow);
  color: var(--ked-muted); font-family: var(--ked-font); font-size: 14px; line-height: 20px;
  text-align: left; -webkit-font-smoothing: antialiased;
}
.ked:focus { outline: none; }
.ked *, .ked *::before, .ked *::after { box-sizing: border-box; }

.ked .ked-title {
  margin: 0; font-family: var(--ked-display); font-size: 24px; line-height: 24px; font-weight: 600;
  font-synthesis-weight: none; letter-spacing: 0; color: var(--ked-title);
}
.ked .ked-subtitle { margin: 8px 0 0; font-size: 14px; line-height: 20px; color: var(--ked-muted); }

.ked .ked-cards {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 248px)); gap: 16px;
  margin: 8px 0 0; padding: 0; list-style: none;
}
.ked .ked-card {
  display: flex; flex-direction: column; align-items: stretch; width: 100%; height: 100%;
  margin: 0; padding: 24px; border: 1px solid transparent; border-radius: 8px;
  background: var(--ked-card); color: inherit; font: inherit; text-align: left; cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.ked .ked-card:hover { background: var(--ked-card-hover); }
.ked .ked-card:focus { outline: none; }
.ked .ked-card:focus-visible { outline: 2px solid var(--ked-ring); outline-offset: -2px; }

.ked .ked-art {
  display: block; width: 100%; max-width: 198px; aspect-ratio: 198 / 171; height: auto;
  border: 1px solid var(--ked-art-edge); border-radius: 8px; background: var(--ked-art-bg);
  overflow: hidden;
}
.ked .ked-art > svg { display: block; width: 100%; height: 100%; }
.ked .ked-name {
  display: block; margin-top: 16px; font-size: 16px; line-height: 24px; font-weight: 600;
  color: var(--ked-title);
}
.ked .ked-desc { display: block; margin-top: 8px; font-size: 14px; line-height: 20px; color: var(--ked-muted); }

.ked-trigger {
  box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center;
  height: 32px; padding: 0 12px; border-radius: 10px; cursor: pointer;
  background: var(--ked-trigger); color: var(--ked-trigger-text);
  border: 1px solid var(--ked-trigger-border);
  font-family: var(--ked-font); font-size: 14px; line-height: 20px; font-weight: 500; white-space: nowrap;
}
.ked-trigger:hover { background: var(--ked-trigger-hover); }
.ked-trigger:focus { outline: none; }
.ked-trigger:focus-visible { outline: 2px solid var(--ked-trigger-ring); outline-offset: 2px; }

@media (prefers-reduced-motion: no-preference) {
  .ked .ked-card, .ked-trigger { transition: background-color 120ms; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-calcom-embed-dialog" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/* -------------------------------------------------------------------------- */
/* Drawings                                                                   */
/* -------------------------------------------------------------------------- */
// Greyscale line drawings in a 198x171 frame. Blocks, dots and inks read the --ked-art-* colours.

const BLOCK = "var(--ked-art-block)";
const PANEL = "var(--ked-art-panel)";
const DOT = "var(--ked-art-dot)";
const INK = "var(--ked-art-ink)";
const LINE = "var(--ked-art-line)";

/** A month of dots: 8 columns x 6 rows, some days taken, some free (ink), one picked (ringed). */
function DotCalendar({ x, y }: { x: number; y: number }) {
  const step = 7.6;
  const free = new Set(["0,1", "3,4", "3,5", "4,4", "4,5", "5,4"]);
  const dots: React.ReactNode[] = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 8; c++) {
      if (r === 1 && c < 3) continue;
      if (r === 5 && c > 5) continue;
      const cx = x + c * step;
      const cy = y + r * step;
      const key = `${r},${c}`;
      if (key === "2,1") {
        dots.push(
          <g key={key}>
            <rect
              x={cx - 0.6}
              y={cy - 0.6}
              width={5.4}
              height={5.4}
              rx={1.2}
              fill="none"
              stroke={INK}
            />
            <rect x={cx + 0.9} y={cy + 0.9} width={2.4} height={2.4} fill={INK} />
          </g>,
        );
      } else {
        dots.push(
          <rect
            key={key}
            x={cx}
            y={cy}
            width={4.2}
            height={4.2}
            rx={0.6}
            fill={free.has(key) ? INK : DOT}
          />,
        );
      }
    }
  }
  return <g>{dots}</g>;
}

function InlineArt() {
  return (
    <>
      <rect x={16} y={-4} width={165} height={28} rx={4} fill={BLOCK} />
      <rect x={16.5} y={32.5} width={89} height={103} rx={4} fill={PANEL} stroke={INK} />
      <rect x={30} y={47} width={52} height={5} rx={1} fill={BLOCK} />
      <DotCalendar x={33.5} y={64} />
      <rect x={113} y={33} width={68} height={103} rx={3} fill={BLOCK} />
      <rect x={16} y={145} width={165} height={30} rx={4} fill={BLOCK} />
    </>
  );
}

function FloatingArt() {
  return (
    <>
      <rect x={16} y={-4} width={165} height={28} rx={4} fill={BLOCK} />
      <rect x={16} y={33} width={76} height={48} rx={3} fill={BLOCK} />
      <rect x={16} y={88} width={76} height={48} rx={3} fill={BLOCK} />
      <rect x={100} y={33} width={81} height={103} rx={3} fill={BLOCK} />
      <rect x={16} y={145} width={165} height={30} rx={4} fill={BLOCK} />
      <rect x={143} y={142} width={42} height={17} rx={3.5} fill={INK} />
      <path
        d="M153 150.5h22"
        stroke="var(--ked-art-on-ink)"
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </>
  );
}

function ElementClickArt() {
  return (
    <>
      <rect x={16} y={-4} width={165} height={19} rx={4} fill={BLOCK} />
      <rect x={16} y={154} width={165} height={22} rx={4} fill={BLOCK} />
      <rect x={15.5} y={21.5} width={166} height={123} rx={3} fill={PANEL} stroke={INK} />
      <path d="M98.5 30v106" stroke={DOT} />
      <rect x={26} y={62} width={16} height={16} rx={1.5} fill={BLOCK} />
      <rect x={26} y={83} width={31} height={4} rx={1} fill={LINE} />
      <rect x={26} y={91} width={52} height={4} rx={1} fill={LINE} />
      <rect x={26} y={98} width={22} height={2.5} rx={1} fill={LINE} />
      <rect x={26} y={103} width={22} height={2.5} rx={1} fill={LINE} />
      <rect x={112} y={56} width={51} height={4} rx={1} fill={LINE} />
      <rect x={112} y={63} width={30} height={3} rx={1} fill={LINE} />
      <DotCalendar x={113.5} y={70} />
    </>
  );
}

function EmailArt() {
  const pills = (y: number) =>
    [0, 1, 2, 3, 4].map((i) => (
      <rect
        key={`${y}-${i}`}
        x={75.5 + i * 16.1}
        y={y}
        width={13.6}
        height={4}
        rx={2}
        fill="none"
        stroke={DOT}
        strokeWidth={0.9}
      />
    ));
  return (
    <>
      {[0, 18, 36, 54, 72, 90, 108, 126, 144, 162].map((y) => (
        <path key={y} d={`M0 ${y + 13.5}h198`} stroke={BLOCK} />
      ))}
      <rect
        x={68.5}
        y={40.5}
        width={121}
        height={122}
        rx={4}
        fill="var(--ked-art-bg)"
        stroke={INK}
      />
      <rect x={69} y={142} width={120} height={20} rx={3} fill={PANEL} />
      <rect
        x={75}
        y={47}
        width={5}
        height={3.6}
        rx={0.6}
        fill="none"
        stroke={DOT}
        strokeWidth={0.8}
      />
      <rect x={83} y={47.5} width={58} height={2.4} rx={1} fill={LINE} />
      <rect x={83} y={53.5} width={35} height={2.4} rx={1} fill={LINE} />
      <path d="M69 62.5h120" stroke={BLOCK} />
      <rect x={75} y={70} width={58} height={2.6} rx={1} fill={LINE} />
      <rect x={75} y={76} width={26} height={2.6} rx={1} fill={LINE} />
      {[88, 103.5, 119].map((y) => (
        <g key={y}>
          <rect x={75} y={y - 2.2} width={34} height={2.2} rx={1} fill={LINE} />
          {pills(y + 2.2)}
        </g>
      ))}
      <rect x={75} y={149} width={14} height={5.4} rx={1} fill={DOT} />
      <rect x={91} y={149.5} width={4.4} height={4.4} rx={0.8} fill={BLOCK} />
      <rect x={98} y={149.5} width={4.4} height={4.4} rx={0.8} fill={BLOCK} />
      <rect x={105} y={149.5} width={4.4} height={4.4} rx={0.8} fill={BLOCK} />
    </>
  );
}

const ARTS: Record<EmbedArt, () => React.ReactNode> = {
  inline: InlineArt,
  "floating-popup": FloatingArt,
  "element-click": ElementClickArt,
  email: EmailArt,
};

function Art({ art }: { art: EmbedOption["art"] }) {
  const Drawing = typeof art === "string" && art in ARTS ? ARTS[art as EmbedArt] : null;
  return (
    <span className="ked-art" aria-hidden="true">
      {Drawing ? (
        <svg
          viewBox="0 0 198 171"
          focusable="false"
          aria-hidden="true"
          shapeRendering="geometricPrecision"
        >
          <Drawing />
        </svg>
      ) : (
        (art as React.ReactNode)
      )}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* EmbedDialog                                                                */
/* -------------------------------------------------------------------------- */

export function EmbedDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  trigger,
  triggerClassName,
  title = "How do you want to add Cal.com to your site?",
  description = "Choose one of the following ways to put Cal.com on your site.",
  options = defaultEmbedOptions,
  onSelect,
  closeOnSelect = true,
  targets,
  theme = "calcom",
  className,
}: EmbedDialogProps) {
  const id = React.useId();
  const titleId = `${id}-title`;
  const subtitleId = `${id}-subtitle`;
  const listRef = React.useRef<HTMLUListElement>(null);

  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };

  const choose = (value: string) => {
    document.dispatchEvent(new CustomEvent("kesai:run", { bubbles: true, detail: { value } }));
    onSelect?.(value);
    if (closeOnSelect) setOpen(false);
  };

  const targetFor = (value: string) =>
    [targets?.hover === value ? "hover" : "", targets?.focus === value ? "focus" : ""]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <KitStyles />
      {trigger === null ? null : (
        <Dialog.Trigger
          className={["ked-trigger", triggerClassName].filter(Boolean).join(" ")}
          data-kesai-theme={theme}
          data-kesai-trigger=""
        >
          {trigger ?? "Embed"}
        </Dialog.Trigger>
      )}
      <Dialog.Portal>
        <Dialog.Overlay className="ked-overlay" data-kesai-theme={theme} />
        <Dialog.Content
          className={["ked", className].filter(Boolean).join(" ")}
          data-kesai-part="embed-dialog"
          data-kesai-theme={theme}
          aria-labelledby={titleId}
          aria-describedby={subtitleId}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            listRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
          }}
        >
          <Dialog.Title className="ked-title" id={titleId}>
            {title}
          </Dialog.Title>
          <Dialog.Description className="ked-subtitle" id={subtitleId}>
            {description}
          </Dialog.Description>
          <ul className="ked-cards" ref={listRef}>
            {options.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                  className="ked-card"
                  data-value={option.value}
                  data-kesai-target={targetFor(option.value)}
                  aria-labelledby={`${id}-${option.value}-name`}
                  aria-describedby={`${id}-${option.value}-desc`}
                  onClick={() => choose(option.value)}
                >
                  <Art art={option.art ?? option.value} />
                  <span className="ked-name" id={`${id}-${option.value}-name`}>
                    {option.title}
                  </span>
                  <span className="ked-desc" id={`${id}-${option.value}-desc`}>
                    {option.description}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default EmbedDialog;

"use client";
// The directive comes first on purpose: the shadcn CLI drops a comment block that opens a file,
// and the notice below has to reach your copy.
//
// SPDX-License-Identifier: MIT
// From Excalidraw v0.18.1 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2020 Excalidraw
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
// Source: packages/excalidraw/components/Actions.tsx (ShapesSwitcher), LayerUI.tsx and
// MobileMenu.tsx (the toolbar island on desktop and on a phone), ToolButton.tsx, LockButton.tsx,
// HandButton.tsx, Island.tsx, Stack.tsx, dropdownMenu/DropdownMenuTrigger.tsx, shapes.tsx
// (SHAPES, findShapeByKey), keys.ts, and the tool keys of App.tsx's keydown handler. Their SCSS
// (ToolIcon, Toolbar, Island, Stack, DropdownMenu, css/theme, css/styles) is Tailwind classes
// over CSS variables set on the toolbar itself, so nothing reaches the host's styles.
// Made standalone: the active tool and the lock are props (or kept here when left out) instead
// of editor state; English strings from locales/en.json inlined in place of t(); a media query
// in place of the editor's device context; no analytics. Left out because they are editor
// state: the hint line under the toolbar, the pen-mode button (shown only once a pen is seen)
// and the "More tools" dropdown (a separate part; its button is here).
// Fixed, otherwise Excalidraw's own code:
// - arrow-moves: an arrow key moves to the next tool, selects it and keeps focus there. In the
//   editor every tool change sends focus to the canvas container (App.setActiveTool), so focus
//   left the toolbar after one arrow. Here nothing takes focus away from the radio.
// - group-named: the tools sit in a radiogroup named "Shapes" (the section heading's own text).
//   In the editor the radios share a name attribute inside a plain div.
// Also changed, though the capture records no failure for them: the keyboard focus ring is
// drawn on the tool's icon (the editor draws it on the radio itself, which is invisible at
// opacity 0); aria-keyshortcuts uses its space-separated syntax ("V 1", not "V or 1"); the Hand
// tool's name drops the " — H" its title carries; "More tools" has an aria-label.
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ArrowIcon,
  DiamondIcon,
  EllipseIcon,
  EraserIcon,
  extraToolsIcon,
  FreedrawIcon,
  handIcon,
  ImageIcon,
  LineIcon,
  LockedIcon,
  RectangleIcon,
  SelectionIcon,
  TextIcon,
  UnlockedIcon,
} from "./excalidraw-toolbar-icons";

export type PointerType = "mouse" | "pen" | "touch";

// keys.ts
const KEYS = {
  A: "a",
  D: "d",
  E: "e",
  H: "h",
  L: "l",
  O: "o",
  P: "p",
  Q: "q",
  R: "r",
  T: "t",
  V: "v",
  X: "x",
  0: "0",
  1: "1",
  2: "2",
  3: "3",
  4: "4",
  5: "5",
  6: "6",
  7: "7",
  8: "8",
  9: "9",
} as const;

// shapes.tsx
export const SHAPES = [
  { icon: SelectionIcon, value: "selection", key: KEYS.V, numericKey: KEYS["1"], fillable: true },
  { icon: RectangleIcon, value: "rectangle", key: KEYS.R, numericKey: KEYS["2"], fillable: true },
  { icon: DiamondIcon, value: "diamond", key: KEYS.D, numericKey: KEYS["3"], fillable: true },
  { icon: EllipseIcon, value: "ellipse", key: KEYS.O, numericKey: KEYS["4"], fillable: true },
  { icon: ArrowIcon, value: "arrow", key: KEYS.A, numericKey: KEYS["5"], fillable: true },
  { icon: LineIcon, value: "line", key: KEYS.L, numericKey: KEYS["6"], fillable: true },
  {
    icon: FreedrawIcon,
    value: "freedraw",
    key: [KEYS.P, KEYS.X],
    numericKey: KEYS["7"],
    fillable: false,
  },
  { icon: TextIcon, value: "text", key: KEYS.T, numericKey: KEYS["8"], fillable: false },
  { icon: ImageIcon, value: "image", key: null, numericKey: KEYS["9"], fillable: false },
  { icon: EraserIcon, value: "eraser", key: KEYS.E, numericKey: KEYS["0"], fillable: false },
] as const;

export type ToolType = (typeof SHAPES)[number]["value"] | "hand";

export const findShapeByKey = (key: string) => {
  const shape = SHAPES.find((shape) => {
    return (
      (shape.numericKey != null && key === shape.numericKey.toString()) ||
      (shape.key &&
        (typeof shape.key === "string"
          ? shape.key === key
          : (shape.key as readonly string[]).includes(key)))
    );
  });
  return shape?.value || null;
};

// locales/en.json: toolBar.*, headings.shapes, helpDialog.or
const TOOL_LABELS: Record<ToolType, string> = {
  selection: "Selection",
  rectangle: "Rectangle",
  diamond: "Diamond",
  ellipse: "Ellipse",
  arrow: "Arrow",
  line: "Line",
  freedraw: "Draw",
  text: "Text",
  image: "Insert image",
  eraser: "Eraser",
  hand: "Hand (panning tool)",
};
const LOCK_LABEL = "Keep selected tool active after drawing";
const EXTRA_TOOLS_LABEL = "More tools";
const SHAPES_HEADING = "Shapes";

const capitalizeString = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);
const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

// The editor skips its tool keys while typing (utils.isWritableElement); here that covers every
// text-like field, since the host page has more kinds of them than the editor does.
const NOT_WRITABLE = ["button", "checkbox", "color", "file", "image", "radio", "range", "reset"];
const isWritableElement = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLInputElement &&
      !NOT_WRITABLE.includes(target.type) &&
      target.type !== "submit"));

// The editor's mobile breakpoint (constants.MQ_*, App.isMobileBreakpoint): narrower than 730px,
// or a landscape phone.
const MOBILE_QUERY = "(max-width: 729.98px), (max-height: 499.98px) and (max-width: 999.98px)";
const subscribeMobile = (onChange: () => void) => {
  const mq = window.matchMedia(MOBILE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const useIsMobile = () =>
  useSyncExternalStore(
    subscribeMobile,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  );

// css/theme.scss, light then dark: Excalidraw's own colours, set on the toolbar itself.
const THEME_EXCALIDRAW = [
  "[--excalidraw-island-bg:#ffffff] dark:[--excalidraw-island-bg:#232329]",
  "[--excalidraw-text:#1b1b1f] dark:[--excalidraw-text:#e3e3e8]",
  "[--excalidraw-surface-high:#f1f0ff] dark:[--excalidraw-surface-high:hsl(245,10%,21%)]",
  "[--excalidraw-default-border:#f1f0ff] dark:[--excalidraw-default-border:hsl(245,10%,21%)]",
  "[--excalidraw-menu-button-hover:#f1f0ff] dark:[--excalidraw-menu-button-hover:#363541]",
  "[--excalidraw-primary-container:#e0dfff] dark:[--excalidraw-primary-container:#403e6a]",
  "[--excalidraw-on-primary-container:#030064] dark:[--excalidraw-on-primary-container:#e0dfff]",
  "[--excalidraw-keybinding:#b8b8b8] dark:[--excalidraw-keybinding:#7a7a7a]",
  "[--excalidraw-brand-hover:#5753d0] dark:[--excalidraw-brand-hover:#bbb8ff]",
  "[--excalidraw-brand-active:#4440bf] dark:[--excalidraw-brand-active:#d0ccff]",
  "[--excalidraw-primary:#6965db] dark:[--excalidraw-primary:#a8a5ff]",
  "[--excalidraw-primary-light:#e3e2fe] dark:[--excalidraw-primary-light:#4f4d6f]",
  "[--excalidraw-shadow-island:0px_0px_0.9310142993927002px_0px_rgba(0,0,0,0.17),0px_0px_3.1270833015441895px_0px_rgba(0,0,0,0.08),0px_7px_14px_0px_rgba(0,0,0,0.05)]",
  "[--excalidraw-radius-lg:0.5rem]",
  "[--excalidraw-ui-font:Assistant,system-ui,BlinkMacSystemFont,-apple-system,Segoe_UI,Roboto,Helvetica,Arial,sans-serif]",
].join(" ");

// theme="host": the same variables from the host's shadcn tokens (with stock fallbacks).
const THEME_HOST = [
  "[--excalidraw-island-bg:var(--popover,#ffffff)]",
  "[--excalidraw-text:var(--popover-foreground,#0a0a0a)]",
  "[--excalidraw-surface-high:var(--accent,#f5f5f5)]",
  "[--excalidraw-default-border:var(--border,#e5e5e5)]",
  "[--excalidraw-menu-button-hover:var(--accent,#f5f5f5)]",
  "[--excalidraw-primary-container:var(--primary,#171717)]",
  "[--excalidraw-on-primary-container:var(--primary-foreground,#fafafa)]",
  "[--excalidraw-keybinding:var(--muted-foreground,#737373)]",
  "[--excalidraw-brand-hover:var(--ring,#a1a1a1)]",
  "[--excalidraw-brand-active:var(--primary,#171717)]",
  "[--excalidraw-primary:var(--accent-foreground,#171717)]",
  "[--excalidraw-primary-light:var(--accent,#f5f5f5)]",
  "[--excalidraw-shadow-island:0_0_0_1px_var(--border,#e5e5e5),0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-2px_rgba(0,0,0,0.1)]",
  "[--excalidraw-radius-lg:var(--radius,0.5rem)]",
  "[--excalidraw-ui-font:inherit]",
].join(" ");

// Island.scss (padding 1) and the ".excalidraw" root's font, colour and user-select. The line
// height is "normal" as in the original; Tailwind's preflight would make it 1.5.
const ISLAND =
  "relative box-border w-fit rounded-(--excalidraw-radius-lg) bg-(--excalidraw-island-bg) p-1 font-(family-name:--excalidraw-ui-font) leading-[normal] text-(--excalidraw-text) select-none [transition:box-shadow_0.5s_ease-in-out]";
// Stack.scss: Stack_horizontal with gap 1.
const ROW = "grid auto-cols-min grid-flow-col gap-1";
// ToolIcon.scss
const TOOL_ICON =
  "relative inline-flex cursor-pointer items-center rounded-(--excalidraw-radius-lg) select-none [-webkit-tap-highlight-color:transparent]";
// .ToolIcon_type_radio, .ToolIcon_type_checkbox: hidden, with the editor's focus rule for inputs.
const TOOL_INPUT =
  "peer pointer-events-none absolute opacity-0 focus-visible:[box-shadow:0_0_0_1px_var(--excalidraw-brand-hover)] focus-visible:[outline:transparent]";
// .App-toolbar-container .ToolIcon__icon: --lg-button-size and --lg-icon-size, with the editor's
// narrow-screen and large-display steps. The ring on keyboard focus is the fix described above.
const TOOL_ICON_BOX =
  "box-border flex size-9 items-center justify-center rounded-(--excalidraw-radius-lg) peer-focus-visible:[box-shadow:0_0_0_1px_var(--excalidraw-brand-hover)] active:border active:border-(--excalidraw-brand-active) max-[450px]:size-[1.8rem] max-[379px]:size-6 [@media_screen_and_(min-device-width:1921px)]:size-10 [&_svg]:relative [&_svg]:size-4 active:[&_svg]:text-(--excalidraw-on-primary-container) [@media_screen_and_(min-device-width:1921px)]:[&_svg]:size-5";
// toolbarButtonColorStates (css/variables.module.scss). A checked "fillable" tool also fills its
// icon (--icon-fill-color becomes the on-container colour).
const TOOL_ICON_CHECKED =
  "bg-(--excalidraw-primary-container) [&_svg]:text-(--excalidraw-on-primary-container)";
const TOOL_ICON_CHECKED_FILLED =
  "text-(--excalidraw-on-primary-container) [&_svg]:fill-(--excalidraw-on-primary-container)";
const TOOL_ICON_UNCHECKED =
  "hover:bg-(--excalidraw-surface-high) active:bg-(--excalidraw-surface-high)";
const KEYBINDING = "absolute right-1 bottom-1 text-[0.625rem] select-none";
// Toolbar.scss
const DIVIDER = "h-6 w-px self-center bg-(--excalidraw-default-border)";
// DropdownMenu.scss (.dropdown-menu-button) under Toolbar.scss (.App-toolbar__extra-tools-trigger)
const EXTRA_TOOLS =
  "box-border flex cursor-pointer items-center justify-center rounded-(--excalidraw-radius-lg) border-0 select-none focus-visible:[box-shadow:0_0_0_1px_var(--excalidraw-brand-hover)] focus-visible:[outline:transparent] active:bg-(--excalidraw-surface-high) active:[box-shadow:inset_0_0_0_1px_var(--excalidraw-brand-active)] [&_svg]:size-4 [@media_screen_and_(min-device-width:1921px)]:[&_svg]:size-5";

type ToolButtonProps = {
  icon: ReactNode;
  "aria-label": string;
  "aria-keyshortcuts"?: string;
  title?: string;
  name: string;
  value: string;
  keyBindingLabel?: string | null;
  className?: string;
  checked: boolean;
  /** Fill the icon while checked (the shapes a fill colour applies to). */
  fillable?: boolean;
  onChange?(data: { pointerType: PointerType | null }): void;
  onPointerDown?(data: { pointerType: PointerType }): void;
};

/** ToolButton.tsx, the radio branch: one tool. */
export const ToolButton = (props: ToolButtonProps) => {
  const lastPointerTypeRef = useRef<PointerType | null>(null);
  return (
    <label
      className={cx(TOOL_ICON, props.className)}
      title={props.title}
      data-slot="toolbar-tool"
      data-kesai-item=""
      data-highlighted={props.checked ? "" : undefined}
      onPointerDown={(event) => {
        const pointerType = (event.pointerType || null) as PointerType | null;
        lastPointerTypeRef.current = pointerType;
        if (pointerType) props.onPointerDown?.({ pointerType });
      }}
      onPointerUp={() => {
        requestAnimationFrame(() => {
          lastPointerTypeRef.current = null;
        });
      }}
    >
      <input
        className={TOOL_INPUT}
        type="radio"
        name={props.name}
        value={props.value}
        aria-label={props["aria-label"]}
        aria-keyshortcuts={props["aria-keyshortcuts"]}
        onChange={() => {
          props.onChange?.({ pointerType: lastPointerTypeRef.current });
        }}
        checked={props.checked}
      />
      <div
        className={cx(
          TOOL_ICON_BOX,
          props.checked ? TOOL_ICON_CHECKED : TOOL_ICON_UNCHECKED,
          props.checked && props.fillable ? TOOL_ICON_CHECKED_FILLED : "text-(--excalidraw-text)",
        )}
        data-slot="toolbar-icon"
      >
        {props.icon}
        {props.keyBindingLabel && (
          <span
            className={cx(
              KEYBINDING,
              props.checked
                ? "text-(--excalidraw-on-primary-container)"
                : "text-(--excalidraw-keybinding)",
            )}
            data-slot="toolbar-key"
          >
            {props.keyBindingLabel}
          </span>
        )}
      </div>
    </label>
  );
};

type LockButtonProps = {
  title?: string;
  name?: string;
  checked: boolean;
  onChange?(): void;
  /** Leave out the "Q" shortcut from the tooltip and aria-keyshortcuts. */
  noShortcut?: boolean;
};

/** LockButton.tsx: "Keep selected tool active after drawing". */
export const LockButton = ({ title = LOCK_LABEL, ...props }: LockButtonProps) => {
  return (
    <label
      className={TOOL_ICON}
      title={props.noShortcut ? title : `${title} — Q`}
      data-slot="toolbar-lock"
    >
      <input
        className={TOOL_INPUT}
        type="checkbox"
        name={props.name}
        onChange={props.onChange}
        checked={props.checked}
        aria-label={title}
        aria-keyshortcuts={props.noShortcut ? undefined : "Q"}
      />
      <div
        className={cx(
          TOOL_ICON_BOX,
          "text-(--excalidraw-text)",
          props.checked ? TOOL_ICON_CHECKED : TOOL_ICON_UNCHECKED,
        )}
        data-slot="toolbar-icon"
      >
        {props.checked ? LockedIcon : UnlockedIcon}
      </div>
    </label>
  );
};

type HandButtonProps = {
  title?: string;
  name: string;
  checked: boolean;
  onChange?(): void;
  noShortcut?: boolean;
};

/** HandButton.tsx: the hand (panning) tool, one of the tool radios. */
export const HandButton = ({ title = TOOL_LABELS.hand, ...props }: HandButtonProps) => {
  return (
    <ToolButton
      icon={handIcon}
      name={props.name}
      value="hand"
      checked={props.checked}
      title={props.noShortcut ? title : `${title} — H`}
      aria-label={title}
      aria-keyshortcuts={props.noShortcut ? undefined : KEYS.H.toLocaleUpperCase()}
      onChange={() => props.onChange?.()}
    />
  );
};

export interface ToolbarProps {
  /** The active tool. Leave it out and the toolbar keeps its own (see defaultActiveTool). */
  activeTool?: ToolType;
  defaultActiveTool?: ToolType;
  /** A tool was picked; pointerType is null when the keyboard did it. */
  onActiveToolChange?(tool: ToolType, data: { pointerType: PointerType | null }): void;
  /** "Keep selected tool active after drawing". Leave it out and the toolbar keeps its own. */
  locked?: boolean;
  defaultLocked?: boolean;
  onLockedChange?(locked: boolean): void;
  /** Hide tools, as the editor's UIOptions.tools does: `{ image: false }`. */
  tools?: Partial<Record<ToolType, boolean>>;
  /** "More tools" was pressed. Its dropdown is a separate part: open your own menu here. */
  onExtraToolsToggle?(): void;
  /** Whether your menu is open; when given, the button carries aria-expanded. */
  extraToolsOpen?: boolean;
  /** Highlight "More tools", as the editor does while one of its tools is active. */
  extraToolsSelected?: boolean;
  hideExtraTools?: boolean;
  /**
   * The editor's keys, on the whole document: a number or letter picks a tool, H the hand, Q
   * the lock (ignored while typing in a field). `false` also hides the key hints. Default true.
   */
  shortcuts?: boolean;
  /** The phone layout: tools only, smaller. Default: the editor's own breakpoint. */
  mobile?: boolean;
  /** Zen mode: no shadow (it fades over 0.5s) and no key hints. */
  zenMode?: boolean;
  /** "excalidraw" (default) is Excalidraw's own look; "host" uses your shadcn tokens. */
  theme?: "excalidraw" | "host";
  /** The tool group's accessible name. */
  label?: string;
  className?: string;
}

/**
 * Excalidraw's shape toolbar: the lock, the hand and the ten tools, each on a number key, and
 * the "More tools" button. On a phone the lock and the hand are left out, as in the editor,
 * which shows them in a column beside the canvas (LockButton and HandButton are exported).
 */
export const Toolbar = ({
  activeTool,
  defaultActiveTool = "selection",
  onActiveToolChange,
  locked,
  defaultLocked = false,
  onLockedChange,
  tools,
  onExtraToolsToggle,
  extraToolsOpen,
  extraToolsSelected = false,
  hideExtraTools = false,
  shortcuts = true,
  mobile,
  zenMode = false,
  theme = "excalidraw",
  label = SHAPES_HEADING,
  className,
}: ToolbarProps) => {
  const name = useId();
  const detectedMobile = useIsMobile();
  const isMobile = mobile ?? detectedMobile;

  const [ownTool, setOwnTool] = useState<ToolType>(defaultActiveTool);
  const tool = activeTool ?? ownTool;
  const [ownLocked, setOwnLocked] = useState(defaultLocked);
  const isLocked = locked ?? ownLocked;

  const setActiveTool = useCallback(
    (next: ToolType, pointerType: PointerType | null = null) => {
      if (activeTool === undefined) setOwnTool(next);
      onActiveToolChange?.(next, { pointerType });
    },
    [activeTool, onActiveToolChange],
  );
  const toggleLock = useCallback(() => {
    if (locked === undefined) setOwnLocked(!isLocked);
    onLockedChange?.(!isLocked);
  }, [locked, isLocked, onLockedChange]);

  // The tool to go back to when H is pressed with the hand already active (lastActiveTool).
  const beforeHand = useRef<ToolType>("selection");
  useEffect(() => {
    if (tool !== "hand") beforeHand.current = tool;
  }, [tool]);

  const keys = useRef({ tool, tools, setActiveTool, toggleLock });
  useEffect(() => {
    keys.current = { tool, tools, setActiveTool, toggleLock };
  });
  useEffect(() => {
    if (!shortcuts) return;
    // App.tsx onKeyDown: the tool keys, the hand (actionToggleHandTool) and the lock.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey || isWritableElement(event.target)) {
        return;
      }
      const now = keys.current;
      const shape = findShapeByKey(event.key);
      if (shape) {
        if (now.tools?.[shape] !== false) now.setActiveTool(shape);
      } else if (event.key === KEYS.H) {
        if (now.tools?.hand !== false) {
          now.setActiveTool(now.tool === "hand" ? beforeHand.current : "hand");
        }
      } else if (event.key === KEYS.Q) {
        now.toggleLock();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [shortcuts]);

  const showKeys = shortcuts && !isMobile && !zenMode;

  return (
    <div
      className={cx(
        ISLAND,
        theme === "host" ? THEME_HOST : THEME_EXCALIDRAW,
        zenMode ? "[box-shadow:none]" : "[box-shadow:var(--excalidraw-shadow-island)]",
        isMobile && "max-w-[98vw] overflow-visible",
        className,
      )}
      data-slot="toolbar"
      data-kesai-part="toolbar"
      data-kesai-theme={theme}
    >
      <div className={ROW} data-slot="toolbar-row">
        {!isMobile && (
          <>
            <LockButton checked={isLocked} onChange={toggleLock} noShortcut={!shortcuts} />
            <div className={cx(DIVIDER, "mx-1")} data-slot="toolbar-divider" />
          </>
        )}
        {/* Fix (group-named): the tools are one named radio group. */}
        <div className={ROW} role="radiogroup" aria-label={label} data-slot="toolbar-tools">
          {!isMobile && tools?.hand !== false && (
            <HandButton
              name={name}
              checked={tool === "hand"}
              onChange={() => setActiveTool("hand")}
              noShortcut={!shortcuts}
            />
          )}
          {SHAPES.map(({ value, icon, key, numericKey, fillable }) => {
            if (tools?.[value] === false) {
              return null;
            }
            const toolLabel = TOOL_LABELS[value];
            const letter = key && capitalizeString(typeof key === "string" ? key : key[0]);
            const shortcut = letter ? `${letter} or ${numericKey}` : `${numericKey}`;
            return (
              <ToolButton
                key={value}
                icon={icon}
                fillable={fillable}
                checked={tool === value}
                name={name}
                value={value}
                title={
                  shortcuts
                    ? `${capitalizeString(toolLabel)} — ${shortcut}`
                    : capitalizeString(toolLabel)
                }
                keyBindingLabel={showKeys ? numericKey || letter : null}
                aria-label={capitalizeString(toolLabel)}
                aria-keyshortcuts={
                  shortcuts ? (letter ? `${letter} ${numericKey}` : `${numericKey}`) : undefined
                }
                onChange={({ pointerType }) => setActiveTool(value, pointerType)}
              />
            );
          })}
        </div>
        {!hideExtraTools && (
          <>
            <div className={cx(DIVIDER, !isMobile && "mx-1")} data-slot="toolbar-divider" />
            <button
              className={cx(
                EXTRA_TOOLS,
                isMobile
                  ? "size-8 p-0 [@media_screen_and_(min-device-width:1921px)]:size-9"
                  : "size-9 p-2.5 [@media_screen_and_(min-device-width:1921px)]:size-10",
                extraToolsSelected
                  ? "bg-(--excalidraw-primary-light) text-(--excalidraw-primary)"
                  : "bg-transparent text-(--excalidraw-text) hover:bg-(--excalidraw-menu-button-hover)",
              )}
              onClick={onExtraToolsToggle}
              type="button"
              title={EXTRA_TOOLS_LABEL}
              aria-label={EXTRA_TOOLS_LABEL}
              aria-expanded={extraToolsOpen}
              data-slot="toolbar-extra-tools"
            >
              {extraToolsIcon}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

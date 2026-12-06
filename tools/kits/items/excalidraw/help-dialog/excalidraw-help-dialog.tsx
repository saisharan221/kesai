import { type JSX, type ReactNode, useCallback, useEffect } from "react";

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
// Source: packages/excalidraw/components/HelpDialog.tsx and HelpDialog.scss, HelpButton.tsx,
// and the helpers they import (utils.getShortcutKey, actions/shortcuts, constants, clipboard).
// Made standalone: English strings from locales/en.json inlined in place of t(), Tailwind
// classes over CSS variables in place of the SCSS, platform checks evaluated in the browser.
// Added for standalone use: useHelpDialogShortcut, the "?" key the editor itself listens for.

import { Dialog } from "./excalidraw-dialog";
import { ExternalLinkIcon, GithubIcon, HelpIcon, youtubeIcon } from "./excalidraw-icons";

const nav = () => (typeof navigator === "undefined" ? undefined : navigator);
const isDarwin = () => /Mac|iPod|iPhone|iPad/.test(nav()?.platform ?? "");
const isWindows = () => /^Win/.test(nav()?.platform ?? "");
const isFirefox = () =>
  typeof window !== "undefined" &&
  "netscape" in window &&
  (nav()?.userAgent.indexOf("rv:") ?? 0) > 1 &&
  (nav()?.userAgent.indexOf("Gecko") ?? 0) > 1;
const probablySupportsClipboardBlob = () =>
  typeof window !== "undefined" &&
  "clipboard" in navigator &&
  "write" in navigator.clipboard &&
  "ClipboardItem" in window &&
  "toBlob" in HTMLCanvasElement.prototype;

export const getShortcutKey = (shortcut: string): string => {
  const s = shortcut
    .replace(/\bAlt\b/i, "Alt")
    .replace(/\bShift\b/i, "Shift")
    .replace(/\b(Enter|Return)\b/i, "Enter");
  if (isDarwin()) return s.replace(/\bCtrlOrCmd\b/gi, "Cmd").replace(/\bAlt\b/i, "Option");
  return s.replace(/\bCtrlOrCmd\b/gi, "Ctrl");
};

const linkButton =
  "flex items-center gap-x-2 rounded-lg border border-(--excalidraw-link-bg) bg-(--excalidraw-link-bg) px-4 py-2.5 text-xs/[normal] font-semibold tracking-[0.4px] text-(--excalidraw-text) no-underline hover:border-(--excalidraw-link-hover-bg) hover:bg-(--excalidraw-link-hover-bg) active:border-(--excalidraw-primary)";

const HeaderLink = ({
  href,
  icon,
  children,
}: {
  href: string;
  icon: JSX.Element;
  children: ReactNode;
}) => (
  <a className={linkButton} href={href} target="_blank" rel="noopener noreferrer">
    <div className="leading-none [&_svg]:size-4">{icon}</div>
    {children}
  </a>
);

const Header = () => (
  <div className="flex flex-wrap gap-3">
    <HeaderLink href="https://docs.excalidraw.com" icon={ExternalLinkIcon}>
      Documentation
    </HeaderLink>
    <HeaderLink href="https://plus.excalidraw.com/blog" icon={ExternalLinkIcon}>
      Read our blog
    </HeaderLink>
    <HeaderLink href="https://github.com/excalidraw/excalidraw/issues" icon={GithubIcon}>
      Found an issue? Submit
    </HeaderLink>
    <HeaderLink href="https://youtube.com/@excalidraw" icon={youtubeIcon}>
      YouTube
    </HeaderLink>
  </div>
);

const Section = (props: { title: string; children: ReactNode }) => (
  <>
    <h3 className="my-6 text-lg/[normal] font-bold">{props.title}</h3>
    <div className="grid gap-x-6 gap-y-8 min-[1024px]:grid-cols-2">{props.children}</div>
  </>
);

const ShortcutIsland = (props: { caption: string; children: ReactNode; className?: string }) => (
  <div className={props.className}>
    <h4 className="m-0 mb-2.5 text-base/[normal] font-bold">{props.caption}</h4>
    <div className="rounded-lg border border-(--excalidraw-dialog-border)">{props.children}</div>
  </div>
);

function* intersperse(as: JSX.Element[][], delim: string | null) {
  let first = true;
  for (const x of as) {
    if (!first) yield delim;
    first = false;
    yield x;
  }
}

const upperCaseSingleChars = (str: string) => str.replace(/\b[a-z]\b/, (c) => c.toUpperCase());

const ShortcutKey = (props: { children: ReactNode }) => (
  <kbd
    className="box-border flex items-center rounded-md bg-(--excalidraw-primary-light) p-2 font-[inherit] text-[0.625rem] leading-none break-keep"
    {...props}
  />
);

const Shortcut = ({
  label,
  shortcuts,
  isOr = true,
}: {
  label: string;
  shortcuts: string[];
  isOr?: boolean;
}) => {
  const splitShortcutKeys = shortcuts.map((shortcut) => {
    const keys = shortcut.endsWith("++")
      ? [...shortcut.slice(0, -2).split("+"), "+"]
      : shortcut.split("+");
    return keys.map((key) => <ShortcutKey key={key}>{upperCaseSingleChars(key)}</ShortcutKey>);
  });

  return (
    <div className="flex items-center justify-between gap-x-2 border-b border-(--excalidraw-dialog-border) px-3 py-1.5 text-sm/[normal] last:border-b-0">
      <div>{label}</div>
      <div className="flex shrink-0 items-center gap-x-1">
        {[...intersperse(splitShortcutKeys, isOr ? "or" : null)]}
      </div>
    </div>
  );
};

export const HelpDialog = ({ onClose }: { onClose?: () => void }) => {
  const handleClose = useCallback(() => {
    if (onClose) onClose();
  }, [onClose]);
  const k = getShortcutKey;
  const darwin = isDarwin();
  const firefox = isFirefox();
  // actions/shortcuts: commandPalette is CtrlOrCmd+/ or CtrlOrCmd+Shift+P; searchMenu CtrlOrCmd+F.
  const commandPalette = firefox ? [k("CtrlOrCmd+/")] : [k("CtrlOrCmd+/"), k("CtrlOrCmd+Shift+P")];

  return (
    <Dialog onCloseRequest={handleClose} title="Help" size={960} part="help-dialog">
      <Header />
      <Section title="Keyboard shortcuts">
        <ShortcutIsland className="min-[1024px]:[grid-area:1/1/2/2]" caption="Tools">
          <Shortcut label="Hand (panning tool)" shortcuts={["H"]} />
          <Shortcut label="Selection" shortcuts={["V", "1"]} />
          <Shortcut label="Rectangle" shortcuts={["R", "2"]} />
          <Shortcut label="Diamond" shortcuts={["D", "3"]} />
          <Shortcut label="Ellipse" shortcuts={["O", "4"]} />
          <Shortcut label="Arrow" shortcuts={["A", "5"]} />
          <Shortcut label="Line" shortcuts={["L", "6"]} />
          <Shortcut label="Draw" shortcuts={["P", "7"]} />
          <Shortcut label="Text" shortcuts={["T", "8"]} />
          <Shortcut label="Insert image" shortcuts={["9"]} />
          <Shortcut label="Eraser" shortcuts={["E", "0"]} />
          <Shortcut label="Frame tool" shortcuts={["F"]} />
          <Shortcut label="Laser pointer" shortcuts={["K"]} />
          <Shortcut label="Pick color from canvas" shortcuts={["I", "Shift+S", "Shift+G"]} />
          <Shortcut label="Edit line/arrow points" shortcuts={[k("CtrlOrCmd+Enter")]} />
          <Shortcut label="Edit text / add label" shortcuts={[k("Enter")]} />
          <Shortcut label="Add new line (text editor)" shortcuts={[k("Enter"), k("Shift+Enter")]} />
          <Shortcut
            label="Finish editing (text editor)"
            shortcuts={[k("Esc"), k("CtrlOrCmd+Enter")]}
          />
          <Shortcut
            label="Curved arrow"
            shortcuts={["A", "click", "click", "click"]}
            isOr={false}
          />
          <Shortcut label="Curved line" shortcuts={["L", "click", "click", "click"]} isOr={false} />
          <Shortcut label="Crop image" shortcuts={["double-click", k("Enter")]} isOr={true} />
          <Shortcut
            label="Finish image cropping"
            shortcuts={[k("Enter"), k("Escape")]}
            isOr={true}
          />
          <Shortcut label="Keep selected tool active after drawing" shortcuts={["Q"]} />
          <Shortcut label="Prevent arrow binding" shortcuts={[k("CtrlOrCmd")]} />
          <Shortcut label="Add / Update link for a selected shape" shortcuts={[k("CtrlOrCmd+K")]} />
        </ShortcutIsland>
        <ShortcutIsland className="min-[1024px]:[grid-area:2/1/3/2]" caption="View">
          <Shortcut label="Zoom in" shortcuts={[k("CtrlOrCmd++")]} />
          <Shortcut label="Zoom out" shortcuts={[k("CtrlOrCmd+-")]} />
          <Shortcut label="Reset zoom" shortcuts={[k("CtrlOrCmd+0")]} />
          <Shortcut label="Zoom to fit all elements" shortcuts={["Shift+1"]} />
          <Shortcut label="Zoom to selection" shortcuts={["Shift+2"]} />
          <Shortcut label="Move page up/down" shortcuts={["PgUp/PgDn"]} />
          <Shortcut label="Move page left/right" shortcuts={["Shift+PgUp/PgDn"]} />
          <Shortcut label="Zen mode" shortcuts={[k("Alt+Z")]} />
          <Shortcut label="Snap to objects" shortcuts={[k("Alt+S")]} />
          <Shortcut label="Toggle grid" shortcuts={[k("CtrlOrCmd+'")]} />
          <Shortcut label="View mode" shortcuts={[k("Alt+R")]} />
          <Shortcut label="Toggle light/dark theme" shortcuts={[k("Alt+Shift+D")]} />
          <Shortcut label="Canvas & Shape properties" shortcuts={[k("Alt+/")]} />
          <Shortcut label="Find on canvas" shortcuts={[k("CtrlOrCmd+F")]} />
          <Shortcut label="Command palette" shortcuts={commandPalette} />
        </ShortcutIsland>
        <ShortcutIsland className="min-[1024px]:[grid-area:1/2/3/3]" caption="Editor">
          <Shortcut
            label="Create a flowchart from a generic element"
            shortcuts={[k("CtrlOrCmd+Arrow Key")]}
            isOr={true}
          />
          <Shortcut label="Navigate a flowchart" shortcuts={[k("Alt+Arrow Key")]} isOr={true} />
          <Shortcut
            label="Move canvas"
            shortcuts={[k("Space+drag"), k("Wheel+drag")]}
            isOr={true}
          />
          <Shortcut label="Reset the canvas" shortcuts={[k("CtrlOrCmd+Delete")]} />
          <Shortcut label="Delete" shortcuts={[k("Delete")]} />
          <Shortcut label="Cut" shortcuts={[k("CtrlOrCmd+X")]} />
          <Shortcut label="Copy" shortcuts={[k("CtrlOrCmd+C")]} />
          <Shortcut label="Paste" shortcuts={[k("CtrlOrCmd+V")]} />
          <Shortcut label="Paste as plaintext" shortcuts={[k("CtrlOrCmd+Shift+V")]} />
          <Shortcut label="Select all" shortcuts={[k("CtrlOrCmd+A")]} />
          <Shortcut label="Add element to selection" shortcuts={[k("Shift+click")]} />
          <Shortcut label="Deep select" shortcuts={[k("CtrlOrCmd+click")]} />
          <Shortcut
            label="Deep select within box, and prevent dragging"
            shortcuts={[k("CtrlOrCmd+drag")]}
          />
          {(probablySupportsClipboardBlob() || firefox) && (
            <Shortcut label="Copy to clipboard as PNG" shortcuts={[k("Shift+Alt+C")]} />
          )}
          <Shortcut label="Copy styles" shortcuts={[k("CtrlOrCmd+Alt+C")]} />
          <Shortcut label="Paste styles" shortcuts={[k("CtrlOrCmd+Alt+V")]} />
          <Shortcut
            label="Send to back"
            shortcuts={[darwin ? k("CtrlOrCmd+Alt+[") : k("CtrlOrCmd+Shift+[")]}
          />
          <Shortcut
            label="Bring to front"
            shortcuts={[darwin ? k("CtrlOrCmd+Alt+]") : k("CtrlOrCmd+Shift+]")]}
          />
          <Shortcut label="Send backward" shortcuts={[k("CtrlOrCmd+[")]} />
          <Shortcut label="Bring forward" shortcuts={[k("CtrlOrCmd+]")]} />
          <Shortcut label="Align top" shortcuts={[k("CtrlOrCmd+Shift+Up")]} />
          <Shortcut label="Align bottom" shortcuts={[k("CtrlOrCmd+Shift+Down")]} />
          <Shortcut label="Align left" shortcuts={[k("CtrlOrCmd+Shift+Left")]} />
          <Shortcut label="Align right" shortcuts={[k("CtrlOrCmd+Shift+Right")]} />
          <Shortcut label="Duplicate" shortcuts={[k("CtrlOrCmd+D"), k("Alt+drag")]} />
          <Shortcut label="Lock/unlock selection" shortcuts={[k("CtrlOrCmd+Shift+L")]} />
          <Shortcut label="Undo" shortcuts={[k("CtrlOrCmd+Z")]} />
          <Shortcut
            label="Redo"
            shortcuts={
              isWindows() ? [k("CtrlOrCmd+Y"), k("CtrlOrCmd+Shift+Z")] : [k("CtrlOrCmd+Shift+Z")]
            }
          />
          <Shortcut label="Group selection" shortcuts={[k("CtrlOrCmd+G")]} />
          <Shortcut label="Ungroup selection" shortcuts={[k("CtrlOrCmd+Shift+G")]} />
          <Shortcut label="Flip horizontal" shortcuts={[k("Shift+H")]} />
          <Shortcut label="Flip vertical" shortcuts={[k("Shift+V")]} />
          <Shortcut label="Show stroke color picker" shortcuts={[k("S")]} />
          <Shortcut label="Show background color picker" shortcuts={[k("G")]} />
          <Shortcut label="Show font picker" shortcuts={[k("Shift+F")]} />
          <Shortcut label="Decrease font size" shortcuts={[k("CtrlOrCmd+Shift+<")]} />
          <Shortcut label="Increase font size" shortcuts={[k("CtrlOrCmd+Shift+>")]} />
        </ShortcutIsland>
      </Section>
    </Dialog>
  );
};

export const HelpButton = (props: { onClick?(): void }) => (
  <button
    className="box-border flex size-9 cursor-pointer items-center justify-center rounded-lg border-none bg-(--excalidraw-surface-low) p-2.5 font-(family-name:--excalidraw-ui-font) text-(--excalidraw-text) shadow-[0_0_0_1px_var(--excalidraw-surface-lowest)] hover:bg-(--excalidraw-surface-high) active:shadow-[0_0_0_1px_var(--excalidraw-brand-active)] [&_svg]:size-4"
    onClick={props.onClick}
    type="button"
    title="Help — ?"
    aria-label="Help"
    data-kesai-trigger=""
    data-kesai-open-key="Shift+?"
  >
    {HelpIcon}
  </button>
);

/** "?" toggles the dialog, as in the editor (ignored while typing in a field). */
export function useHelpDialogShortcut(toggle: () => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (event.key === "?" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        toggle();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [toggle]);
}

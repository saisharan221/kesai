import {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useState,
} from "react";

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
// Source: packages/excalidraw/components/Dialog.tsx, Modal.tsx and Island.tsx, with their SCSS
// (Dialog.scss, Modal.scss, Island.scss) as Tailwind classes over CSS variables.
// Made standalone: no app state or Jotai (the dialog no longer closes the library menu), no
// i18n (English inlined), a viewport media query in place of the editor's device context, and
// a portal on document.body in place of the editor's portal container.
// Fixed, otherwise Excalidraw's own code:
// - dialog-named / aria-dialog-name: the title's id comes from useId and the dialog's
//   aria-labelledby points at it. In the original they don't match ("dialog-title" vs
//   "<editor id>-dialog-title"), so the dialog has no accessible name.
// - open-focuses-first: opening focuses the first control (see the effect below).
// Line heights are "normal" and the close button keeps the browser's default padding, as in the
// original (which sets neither); Tailwind's preflight and text-* utilities would change both.

import { createPortal } from "react-dom";
import { CloseIcon } from "./excalidraw-icons";

export type DialogSize = number | "small" | "regular" | "wide" | undefined;

export interface DialogProps {
  children: ReactNode;
  className?: string;
  size?: DialogSize;
  onCloseRequest(): void;
  title: ReactNode | false;
  autofocus?: boolean;
  closeOnClickOutside?: boolean;
  /** Test hook: `data-kesai-part` on the dialog root. */
  part?: string;
}

function getDialogSize(size: DialogSize): number {
  if (size && typeof size === "number") return size;
  switch (size) {
    case "small":
      return 550;
    case "wide":
      return 1024;
    default:
      return 800;
  }
}

// The editor's mobile breakpoint: narrower than 730px, or a landscape phone.
const MOBILE_QUERY = "(max-width: 729.98px), (max-height: 499.98px) and (max-width: 999.98px)";

function useIsMobile() {
  const [mobile, setMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const update = () => setMobile(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return mobile;
}

// Same selector as the original utils.queryFocusableElements.
function queryFocusableElements(container: HTMLElement | null) {
  const elements = container?.querySelectorAll<HTMLElement>(
    "button, a, input, select, textarea, div[tabindex], label[tabindex]",
  );
  return elements
    ? Array.from(elements).filter((el) => el.tabIndex > -1 && !(el as HTMLInputElement).disabled)
    : [];
}

export const Dialog = (props: DialogProps) => {
  const [islandNode, setIslandNode] = useState<HTMLDivElement | null>(null);
  const [lastActiveElement] = useState(() =>
    typeof document === "undefined" ? null : document.activeElement,
  );
  const titleId = useId();
  const isFullscreen = useIsMobile();

  useEffect(() => {
    if (!islandNode) return;
    const focusableElements = queryFocusableElements(islandNode);
    const timer = setTimeout(() => {
      if (focusableElements.length > 0 && props.autofocus !== false) {
        // Fix (open-focuses-first): focus the first control other than the close button. The
        // original took focusableElements[1] unconditionally, so on desktop, where there is no
        // close button, it skipped the first control.
        const first = focusableElements.find((el) => !el.hasAttribute("data-dialog-close"));
        (first ?? focusableElements[0])?.focus();
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const focusable = queryFocusableElements(islandNode);
      const currentIndex = focusable.indexOf(document.activeElement as HTMLElement);
      if (currentIndex === 0 && event.shiftKey) {
        focusable[focusable.length - 1]?.focus();
        event.preventDefault();
      } else if (currentIndex === focusable.length - 1 && !event.shiftKey) {
        focusable[0]?.focus();
        event.preventDefault();
      }
    };
    islandNode.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      islandNode.removeEventListener("keydown", handleKeyDown);
    };
  }, [islandNode, props.autofocus]);

  const onClose = () => {
    (lastActiveElement as HTMLElement | null)?.focus?.();
    props.onCloseRequest();
  };

  return (
    <Modal
      className={[props.className, isFullscreen ? "group/fullscreen" : ""].join(" ")}
      fullscreen={isFullscreen}
      labelledBy={titleId}
      maxWidth={getDialogSize(props.size)}
      onCloseRequest={onClose}
      closeOnClickOutside={props.closeOnClickOutside}
      part={props.part}
    >
      {/* Island; inside a modal it drops its own border, shadow and radius (Modal.scss). */}
      <div ref={setIslandNode} className="relative box-border bg-(--excalidraw-island-bg) p-10">
        {props.title && (
          <h2
            id={titleId}
            className="m-0 mb-6 border-b border-(--excalidraw-dialog-border) pb-3 text-left text-xl/[normal] font-bold"
          >
            <span>{props.title}</span>
          </h2>
        )}
        {isFullscreen && (
          <button
            className="absolute top-5 right-5 m-0 cursor-pointer border-0 px-1.5 py-px bg-transparent leading-none text-(--excalidraw-gray-40) hover:text-(--excalidraw-gray-60) active:text-(--excalidraw-gray-40) [&_svg]:size-6"
            onClick={onClose}
            title="Close"
            aria-label="Close"
            data-dialog-close=""
            type="button"
          >
            {CloseIcon}
          </button>
        )}
        <div className={isFullscreen ? "mt-7 h-[calc(100%-28px)]" : undefined}>
          {props.children}
        </div>
      </div>
    </Modal>
  );
};

const Modal = (props: {
  className?: string;
  children: ReactNode;
  maxWidth?: number;
  onCloseRequest(): void;
  labelledBy: string;
  closeOnClickOutside?: boolean;
  fullscreen: boolean;
  part?: string;
}) => {
  const { closeOnClickOutside = true } = props;
  if (typeof document === "undefined") return null;

  const handleKeydown = (event: ReactKeyboardEvent) => {
    if (event.key === "Escape") {
      event.nativeEvent.stopImmediatePropagation();
      event.stopPropagation();
      props.onCloseRequest();
    }
  };

  return createPortal(
    <div
      className={[
        "excalidraw-ui fixed inset-0 z-[1000] flex flex-col items-center justify-center overflow-auto font-(family-name:--excalidraw-ui-font) leading-[normal] text-(--excalidraw-text) select-text",
        props.fullscreen ? "p-0" : "p-10",
        props.className ?? "",
      ].join(" ")}
      role="dialog"
      aria-modal="true"
      onKeyDown={handleKeydown}
      aria-labelledby={props.labelledBy}
      data-kesai-part={props.part}
    >
      <div
        className="fixed inset-0 z-[1] animate-[excalidraw-fade-in_0.1s_linear_forwards] bg-[rgba(18,18,18,0.2)] motion-reduce:animate-none"
        onClick={closeOnClickOutside ? props.onCloseRequest : undefined}
        aria-hidden="true"
      />
      <div
        className={[
          "relative z-[2] box-border w-full max-w-(--max-width) overflow-y-auto bg-(--excalidraw-island-bg) opacity-0 animate-[excalidraw-content-in_0.025s_ease-out_forwards] focus:outline-none motion-reduce:animate-none motion-reduce:opacity-100",
          props.fullscreen
            ? "absolute inset-0 max-w-full rounded-none border-0"
            : "max-h-full rounded-xl border border-(--excalidraw-dialog-border) shadow-(--excalidraw-modal-shadow)",
        ].join(" ")}
        style={{ "--max-width": `${props.maxWidth}px` } as CSSProperties}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the original makes the scroll area focusable
        tabIndex={0}
      >
        {props.children}
      </div>
    </div>,
    document.body,
  );
};

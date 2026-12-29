// Messages between a scene and the page that frames it. The frame is sandboxed, so neither side has
// an origin to check; both check the message's own `source` and the window that it came from.

import { nearest } from "./scenes/nearest";

export interface PageMessage {
  theme?: "light" | "dark";
  /** Outline this part, or nothing. */
  highlight?: string | null;
  /** Dress the booking page as this business (scenes/brands.ts). */
  brand?: string;
  /** A key pressed on the page for the scene, such as "ArrowRight". */
  press?: string;
}

export type SceneReport =
  | { type: "ready"; scene: string }
  | { type: "point" | "take"; scene: string; part: string | null }
  /** What a live region in the scene has just said. */
  | { type: "say"; scene: string; text: string };

export const framed = window.parent !== window;

export function tell(report: SceneReport) {
  if (framed) window.parent.postMessage({ source: "kesai-scene", ...report }, "*");
}

export function listen(handler: (message: PageMessage) => void) {
  const receive = (e: MessageEvent) => {
    if (e.source !== window.parent) return;
    const data = e.data as ({ source?: string } & PageMessage) | null;
    if (data?.source === "kesai-page") handler(data);
  };
  window.addEventListener("message", receive);
  return () => window.removeEventListener("message", receive);
}

/**
 * Parts move focus as they work (a board follows the card it moves). Until someone uses the frame
 * itself, that would pull focus out of the page around it, so those calls do nothing.
 */
export function keepFocusOnPage() {
  if (!framed) return;
  let used = false;
  const use = (e: Event) => {
    if (e.isTrusted) used = true;
  };
  document.addEventListener("pointerdown", use, true);
  document.addEventListener("keydown", use, true);
  const focus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (options) {
    if (used) focus.call(this, options);
  };
}

/**
 * The browser's own scrollIntoView moves the page around the frame too, so outlining a part or
 * moving a card would pull the page from under the pointer. Here only the screen's insides scroll.
 */
export function scrollInsideOnly() {
  if (!framed) return;
  Element.prototype.scrollIntoView = function (options) {
    const toTop = typeof options === "object" ? options.block === "start" : options !== false;
    for (let box = this.parentElement; box; box = box.parentElement) {
      const el = this.getBoundingClientRect();
      const page = box === document.documentElement;
      const at = page ? { left: 0, top: 0 } : box.getBoundingClientRect();
      const top = at.top + box.clientTop;
      const left = at.left + box.clientLeft;
      box.scrollTop += toTop
        ? el.top - top
        : nearest(el.top, el.bottom, top, top + box.clientHeight);
      box.scrollLeft += nearest(el.left, el.right, left, left + box.clientWidth);
    }
  };
}

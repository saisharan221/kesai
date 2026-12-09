// ?embed: tell the framing page where the part really is, so its frame crops to the part as drawn
// here (not to where it sat on the captured screen). The rect is the union of every marked part
// root (data-kesai-part, an open menu or dialog included), the popover around it, and the trigger
// beside it. It is sent once it holds still, again if it changes while things settle, and again
// after the frame resizes. It stops at the visitor's first click or key, so using the part never
// moves the frame under them.

type Rect = { x: number; y: number; w: number; h: number; modal: boolean };

/** Gap to a trigger that still counts as "its menu is right there". */
const NEAR = 80;
/** How long to keep watching for changes after the first report, or after a resize. */
const WATCH_MS = 5000;
const OVERLAY =
  '[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"],[data-radix-popper-content-wrapper]';

const visible = (el: Element) => {
  const r = el.getBoundingClientRect();
  const s = getComputedStyle(el);
  return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none";
};
const fills = (r: DOMRect) => r.width >= innerWidth - 1 && r.height >= innerHeight - 1;

/** A dialog root that is only a see-through full-screen layer: its panel, not the backdrop. */
function panels(el: Element, depth = 0): Element[] {
  const bg = getComputedStyle(el).backgroundColor;
  if (depth > 3 || !fills(el.getBoundingClientRect()) || bg !== "rgba(0, 0, 0, 0)") return [el];
  const inside = [...el.children].filter(
    (c) => c.getAttribute("aria-hidden") !== "true" && visible(c),
  );
  return inside.length ? inside.flatMap((c) => panels(c, depth + 1)) : [el];
}

/** The outermost popover or dialog around the part that is still smaller than the screen. */
function surface(el: Element): Element {
  let out = el;
  for (let n = el.parentElement; n; n = n.parentElement) {
    if (n.matches(OVERLAY) && !fills(n.getBoundingClientRect())) out = n;
  }
  return out;
}

/** A dialog over a backdrop: one that says so, or sits in the middle of the screen. */
function isModal(el: Element) {
  const dialog = el.closest('[role="dialog"],[role="alertdialog"]');
  if (!dialog) return false;
  if (dialog.matches('[aria-modal="true"],[role="alertdialog"]')) return true;
  const r = el.getBoundingClientRect();
  return r.width > 240 && Math.abs(r.left + r.width / 2 - innerWidth / 2) < 4;
}

function roots(): Element[] {
  return [...document.querySelectorAll("[data-kesai-part]")]
    .filter(visible)
    .flatMap((el) => panels(surface(el)));
}

const union = (rects: DOMRect[]) => {
  const x = Math.min(...rects.map((r) => r.left));
  const y = Math.min(...rects.map((r) => r.top));
  return new DOMRect(
    x,
    y,
    Math.max(...rects.map((r) => r.right)) - x,
    Math.max(...rects.map((r) => r.bottom)) - y,
  );
};

export function partRect(): Rect | null {
  const parts = roots();
  if (!parts.length) return null;
  let box = union(parts.map((el) => el.getBoundingClientRect()));
  const modal = parts.some(isModal);
  // A dialog's trigger is behind its backdrop, and a full-height drawer needs no help.
  if (!modal && box.height < innerHeight - 1) {
    const near = [...document.querySelectorAll("[data-kesai-trigger]")]
      .filter(visible)
      .map((el) => el.getBoundingClientRect())
      .filter(
        (t) =>
          Math.max(t.left - box.right, box.left - t.right) <= NEAR &&
          Math.max(t.top - box.bottom, box.top - t.bottom) <= NEAR,
      );
    if (near.length) box = union([box, ...near]);
  }
  return {
    x: Math.round(box.x),
    y: Math.round(box.y),
    w: Math.round(box.width),
    h: Math.round(box.height),
    modal,
  };
}

/** A part below the fold of its scrolling demo page is scrolled up into view. */
function reveal() {
  const rect = partRect();
  const el = roots()[0];
  if (!rect || !el) return;
  const by = Math.min(rect.y + rect.h - (innerHeight - 12), rect.y - 12);
  if (rect.y + rect.h <= innerHeight || by <= 0) return;
  let scroller: Element = document.scrollingElement ?? document.documentElement;
  for (let n = el.parentElement; n; n = n.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight) {
      scroller = n;
      break;
    }
  }
  scroller.scrollTop += by;
}

/** Post `ready` with the part's rect to the framing page, and keep it current while it settles. */
export function reportFrame(part: string): () => void {
  let timer = 0;
  let until = 0;
  let last = "";
  let sent: string | null = null;
  let samples = 0;
  const tick = () => {
    reveal();
    const rect = partRect();
    const key = JSON.stringify(rect);
    samples += 1;
    // Two samples alike (or two seconds of motion) before the page is told.
    if ((key === last && (rect || samples > 10)) || samples > 20) {
      if (key !== sent) {
        sent = key;
        window.parent.postMessage({ source: "kesai-kit", part, ready: true, rect }, "*");
      }
    }
    last = key;
    if (Date.now() > until) window.clearInterval(timer);
  };
  const watch = () => {
    window.clearInterval(timer);
    until = Date.now() + WATCH_MS;
    samples = 0;
    timer = window.setInterval(tick, 100);
  };
  const stop = (e: Event) => {
    if (!e.isTrusted) return;
    window.clearInterval(timer);
    window.removeEventListener("resize", watch);
  };
  window.addEventListener("resize", watch);
  window.addEventListener("pointerdown", stop, true);
  window.addEventListener("keydown", stop, true);
  watch();
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("resize", watch);
    window.removeEventListener("pointerdown", stop, true);
    window.removeEventListener("keydown", stop, true);
  };
}

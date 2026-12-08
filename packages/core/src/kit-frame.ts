// Where a live kit preview looks inside its demo: the part's rect (as the demo reports it) plus a
// little room. The poster capture (tools/kits/proof/posters.ts) and the page that frames the live
// demo (apps/web PartHero) both use this, so the picture and the running kit line up to the pixel.

/** The part's box inside the demo's own viewport, in px. */
export type KitRect = { x: number; y: number; w: number; h: number; modal?: boolean };

/** Room kept around the reported part, in real px. */
export const KIT_PAD = 12;
/** Around a dialog: enough of its backdrop that it reads as a dialog, not a thick border. */
export const KIT_MODAL_PAD = 32;
/** Tallest the preview gets; a taller part shows its top and fades out at the bottom. */
export const KIT_MAX_H = 720;
/** A part only this much over that is scaled down to show whole instead. */
export const KIT_FIT_OVER = 1.15;
/** Below this preview width the phone layout is shown. */
export const KIT_NARROW = 640;
/** The widest the page's preview column gets (desktop). */
export const KIT_DESKTOP_WIDTH = 1024;
/** The preview column on a 390px phone: the demo's width in the phone layout. */
export const KIT_PHONE_WIDTH = 350;
/** Phone layout: the demo's viewport height, so dialogs and sheets have room to open. */
export const KIT_PHONE_VIEWPORT_H = 900;
/** Widest the phone viewport grows (then scales down) for a part wider than the column. */
export const KIT_PHONE_VIEWPORT_MAX_W = 1280;

export type KitMode = "desktop" | "phone";

export interface KitFrame {
  /** The demo's viewport. */
  vw: number;
  vh: number;
  /** The shown area inside that viewport. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** The most CSS px the preview is drawn wide (it scales down with a narrower column). */
  width: number;
  /** The part goes on below what is shown. */
  clipped: boolean;
}

export function kitFrame(
  rect: KitRect,
  viewport: { vw: number; vh: number },
  mode: KitMode,
): KitFrame {
  const { vw, vh } = viewport;
  const pad = rect.modal ? KIT_MODAL_PAD : KIT_PAD;
  // Padding never pushes a part that fits past the tallest preview.
  const padY = Math.max(0, Math.min(pad, (KIT_MAX_H - rect.h) / 2));
  const x = Math.max(0, Math.floor(rect.x - pad));
  const y = Math.max(0, Math.floor(rect.y - padY));
  const w = Math.max(1, Math.min(vw, Math.ceil(rect.x + rect.w + pad)) - x);
  const full = Math.max(1, Math.min(vh, Math.ceil(rect.y + rect.h + padY)) - y);
  const column = mode === "phone" ? KIT_PHONE_WIDTH : KIT_DESKTOP_WIDTH;
  let scale = Math.min(1, column / w);
  const over = (full * scale) / KIT_MAX_H;
  if (over > 1 && over <= KIT_FIT_OVER) scale /= over;
  const h = Math.min(full, Math.floor(KIT_MAX_H / scale + 0.01));
  return {
    vw,
    vh,
    x,
    y,
    w,
    h,
    width: Math.round(w * scale),
    clipped: h < full || rect.y + rect.h > vh,
  };
}

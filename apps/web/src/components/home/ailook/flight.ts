// What a habit put on the screen is pulled into its switch, and comes back out of it. Each scrap is
// a copy that flies above everything, so the screen can close up behind it right away.

/** Something on the screen, and where it is. */
export interface Scrap {
  el: HTMLElement;
  box: DOMRect;
}

const LASTS = 620;
const APART = 16;
const STEPS = 16;

/** The scraps of a habit that can be seen on the screen. */
export function scrapsOf(screen: HTMLElement, habit: string): Scrap[] {
  const { bottom } = screen.getBoundingClientRect();
  return [...screen.querySelectorAll<HTMLElement>(`[data-scrap="${habit}"]`)]
    .map((el) => ({ el, box: el.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && box.top < bottom - 4);
}

/** What a copy no longer gets from what it was in. */
const TAKEN = ["--tone", "--soft", "--ink"];

/** Lets one fly between its place and the mouth of its switch. */
function fly(air: HTMLElement, { el, box }: Scrap, mouth: { x: number; y: number }, n: number) {
  const from = air.getBoundingClientRect();
  const copy = el.cloneNode(true) as HTMLElement;
  const look = getComputedStyle(el);
  for (const name of TAKEN) copy.style.setProperty(name, look.getPropertyValue(name));
  copy.dataset.here = "";
  Object.assign(copy.style, {
    position: "absolute",
    inset: "auto",
    left: `${box.left - from.left}px`,
    top: `${box.top - from.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    margin: "0",
    font: look.font,
    letterSpacing: look.letterSpacing,
    borderRadius: look.borderRadius,
    backgroundImage: look.backgroundImage,
    whiteSpace: "nowrap",
    visibility: "visible",
  });
  air.append(copy);
  const dx = mouth.x - (box.left + box.width / 2);
  const dy = mouth.y - (box.top + box.height / 2);
  const small = Math.min(16 / box.width, 16 / box.height, 0.7);
  const turn = (n % 2 ? 1 : -1) * (10 + ((n * 37) % 34));
  const frames = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    // It is picked up first, then falls faster and faster, straight down at the end.
    const up = Math.sin(Math.min(t / 0.32, 1) * Math.PI);
    const p = t < 0.16 ? 0 : ((t - 0.16) / 0.84) ** 2;
    const x = 2 * (1 - p) * p * dx * 0.85 + p * p * dx;
    const y = 2 * (1 - p) * p * dy * 0.2 + p * p * dy;
    const size = 1 + (small - 1) * p ** 0.9 + up * Math.min(0.06, 10 / box.width);
    return {
      transform: `translate(${x}px, ${y - up * 9}px) rotate(${turn * p}deg) scale(${size})`,
      opacity: p > 0.94 ? 0 : 1,
    };
  });
  return { copy, frames };
}

/** All of a habit's scraps, into its switch or `back` out of it. Returns how to stop them. */
export function flight(
  air: HTMLElement,
  scraps: readonly Scrap[],
  slot: DOMRect,
  back: boolean,
): () => void {
  // The knob is at the top while a habit is on: the slot is open at the other end.
  const mouth = { x: slot.left + slot.width / 2, y: slot.top + slot.height * (back ? 0.72 : 0.28) };
  const stops = scraps.map((scrap, n) => {
    const { copy, frames } = fly(air, scrap, mouth, n);
    if (back) scrap.el.style.visibility = "hidden";
    const done = () => {
      copy.remove();
      scrap.el.style.visibility = "";
    };
    const move = copy.animate(back ? frames.reverse() : frames, {
      duration: LASTS,
      delay: Math.min(n * APART, 220),
      fill: "both",
    });
    move.onfinish = done;
    return () => {
      move.cancel();
      done();
    };
  });
  return () => {
    for (const stop of stops) stop();
  };
}

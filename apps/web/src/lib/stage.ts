// A preview's stage on a phone. The whole 768px page would come out at under half its size there,
// so the picture goes in close on the component, and the live preview lays itself out for a phone.
// All of it is CSS in the stage's own width (container query units), so the server's HTML has the
// geometry the running page ends up with. `stage-room` and `stage-picture` in styles/app.css
// switch to these values on a narrow stage. For the comparison tiles and the component page.
import { type CompareEntry, THUMB_CAPTURE_WIDTH, VIEW_WIDTH } from "@cc/core";
import type { RunsOff } from "./collage.ts";

/** Up to this width a stage is a phone's: 26rem, as in styles/app.css. */
export const PHONE_STAGE = 416;

/** Room left and right of a component that has to shrink to fit (CSS px, each side). */
const SIDE_ROOM = 12;

/** One px of a phone's page, on a stage that keeps `inset` px free on each side. */
export function phonePx(inset = 0): string {
  return `min(1px, (100cqw - ${2 * inset}px) / ${VIEW_WIDTH.phone})`;
}

/** Room above and below the component (CSS px): below it is where "Try it" sits. */
const ABOVE = 24;
const BELOW = 48;
/** How far above the middle of the stage that puts the component. */
export const CLOSE_LIFT = (BELOW - ABOVE) / 2;

/**
 * The desktop capture, close up: the component in the middle at the size a phone's page has here,
 * or smaller when it is wider than that, unless it `from` one point runs off the stage. `centre`
 * is the middle of the stage, from its top.
 */
export function closeUp(
  { left, top, width, height }: NonNullable<CompareEntry["content"]>,
  {
    inset = 0,
    centre = "50%",
    lift = CLOSE_LIFT,
    from,
  }: { inset?: number; centre?: string; lift?: number; from?: RunsOff } = {},
): Record<`--${string}`, string> {
  const px = "var(--close-px)";
  const middle = `${centre} - ${lift}px - ${top + height / 2} * ${px}`;
  const side = inset + SIDE_ROOM;
  return {
    "--close-px": from
      ? phonePx(inset)
      : `min(${phonePx(inset)}, (100cqw - ${2 * side}px) / ${width})`,
    "--close-width": `calc(${THUMB_CAPTURE_WIDTH} * ${px})`,
    "--close-left":
      from === "start"
        ? `calc(${side}px - ${left} * ${px})`
        : `calc(50% - ${left + width / 2} * ${px})`,
    // One that is taller than the stage starts below its room instead, so its top is never cut.
    "--close-top": `max(${ABOVE}px - ${top} * ${px}, ${middle})`,
    "--close-height": `clamp(7.5rem, ${height} * ${px} + ${ABOVE + BELOW}px, 30rem)`,
  };
}

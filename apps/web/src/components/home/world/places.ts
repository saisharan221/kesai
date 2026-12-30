// The landscape behind the home page: real product screens from Kesai's library, each lying on its
// own piece of land. The first three are the ones the page looks at closely (studies.ts). Places are
// counted from the first of them, the way the camera looks: so far ahead, so far to the right.
import { STUDIES } from "../studies.ts";

/** A camera: how far it is turned to the right and tilted up from looking straight down (radians),
    and how far it is from what it looks at. */
export interface Camera {
  turn: number;
  tilt: number;
  away: number;
}

/** Over a study. */
export const CLOSE: Camera = { turn: 0.35, tilt: 0.66, away: 1500 };
/** High up beside the page's first words, and which place it looks at from there. */
export const HIGH: Camera & { ahead: number; right: number } = {
  turn: 0.35,
  tilt: 0.99,
  away: 3300,
  ahead: 1660,
  right: 420,
};

/** Where a place is on the ground. */
export const place = (ahead: number, right: number) => ({
  x: ahead * Math.sin(CLOSE.turn) + right * Math.cos(CLOSE.turn),
  y: -ahead * Math.cos(CLOSE.turn) + right * Math.sin(CLOSE.turn),
});

/** Every screen is this large, in its own pixels. */
export const SCREEN = { w: 1440, h: 900 };

/** Where the screens lie. The captures are in tools/sites/content, by the same names. */
export const SCREENS = [
  { capture: "plane/work-items", ahead: 0, right: 0, scale: 0.62 },
  { capture: "umami/overview", ahead: 930, right: 170, scale: 0.62 },
  { capture: "calcom/booker", ahead: 1800, right: 60, scale: 0.62 },
  { capture: "medusa/order", ahead: 1290, right: 1330, scale: 0.62 },
  { capture: "twenty/opportunities", ahead: 2660, right: 190, scale: 0.64 },
  { capture: "excalidraw/canvas", ahead: 2190, right: 1210, scale: 0.6 },
  { capture: "plane/board", ahead: 400, right: 1220, scale: 0.58 },
  { capture: "langfuse/traces", ahead: 3560, right: 60, scale: 0.62 },
  { capture: "rocketchat/room", ahead: 3090, right: 1330, scale: 0.62 },
  { capture: "docmost/editor", ahead: 3980, right: 1210, scale: 0.6 },
  { capture: "calcom/event-types", ahead: 1740, right: 2470, scale: 0.6 },
  { capture: "infisical/secrets", ahead: 2640, right: 2390, scale: 0.62 },
  { capture: "documenso/fields", ahead: 3560, right: 2480, scale: 0.6 },
  { capture: "medusa/product", ahead: 4480, right: 2360, scale: 0.6 },
  { capture: "twenty/people", ahead: 4460, right: 170, scale: 0.6 },
  { capture: "umami/website-settings", ahead: 760, right: 2440, scale: 0.6 },
] as const;

/** The small pictures of all of them, in one: this many side by side, each this wide (px). */
export const ATLAS = { across: 4, w: 576, h: 360, gap: 16 };

/** Every screen's middle and half its size on the ground. */
export const PLATES = SCREENS.map(({ ahead, right, scale }) => ({
  ...place(ahead, right),
  w: (SCREEN.w * scale) / 2,
  h: (SCREEN.h * scale) / 2,
}));

/** The lens over each study, from the middle of its screen. */
export const LENSES = STUDIES.map(({ part, lens }, i) => {
  const scale = (SCREENS[i]?.scale ?? 1) * (SCREEN.w / part.w);
  return {
    x: (lens.x - part.x - part.w / 2) * scale,
    y: (lens.y - part.y - part.h / 2) * scale,
    w: (lens.w * scale * lens.zoom) / 2,
    h: (lens.h * scale * lens.zoom) / 2,
    zoom: lens.zoom,
  };
});

/** Rocks between them: ahead, right, two radii, turn, height. */
const ROCKS = [
  [-330, 700, 70, 50, 0.4, 1.3],
  [560, -520, 74, 46, -0.3, 1.26],
  [1500, -400, 76, 50, 0.4, 1.28],
  [2460, -620, 90, 60, 0, 1.3],
  [900, -1300, 120, 80, 0.3, 1.32],
  [1900, -1400, 120, 90, -0.3, 1.32],
  [3300, -760, 130, 90, 0.2, 1.34],
  [860, 2100, 110, 80, 0.2, 1.34],
] as const;

const glsl = (n: number) => (Number.isInteger(n) ? `${n}.` : n.toFixed(4));

/** The same as GLSL, for shaders.ts. */
export const PLATES_GLSL = `const int PLATES = ${PLATES.length};
const vec4 PLATE[PLATES] = vec4[PLATES](${PLATES.map(
  (p) => `vec4(${[p.x, p.y, p.w, p.h].map(glsl).join(", ")})`,
).join(", ")});`;

export const ROCKS_GLSL = ROCKS.map(([ahead, right, a, b, turn, height]) => {
  const { x, y } = place(ahead, right);
  return `h += ${glsl(height)} * hill(q, ${[x, y, a, b, turn].map(glsl).join(", ")});`;
}).join("\n  ");

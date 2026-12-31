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
  away: 2700,
  ahead: 1680,
  right: 260,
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
  { capture: "umami/overview", ahead: 1210, right: 220, scale: 0.62 },
  { capture: "calcom/booker", ahead: 2340, right: 80, scale: 0.62 },
  { capture: "medusa/order", ahead: 1680, right: 1730, scale: 0.62 },
  { capture: "twenty/opportunities", ahead: 3460, right: 250, scale: 0.64 },
  { capture: "excalidraw/canvas", ahead: 2850, right: 1570, scale: 0.6 },
  { capture: "plane/board", ahead: 520, right: 1590, scale: 0.58 },
  { capture: "langfuse/traces", ahead: 4630, right: 80, scale: 0.62 },
  { capture: "rocketchat/room", ahead: 4020, right: 1730, scale: 0.62 },
  { capture: "calcom/event-types", ahead: 2260, right: 3210, scale: 0.6 },
  { capture: "infisical/secrets", ahead: 3430, right: 3110, scale: 0.62 },
  { capture: "umami/website-settings", ahead: 990, right: 3170, scale: 0.6 },
] as const;

/** The small pictures of all of them, in one: this many side by side, each this wide (px). */
export const ATLAS = { across: 4, w: 576, h: 360, gap: 16 };

/** Every screen's middle and half its size on the ground. */
export const PLATES = SCREENS.map(({ ahead, right, scale }) => ({
  ...place(ahead, right),
  w: (SCREEN.w * scale) / 2,
  h: (SCREEN.h * scale) / 2,
}));

/** What comes out of the three screens: each piece's middle, from that of its screen, and half its
    size. Then the middle and half the size of all of them (`around`), how far to the right and down
    the `first` one is, and what a phone looks at. */
export const PIECES = STUDIES.map(({ part, pieces, out, look }, i) => {
  const scale = (SCREENS[i]?.scale ?? 1) * (SCREEN.w / part.w);
  const at = (x: number, y: number) => ({
    x: (x - part.x - part.w / 2) * scale,
    y: (y - part.y - part.h / 2) * scale,
  });
  const [left, top] = [0, 1].map((n) => Math.min(...pieces.map((p) => p[n] as number)));
  const [right, bottom] = [0, 1].map((n) =>
    Math.max(...pieces.map((p) => (p[n] as number) + (p[n + 2] as number))),
  );
  const [a, b] = [at(left as number, top as number), at(right as number, bottom as number)];
  const cut = pieces.map(([x, y, w, h]) => ({
    ...at(x + w / 2, y + h / 2),
    w: (w * scale) / 2,
    h: (h * scale) / 2,
  }));
  return {
    pieces: cut,
    around: [(a.x + b.x) / 2, (a.y + b.y) / 2, (b.x - a.x) / 2, (b.y - a.y) / 2] as const,
    first: Math.min(...cut.map((p) => p.x + p.y)),
    out: { ...out, round: out.round * scale },
    look: at(look[0], look[1]),
  };
});
export const MOST_PIECES = Math.max(...PIECES.map((s) => s.pieces.length));

/** Rocks between them: ahead, right, two radii, turn, height. */
const ROCKS = [
  [-430, 910, 70, 50, 0.4, 1.3],
  [730, -680, 74, 46, -0.3, 1.26],
  [1950, -520, 76, 50, 0.4, 1.28],
  [3200, -810, 90, 60, 0, 1.3],
  [1170, -1690, 120, 80, 0.3, 1.32],
  [2470, -1820, 120, 90, -0.3, 1.32],
  [4290, -990, 130, 90, 0.2, 1.34],
  [1120, 2730, 110, 80, 0.2, 1.34],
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

// Draws the sea of shaders.ts on a canvas (WebGL2, no library) and keeps it alive: the water opens
// when it starts, the shores move a little, and looking from another place shows how deep it is.
import {
  animate,
  type Box,
  density,
  openCanvas,
  program,
  surveyor,
} from "../../src/components/home/world/gl.ts";
import { RELIEF, SURVEY } from "./shaders.ts";

export interface Relief {
  /** Something was set down on the water here (client coordinates): the shores around it answer. */
  ripple: (x: number, y: number) => void;
  stop: () => void;
}

export interface ReliefOptions {
  /** The app's screen, the window onto this sea. Everything is placed from its top left corner. */
  screen: HTMLElement;
  /** Called when the browser takes the canvas away again. */
  onLost?: () => void;
  /**
   * One picture and no motion, at this pixel ratio: how scripts/sea-pictures.ts makes the ones for
   * phones and for people who asked for less motion.
   */
  still?: number;
  /** The glass around the app's screen and how round the screen is (px), as in hero.css. */
  glass?: { rim: number; round: number };
}

/** How long the sea takes to open (ms). */
const OPENS = 2300;
/** Room around the canvas for shadows and for looking from the side (px). */
const MARGIN = 72;
/** How far the deepest sheet can move against the land: per sheet, in px. */
const LOOK = { x: 1.7, y: 1.1, scroll: 0.0045 };
const GLASS = { rim: 8, round: 20 };
const DROPS = 3;
/** A part comes down for this long before it touches the water (s). */
const FALLS = 0.14;
/** Long past: a drop nobody sees any more. */
const OVER = 99;

export function startRelief(canvas: HTMLCanvasElement, opt: ReliefOptions): Relief | null {
  const gl = openCanvas(canvas, opt.still !== undefined);
  if (!gl) return null;
  const survey = program(gl, SURVEY);
  const relief = program(gl, RELIEF);
  if (!survey || !relief) return null;
  const map = surveyor(gl, survey);

  // Where everything is, and the survey of the part that shows.
  let size = { w: 0, h: 0, dpr: 1 };
  let origin = { x: 0, y: 0 };
  let screen = { w: 0, h: 0 };
  let surveyed = "";
  let detail = 1;
  let mapped: Box = [0, 0, 1, 1];
  const measure = () => {
    const c = canvas.getBoundingClientRect();
    const s = opt.screen.getBoundingClientRect();
    if (c.width === 0 || c.height === 0) return;
    const dpr = opt.still ?? density(c.width, c.height, detail);
    size = { w: c.width, h: c.height, dpr };
    origin = { x: s.left - c.left, y: s.top - c.top };
    screen = { w: s.width, h: s.height };
    canvas.width = Math.round(c.width * dpr);
    canvas.height = Math.round(c.height * dpr);
    const box: Box = [
      -origin.x - MARGIN,
      -origin.y - MARGIN,
      c.width + 2 * MARGIN,
      c.height + 2 * MARGIN,
    ];
    if (box.join() === surveyed) return;
    surveyed = box.join();
    mapped = map(box, Math.max(1, Math.max(box[2], box[3]) / 4096));
  };

  const at = {
    box: relief.at("uBox"),
    res: relief.at("uRes"),
    origin: relief.at("uOrigin"),
    look: relief.at("uLook"),
    window: relief.at("uWindow"),
    dpr: relief.at("uDpr"),
    t: relief.at("uT"),
    day: relief.at("uDay"),
    open: relief.at("uOpen"),
    rim: relief.at("uRim"),
    round: relief.at("uRound"),
    bare: relief.at("uBare"),
    drops: relief.at("uDrops"),
  };
  const glass = opt.glass ?? GLASS;
  const drops = Array.from({ length: DROPS }, () => ({ x: 0, y: 0, since: OVER }));
  const look = { x: 0, y: 0, toX: 0, toY: 0 };
  let next = 0;
  let clock = 0;
  let open = opt.still === undefined ? 0 : 1;

  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(relief.p);
    gl.uniform4f(at.box, ...mapped);
    gl.uniform2f(at.res, size.w, size.h);
    gl.uniform2f(at.origin, origin.x, origin.y);
    gl.uniform2f(at.window, screen.w, screen.h);
    gl.uniform2f(at.look, look.x, look.y);
    gl.uniform1f(at.dpr, size.dpr);
    gl.uniform1f(at.t, clock);
    gl.uniform1f(at.day, document.documentElement.dataset.theme === "light" ? 1 : 0);
    gl.uniform1f(at.open, open);
    gl.uniform1f(at.rim, glass.rim);
    gl.uniform1f(at.round, glass.round);
    // A picture leaves the land beside the app out: it is the page, and costs ten times the sea.
    gl.uniform1f(at.bare, opt.still === undefined ? 0.5 : 0);
    gl.uniform3fv(
      at.drops,
      drops.flatMap((d) => [d.x, d.y, d.since]),
    );
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  measure();
  if (opt.still !== undefined) {
    draw();
    return { ripple: () => {}, stop: () => {} };
  }

  let busyUntil = 0;
  const step = (dt: number) => {
    clock += dt / 1000;
    open = Math.min(1, open + dt / OPENS);
    for (const d of drops) d.since = Math.min(OVER, d.since + dt / 1000);
    const ease = 1 - Math.exp(-dt / 160);
    look.x += (look.toX - look.x) * ease;
    look.y += (look.toY - look.y) * ease;
    if (Math.abs(look.toX - look.x) + Math.abs(look.toY - look.y) > 0.01)
      busyUntil = performance.now() + 60;
    draw();
  };
  const rest = animate(canvas, {
    draw: step,
    busy: () => open < 1 || performance.now() < busyUntil,
    onDetail: (d) => {
      detail = d;
      measure();
    },
  });

  let hand = 0;
  const see = () => {
    look.toY = hand + window.scrollY * LOOK.scroll;
    busyUntil = performance.now() + 200;
  };
  const point = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    look.toX = (e.clientX / window.innerWidth - 0.5) * 2 * LOOK.x;
    hand = (e.clientY / window.innerHeight - 0.5) * 2 * LOOK.y;
    see();
  };
  const lost = (e: Event) => {
    e.preventDefault();
    stop();
    opt.onLost?.();
  };
  const resized = new ResizeObserver(() => {
    measure();
    draw();
  });
  const stop = () => {
    resized.disconnect();
    rest();
    window.removeEventListener("pointermove", point);
    window.removeEventListener("scroll", see);
    canvas.removeEventListener("webglcontextlost", lost);
  };
  resized.observe(canvas);
  resized.observe(opt.screen);
  window.addEventListener("pointermove", point, { passive: true });
  window.addEventListener("scroll", see, { passive: true });
  canvas.addEventListener("webglcontextlost", lost);

  return {
    ripple: (x, y) => {
      const c = canvas.getBoundingClientRect();
      const drop = drops[next % DROPS];
      if (!drop) return;
      next += 1;
      drop.x = x - c.left - origin.x;
      drop.y = y - c.top - origin.y;
      drop.since = -FALLS;
      busyUntil = performance.now() + 2600;
    },
    stop,
  };
}

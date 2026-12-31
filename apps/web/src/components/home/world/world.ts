// Flies over the landscape of places.ts (WebGL2, no library; drawn by shaders.ts). The page starts
// high above it, on the left side of the first screen. As the page scrolls, the camera comes down to
// the screen the visitor looks at, and from there it flies on to the ones they pick.
import { bitmap } from "../bitmap.ts";
import { STUDIES } from "../studies.ts";
import { animate, type Box, density, NOWHERE, openCanvas, program, surveyor } from "./gl.ts";
import { ATLAS, CLOSE, HIGH, PIECES, PLATES, place } from "./places.ts";
import { CUT, SEEN, SURVEY } from "./shaders.ts";

export interface World {
  /** Fly to this study. */
  go: (study: number) => void;
  /** The agent reads this screen now (its place in SCREENS), or none of them. */
  read: (screen: number | null) => void;
  stop: () => void;
}

export interface WorldOptions {
  /** The part of the page the landscape lies behind: from its top to the end of the studies. */
  page: HTMLElement;
  /** The app on the first screen. The page is cut open above and beside it. */
  app: HTMLElement;
  /** Where the chosen study shall lie: its middle, and about as wide. */
  stage: HTMLElement;
  /** What is said about the studies. Above the stage it stands on the page, which is whole there. */
  words?: HTMLElement;
  /** Which study the visitor sees first. */
  at: number;
  /** Everything is there and the first picture is drawn. */
  onReady?: () => void;
  /** The browser took the canvas away again, or its pictures didn't come. */
  onLost?: () => void;
  /** One picture and no motion, for scripts/world-pictures.ts. */
  still?: Still;
}

export interface Still {
  /** Pixels for each of the page's. */
  ratio: number;
  /** The first screen, a study, or only a part of it: a phone shows no more. */
  view: "high" | "study" | "part";
  /** Over how much of it the picture ends in the page, above and below (px). */
  fade: readonly [number, number];
  /** Where the pictures of the screens are. */
  media: string;
  /** Where the page's own sheet ends, if not where it does on a larger screen (CUT in shaders.ts). */
  edge?: readonly [number, number, number];
  /** Where it goes on below the landscape (px from the top). */
  shore?: number;
  /** Another camera. */
  high?: Partial<typeof HIGH> & { x?: number; y?: number; scale?: number };
}

/** The part of the landscape that ever shows, and how finely it is surveyed. */
const LAND: Box = [-2100, -4900, 6900, 6100];
const CELL = 3.4;
/** As wide as a screen looks on the stage, in the landscape's units. */
const ACROSS = 960;
/** The lens of the camera on the first screen (px): the smaller, the steeper it looks. */
const WIDE = 1060;
/** How much of the canvas lies above and below the window, so scrolling never shows its end (px). */
const SPARE = 120;
/** The page's own sheet: how far it reaches beside its words, how far above the app its edge turns
    left, and over how much of the page that takes. */
const EDGE = { right: 840, low: -110, turns: 640, room: 150, ends: 560, margin: 72 };
/** Below the studies the page goes on: how far below them its edge is, and how much around it is
    surveyed. */
const SHORE = { below: 48, around: 304 };
/** Where words stand on it: it goes on behind the lower end of the app, and ends this far below them. */
const WHOLE = { behind: 120, below: 88 };
/** Where on the first screen the camera looks: between the page's edge and the window's, and between
    the top of the page and the app. */
const LOOKS = { across: 0.46, down: 0.445 };
/** Which part of the way to the studies the camera needs to come down, and how much slower than the
    page the landscape moves until then. */
const DESCENT = { from: 0.06, to: 0.97, slower: 0.8 };
/** How fast the camera follows (per second) and how much it climbs while it flies. */
const FLIGHT = { pace: 3, climb: 0.34 };
/** What comes out of a screen, or is picked up: how fast, and from how near the camera is. One piece
    follows the other, by so much for each unit it is further away (s). */
const LIFT = { stiff: 120, damp: 17, near: 150, wave: 0.0011 };
/** How far the camera moves with the visitor's hand (radians). */
const SWAY = { turn: 0.045, tilt: 0.03 };
/** How long the page takes to open (ms). */
const OPENS = 1900;
/** The paper's edges move a little, as water does. When nobody has done anything for this long, that
    comes to rest and the computer with it: nothing is drawn until somebody does (ms). */
const REST = { after: 12_000, takes: 3_000 };

type Theme = "dark" | "light";
const theme = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const within = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);

export function startWorld(canvas: HTMLCanvasElement, opt: WorldOptions): World | null {
  const gl = openCanvas(canvas, opt.still !== undefined);
  if (!gl) return null;
  const [land, cut, seen] = [program(gl, SURVEY), program(gl, CUT), program(gl, SEEN)];
  if (!land || !cut || !seen) return null;
  const world = surveyor(gl, land, 0)([LAND], CELL, {});
  const surveyPage = surveyor(gl, cut, 1);
  const high = { ...HIGH, ...opt.still?.high };

  // ---------- The screens ----------
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  const textures = Array.from({ length: 1 + STUDIES.length }, () => gl.createTexture());
  let shown: Theme | undefined;
  let large = 0;
  let stopped = false;
  const picture = (name: string) => bitmap(`${opt.still?.media ?? "/media/home/"}${name}.webp`);
  const hang = (img: ImageBitmap, i: number) => {
    gl.activeTexture(gl.TEXTURE2 + i);
    gl.bindTexture(gl.TEXTURE_2D, textures[i] ?? null);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    img.close();
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // They lie at an angle, and their text shall stay sharp there.
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 12);
  };
  const load = async (wanted: Theme) => {
    const all = await picture(`screens-${wanted}`);
    if (stopped || wanted !== theme()) return;
    hang(all, 0);
    large = 0;
    const first = shown === undefined;
    shown = wanted;
    if (opt.still === undefined || opt.still.view === "high") {
      draw();
      if (first) opt.onReady?.();
    }
    const three = await Promise.all(STUDIES.map((s) => picture(`studied-${s.id}-${wanted}`)));
    if (stopped || wanted !== theme()) return;
    three.forEach((img, i) => {
      hang(img, i + 1);
    });
    large = 1;
    draw();
    if (first && opt.still !== undefined && opt.still.view !== "high") opt.onReady?.();
  };

  // ---------- Where everything is on the page ----------
  let size = { w: 0, h: 0, dpr: 1 };
  let page = { top: 0, height: 0 };
  let corner = { x: 0, y: 0 };
  let stage = { x: 0, y: 0, scale: 1 };
  let cutOut: ReturnType<typeof surveyPage> = { boxes: [], split: 1 };
  let surveyed = "";
  let detail = 1;
  const measure = () => {
    const p = opt.page.getBoundingClientRect();
    const a = opt.app.getBoundingClientRect();
    const s = opt.stage.getBoundingClientRect();
    if (p.width === 0 || p.height === 0) return;
    const h = opt.still ? p.height : Math.min(window.innerHeight + 2 * SPARE, p.height);
    size = { w: p.width, h, dpr: opt.still?.ratio ?? density(p.width, h, detail) };
    page = { top: p.top + window.scrollY, height: p.height };
    corner = { x: a.left - p.left, y: a.top - p.top };
    stage = {
      x: s.left + s.width / 2 - p.left,
      y: s.top + s.height / 2 - p.top,
      scale: s.width / ACROSS,
    };
    canvas.style.height = `${h}px`;
    canvas.width = Math.round(size.w * size.dpr);
    canvas.height = Math.round(h * size.dpr);
    const { margin } = EDGE;
    const x = -corner.x - margin;
    const w = p.width + 2 * margin;
    const end = p.height - corner.y;
    const box: Box = [x, -corner.y - margin, w, corner.y + EDGE.ends + 2 * margin];
    const edge = opt.still?.edge ?? [
      Math.min(EDGE.right, a.width - EDGE.room),
      EDGE.low,
      1 / EDGE.turns,
    ];
    const shore = (opt.still?.shore ?? s.bottom - p.top + SHORE.below) - corner.y;
    const words = opt.words?.getBoundingClientRect();
    const whole =
      words && words.bottom <= s.top
        ? ([a.height - WHOLE.behind, words.bottom - a.top + WHOLE.below] as const)
        : NOWHERE;
    const from = Math.min(shore - SHORE.around, end - margin, whole[0] - SHORE.around);
    const low: Box = [x, from, w, end + margin - from];
    if ([...box, ...edge, ...low, ...whole].join() === surveyed) return;
    surveyed = [...box, ...edge, ...low, ...whole].join();
    const cell = Math.max(1, Math.sqrt((w * (box[3] + low[3])) / 2_400_000));
    cutOut = surveyPage([box, low], cell, { edge, shore, whole });
  };

  const at = Object.fromEntries(
    [
      ...[
        "uMap",
        "uCut",
        "uAtlas",
        "uScreen0",
        "uScreen1",
        "uScreen2",
        "uBox",
        "uCutBox",
        "uCutLow",
        "uSplit",
        "uRes",
      ],
      ...["uCentre", "uCorner", "uDpr", "uFocal", "uT", "uDay", "uOpen", "uEye", "uRight", "uUp"],
      ...[
        "uAhead",
        "uFog",
        "uEnd",
        "uTop",
        "uCutUp",
        "uPieces",
        "uPiece",
        "uOn",
        "uOut",
        "uAround",
        "uRead",
        "uGrid",
        "uShown",
      ],
    ].map((name) => [name, seen.at(name)]),
  );
  const set = {
    one: (name: string, x: number) => gl.uniform1f(at[name] ?? null, x),
    two: (name: string, x: number, y: number) => gl.uniform2f(at[name] ?? null, x, y),
    three: (name: string, v: readonly [number, number, number]) =>
      gl.uniform3f(at[name] ?? null, ...v),
    unit: (name: string, x: number) => gl.uniform1i(at[name] ?? null, x),
  };

  const start = PLATES[opt.at] ?? PLATES[0];
  if (!start) return null;
  const camera = { x: start.x, y: start.y, vx: 0, vy: 0, climb: 0 };
  if (opt.still?.view === "part") {
    camera.x += PIECES[opt.at]?.look.x ?? 0;
    camera.y += PIECES[opt.at]?.look.y ?? 0;
  }
  const hand = { x: 0, y: 0, toX: 0, toY: 0 };
  const closer = opt.still !== undefined && opt.still.view !== "high";
  /** The screen that has pieces cut out of it, for how long it has (s), and how far each is out. */
  const cutUp = { screen: opt.at, for: 0, up: [] as { on: number; v: number }[] };
  const cutFrom = (screen: number, on = 0) => {
    cutUp.screen = screen;
    cutUp.for = 0;
    cutUp.up = (PIECES[screen]?.pieces ?? []).map(() => ({ on, v: 0 }));
  };
  cutFrom(opt.at, closer ? 1 : 0);
  /** The screens the agent reads; while one is put back, the next is already picked up. */
  const reads = Array.from({ length: 3 }, () => ({ screen: 0, up: false, on: 0, v: 0 }));
  let going = opt.at;
  let clock = 0;
  let open = opt.still === undefined ? 0 : 1;
  let scroll = 0;
  /** How far the camera has come down: 0 on the first screen, 1 over the studies. */
  let down = closer ? 1 : 0;

  const scrolled = () => {
    if (opt.still !== undefined) return;
    scroll = window.scrollY - page.top;
    const all = stage.y - (window.innerHeight + 64) / 2;
    down = smooth(within((scroll / all - DESCENT.from) / (DESCENT.to - DESCENT.from)));
  };

  /** The canvas moves along with the window. Returns where on the page it begins. */
  const follow = () => {
    const top = opt.still ? 0 : Math.min(Math.max(0, scroll - SPARE), page.height - size.h);
    canvas.style.transform = `translate3d(0, ${top}px, 0)`;
    return top;
  };

  const draw = () => {
    if (shown === undefined) return;
    const top = follow();
    // Where on the page the camera looks. High up that place moves slower than the page.
    const beside = corner.x + EDGE.right;
    const middle = {
      x: high.x ?? mix(beside, size.w, LOOKS.across),
      y: (high.y ?? corner.y * LOOKS.down) + scroll * (1 - DESCENT.slower),
    };
    const centre = { x: mix(middle.x, stage.x, down), y: mix(middle.y, stage.y, down) - top };
    const turn = mix(high.turn, CLOSE.turn, down) + hand.x * SWAY.turn;
    const tilt = mix(high.tilt, CLOSE.tilt, down) + hand.y * SWAY.tilt;
    const away =
      Math.exp(mix(Math.log(high.away), Math.log(CLOSE.away), down)) * (1 + camera.climb);
    const focal = mix(WIDE * (high.scale ?? 1), CLOSE.away * stage.scale, down);
    const from = place(high.ahead, high.right);
    const focus = { x: mix(from.x, camera.x, down), y: mix(from.y, camera.y, down) };
    const [ts, tc, ls, lc] = [Math.sin(turn), Math.cos(turn), Math.sin(tilt), Math.cos(tilt)];
    const around = (x: number, y: number, z: number) =>
      [x * tc - y * ts, x * ts + y * tc, z] as const;
    const ahead = around(0, -ls, -lc);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(seen.p);
    set.unit("uMap", 0);
    set.unit("uCut", 1);
    set.unit("uAtlas", 2);
    for (let i = 0; i < STUDIES.length; i++) set.unit(`uScreen${i}`, 3 + i);
    const none: Box = [0, 0, 1, 1];
    gl.uniform4f(at.uBox ?? null, ...(world.boxes[0] ?? none));
    gl.uniform4f(at.uCutBox ?? null, ...(cutOut.boxes[0] ?? none));
    gl.uniform4f(at.uCutLow ?? null, ...(cutOut.boxes[1] ?? none));
    set.one("uSplit", cutOut.split);
    set.two("uRes", size.w, size.h);
    set.two("uCentre", centre.x, centre.y);
    set.two("uCorner", corner.x, corner.y - top);
    set.one("uDpr", size.dpr);
    set.one("uFocal", focal);
    set.one("uT", clock);
    set.one("uDay", shown === "light" ? 1 : 0);
    set.one("uOpen", open);
    set.three("uEye", [focus.x - ahead[0] * away, focus.y - ahead[1] * away, lc * away]);
    set.three("uRight", around(1, 0, 0));
    set.three("uUp", around(0, -lc, ls));
    set.three("uAhead", ahead);
    set.two("uFog", away * mix(1.02, 1.16, down), away * mix(1.62, 1.62, down));
    set.two("uEnd", page.height - top, opt.still?.fade[1] ?? 1);
    set.two("uTop", opt.still ? 0 : -1e4, opt.still?.fade[0] ?? 1);
    const cut = PIECES[cutUp.screen];
    if (cut) {
      const { pieces, out } = cut;
      gl.uniform4fv(
        at.uPiece ?? null,
        pieces.flatMap((q) => [q.x, q.y, q.w, q.h]),
      );
      gl.uniform1fv(
        at.uOn ?? null,
        cutUp.up.map((u) => u.on),
      );
      gl.uniform4f(at.uOut ?? null, out.high, out.larger, out.turn, out.round);
      gl.uniform4f(at.uAround ?? null, ...cut.around);
      set.unit("uPieces", cutUp.up.some((u) => u.on > 0.002) ? pieces.length : 0);
    }
    set.unit("uCutUp", cutUp.screen);
    gl.uniform2fv(
      at.uRead ?? null,
      reads.flatMap((r) => [r.screen, r.on]),
    );
    set.three("uGrid", [
      ATLAS.across,
      ATLAS.w / (ATLAS.w + ATLAS.gap),
      ATLAS.h / (ATLAS.h + ATLAS.gap),
    ]);
    set.two("uShown", 1, large * smooth(within((down - 0.35) / 0.4)));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  measure();
  scrolled();
  if (opt.still !== undefined) {
    void load(theme());
    return { go: () => {}, read: () => {}, stop: () => {} };
  }

  // ---------- The flight ----------
  let busyUntil = performance.now();
  const busy = (ms: number) => {
    busyUntil = Math.max(busyUntil, performance.now() + ms);
  };
  const step = (dt: number) => {
    if (shown === undefined) return;
    const idle = performance.now() - busyUntil - REST.after;
    if (idle > REST.takes) return;
    const s = dt / 1000;
    clock += s * (1 - smooth(within(idle / REST.takes)));
    open = Math.min(1, open + dt / OPENS);
    const to = PLATES[going] ?? start;
    // A spring that arrives without swinging past it, so another choice can come in mid-flight.
    const near = Math.hypot(to.x - camera.x, to.y - camera.y) < LIFT.near;
    const w = FLIGHT.pace;
    for (let i = 0; i < 4; i++) {
      const h = s / 4;
      camera.vx += (w * w * (to.x - camera.x) - 2 * w * camera.vx) * h;
      camera.vy += (w * w * (to.y - camera.y) - 2 * w * camera.vy) * h;
      camera.x += camera.vx * h;
      camera.y += camera.vy * h;
    }
    const speed = Math.hypot(camera.vx, camera.vy);
    const climb = FLIGHT.climb * Math.min(1, speed / 1100);
    camera.climb += (climb - camera.climb) * (1 - Math.exp(-s * 5));
    // The pieces go back into one screen before they come out of the next, when that is near.
    if (cutUp.screen !== going && cutUp.up.every((u) => u.on < 0.03)) cutFrom(going);
    const comes = cutUp.screen === going && near && down > 0.93;
    cutUp.for = comes ? cutUp.for + s : 0;
    const { pieces, first } = PIECES[cutUp.screen] ?? { pieces: [], first: 0 };
    for (let i = 0; i < 4; i++) {
      const h = s / 4;
      for (const [k, u] of cutUp.up.entries()) {
        const after = ((pieces[k]?.x ?? 0) + (pieces[k]?.y ?? 0) - first) * LIFT.wave;
        u.v += (((comes && cutUp.for >= after ? 1 : 0) - u.on) * LIFT.stiff - LIFT.damp * u.v) * h;
        u.on = Math.max(0, u.on + u.v * h);
      }
      for (const r of reads) {
        r.v += (((r.up ? 1 : 0) - r.on) * LIFT.stiff - LIFT.damp * r.v) * h;
        r.on = Math.max(0, r.on + r.v * h);
      }
    }
    const ease = 1 - Math.exp(-dt / 160);
    hand.x += (hand.toX - hand.x) * ease;
    hand.y += (hand.toY - hand.y) * ease;
    const moves =
      open < 1 ||
      speed > 2 ||
      Math.max(...[...cutUp.up, ...reads].map((u) => Math.abs(u.v))) > 0.005 ||
      Math.abs(hand.toX - hand.x) + Math.abs(hand.toY - hand.y) > 0.004;
    if (moves) busy(80);
    scrolled();
    draw();
  };
  const scrolls = () => {
    busy(200);
    // Out of view nothing is drawn, so nothing would bring the canvas back either.
    const { top, bottom } = canvas.getBoundingClientRect();
    if (bottom >= 0 && top <= window.innerHeight) return;
    scrolled();
    follow();
  };
  const point = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    hand.toX = (e.clientX / window.innerWidth - 0.5) * 2;
    hand.toY = (e.clientY / window.innerHeight - 0.5) * 2;
    busy(200);
  };
  const lose = () => {
    if (stopped) return;
    stop();
    opt.onLost?.();
  };
  const lost = (e: Event) => {
    e.preventDefault();
    lose();
  };
  // Without the small pictures there is nothing to fly over. The large ones can be missing.
  const look = () => load(theme()).catch(() => shown !== theme() && lose());
  const rest = animate(canvas, {
    draw: step,
    busy: () => performance.now() < busyUntil,
    onDetail: (d) => {
      detail = d;
      measure();
    },
  });
  const again = () => {
    measure();
    scrolled();
    draw();
  };
  const resized = new ResizeObserver(again);
  const themed = new MutationObserver(() => {
    if (shown !== undefined && shown !== theme()) look();
  });
  const stop = () => {
    stopped = true;
    rest();
    resized.disconnect();
    themed.disconnect();
    window.removeEventListener("scroll", scrolls);
    window.removeEventListener("resize", again);
    window.removeEventListener("pointermove", point);
    canvas.removeEventListener("webglcontextlost", lost);
  };
  for (const el of [opt.page, opt.app, opt.stage]) resized.observe(el);
  themed.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  window.addEventListener("scroll", scrolls, { passive: true });
  window.addEventListener("resize", again, { passive: true });
  window.addEventListener("pointermove", point, { passive: true });
  canvas.addEventListener("webglcontextlost", lost);
  look();

  return {
    go: (study) => {
      going = study;
      busy(200);
    },
    read: (screen) => {
      for (const r of reads) r.up = false;
      if (screen !== null) {
        const free = reads.reduce((a, b) => (b.on < a.on ? b : a));
        const one = reads.find((r) => r.on > 0 && r.screen === screen) ?? free;
        one.screen = screen;
        one.up = true;
      }
      busy(200);
    },
    stop,
  };
}

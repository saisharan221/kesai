// The plug on its cable. Its pins are Kesai's mark, and so is the lamp on its back, and it goes into
// the socket of an agent. Lengths are in pixels of the page: x to the right, y down, z towards the
// reader.
import { band, block, tube, turned, type Vec } from "./solids.ts";

const VERTEX = `#version 300 es
layout(location = 0) in vec3 aAt;
layout(location = 1) in vec3 aUp;
layout(location = 2) in vec2 aOn;
uniform mat3 uTurned;
uniform vec3 uWhere;
uniform float uSize;
uniform float uNear;
uniform vec2 uView;
out vec3 at;
out vec3 up;
out vec2 on;
void main() {
  on = aOn;
  up = uTurned * aUp;
  at = uTurned * (aAt * uSize) + uWhere;
  // What is nearer looks larger, and like everything cut in this page it is seen from the lower right.
  vec2 p = uWhere.xy + (at.xy - uWhere.xy) / (1. - at.z * uNear) - at.z * vec2(.07, .12);
  p = p * 2. / uView - 1.;
  gl_Position = vec4(p.x, -p.y, -at.z / 900., 1.);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec3 at;
in vec3 up;
in vec2 on;
uniform int uPart;
uniform float uDay;
uniform vec4 uSoft;
uniform vec2 uLive;
out vec4 o;
const vec3 SUN = normalize(vec3(-.5, -.74, 1.05));
void main() {
  // Shadows: of the cable, and of the plug.
  if (uPart == 4) {
    float a = (1. - on.x * on.x) * (1. - on.x * on.x) * on.y * mix(.75, .34, uDay);
    o = vec4(mix(vec3(.005, .01, .04), vec3(.1, .2, .5), uDay) * a, a);
    return;
  }
  if (uPart == 5) {
    vec2 a = smoothstep(-uSoft.zz, uSoft.zz, uSoft.xy - abs(on));
    float s = a.x * a.y * uSoft.w * mix(.8, .36, uDay);
    o = vec4(mix(vec3(.005, .01, .04), vec3(.1, .2, .5), uDay) * s, s);
    return;
  }
  // What is in the wall is not seen.
  if (at.z < 0.) discard;
  vec3 n = normalize(up);
  vec3 base = vec3(.95, .955, .97), own = vec3(0.);
  float shine = .22, tight = 30.;
  // The two halves of its case meet halfway up the side.
  if (uPart == 0 && on.x > .99) base *= mix(.6, 1., smoothstep(.3, 1.1, abs(on.y + 2.)));
  if (uPart == 1) base = mix(vec3(.96, .97, .99), vec3(.09, .1, .14), uDay);
  if (uPart == 2) base = vec3(.2, .38, .96);
  if (uPart == 3) {
    // Woven of eight threads. What is copied runs through it as light.
    float a = on.x * 25.133, b = on.y * .62;
    float weave = sin(a + b) * sin(a - b);
    base = vec3(.15, .31, .9) * (1. + .2 * weave);
    shine = .22 + .12 * weave;
    tight = 16.;
    own = vec3(.3, .42, .5) * exp(-pow((on.y - uLive.x) / 34., 2.)) * (1. + .5 * weave);
  }
  if (uPart == 6) {
    base = mix(vec3(.11, .2, .56), vec3(.17, .34, .94), uLive.y);
    own = vec3(.05, .09, .13) * uLive.y;
  }
  float lit = max(dot(n, SUN), 0.);
  float glint = pow(max(dot(n, normalize(SUN + vec3(0., 0., 1.))), 0.), tight) * shine;
  // Some light comes back from the page and from the other side.
  float back = max(dot(n, vec3(.3, .62, .72)), 0.);
  vec3 round = mix(vec3(.24, .265, .35), vec3(.44, .465, .52), uDay) + back * mix(.2, .16, uDay);
  vec3 c = base * (round + lit * mix(vec3(.72, .715, .69), vec3(.48, .47, .44), uDay)) + glint;
  // Close to the page less light gets around it.
  c *= mix(.62, 1., smoothstep(0., 30., at.z + n.z * 8.));
  o = vec4(c + own, 1.);
}`;

export interface Place {
  /** The middle of each socket, and where the cable comes out of the page. */
  sockets: readonly (readonly [number, number])[];
  slot: readonly [number, number];
  /** 1 at its full size. */
  size: number;
}
export interface Plug {
  into: (n: number, at?: "once") => void;
  /** Something goes through the cable. */
  send: () => void;
  /** The page has changed: everything finds its place again. */
  again: () => void;
  draw: () => void;
  stop: () => void;
}

interface Spring {
  at: number;
  speed: number;
}
const follow = (s: Spring, to: number, pull: number, slows: number, dt: number) => {
  s.speed += (pull * (to - s.at) - slows * s.speed) * dt;
  s.at += s.speed * dt;
};
/** Turned about the x axis, then about z; as WebGL takes it, column by column. */
const turn = (x: number, z: number) => {
  const [a, b, c, d] = [Math.cos(x), Math.sin(x), Math.cos(z), Math.sin(z)];
  return [c, d, 0, -d * a, c * a, b, d * b, -c * b, a];
};
const moved = (m: readonly number[], [x, y, z]: Vec): Vec => [
  (m[0] as number) * x + (m[3] as number) * y + (m[6] as number) * z,
  (m[1] as number) * x + (m[4] as number) * y + (m[7] as number) * z,
  (m[2] as number) * x + (m[5] as number) * y + (m[8] as number) * z,
];

/** The body, the two bars of the mark, how thick the cable is, and where it leaves the body. */
const BODY: Vec = [76, 78, 32];
const BAR = { w: 18, h: 36, off: 11 };
const PINS = 44;
const CABLE = 6;
const END = BODY[1] / 2 + 21;
/** Its body is in the middle of the socket, though it is seen from the side. */
const OFF = [1, 2] as const;
/** Held up to be seen: the pins point up. */
const SHOWN = -0.98;
/** How much larger things get as they come nearer. */
const NEAR = 1 / 1000;
/** How fast light goes through the cable, in pixels a second. */
const LIGHT = 1500;
const JOINTS = 26;
const TICK = 1 / 240;

export function plug(
  canvas: HTMLCanvasElement,
  place: () => Place,
  done: (n: number) => void,
): Plug | undefined {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: true });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const u = Object.fromEntries(
    ["Turned", "Where", "Size", "Near", "View", "Part", "Day", "Soft", "Live"].map((name) => [
      name,
      gl.getUniformLocation(program, `u${name}`) as WebGLUniformLocation,
    ]),
  ) as Record<string, WebGLUniformLocation>;

  const solid = (corners?: readonly number[]) => {
    const [field, buffer] = [gl.createVertexArray(), gl.createBuffer()];
    gl.bindVertexArray(field);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    if (corners) gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
    for (const [i, n, from] of [
      [0, 3, 0],
      [1, 3, 12],
      [2, 2, 24],
    ] as const) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, from);
    }
    return { field, buffer, count: (corners?.length ?? 0) / 8 };
  };
  const [middle, back] = [BODY[2] / 2, BODY[2]];
  const bar = (side: number) => block([BAR.w, BAR.h, 6], BAR.w / 2, 2.2, [side * BAR.off, 0, back]);
  const body = solid([
    ...block(BODY, 21, 7, [0, 0, middle], 1.4),
    ...bar(-1),
    // What keeps the cable from being bent off.
    ...turned(
      [
        [13, -4],
        [13, 1.5],
        [11, 3],
        [10.6, 4],
        [10.6, 8],
        [9.6, 8.6],
        [9.6, 9.6],
        [10.2, 10.2],
        [10.2, 14],
        [9.2, 14.6],
        [9.2, 15.6],
        [9.8, 16.2],
        [9.6, 20],
        [8.4, 22],
        [6, 22.6],
      ],
      [0, BODY[1] / 2, middle],
    ),
  ]);
  const lamp = solid(bar(1));
  const pins = [-1, 1].map((side) =>
    solid(block([BAR.w, BAR.h, PINS + 8], BAR.w / 2, 8.9, [side * BAR.off, 0, -PINS / 2 + 4])),
  );
  const [cable, below, under] = [solid(), solid(), solid()];
  const fill = (s: ReturnType<typeof solid>, corners: number[]) => {
    gl.bindVertexArray(s.field);
    gl.bindBuffer(gl.ARRAY_BUFFER, s.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.DYNAMIC_DRAW);
    s.count = corners.length / 8;
  };

  /* ---------- Where it is ---------- */
  const spring = (at = 0): Spring => ({ at, speed: 0 });
  const [x, y, z, tilt, roll] = [spring(), spring(), spring(), spring(SHOWN), spring()];
  let aim: number | undefined;
  let step: "loose" | "out" | "over" | "in" | "there" = "loose";
  let joints: { now: number[]; was: number[] }[] = [];
  let [frame, last, left, calm] = [0, 0, 0, 0];
  /** Light in the cable: how far from the plug it still is, and how bright the lamp is. */
  let [light, lamplight] = [-1000, 0];

  const loose = (at: Place) => [at.slot[0], at.slot[1] - 130 * at.size, 40 * at.size] as const;
  const pose = () => turn(tilt.at, roll.at);
  const ends = (at: Place) => {
    const m = pose();
    const from = moved(m, [0, END * at.size, middle * at.size]);
    const way = moved(m, [0, 1, 0]);
    // Where that is seen: the plug looks larger when it is near, the cable doesn't.
    const high = z.at + from[2];
    const k = 1 / (1 - high * NEAR);
    return { from: [x.at + from[0] * k, y.at + from[1] * k, high] as Vec, way };
  };
  /** The cable is let out and drawn in, so that it always hangs a little loose. */
  const lay = (at: Place) => {
    const { from, way } = ends(at);
    const to: Vec = [at.slot[0], at.slot[1], 5];
    const far = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const link = (far * 1.09 + 30 * at.size) / (JOINTS - 1);
    return { from, way, to, link };
  };
  const hang = (at: Place) => {
    const { from, to } = lay(at);
    joints = Array.from({ length: JOINTS }, (_, i) => {
      const t = i / (JOINTS - 1);
      const p = from.map((a, k) => a + ((to[k] as number) - a) * t);
      p[2] = (p[2] as number) + Math.sin(t * Math.PI) * 20;
      return { now: p, was: [...p] };
    });
  };
  const pin = (j: { now: number[]; was: number[] } | undefined, p: readonly number[]) => {
    if (!j) return;
    j.now = [...p];
    j.was = [...p];
  };
  const swing = (at: Place) => {
    const { from, way, to, link } = lay(at);
    for (const j of joints) {
      for (const k of [0, 1, 2] as const) {
        const [now, was] = [j.now[k] as number, j.was[k] as number];
        const pull = k === 1 ? 1500 * at.size : k === 2 ? (8 - now) * 26 : 0;
        j.was[k] = now;
        j.now[k] = now + (now - was) * 0.985 + pull * TICK * TICK;
      }
    }
    for (let n = 0; n < 14; n++) {
      pin(joints[0], from);
      pin(
        joints[1],
        from.map((a, k) => a + (way[k] as number) * link),
      );
      pin(joints[JOINTS - 1], to);
      pin(joints[JOINTS - 2], [to[0], to[1] - link, to[2] + 1]);
      // Each joint keeps its distance from the next, and the cable doesn't like to bend.
      for (const [reach, stiff] of [
        [1, 0.5],
        [2, 0.16],
        [3, 0.07],
      ] as const)
        for (let i = 0; i + reach < JOINTS; i++) {
          const [a, b] = [joints[i], joints[i + reach]] as [{ now: number[] }, { now: number[] }];
          const d = b.now.map((v, k) => v - (a.now[k] as number)) as [number, number, number];
          const l = Math.hypot(...d) || 1;
          const off = ((l - link * reach) / l) * stiff;
          if (reach > 1 && off > 0) continue;
          for (const k of [0, 1, 2] as const) {
            a.now[k] = (a.now[k] as number) + d[k] * off;
            b.now[k] = (b.now[k] as number) - d[k] * off;
          }
        }
      for (const j of joints) j.now[2] = Math.max(j.now[2] as number, CABLE * at.size * 0.8);
    }
  };

  const send = () => {
    light = long();
  };
  const long = () => {
    let l = 0;
    for (let i = 1; i < JOINTS; i++) {
      const [a, b] = [joints[i - 1], joints[i]] as [{ now: number[] }, { now: number[] }];
      l += Math.hypot(...a.now.map((v, k) => v - (b.now[k] as number)));
    }
    return l;
  };
  const move = (at: Place) => {
    const s = at.size;
    const goal = aim === undefined ? undefined : at.sockets[aim];
    if (light > -200) {
      light -= LIGHT * TICK;
      if (light < 0 && step === "there") lamplight = 1;
    }
    if (step !== "there") lamplight = Math.max(lamplight - TICK * 9, 0);
    if (!goal) {
      const [a, b, c] = loose(at);
      follow(x, a, 60, 11, TICK);
      follow(y, b, 60, 11, TICK);
      follow(z, c, 60, 11, TICK);
      follow(tilt, SHOWN, 60, 11, TICK);
      follow(roll, 0, 60, 11, TICK);
      return;
    }
    const [gx, gy] = [goal[0] + OFF[0] * s, goal[1] + OFF[1] * s];
    const far = Math.hypot(gx - x.at, gy - y.at);
    // Once in, it moves with its socket.
    if (step === "there" && Math.hypot(x.speed, y.speed) < 20) {
      [x.at, y.at, x.speed, y.speed] = [gx, gy, 0, 0];
    }
    if (step === "out" && z.at > 34 * s) step = "over";
    if (step === "over" && far < 34 * s) step = "in";
    if (step === "out") {
      follow(z, 80 * s, 300, 25, TICK);
      follow(tilt, SHOWN, 260, 24, TICK);
    } else if (step === "over") {
      follow(x, gx, 120, 18, TICK);
      follow(y, gy + 12 * s, 120, 18, TICK);
      follow(z, 74 * s, 150, 22, TICK);
      follow(tilt, SHOWN, 260, 24, TICK);
    } else {
      follow(x, gx, 420, 38, TICK);
      follow(y, gy, 420, 38, TICK);
      follow(tilt, 0, 340, 33, TICK);
      // It waits until it faces the socket, and then goes in with a push.
      const faces = Math.abs(tilt.at) < 0.16 && far < 3 * s;
      follow(z, faces || z.at < 20 * s ? 0 : 42 * s, faces ? 700 : 200, faces ? 30 : 26, TICK);
      if (z.at < 0) {
        z.at = 0;
        z.speed *= -0.18;
        if (step === "in") {
          step = "there";
          send();
          done(aim as number);
        }
      }
    }
    const lean = step === "over" ? Math.min(Math.max(x.speed / 2600, -0.34), 0.34) : 0;
    follow(roll, lean, 150, 18, TICK);
  };

  /** Between the joints it bends smoothly. */
  const smooth = () => {
    const p = (i: number) =>
      (joints[Math.min(Math.max(i, 0), JOINTS - 1)] as { now: number[] }).now as unknown as Vec;
    const line: Vec[] = [];
    for (let i = 0; i < JOINTS - 1; i++) {
      const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
      for (const t of [0, 0.25, 0.5, 0.75])
        line.push(
          [0, 1, 2].map((k) => {
            const [e, f, g, h] = [a[k], b[k], c[k], d[k]] as [number, number, number, number];
            return (
              0.5 *
              (2 * f +
                (g - e) * t +
                (2 * e - 5 * f + 4 * g - h) * t * t +
                (3 * f - e - 3 * g + h) * t * t * t)
            );
          }) as unknown as Vec,
        );
    }
    line.push(p(JOINTS - 1));
    return line;
  };

  const draw = () => {
    const at = place();
    if (!joints.length) return;
    const dots = Math.min(window.devicePixelRatio || 1, 2);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const [cols, rows] = [Math.round(w * dots), Math.round(h * dots)];
    if (canvas.width !== cols || canvas.height !== rows) {
      canvas.width = cols;
      canvas.height = rows;
    }
    gl.viewport(0, 0, cols, rows);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(u.View as WebGLUniformLocation, w, h);
    const day = document.documentElement.dataset.theme === "light" ? 1 : 0;
    gl.uniform1f(u.Day as WebGLUniformLocation, day);
    gl.uniform2f(u.Live as WebGLUniformLocation, light, lamplight);
    const show = (s: ReturnType<typeof solid>, part: number, own: boolean) => {
      gl.uniform1i(u.Part as WebGLUniformLocation, part);
      gl.uniformMatrix3fv(
        u.Turned as WebGLUniformLocation,
        false,
        own ? pose() : [1, 0, 0, 0, 1, 0, 0, 0, 1],
      );
      gl.uniform3f(u.Where as WebGLUniformLocation, own ? x.at : 0, own ? y.at : 0, own ? z.at : 0);
      gl.uniform1f(u.Size as WebGLUniformLocation, own ? at.size : 1);
      gl.uniform1f(u.Near as WebGLUniformLocation, own ? NEAR : 0);
      gl.bindVertexArray(s.field);
      gl.drawArrays(gl.TRIANGLES, 0, s.count);
    };
    const line = smooth();
    fill(cable, tube(line, CABLE * at.size));
    const { from, way } = ends(at);
    const start = from.map((v, k) => v - (way[k] as number) * 20 * at.size) as unknown as Vec;
    fill(below, band([start, ...line], CABLE * at.size, [0.42, 0.62]));
    // The plug's shadow is that of a box, as wide and high as it looks from the light.
    const s = at.size;
    const [cos, sin] = [Math.cos(tilt.at), Math.abs(Math.sin(tilt.at))];
    const [hw, hh] = [(BODY[0] / 2) * s, (BODY[1] * cos * 0.5 + (BODY[2] * 0.5 + 14) * sin) * s];
    const up = z.at + 14 * s;
    const soft = 6 * s + up * 0.42;
    const [cx, cy] = [x.at + up * 0.42, y.at + up * 0.62];
    const [ew, eh] = [hw + soft, hh + soft];
    const quad = [
      [-ew, -eh],
      [ew, -eh],
      [-ew, eh],
      [-ew, eh],
      [ew, -eh],
      [ew, eh],
    ].flatMap(([a = 0, b = 0]) => [cx + a, cy + b, 0, 0, 0, 1, a, b]);
    fill(under, quad);
    gl.disable(gl.DEPTH_TEST);
    gl.uniform4f(u.Soft as WebGLUniformLocation, hw, hh, soft, 1 / (1 + up / 160));
    show(under, 5, false);
    show(below, 4, false);
    gl.enable(gl.DEPTH_TEST);
    show(cable, 3, false);
    show(pins[0] as ReturnType<typeof solid>, 1, true);
    show(pins[1] as ReturnType<typeof solid>, 2, true);
    show(body, 0, true);
    show(lamp, 6, true);
  };

  const tick = (now: number) => {
    frame = 0;
    left += Math.min((now - last) / 1000, 1 / 20);
    last = now;
    const at = place();
    while (left > 0) {
      move(at);
      swing(at);
      left -= TICK;
    }
    draw();
    const fast = Math.max(
      ...joints.map((j) => Math.hypot(...j.now.map((v, k) => v - (j.was[k] as number)))),
      Math.abs(z.speed) / 400,
      Math.abs(x.speed) / 400,
    );
    const still = fast < 0.012 && light <= -200 && (step === "there" || step === "loose");
    calm = still ? calm + 1 : 0;
    if (calm < 20) frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    calm = 0;
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const start = () => {
    const at = place();
    [x.at, y.at, z.at] = loose(at);
    hang(at);
    for (let i = 0; i < 90; i++) swing(at);
  };
  start();
  draw();

  return {
    into(n, how) {
      aim = n;
      if (how === "once") {
        const at = place();
        const [a, b] = at.sockets[n] ?? [0, 0];
        [x.at, y.at] = [a + OFF[0] * at.size, b + OFF[1] * at.size];
        [z.at, tilt.at, roll.at, light, lamplight] = [0, 0, 0, -1000, 1];
        for (const s of [x, y, z, tilt, roll]) s.speed = 0;
        step = "there";
        hang(at);
        for (let i = 0; i < 900; i++) swing(at);
        draw();
        return done(n);
      }
      step = step === "loose" || z.at > 30 * place().size ? "over" : "out";
      light = -1000;
      wake();
    },
    send() {
      if (step !== "there") return;
      send();
      wake();
    },
    again: wake,
    draw,
    stop() {
      cancelAnimationFrame(frame);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

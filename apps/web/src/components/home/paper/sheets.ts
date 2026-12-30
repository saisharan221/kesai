// Sheets of paper: each is flat up to a line, and rolled up towards the reader past it. They are
// drawn from the lowest to the highest, each with its shadow on what is below. The light comes from
// the upper left, as everywhere on this page.

export interface Picture {
  texture: WebGLTexture;
  w: number;
  h: number;
}
export interface Sheet {
  picture: Picture;
  /** Its size, and where its upper left corner is (px). */
  w: number;
  h: number;
  x: number;
  y: number;
  /** Turned about the middle of its upper edge (radians). */
  turn: number;
  /** It is rolled up in this direction, from so far along it (px), on a roll of this radius. */
  along: readonly [number, number];
  from: number;
  r: number;
  /** How far it is from what is below (px). */
  off: number;
  /** There is nothing of it above the first line, where it comes out of a slot or was torn off, or
      below the second, where it goes into one. */
  cut: readonly [number, number];
  torn: boolean;
}

const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uView;
uniform float uDots, uDense, uTurn, uR, uOff, uTorn, uDay;
uniform vec4 uBox;
uniform vec3 uRoll;
uniform vec2 uCut;
uniform sampler2D uPaper;
out vec4 o;

const float PI = 3.14159265;
const float FAR = 1500.;
const vec3 SUN = normalize(vec3(-.5, -.74, 1.3));

vec2 turned(vec2 v, float a) {
  float c = cos(a), s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}
/** How far outside the paper, or less than nothing on it (px). */
float outside(vec2 q) {
  vec2 d = abs(q - uBox.zw * .5) - uBox.zw * .5;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.);
}
/** Which point of the paper is seen at q, and how far round the roll it is. */
vec3 seen(vec2 q, float side) {
  vec2 a = uRoll.xy, b = vec2(-a.y, a.x), mid = uBox.zw * .5;
  float z = side * 2. * uR, x = 0., t = 0., round = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 near = mid + (q - mid) * (1. - z / FAR);
    x = dot(near, a) - uRoll.z;
    t = dot(near, b);
    round = asin(clamp(x / uR, 0., 1.));
    if (side > .5) round = PI - round;
    if (x < 0.) round = side * PI;
    z = uR * (1. - cos(round));
  }
  float s = uRoll.z + (x < 0. ? (side > .5 ? PI * uR - x : x) : uR * round);
  return vec3(a * s + b * t, x > uR ? -1. : round);
}
/** How much of the shadow of a sheet with s on it falls here, past a line it ends at. */
float shadow(vec2 s, float line, float soft) {
  vec2 a = smoothstep(-soft, soft, s), b = smoothstep(-soft, soft, uBox.zw - s);
  return a.x * a.y * b.x * b.y * smoothstep(-soft, soft, line);
}
/** Of the part that lies over the rest. */
float over(vec2 q, float soft) {
  float x = dot(q, uRoll.xy) - uRoll.z;
  return shadow(q + uRoll.xy * (PI * uR - 2. * x), uR - x, soft);
}
float under(vec2 q, float soft) {
  float x = dot(q, uRoll.xy) - uRoll.z;
  float s = x < 0. ? x : uR * asin(min(x / uR, 1.));
  return shadow(q + uRoll.xy * (s - x), uR - x, soft);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uView.y * uDots - gl_FragCoord.y) / uDots;
  vec2 mid = vec2(uBox.z * .5, 0.);
  vec2 q = turned(p - uBox.xy - mid, -uTurn) + mid;
  vec3 sun = vec3(turned(SUN.xy, -uTurn), SUN.z);
  vec2 away = -sun.xy / length(sun.xy);

  float line = uCut.x + uTorn * 5. * abs(fract(p.x / 8.) * 2. - 1.);
  float there = clamp((p.y - line) * uDots + .5, 0., 1.) * clamp((uCut.y - p.y) * uDots + .5, 0., 1.);

  // On what is below: the shadow of all of it, and of what is rolled up.
  float low = under(q - away * (1.5 + uOff * .9), 2. + uOff * 1.2) * (uOff > 0. ? .55 : 0.);
  float high = over(q - away * (uOff + uR * 1.1), 3. + uOff + uR * .8) * .62;
  float shade = (1. - (1. - low) * (1. - high)) * mix(1., .4, uDay);
  shade *= smoothstep(0., 10., p.y - uCut.x) * smoothstep(0., 6., uCut.y - p.y);
  o = vec4(mix(vec3(.008, .012, .04), vec3(.1, .2, .5), uDay) * shade, shade);

  vec3 lost = vec3(1. - mix(.1, .05, uDay) * dot(p / uView, vec2(.4, .6))) * mix(.955, 1., uDay);
  // It gets darker into a slot: by day only as dark, and as blue, as the slot itself.
  if (uTorn < .5) lost *= mix(mix(vec3(.5), vec3(.6, .69, .9), uDay), vec3(1.), smoothstep(-2., 20., p.y - uCut.x));
  lost *= mix(mix(vec3(.35), vec3(.46, .57, .85), uDay), vec3(1.), smoothstep(0., 26., uCut.y - p.y));
  float grain = fract(sin(dot(floor(p * uDots), vec2(12.9898, 78.233))) * 43758.5453) - .5;

  for (float side = 0.; side < 2.; side++) {
    vec3 s = seen(q, side);
    if (s.z < 0.) continue;
    float steep = max(abs(cos(s.z)), .12);
    float cover = clamp(-outside(s.xy) * steep * uDots + .5, 0., 1.) * there;
    if (cover <= 0.) continue;
    vec4 ink = textureLod(uPaper, s.xy / uBox.zw, max(log2(uDense / (uDots * steep)), 0.));
    vec3 up = vec3(-uRoll.xy * sin(s.z), cos(s.z));
    if (side > .5) {
      up = -up;
      ink.rgb = mix(vec3(ink.a) * vec3(.955, .96, .975), ink.rgb, .07);
    } else {
      // The rolled up part keeps the light from what it lies over.
      ink.rgb *= 1. - vec3(.38, .36, .3) * over(q - away * uR * .55, 2. + uR * .8) * mix(1., .6, uDay);
    }
    float lit = clamp(dot(up, sun) / sun.z, 0., 1.25);
    float turnedAway = 1. - mix(1., lit, side > .5 ? mix(.56, .4, uDay) : mix(.42, .3, uDay));
    vec3 blue = turnedAway > 0. ? mix(vec3(1.06, 1., .8), vec3(1.2, 1., .6), uDay) : vec3(1.);
    ink.rgb *= (1. - turnedAway * blue) * lost;
    ink.rgb += grain * .014 * ink.a;
    o = ink * cover + o * (1. - ink.a * cover);
  }
}`;

export interface Press {
  picture: (image: ImageBitmap | ImageData) => Picture | undefined;
  /** Lets go of a picture that isn't needed for now. */
  drop: (picture: Picture) => void;
  draw: (sheets: readonly Sheet[], day: boolean) => void;
  free: () => void;
}

/** Draws on a canvas at the size it has on the page. Nothing where there is no WebGL. */
export function press(canvas: HTMLCanvasElement): Press | undefined {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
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
  const at = Object.fromEntries(
    ["View", "Dots", "Dense", "Turn", "R", "Off", "Torn", "Day", "Box", "Roll", "Cut"].map((n) => [
      n,
      gl.getUniformLocation(program, `u${n}`),
    ]),
  );
  return {
    picture(image) {
      const texture = gl.createTexture();
      if (!texture) return;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return { texture, w: image.width, h: image.height };
    },
    drop: (picture) => gl.deleteTexture(picture.texture),
    draw(sheets, day) {
      const dots = Math.min(window.devicePixelRatio || 1, 2);
      const [w, h] = [canvas.clientWidth, canvas.clientHeight];
      const [cols, rows] = [Math.round(w * dots), Math.round(h * dots)];
      if (canvas.width !== cols || canvas.height !== rows) {
        canvas.width = cols;
        canvas.height = rows;
      }
      gl.viewport(0, 0, cols, rows);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST);
      gl.uniform2f(at.View as WebGLUniformLocation, w, h);
      gl.uniform1f(at.Dots as WebGLUniformLocation, dots);
      gl.uniform1f(at.Day as WebGLUniformLocation, day ? 1 : 0);
      for (const s of sheets) {
        // No further than it can reach to the sides, with its shadow and what is rolled up.
        const reach = 2 * (s.off + s.r) + Math.abs(s.turn) * s.h + 28;
        gl.scissor(Math.floor((s.x - reach) * dots), 0, Math.ceil((s.w + 2 * reach) * dots), rows);
        gl.bindTexture(gl.TEXTURE_2D, s.picture.texture);
        gl.uniform1f(at.Dense as WebGLUniformLocation, s.picture.w / s.w);
        gl.uniform4f(at.Box as WebGLUniformLocation, s.x, s.y, s.w, s.h);
        gl.uniform1f(at.Turn as WebGLUniformLocation, s.turn);
        gl.uniform3f(at.Roll as WebGLUniformLocation, s.along[0], s.along[1], s.from);
        gl.uniform1f(at.R as WebGLUniformLocation, Math.max(s.r, 0.5));
        gl.uniform1f(at.Off as WebGLUniformLocation, s.off);
        gl.uniform1f(at.Torn as WebGLUniformLocation, s.torn ? 1 : 0);
        gl.uniform2f(at.Cut as WebGLUniformLocation, s.cut[0], s.cut[1]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    },
    free: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

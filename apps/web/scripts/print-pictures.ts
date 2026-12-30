/**
 * Makes the artworks Deckle sells, the made-up print shop whose orders page an agent builds on the
 * home page (src/components/home/deckle), in public/media/home/prints. Each one is nine sheets of
 * coloured paper, drawn here as shapes with the light and the shadows between them:
 *
 *   bun run apps/web/scripts/print-pictures.ts
 */
import { mkdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const from = createRequire(new URL("../../../tools/sites/package.json", import.meta.url));
const { chromium } = from("playwright") as typeof import("playwright");
const sharp = from("sharp") as typeof import("sharp").default;
const OUT = fileURLToPath(new URL("../public/media/home/prints/", import.meta.url));

/** In the order the shader draws them; the size is the picture's, in pixels. */
const PRINTS = [
  { id: "first-light", w: 400, h: 560 },
  { id: "low-tide", w: 560, h: 400 },
  { id: "canyon", w: 360, h: 540 },
  { id: "undergrowth", w: 400, h: 560 },
  { id: "moonrise", w: 400, h: 400 },
  { id: "dunes", w: 600, h: 450 },
  { id: "swell", w: 400, h: 500 },
  { id: "koi", w: 400, h: 400 },
] as const;

/** The colours of every print's sheets, from the uppermost down. */
const PAPERS = [
  "3a1838 6d2348 b23a4d e9694c fff0cf ffc58d fb9d72 f27a63 df5a5c",
  "f6e3c0 f0cf9d d9e5cf a7d8cb 6fc3bd 3fa6aa 238793 176877 0f4a5c",
  "4a1420 71201f 9c3020 c44a22 e06a2c f08d45 f8b06c fcd29b fff0d2",
  "0f3a2e 17533c 23704b 3a8d59 62a868 96c17c c9d99b fff3d6 f4a78f",
  "1b1642 2b2468 433695 6a50bd 9a78d6 fff2d3 5a48b0 3c3187 241d5c",
  "7a3413 a14a16 c4641a df8224 efa23a f7be5f fcd68d fffaf0 ffe9bd",
  "0b4650 10636b 178287 2ba39f 5cc0b4 99d8c9 cfeee0 f6f6e8 ffd9c2",
  "ef5a2f fff4e4 33343f f6a03c 9edbd2 5fbfba 2f9c9f 187981 0f5b66",
].flatMap((row) => row.split(" "));

const SHADER = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform int uPrint;
out vec4 o;
const int SHEETS = 9;
const int PAPER[${PAPERS.length}] = int[${PAPERS.length}](${PAPERS.map((c) => `0x${c}`).join(", ")});

float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*f*(f*(f*6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p, int n){
  float a = .5, s = 0.;
  mat2 m = mat2(.8, .6, -.6, .8);
  for (int i = 0; i < 6; i++) { if (i >= n) break; s += a * (noise(p) - .5); p = m * p * 2.03 + 7.1; a *= .5; }
  return s;
}
mat2 turn(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
float disc(vec2 p, float r){ return length(p) - r; }
// A leaf that grows up from the origin: its length, and half its width.
float leaf(vec2 p, float l, float w){
  p.y -= l * .5;
  p = abs(p);
  float h = l * .5, r = (h * h + w * w) / (2. * w);
  return length(p - vec2(w - r, 0.)) - r;
}

// How far a point is outside a sheet's paper. Sheet 0 lies on top; p is up to 1 from the middle up
// and down, and as much more to the sides as the print is wider than high.
float sheet(int i, vec2 p){
  float f = float(i);
  if (uPrint == 0) {                         // hills, the sun, and the sky around it in rings
    if (i < 4) {
      float y = -.62 + f * .21;
      return p.y - y - .13 * sin(p.x * (2.6 - f * .3) + f * 2.1) - .2 * fbm(vec2(p.x * 1.6 + f * 9., f * 3.), 3);
    }
    vec2 q = p - vec2(.12, .16);
    if (i == 4) return disc(q, .235);
    float r = .40 + (7. - f) * .26;
    return -(disc(q, r) + .035 * sin(atan(q.y, q.x) * 3. + f * 1.3) * r);
  }
  if (uPrint == 1) {                         // a coast from above
    vec2 q = p + vec2(fbm(p * 1.7 + 3., 4), fbm(p * 1.7 + 19., 4)) * .6;
    float h = -q.x * .75 + q.y * .55 + .42 * sin(q.y * 2.3 + .6);
    h += .8 * exp(-dot(q - vec2(.72, .05), q - vec2(.72, .05)) * 9.);
    h += .8 * exp(-dot(q - vec2(.98, -.55), q - vec2(.98, -.55)) * 16.);
    return -(h + fbm(p * 5. + 11., 4) * .16 - .40 + f * .150);
  }
  if (uPrint == 2) {                         // walls on both sides, light at the end
    float c = .05 + .16 * sin(p.y * 1.7 + f * .35) + .05 * sin(p.y * 4.1 + f);
    float w = .74 - f * .092 + .10 * sin(p.y * 2.6 + f * 1.7) + .16 * (p.y * .5 + .2) * (1. - f * .06);
    return w + .10 * fbm(vec2(p.y * 3., f * 5.), 3) - abs(p.x - c);
  }
  if (uPrint == 3) {                         // leaves from the edges, and a clearing
    if (i > 6) return i == 7 ? disc(p - vec2(-.02, .05), .36) : -1.;
    float d = 9.;
    for (int j = 0; j < 7; j++) {
      float k = float(j), a = k / 7. * 6.2832 + f * .45 + .3 * sin(f * 3. + k);
      vec2 root = vec2(cos(a), sin(a)) * vec2(uRes.x / uRes.y * 1.12, 1.12);
      vec2 q = turn(-(a + 1.5708) + .45 * sin(k * 2.1 + f * 1.9)) * (p - root);
      float l = (1.02 - .03 * f + .12 * sin(f + k * 1.7)) * mix(.62, .98, f / 7.);
      float rib = max(abs(q.x) - .006, q.y - l * .86);
      d = min(d, max(leaf(q, l, .115 + .012 * f), -rib));
    }
    return d;
  }
  if (uPrint == 4) {                         // clouds before the moon
    if (i > 4) return i == 8 ? -1. : disc(p - vec2(-.10, .24), i == 5 ? .42 : i == 6 ? .60 : .82);
    float y = -.78 + f * .23, d = p.y - y + .05;
    for (int j = 0; j < 7; j++) {
      float k = float(j);
      d = min(d, disc(p - vec2(-1.15 + k * .40 + .13 * sin(f * 2.3 + k), y), .17 + .08 * sin(k * 2.7 + f * 1.4)));
    }
    return d;
  }
  if (uPrint == 5) {                         // dunes
    if (i > 6) return i == 7 ? disc(p - vec2(.62, .56), .15) : -1.;
    return (p.y + .70 - f * .185 - .20 * sin(p.x * 1.35 + f * 1.15 + .4) - .075 * sin(p.x * 3.1 - f * 1.9)) * .86;
  }
  if (uPrint == 6) {                         // crests, one behind the other
    if (i == 8) return -1.;
    float t = fract(p.x * 1.55 + f * .63 + .25 * sin(f * 2.));
    return (p.y + .92 - f * .215 - pow(sin(t * 3.14159), .62) * (.25 - .012 * f)) * .62;
  }
  if (i > 3) {                               // two fish over rings of water
    vec2 q = p - vec2(.05, -.02);
    float r = .56 + (7. - f) * .215, a = atan(q.y, q.x);
    return -(disc(q, r) + .04 * sin(a * 4. + f * 1.7) * r + .015 * sin(a * 7. - f) * r);
  }
  float s = i < 2 ? 1. : -1.;
  vec2 q = (p - vec2(s * .31, s * .12)) * turn(s > 0. ? .42 : 3.56) * .80;
  q.x += .09 * sin(q.y * 3.2 + 1.2);
  float body = leaf(q + vec2(0., .46), .98, .155);
  if (i % 2 == 0) {
    float spots = min(disc((q - vec2(.03, .30)) * vec2(1., .8), .105), disc((q - vec2(-.05, .03)) * vec2(1., .75), .10));
    return max(min(spots, disc(q - vec2(.03, -.22), .065)), body + .016);
  }
  vec2 t = vec2(q.x, -q.y - .40), g = q - vec2(0., .17);
  float tail = min(leaf(turn(.42) * t, .40, .07), leaf(turn(-.42) * t, .40, .07));
  return min(body, min(tail, min(leaf(turn(2.25) * g, .36, .06), leaf(turn(-2.25) * g, .36, .06))));
}

void main(){
  vec2 p = (gl_FragCoord.xy / uRes * 2. - 1.) * vec2(uRes.x / uRes.y, 1.);
  float px = 2. / uRes.y, left = 1.;
  const vec2 LIGHT = vec2(.58, -.81);        // from the upper left
  vec3 c = vec3(0.);
  for (int i = 0; i < SHEETS; i++) {
    bool last = i == SHEETS - 1;
    float d = last ? -1. : sheet(i, p), cover = clamp(.5 - d / px, 0., 1.);
    if (cover <= 0.) continue;
    int hex = PAPER[uPrint * SHEETS + i];
    vec3 tone = pow(vec3((hex >> 16) & 255, (hex >> 8) & 255, hex & 255) / 255., vec3(2.2));
    float lit = 1.;                          // under the sheets above it
    for (int j = i - 1; j >= max(0, i - 5); j--) {
      float drop = float(i - j), soft = .004 + drop * .011;
      lit *= 1. - smoothstep(soft, -soft, sheet(j, p - LIGHT * drop * .0125)) * (.46 / (1. + drop * .45));
    }
    float edge = 0.;                         // its own edge, where it faces the light or turns away
    if (!last) {
      vec2 e = vec2(.004, 0.);
      vec2 n = vec2(sheet(i, p + e.xy) - sheet(i, p - e.xy), sheet(i, p + e.yx) - sheet(i, p - e.yx));
      edge = dot(normalize(n + 1e-6), -LIGHT) * smoothstep(.009, .001, -d);
    }
    float grain = 1. + (noise(gl_FragCoord.xy * .28 + float(i) * 31.) - .5) * .03
                     + (noise(gl_FragCoord.xy * .045 + float(i) * 7.) - .5) * .03;
    c += left * cover * tone * lit * grain * (1. + .07 * (p.y * .5 - p.x * .3)) * (1. + edge * .2);
    left *= 1. - cover;
    if (left < .003) break;
  }
  o = vec4(pow(c, vec3(1. / 2.2)), 1.);
}`;

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
try {
  const page = await browser.newPage();
  page.on("console", (m) => m.type() === "error" && console.error(m.text()));
  for (const [i, { id, w, h }] of PRINTS.entries()) {
    const url = await page.evaluate(
      ({ shader, print, width, height }) => {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true });
        const p = gl?.createProgram();
        if (!gl || !p) throw new Error("WebGL2 did not start");
        for (const [type, source] of [
          [gl.VERTEX_SHADER, "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"],
          [gl.FRAGMENT_SHADER, shader],
        ] as const) {
          const s = gl.createShader(type) as WebGLShader;
          gl.shaderSource(s, source);
          gl.compileShader(s);
          if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
          gl.attachShader(p, s);
        }
        gl.bindAttribLocation(p, 0, "a");
        gl.linkProgram(p);
        gl.useProgram(p);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(gl.getUniformLocation(p, "uRes"), width, height);
        gl.uniform1i(gl.getUniformLocation(p, "uPrint"), print);
        gl.viewport(0, 0, width, height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return canvas.toDataURL("image/png");
      },
      // Drawn three times as large, so every cut is smooth.
      { shader: SHADER, print: i, width: w * 3, height: h * 3 },
    );
    const file = `${OUT}${id}.webp`;
    await sharp(Buffer.from(url.split(",")[1] ?? "", "base64"))
      .removeAlpha()
      .resize({ width: w, height: h })
      .webp({ quality: 88, effort: 6, smartSubsample: true })
      .toFile(file);
    console.log(`prints/${id}.webp`, `${Math.round(statSync(file).size / 1024)} KB`);
  }
} finally {
  await browser.close();
}

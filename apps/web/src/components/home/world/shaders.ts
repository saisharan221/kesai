// The landscape of places.ts as three small shaders. Two of them survey the ground once, into
// textures: the landscape itself, and the page, which lies on top of it as a sheet of its own and
// is cut open beside the headline. The third one draws both for a camera flying over them: sheets
// of paper, one above the other, with cut edges, shadows and light, and the screens lying on them.
// Places on the ground are in its own units and up is towards the camera; places on the page are in
// its pixels, from the upper left corner of the app the first screen shows.
import { MOST_PIECES, PLATES_GLSL, ROCKS_GLSL } from "./places.ts";

export const VERTEX = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

/** Hills with a little chance in them, the same on every computer. */
export const NOISE = `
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
float hill(vec2 p, float x, float y, float rx, float ry, float turn){
  p -= vec2(x, y);
  float s = sin(turn), k = cos(turn);
  p = mat2(k, -s, s, k) * p / vec2(rx, ry);
  return exp(-dot(p, p));
}
`;

const SHAPES = `
${PLATES_GLSL}
const float RISE = 16.;                      // of a screen above the land
const float ROUND = 12.;                     // its corners
const float SLOT = 24.;                      // how deep the page's own paper is cut, below a piece of it
const vec2 LIGHT = vec2(.56, .83);           // the way the light travels
// How far a point is outside a box with round corners, from its middle; under 0 inside.
float box(vec2 p, vec2 size, float r){
  vec2 d = abs(p) - size + r;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
}
`;

const SURVEYS = (height: string, light: string) => `#version 300 es
precision highp float;
uniform vec4 uBox;     // the part to survey: left, top, width, height
uniform float uCell;   // how much of it one texel covers
uniform vec3 uEdge;    // how far the page reaches beside its words, from where on its edge turns
                       // left, and one over how far that takes: downwards, or upwards under 0
uniform float uShore;  // where the page goes on again, below the landscape
uniform vec2 uWhole;   // between which heights it is whole all the way across, for words to stand on
out vec4 o;            // height, its slope across and down, how much light there is

${NOISE}
${SHAPES}
float height(vec2 p){
${height}
}

void main(){
  vec2 p = uBox.xy + gl_FragCoord.xy * uCell;
  float h = height(p), light = 1.;
${light}
  o = vec4(h, vec2(dFdx(h), dFdy(h)) / uCell, light);
}`;

/** The landscape: land around every screen, as far as it takes to lie on it, and some rocks. */
export const SURVEY = SURVEYS(
  `  vec2 q = p + vec2(fbm(p*.0052 + 3., 4), fbm(p*.0052 + 19., 4)) * 120.;
  float h = -.98;
  for (int i = 0; i < PLATES; i++) {
    float d = box(q - PLATE[i].xy, PLATE[i].zw + 6., 60.);
    h = max(h, -.98 + 1.46 * exp(-max(d, 0.) / 106.) + max(-d, 0.) * .01);
  }
  ${ROCKS_GLSL}
  float near = smoothstep(-.62, .05, h);
  h += fbm(p*.0060 + 40., 3) * .34;
  h += fbm(p*.0150 + 11., 3) * .52 * near;
  h += fbm(p*.0520 + 5., 2) * .05 * near;
  for (int i = 0; i < PLATES; i++) h = max(h, .12 - max(box(p - PLATE[i].xy, PLATE[i].zw, 14.) - 8., 0.) * .02);
  return h;`,
  `  for (int i = 0; i < PLATES; i++)
    light *= 1. - .72 * smoothstep(36., -36., box(p - LIGHT * 52. - PLATE[i].xy, PLATE[i].zw, ROUND));`,
);

/** The page: whole on the left, where its words stand. It ends beside them, and behind the app; on a
    phone it ends above them. On a tablet it is whole around the words of the studies too, and below
    the studies it goes on. */
export const CUT = SURVEYS(
  `  vec2 q = p + vec2(fbm(p*.0052 + 3., 4), fbm(p*.0052 + 19., 4)) * 150.;
  float u = clamp((q.y - uEdge.y) * uEdge.z, 0., 1.);
  float x = uEdge.x + 26. * sin(q.y * .0135 + 2.6) - 1750. * u * u * (3. - 2. * u);
  float steep = 1750. * 6. * u * (1. - u) * uEdge.z;
  float d = (x - q.x) / sqrt(1. + steep * steep);
  d = max(d, q.y - uShore - 34. * sin(q.x * .0052 + 1.2) - 20. * sin(q.x * .0129));
  d = max(d, min(q.y - uWhole.x, uWhole.y - q.y) + 16. * sin(q.x * .0104 + 4.1));
  float h = -.98 + (d < 0. ? .98 * exp(d / 74.) : min(.98 + d * .011, 2.6));
  float near = smoothstep(-.62, .05, h);
  h += fbm(p*.0060 + 40., 3) * .34 * smoothstep(-.96, -.7, h);
  h += fbm(p*.0170 + 11., 6) * .74 * near;
  h += fbm(p*.0620 + 5., 3) * .09 * near;
  return h;`,
  "",
);

export const SEEN = `#version 300 es
precision highp float;
uniform sampler2D uMap, uCut, uAtlas, uScreen0, uScreen1, uScreen2;
uniform vec4 uBox, uCutBox, uCutLow;         // what the surveys cover: the land, the page, where it goes on
uniform float uSplit;                        // how much of the page's survey is the first part
uniform vec2 uRes, uCentre, uCorner;         // the canvas; where on it the camera looks; the app's corner on it
uniform float uDpr, uFocal, uT, uDay, uOpen;
uniform vec3 uEye, uRight, uUp, uAhead;      // the camera, and its three directions
uniform vec2 uFog;                           // how far out the landscape starts to be lost, and is
uniform vec2 uEnd;                           // where on the canvas it ends in the page, and over how much
uniform vec2 uTop;                           // the same at the upper end
uniform int uCutUp, uPieces;                 // which screen has pieces cut out of it, and how many
uniform vec4 uPiece[${MOST_PIECES}];                     // each one's middle, from that of the screen, and half its size
uniform float uOn[${MOST_PIECES}];                       // how far each has come out: 0 is level with the screen
uniform vec4 uOut;                           // how high they come, how large, how far they turn, how round they are
uniform vec4 uAround;                        // all of them: their middle, and half their size
uniform vec2 uRead[3];                       // screens being read: which, and how far each is picked up for that
uniform vec3 uGrid;                          // the atlas: screens side by side, and the inner part of a cell
uniform vec2 uShown;                         // how far the small pictures and the large ones are there
out vec4 o;

${SHAPES}
const int SHEETS = 9;
const float LEVEL[9] = float[9](0., -.040, -.095, -.165, -.255, -.365, -.495, -.645, -.82);
const float THICK = 11.;                     // of one sheet

vec3 rgb(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
vec3 sheet(float t){ // 0 is the highest one below the land, 1 the deepest
  if (uDay > .5) {
    vec3 a = rgb(236., 242., 254.), m = rgb(186., 208., 250.), z = rgb(143., 176., 243.);
    return t < .45 ? mix(a, m, t / .45) : mix(m, z, (t - .45) / .55);
  }
  vec3 a = rgb(94., 132., 250.), m = rgb(28., 48., 132.), z = rgb(12., 18., 46.);
  return t < .40 ? mix(a, m, pow(t / .40, .66)) : mix(m, z, pow((t - .40) / .60, .70));
}
// Which way is out of a box, at that point.
vec2 out_of(vec2 p, vec2 size, float r){
  vec2 e = vec2(.5, 0.);
  return normalize(vec2(box(p + e.xy, size, r) - box(p - e.xy, size, r),
                        box(p + e.yx, size, r) - box(p - e.yx, size, r)) + 1e-5);
}
// Where a ray from the camera is at that height.
vec2 at_height(vec3 ray, float up){ return uEye.xy + ray.xy * ((up - uEye.z) / min(ray.z, -1e-3)); }
float breath(vec2 p){ return .011 * sin(p.x * .013 + uT * .55) * sin(p.y * .011 - uT * .42 + 1.7); }
vec4 ground(vec2 p){
  vec4 s = texture(uMap, (p - uBox.xy) / uBox.zw);
  s.x += breath(p);
  return s;
}
vec4 page(vec2 p){
  bool low = p.y > uCutLow.y + 4.;
  vec4 b = low ? uCutLow : uCutBox;
  vec2 uv = clamp((p - b.xy) / b.zw, .001, .999);
  uv.y = low ? mix(uSplit, 1., uv.y) : uv.y * uSplit;
  vec4 s = texture(uCut, uv);
  s.x += breath(p);
  return s;
}
bool on_page(vec2 p, vec4 b){ return all(greaterThan(p, b.xy)) && all(lessThan(p, b.xy + b.zw)); }
// The page opens from the middle outward: every sheet draws back to its own edge, the upper ones first.
float drawn(int i){
  float x = clamp((uOpen - float(i) * .034) / .72, 0., 1.);
  float e = 1. - pow(1. - x * x * (3. - 2. * x), 1.7);
  return mix(-1.38 - float(i) * .012, LEVEL[i], e);
}
vec3 screen(int i, vec2 at, vec2 across, vec2 down){
  vec2 size = 2. * PLATE[i].zw, uv = clamp(at / size + .5, 0., 1.);
  across /= size; down /= size;
  vec3 blank = uDay > .5 ? vec3(.985) : vec3(.075);
  float rows = ceil(float(PLATES) / uGrid.x);
  vec2 cell = vec2(mod(float(i), uGrid.x), floor(float(i) / uGrid.x)), grid = 1. / vec2(uGrid.x, rows);
  vec2 inner = uGrid.yz * grid;
  vec3 c = textureGrad(uAtlas, (cell + .5) * grid + (uv - .5) * inner, across * inner, down * inner).rgb;
  c = mix(blank, c, uShown.x);
  if (i < 3 && uShown.y > 0.) {
    vec3 large = i == 0 ? textureGrad(uScreen0, uv, across, down).rgb
               : i == 1 ? textureGrad(uScreen1, uv, across, down).rgb
               : textureGrad(uScreen2, uv, across, down).rgb;
    c = mix(c, large, uShown.y);
  }
  return pow(c, vec3(2.2));
}

// The light on a screen: a little more of it at the corner it comes from.
vec3 lit(vec3 tone, vec2 at, vec2 size){
  return tone * 1.08 + rgb(120., 150., 235.) * .022 * exp(-length((at + size) / size) * 1.1);
}

float left = 1.;                             // how much still shows through
float dim = 1.;                              // the shadow of what is picked up
vec4 c = vec4(0.);
void add(vec3 tone, float cover){ c += left * cover * vec4(tone * dim, 1.); left *= 1. - cover; }

// A screen that is read is picked up: it rises, and its far side turns up to the reader.
vec3 turned(vec3 v, float a){ return v * cos(a) + cross(uRight, v) * sin(a) + uRight * dot(uRight, v) * (1. - cos(a)); }
vec2 on_plate(vec3 ray, vec3 at, vec3 u, vec3 v, vec3 n){
  vec3 q = uEye - at + ray * (dot(at - uEye, n) / dot(ray, n));
  return vec2(dot(q, u), dot(q, v));
}
bool read(int i){
  for (int k = 0; k < 3; k++) if (uRead[k].y > .002 && int(uRead[k].x) == i) return true;
  return false;
}
void picked_up(vec3 ray, vec2 here){
  float dark = 1.;
  for (int k = 0; k < 3; k++) {
    float on = uRead[k].y;
    if (on <= .002) continue;
    int i = int(uRead[k].x);
    vec2 size = PLATE[i].zw;
    float a = -on * .34, rise = RISE + on * 170.;
    vec3 u = turned(vec3(1., 0., 0.), a), v = turned(vec3(0., 1., 0.), a), n = turned(vec3(0., 0., 1.), a);
    vec3 at = vec3(PLATE[i].xy, rise);
    vec2 p = on_plate(ray, at, u, v, n);
    vec2 across = on_plate(ray + uRight / uDpr, at, u, v, n) - p, down = on_plate(ray - uUp / uDpr, at, u, v, n) - p;
    float d = box(p, size, ROUND);
    vec2 o = out_of(p, size, ROUND);
    float px = length(vec2(dot(o, across), dot(o, down)));
    float cover = clamp(.5 - d / px, 0., 1.);
    if (cover > 0.) {
      vec3 tone = screen(i, p, across, down);
      if (uDay < .5) {
        tone = tone * (1.08 + on * .85) + rgb(120., 150., 235.) * (.022 + on * .04) * exp(-length((p + size) / size) * 1.1);
        tone += smoothstep(1.6 * px + 1.2, .4, -d) * (.10 + on * .12) * (.35 + max(dot(o, -LIGHT), 0.));
      }
      add(tone, cover);
    }
    float edge = clamp(.5 - box(on_plate(ray, at - n * RISE, u, v, n), size, ROUND) / px, 0., 1.);
    if (edge > 0.) add(uDay > .5 ? rgb(196., 207., 232.) : rgb(66., 76., 112.), edge);
    float soft = 16. + on * 70.;
    dark *= 1. - on * (uDay > .5 ? .30 : .62) * smoothstep(soft, -soft, box(here - PLATE[i].xy - LIGHT * rise * .8, size, ROUND));
  }
  dim = dark;
}

// Pieces of a screen come out of it, and their far sides turn up to the reader. Those in front first.
void pieces_of(int i, vec3 ray){
  for (int k = 0; k < uPieces; k++) {
    float on = uOn[k], a = uOut.z * on, large = 1. + (uOut.y - 1.) * on, high = uOut.x * on;
    if (on <= .002) continue;
    vec2 size = uPiece[k].zw * large;
    float round = uOut.w * large;
    vec3 u = vec3(1., 0., 0.), v = vec3(0., cos(a), -sin(a)), n = vec3(0., sin(a), cos(a));
    vec3 at = vec3(PLATE[i].xy + uPiece[k].xy, RISE + high);
    vec2 p = on_plate(ray, at, u, v, n);
    if (box(p, size, round) > 40.) continue;
    vec2 across = on_plate(ray + uRight / uDpr, at, u, v, n) - p, down = on_plate(ray - uUp / uDpr, at, u, v, n) - p;
    float d = box(p, size, round);
    vec2 o = out_of(p, size, round);
    float px = length(vec2(dot(o, across), dot(o, down)));
    float cover = clamp(.5 - d / px, 0., 1.);
    if (cover > 0.) {
      vec2 there = uPiece[k].xy + p / large;
      vec3 tone = screen(i, there, across / large, down / large);
      if (uDay < .5) {
        tone = lit(tone, there, PLATE[i].zw) + (tone * .5 + .004) * on;
        tone += smoothstep(1.6 * px + 1., .3, -d) * on * .10 * (.35 + max(dot(o, -LIGHT), 0.));
      }
      add(tone, cover);
    }
    // Its side, as far as it is out.
    float side = clamp(.5 - box(on_plate(ray, at - n * min(high, 9.), u, v, n), size, round) / px, 0., 1.);
    if (side > 0.) add(uDay > .5 ? rgb(196., 207., 232.) : rgb(44., 48., 62.), side);
  }
}
// What is left of the screen where they were: a slot, cut through it into the paper below, and their
// shadows.
vec3 without_pieces(int i, vec3 ray, vec2 p, vec2 across, vec2 down, vec3 tone){
  float dark = 1.;
  for (int k = 0; k < uPieces; k++) {
    float on = uOn[k];
    if (on <= .002) continue;
    vec2 size = uPiece[k].zw, q = p - uPiece[k].xy;
    float d = box(q, size, uOut.w);
    float high = uOut.x * on, soft = 5. + high * .5;
    dark *= 1. - (uDay > .5 ? .30 : .55) * on * smoothstep(soft, -soft, box(q - LIGHT * high * .9, size, uOut.w));
    if (d > 2.) continue;
    vec2 o = out_of(q, size, uOut.w);
    float px = length(vec2(dot(o, across), dot(o, down)));
    float open = clamp(.5 - d / px, 0., 1.);
    if (open <= 0.) continue;
    vec2 down_there = at_height(ray, RISE - SLOT) - PLATE[i].xy - uPiece[k].xy;
    float sun = smoothstep(7., -7., box(down_there - LIGHT * SLOT, size, uOut.w));
    vec3 slot = uDay > .5 ? mix(rgb(150., 180., 243.), rgb(196., 214., 250.), sun) : mix(rgb(11., 16., 42.), rgb(24., 38., 104.), sun);
    for (int j = 4; j > 0; j--) {
      float wall = box(at_height(ray, RISE - SLOT * float(j) / 4.) - PLATE[i].xy - uPiece[k].xy, size, uOut.w);
      slot = mix(slot, sheet(.13 + float(j - 1) * .19), clamp(.5 + wall / px, 0., 1.));
    }
    tone = mix(tone, slot, open);
  }
  return tone * dark;
}

// The page itself, seen from straight above. Returns how much light it leaves what lies below it.
float cut(vec2 p){
  if (!on_page(p, uCutBox) && !on_page(p, uCutLow)) return 1.;
  vec4 g = page(p);
  if (g.x > drawn(SHEETS - 2) - .02) {
    for (int i = 0; i < SHEETS - 1; i++) {
      float depth = float(i), slope = max(length(g.yz), .0009);
      float d = (g.x - drawn(i)) / slope;    // px in from this sheet's edge
      float cover = clamp(d * uDpr + .5, 0., 1.);
      if (cover <= 0.) continue;
      float facing = dot(-g.yz / slope, -LIGHT);
      if (i == 0) {                          // the page's own ground shows through, except at its edge
        vec3 rock = uDay > .5 ? rgb(249., 249., 251.) : rgb(20., 22., 29.);
        vec3 lip = uDay > .5 ? rgb(255., 255., 255.) : rgb(74., 92., 150.);
        float shore = exp(-max(d, 0.) / 46.) * .5;
        c += left * cover * vec4(mix(rock, lip, smoothstep(2.4, .3, d) * (.35 + .65 * max(facing, 0.))) * shore, shore);
        left *= 1. - cover;
        if (left < .004) return 1.;
        continue;
      }
      float lightness = 1.;                  // under the sheets above it
      for (int j = i - 1; j >= max(0, i - 4); j--) {
        float drop = depth - float(j);
        vec4 r = page(p - LIGHT * drop * 5.2);
        float over = (r.x - drawn(j)) / max(length(r.yz), .0009), soft = 1.6 + drop * 3.4;
        lightness *= 1. - smoothstep(-soft, soft, over) * (.40 / (1. + drop * .55));
      }
      vec3 tone = sheet((depth - 1.) / 7.) * mix(1., lightness, uDay > .5 ? .34 : 1.);
      float lip = smoothstep(1.7, .2, d) * max(facing, 0.);
      add(tone * (1. + lip * (uDay > .5 ? .10 : .85)) + lip * (uDay > .5 ? .02 : .010), cover);
      if (left < .004) return 1.;
    }
  }
  vec4 r = page(p - LIGHT * 74.);
  float over = (r.x - drawn(SHEETS - 2)) / max(length(r.yz), .0022);
  return 1. - (uDay > .5 ? .34 : .86) * smoothstep(-110., 40., over);
}

void main(){
  vec2 s = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  o = vec4(0.);
  vec3 ray = uAhead * uFocal + uRight * (s.x - uCentre.x) - uUp * (s.y - uCentre.y);
  #define AT(up) at_height(ray, up)
  vec2 here = AT(0.), across = dFdx(here), down = dFdy(here);
  float seen = smoothstep(0., uEnd.y, uEnd.x - s.y) * smoothstep(0., uTop.y, s.y - uTop.x);
  if (seen <= 0.) return;

  float shade = cut(s - uCorner);
  float far = length(ray) * uEye.z / max(-ray.z, 1e-3);
  float clear = ray.z > -1. ? 0. : 1. - smoothstep(uFog.x, uFog.y, far);
  vec4 above = c;                            // the page is never lost in the distance
  float through = left;
  c = vec4(0.);
  left = through * clear > .003 ? 1. : 0.;

  if (left > 0.) picked_up(ray, here);

  // The one screen that lies here.
  int i = 0;
  float d = 1e6;
  vec2 top = AT(RISE);
  for (int j = 0; j < PLATES; j++) {
    float e = box(top - PLATE[j].xy, PLATE[j].zw, ROUND);
    if (e < d) { d = e; i = j; }
  }
  if (left > 0. && d < 90. && !read(i)) {
    vec2 size = PLATE[i].zw;
    vec2 p = AT(RISE) - PLATE[i].xy;
    bool cut_up = i == uCutUp && box(p - uAround.xy, uAround.zw, 0.) < 120.;
    if (cut_up) pieces_of(i, ray);
    vec2 n = out_of(p, size, ROUND);
    float px = length(vec2(dot(n, across), dot(n, down)));
    float cover = clamp(.5 - d / px, 0., 1.);
    if (cover > 0.) {
      vec3 tone = screen(i, p, across, down);
      if (uDay < .5) {
        tone = lit(tone, p, size);
        tone += smoothstep(1.6 * px + 1.2, .4, -d) * .10 * (.35 + max(dot(n, -LIGHT), 0.));
      }
      if (cut_up) tone = without_pieces(i, ray, p, across, down, tone);
      add(tone, cover);
    }
    // Its side, down to the land.
    float side = clamp(.5 - box(here - PLATE[i].xy, size, ROUND) / px, 0., 1.);
    if (side > 0.) add(uDay > .5 ? rgb(196., 207., 232.) : rgb(52., 58., 80.), side);
  }

  for (int i = 0; i < SHEETS; i++) {
    if (left < .004) break;
    float depth = float(i), up = -depth * THICK;
    vec2 w = AT(up);
    vec4 g = ground(w);
    float slope = max(length(g.yz), .0009);
    vec2 n = -g.yz / slope;
    float facing = dot(n, -LIGHT);
    float px = max(length(vec2(dot(n, across), dot(n, down))), 1e-4);
    if (i > 0) {                             // the cut edge of the sheet above
      float wall = clamp((g.x - LEVEL[i - 1]) / slope / px + .5, 0., 1.);
      if (wall > 0.) {
        vec3 tone = i > 1 ? sheet((depth - 2.) / 7.) : uDay > .5 ? rgb(232., 238., 251.) : rgb(40., 48., 84.);
        float lit = facing * .5 + .5;
        add(tone * (uDay > .5 ? mix(.84, 1.03, lit) : mix(.30, 1.25, lit)) * mix(g.w, 1., .35), wall);
      }
    }
    float d = (g.x - LEVEL[i]) / slope;
    float cover = i == SHEETS - 1 ? 1. : clamp(d / px + .5, 0., 1.);
    if (cover <= 0.) continue;
    if (i == 0) {                            // the land
      vec3 rock = uDay > .5 ? rgb(249., 249., 251.) : rgb(20., 22., 29.);
      vec3 lip = uDay > .5 ? rgb(255., 255., 255.) : rgb(74., 92., 150.);
      vec3 tone = mix(rock, lip, smoothstep(1.6 * px + 1.6, .4, d) * (.35 + .65 * max(facing, 0.)));
      add(tone * mix(g.w, 1., uDay > .5 ? .72 : 0.), cover);
      continue;
    }
    vec3 tone = sheet((depth - 1.) / 7.);
    float lightness = 1.;                    // under the sheets above it
    for (int j = i - 1; j >= max(0, i - 4); j--) {
      float drop = depth - float(j);
      vec4 r = ground(w - LIGHT * drop * 7.);
      float over = (r.x - LEVEL[j]) / max(length(r.yz), .0009), soft = 1.6 + drop * 4.;
      lightness *= 1. - smoothstep(-soft, soft, over) * (.40 / (1. + drop * .55));
    }
    tone *= mix(1., lightness, uDay > .5 ? .34 : 1.);
    float lip = i == SHEETS - 1 ? 0. : smoothstep(1.6 * px + 1.2, .3, d) * max(facing, 0.);
    tone = tone * (1. + lip * (uDay > .5 ? .10 : .85)) + lip * (uDay > .5 ? .02 : .010);
    add(tone * mix(1., g.w, uDay > .5 ? .5 : 1.), cover);
  }
  c.rgb *= shade;
  c = above + through * clear * c;
  vec3 straight = c.a > 0. ? c.rgb / c.a : vec3(0.);
  o = vec4(pow(straight, vec3(1. / 2.2)), 1.) * c.a * seen;
}`;

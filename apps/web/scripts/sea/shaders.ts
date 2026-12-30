// The sea the home page opens onto, as two small shaders. The first one surveys it once: how high
// the ground is at every place, into a texture. The second one draws it from that, thirty times a
// second: nine sheets, one above the other, with real edges, shadows and light.
//
// Places are in the page's pixels, counted from the top left corner of the app's screen, because
// the app is a window onto this sea: its islands and its harbour are where geometry.ts says.

export const VERTEX = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

/** Hills with a little chance in them, the same on every computer. */
export const NOISE = `float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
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

export const SURVEY = `#version 300 es
precision highp float;
uniform vec4 uBox;     // the part of the world to survey: left, top, width, height
uniform float uCell;   // how much of it one texel covers
out vec4 o;            // height, its slope across and down, how the land is lit

${NOISE}
// The coast beside the page's words: it runs down along them, and turns west just inside the app.
float page(vec2 q){
  float u = clamp((q.y + 92.) / 150., 0., 1.);
  float x = mix(826. + 26. * sin(q.y * .0135 + 2.6), 290., u * u * (3. - 2. * u));
  float tilt = u * (1. - u) * 6. * 536. / 150.;
  float d = (x - q.x) / sqrt(1. + tilt * tilt);          // px in from the coast
  return d < 0. ? .98 * exp(d / 74.) : min(.98 + d * .011, 2.6);
}

float height(vec2 p){
  vec2 q = p + vec2(fbm(p*.0052 + 3., 4), fbm(p*.0052 + 19., 4)) * 150.;
  float h = -.98;
  // The mainland: the page itself. The headline stands on it.
  h += 1.95 * hill(q, 238., 250., 196., 300., .10);
  h += 1.90 * hill(q, 20., 330., 190., 460., 0.);
  h += 1.70 * hill(q, 276., 640., 214., 190., -.12);
  h += 2.60 * smoothstep(60., -300., q.x);
  h += page(q);
  h += 2.60 * smoothstep(690., 900., q.y + .22 * max(q.x - 1220., 0.));
  h -= .95 * hill(q, 446., 350., 46., 38., .2);      // Port Merrow
  // Holm, with a bay on its south side
  h += 1.30 * hill(q, 560., 196., 44., 66., .75);
  h += 1.18 * hill(q, 630., 134., 66., 36., -.55);
  h -= .55 * hill(q, 612., 196., 26., 30., .2);
  // Tarn: two humps and a neck
  h += 1.28 * hill(q, 690., 352., 32., 42., .5);
  h += 1.12 * hill(q, 738., 398., 28., 28., 0.);
  // Innis, which reaches out of the app
  h += 1.45 * hill(q, 884., 60., 86., 66., .35);
  h += 1.62 * hill(q, 1066., -74., 74., 122., .62);
  h -= .55 * hill(q, 846., -76., 46., 74., .4);
  h += 1.30 * hill(q, 1262., -330., 52., 40., .5);
  h += 1.05 * hill(q, 1330., -292., 30., 34., .2);
  h += 1.62 * hill(q, 1010., -352., 17., 12., .4);
  h += 1.30 * hill(q, 1034., -334., 8., 8., 0.);
  // Sandry, the big one in the south east
  h += 1.42 * hill(q, 1010., 452., 100., 60., -.42);
  h += 1.18 * hill(q, 896., 520., 62., 38., -.2);
  h += 1.05 * hill(q, 1110., 372., 44., 58., .3);
  h -= .72 * hill(q, 954., 486., 32., 28., .4);
  // The far shore, for wide windows
  h += 2.00 * hill(q, 1790., 430., 210., 300., .30);
  h += 1.36 * hill(q, 1530., 268., 62., 46., -.5);
  h += 1.20 * hill(q, 1462., 330., 22., 15., .3);
  h += 1.30 * hill(q, 1660., -352., 74., 40., -.35);
  // Shallows between them
  h += .30 * hill(q, 640., 290., 200., 160., .4);
  h += .26 * hill(q, 880., 440., 250., 140., -.3);
  float near = smoothstep(-.62, .05, h);
  h += fbm(p*.0060 + 40., 3) * .34;                  // long, calm curves out at sea
  h += fbm(p*.0170 + 11., 6) * .74 * near;           // inlets along the coast
  h += fbm(p*.0620 + 5., 3) * .09 * near;
  // Skerries: small rocks off the coasts
  h += .98 * hill(q, 470., 204., 13., 9., .6);
  h += .90 * hill(q, 490., 222., 8., 7., 0.);
  h += 1.12 * hill(q, 806., 286., 14., 19., .4);
  h += .92 * hill(q, 826., 318., 8., 10., 0.);
  h += 1.02 * hill(q, 590., 452., 19., 11., -.4);
  h += .80 * hill(q, 622., 468., 8., 8., 0.);
  h += .98 * hill(q, 770., 500., 14., 11., .5);
  return h;
}

void main(){
  vec2 p = uBox.xy + gl_FragCoord.xy * uCell;
  float h = height(p);
  vec2 slope = vec2(dFdx(h), dFdy(h)) / uCell;
  float rock = fbm(p * .030, 6);
  vec2 rough = vec2(dFdx(rock), dFdy(rock)) / uCell;
  float lit = clamp(-(slope.x + slope.y) * 9.6 - (rough.x + rough.y) * 10.2, -1., 1.);
  o = vec4(h, slope, lit);
}`;

/** The sheets of the sea: how deep each one starts, and its colour. */
export const WATER = `const int SHEETS = 9;
const float LEVEL[9] = float[9](0., -.040, -.095, -.165, -.255, -.365, -.495, -.645, -.82);

vec3 rgb(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
vec3 water(float t){ // 0 in the shallows, 1 in the deep
  if (uDay > .5) {
    vec3 a = rgb(236., 249., 248.), m = rgb(184., 226., 226.), z = rgb(132., 200., 204.);
    return t < .45 ? mix(a, m, t / .45) : mix(m, z, (t - .45) / .55);
  }
  vec3 a = rgb(84., 190., 186.), m = rgb(18., 86., 98.), z = rgb(9., 27., 38.);
  return t < .40 ? mix(a, m, pow(t / .40, .66)) : mix(m, z, pow((t - .40) / .60, .70));
}
`;

export const RELIEF = `#version 300 es
precision highp float;
uniform sampler2D uMap;
uniform vec4 uBox;
uniform vec2 uRes, uOrigin, uLook, uWindow;  // the canvas; the app's corner on it; where we look from; the app's size
uniform float uDpr, uT, uDay, uOpen, uRim, uRound, uBare;
uniform vec3 uDrops[3];                      // where a part was set down, and how long ago (s)
out vec4 o;

${WATER}
// The sea opens from its deepest places outward: every sheet draws back to its own coast, the
// upper ones first.
float level(int i){
  float x = clamp((uOpen - float(i) * .034) / .72, 0., 1.);
  float e = 1. - pow(1. - x * x * (3. - 2. * x), 1.7);
  return mix(-1.38 - float(i) * .012, LEVEL[i], e);
}

vec4 ground(vec2 p){
  vec4 s = texture(uMap, (p - uBox.xy) / uBox.zw);
  s.x += .011 * sin(p.x * .013 + uT * .55) * sin(p.y * .011 - uT * .42 + 1.7);
  for (int i = 0; i < 3; i++) {
    float age = uDrops[i].z;
    if (age > 0. && age < 3.2) {
      float r = length(p - uDrops[i].xy), front = r - 120. - age * 340.;
      s.x += .13 * exp(-age * 1.25) * sin(front * .062) * exp(-front * front * .00013);
    }
  }
  return s;
}

float box(vec2 p, vec2 size, float r){
  vec2 d = abs(p - size * .5) - size * .5 + r;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr - uOrigin;
  float edge = box(p, uWindow, uRound);                 // under 0 inside the app's screen
  float inside = clamp(.5 - edge * uDpr, 0., 1.);
  float rim = 0.;
  if (edge > -.5 && edge < uRim + .5) {                 // the glass around it bends what lies below
    vec2 e = vec2(.75, 0.);
    vec2 n = normalize(vec2(box(p + e.xy, uWindow, uRound) - box(p - e.xy, uWindow, uRound),
                            box(p + e.yx, uWindow, uRound) - box(p - e.yx, uWindow, uRound)) + 1e-5);
    float t = clamp(edge / uRim, 0., 1.);
    p += n * uRim * (1.9 * t * t);                      // the edge of a lens: more of the sea, in less room
    rim = smoothstep(-.5, .5, edge) * (1. - smoothstep(uRim - .5, uRim + .5, edge));
  }

  vec2 light = normalize(vec2(.55 + .22 * sin(uT * .11), .83)); // from the upper left, slowly turning
  float left = 1.;                                      // how much still shows through
  vec4 c = vec4(0.);
  for (int i = 0; i < SHEETS; i++) {
    float depth = float(i);
    vec2 w = p - uLook * depth;
    vec4 s = ground(w);
    float slope = max(length(s.yz), .0009);
    float d = (s.x - level(i)) / slope;                 // px in from this sheet's edge
    float cover = i == SHEETS - 1 ? 1. : clamp(d * uDpr + .5, 0., 1.);
    if (cover <= 0.) continue;
    vec2 out_ = -s.yz / slope;
    float facing = dot(out_, -light);
    if (i == 0) {                                       // the land
      float shore = exp(-max(d, 0.) / 46.);
      vec3 rock = uDay > .5 ? rgb(249., 249., 251.) : rgb(19., 24., 27.);
      vec3 lit = rock * (1. + s.w * (uDay > .5 ? .045 : .42));
      vec3 lip = uDay > .5 ? rgb(255., 255., 255.) : rgb(70., 122., 128.);
      lit = mix(lit, lip, smoothstep(2.4, .3, d) * (.35 + .65 * max(facing, 0.)));
      float a = max(max(inside, rim) , shore * uBare);
      c += left * cover * vec4(lit * a, a);
      left *= 1. - cover;
      if (left < .004) break;
      continue;
    }
    vec3 tone = water((depth - 1.) / 7.);
    // What lies above throws its shadow down on this sheet, softer the higher it is.
    float lightness = 1.;
    for (int j = i - 1; j >= max(0, i - 4); j--) {
      float drop = depth - float(j);
      vec4 k = ground(w - light * drop * 5.2);
      float over = (k.x - level(j)) / max(length(k.yz), .0009);
      float soft = 1.6 + drop * 3.4;
      lightness *= 1. - smoothstep(-soft, soft, over) * (.40 / (1. + drop * .55));
    }
    tone *= mix(1., lightness, uDay > .5 ? .34 : 1.);
    // Its own edge catches the light where it faces it.
    float lip = i == SHEETS - 1 ? 0. : smoothstep(1.7, .2, d) * max(facing, 0.);
    tone = tone * (1. + lip * (uDay > .5 ? .10 : .85)) + lip * (uDay > .5 ? .02 : .010);
    tone *= mix(uDay > .5 ? 1. : .74, 1., max(inside, rim));
    c += left * cover * vec4(tone, 1.);
    left *= 1. - cover;
    if (left < .004) break;
  }
  if (rim > 0.) c.rgb *= 1. + rim * (uDay > .5 ? .06 : .55);
  vec3 straight = c.a > 0. ? c.rgb / c.a : vec3(0.);
  o = vec4(pow(straight, vec3(1. / 2.2)) * c.a, c.a);
}`;

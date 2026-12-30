// What drawing the landscape takes (WebGL2, no library): a canvas, programs that fill it, surveys of
// the ground, and a loop that rests while nobody looks.
import { VERTEX } from "./shaders.ts";

export interface Program {
  p: WebGLProgram;
  at: (uniform: string) => WebGLUniformLocation | null;
}

/** A part of the world: left, top, width, height. */
export type Box = readonly [number, number, number, number];

/** Between no heights at all. */
export const NOWHERE = [1e6, -1e6] as const;

/** WebGL2 with one triangle that covers the canvas, or null where that isn't there or slow. */
export function openCanvas(canvas: HTMLCanvasElement, keep: boolean) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: keep,
    powerPreference: "low-power",
    // Drawn by the processor alone this would be slow: then the picture is better.
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl?.getExtension("EXT_color_buffer_float")) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return gl;
}

export function program(gl: WebGL2RenderingContext, fragment: string): Program | null {
  const p = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(p, shader);
  }
  gl.bindAttribLocation(p, 0, "a");
  gl.linkProgram(p);
  if (gl.getProgramParameter(p, gl.LINK_STATUS)) {
    return { p, at: (name) => gl.getUniformLocation(p, name) };
  }
  if (import.meta.env.DEV) {
    for (const s of gl.getAttachedShaders(p) ?? []) console.error(gl.getShaderInfoLog(s));
  }
  return null;
}

/** Surveys the ground of a part of the world into the texture of this unit, or of two parts that are
    as wide as each other, one below the other. Returns the parts it really covers, and how much of
    the texture is the first one's. */
export function surveyor(gl: WebGL2RenderingContext, survey: Program, unit = 0) {
  const map = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, map);
  for (const [name, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ] as const)
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  const target = gl.createFramebuffer();
  return (
    parts: readonly Box[],
    cell: number,
    {
      edge = [0, 0, 0],
      shore = 0,
      whole = NOWHERE,
    }: {
      edge?: readonly [number, number, number];
      shore?: number;
      whole?: readonly [number, number];
    },
  ): { boxes: Box[]; split: number } => {
    const w = Math.ceil((parts[0]?.[2] ?? 0) / cell);
    const rows = parts.map(([, , , height]) => Math.ceil(height / cell));
    const all = rows.reduce((sum, h) => sum + h, 0);
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, all, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
    gl.useProgram(survey.p);
    gl.uniform1f(survey.at("uCell"), cell);
    gl.uniform3f(survey.at("uEdge"), ...edge);
    gl.uniform1f(survey.at("uShore"), shore);
    gl.uniform2f(survey.at("uWhole"), ...whole);
    let from = 0;
    const boxes = parts.map(([x, y], i): Box => {
      const h = rows[i] ?? 0;
      gl.viewport(0, from, w, h);
      // The shader counts from the bottom of the texture, not of its part of it.
      gl.uniform4f(survey.at("uBox"), x, y - from * cell, w * cell, h * cell);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, from, w, h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SCISSOR_TEST);
      from += h;
      return [x, y, w * cell, h * cell];
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { boxes, split: (rows[0] ?? 0) / all };
  };
}

/** Never more pixels than this, however large the window is. */
const PIXELS = 5_000_000;

/** How many pixels a canvas of this size gets for each of the page's. */
export const density = (w: number, h: number, detail: number) =>
  Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXELS / (w * h))) * detail;

/** This many slow frames (ms) in a row and a computer gets fewer pixels, not fewer pictures. */
const SLOW = { frame: 26, times: 12, fewer: 0.7, least: 0.45 };

/**
 * Draws while the canvas is in view. The water moves so slowly that thirty pictures a second look
 * the same as sixty; what follows the visitor's hand (`busy`) gets every one.
 */
export function animate(
  canvas: HTMLCanvasElement,
  {
    draw,
    busy,
    onDetail,
  }: { draw: (dt: number) => void; busy: () => boolean; onDetail: (detail: number) => void },
) {
  let frame = 0;
  let last = 0;
  let slow = 0;
  let detail = 1;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const every = busy();
    if (now - last < 30 && !every) return;
    const dt = last === 0 ? 0 : Math.min(now - last, 64);
    last = now;
    if (every) slow = dt > SLOW.frame ? slow + 1 : Math.max(0, slow - 1);
    if (slow > SLOW.times && detail > SLOW.least) {
      detail *= SLOW.fewer;
      slow = 0;
      onDetail(detail);
    }
    draw(dt);
  };
  const seen = new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame);
    last = 0;
    if (entries.some((e) => e.isIntersecting)) frame = requestAnimationFrame(loop);
  });
  seen.observe(canvas);
  return () => {
    seen.disconnect();
    cancelAnimationFrame(frame);
  };
}

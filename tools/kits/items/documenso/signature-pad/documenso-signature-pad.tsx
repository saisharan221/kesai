"use client";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// A "sign this field" dialog: Draw (a freehand pad), Type (the signer's name in a script face)
// or Upload (an image), a legal disclosure, Cancel and Sign. Built from a written spec on Radix
// Dialog and Dropdown Menu (the primitives under shadcn's dialog and dropdown-menu).
//
// Usage — works with no props (fictional signer "Jonah Bramwell"):
//
//   import { DocumensoSignaturePad } from "@/components/documenso-signature-pad";
//   <DocumensoSignaturePad onSign={(sig) => console.log(sig.kind, sig.value)} />
//
// or drive the dialog from your own field:
//
//   <SignatureFieldTrigger onClick={() => setOpen(true)} />
//   <SignatureDialog open={open} onOpenChange={setOpen} fullName="Jonah Bramwell" onSign={…} />
//
// Sign calls `onSign({ kind: "draw" | "type" | "upload", value })` (a PNG data URL for draw and
// upload, the text for type), dispatches a bubbling `kesai:run` CustomEvent on `document` with
// `detail: { value: kind }`, and closes. Closing (Escape, Cancel, ×, Sign) returns focus to the
// element that opened it.
//
// Styling ships with the kit as scoped --ksp-* variables (light; dark under `.dark` on <html> or
// the system preference), so the host's shadcn tokens don't restyle it.
// Deviations from the measured look, for WCAG 4.5:1: "Clear Signature" is solid muted grey (not
// 60% opacity) in light, and the disclosure link is a darker green (#3f7a14) in light.

import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { ChevronDown, CloudUpload, Keyboard, Signature, Undo2, X } from "lucide-react";
import * as React from "react";

export type SignatureKind = "draw" | "type" | "upload";
export interface SignatureResult {
  kind: SignatureKind;
  /** A PNG data URL (draw, upload) or the typed text (type). */
  value: string;
}
export interface SignatureColour {
  name: string;
  /** Any CSS colour; "pen" means the theme's ink (black in light, white in dark). */
  value: string;
}

export const defaultSignatureColours: SignatureColour[] = [
  { name: "Black", value: "pen" },
  { name: "Red", value: "#dc2626" },
  { name: "Blue", value: "#2563eb" },
  { name: "Green", value: "#16a34a" },
];

const DISCLOSURE =
  "By proceeding with your electronic signature, you acknowledge and consent that it will be used to sign the given document and holds the same legal validity as a handwritten signature. By completing the electronic signing process, you affirm your understanding and acceptance of these conditions.";

export interface SignatureDialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Prefill for the Type tab. */
  fullName?: string;
  onSign?: (signature: SignatureResult) => void;
  title?: string;
  colours?: SignatureColour[];
  disclosure?: string;
  disclosureHref?: string;
  /** Load Caveat and Inter from Google Fonts (default true). */
  loadFonts?: boolean;
  /** Where focus goes on close when nothing had it at open (say, the dialog opened on load). */
  returnFocus?: React.RefObject<HTMLElement | null>;
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */

const VARS_LIGHT = `
  --ksp-bg: #ffffff;
  --ksp-border: #e2e8f0;
  --ksp-text: #0f172a;
  --ksp-muted: #64748b;
  --ksp-tab-line: #94a3b8;
  --ksp-pad: #f8fafc;
  --ksp-clear: #64748b;
  --ksp-link: #3f7a14;
  --ksp-cancel-bg: #f1f5f9;
  --ksp-cancel-bg-hover: #e2e8f0;
  --ksp-cancel-fg: #0f172a;
  --ksp-pen: #000000;
  --ksp-menu-hover: #f1f5f9;
  --ksp-backdrop: rgba(255, 255, 255, 0.02);`;

const VARS_DARK = `
  --ksp-bg: #262626;
  --ksp-border: #474747;
  --ksp-text: #f7f7f7;
  --ksp-muted: #d9d9d9;
  --ksp-tab-line: #a3a3a3;
  --ksp-pad: #2b2b2b;
  --ksp-clear: rgba(217, 217, 217, 0.6);
  --ksp-link: #66c622;
  --ksp-cancel-bg: #3c3c3c;
  --ksp-cancel-bg-hover: #474747;
  --ksp-cancel-fg: #a2e771;
  --ksp-pen: #ffffff;
  --ksp-menu-hover: #3c3c3c;
  --ksp-backdrop: rgba(38, 38, 38, 0.02);`;

const CSS = `
.ksp {${VARS_LIGHT}
  --ksp-accent: #a2e771;
  --ksp-accent-hover: #8fd95b;
  --ksp-accent-fg: #162c07;
  --ksp-ring: #a2e771;
  --ksp-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --ksp-script: Caveat, "Segoe Script", "Bradley Hand", cursive;
}
.dark .ksp {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) .ksp {${VARS_DARK}
  }
}
.ksp, .ksp * { box-sizing: border-box; font-feature-settings: "calt", "rlig"; }
.ksp-overlay {
  position: fixed; inset: 0; z-index: 50;
  background: var(--ksp-backdrop);
  backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
}
.ksp-dialog {
  position: fixed; z-index: 50; left: 50%; top: 50%; transform: translate(-50%, -50%);
  width: 100%; max-width: 512px; max-height: calc(100dvh - 16px); overflow-y: auto;
  display: grid; gap: 16px; padding: 24px;
  background: var(--ksp-bg); color: var(--ksp-text);
  border: 1px solid var(--ksp-border); border-radius: 8px;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);
  font-family: var(--ksp-font); font-size: 14px; line-height: 20px;
  -webkit-font-smoothing: antialiased;
}
@media (max-width: 639.98px) {
  .ksp-dialog { border-radius: 0 0 12px 12px; }
  .ksp-title { text-align: center; }
  .ksp-footer { flex-direction: column-reverse; }
  .ksp-footer .ksp-btn { width: 100%; }
}
@media (prefers-reduced-motion: no-preference) {
  .ksp-overlay[data-state="open"] { animation: ksp-fade 150ms ease-out; }
  .ksp-overlay[data-state="closed"] { animation: ksp-fade 150ms ease-in reverse; }
  .ksp-dialog[data-state="open"] { animation: ksp-zoom 150ms ease-out; }
  .ksp-dialog[data-state="closed"] { animation: ksp-zoom 150ms ease-in reverse; }
  .ksp-menu[data-state="open"] { animation: ksp-fade 100ms ease-out; }
}
@keyframes ksp-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes ksp-zoom {
  from { opacity: 0; transform: translate(-50%, -50%) scale(0.95); }
  to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}
.ksp-title { margin: 0; font-size: 18px; line-height: 28px; font-weight: 600; letter-spacing: -0.025em; }
.ksp-close {
  position: absolute; top: 16px; right: 16px; width: 16px; height: 16px; padding: 0;
  display: grid; place-items: center; border: 0; background: transparent; color: inherit;
  border-radius: 4px; opacity: 0.7; cursor: pointer; transition: opacity 150ms;
}
.ksp-close:hover { opacity: 1; }
.ksp-close svg { width: 16px; height: 16px; }
.ksp :focus { outline: none; }
.ksp :focus-visible { outline: 2px solid var(--ksp-ring); outline-offset: 1px; }
.ksp-dialog:focus-visible { outline: none; }
.ksp-tablist {
  display: flex; align-items: stretch; height: 45px;
  border-bottom: 1px solid var(--ksp-border);
}
.ksp-tab {
  position: relative; display: inline-flex; align-items: center; gap: 8px;
  padding: 12px 16px; border: 0; background: transparent; cursor: pointer;
  font: inherit; font-size: 14px; line-height: 20px; font-weight: 500;
  color: var(--ksp-muted); transition: color 150ms;
}
.ksp-tab svg { width: 16px; height: 16px; flex: none; }
.ksp-tab:hover, .ksp-tab[data-state="active"] { color: var(--ksp-text); }
.ksp-tab[data-state="active"]::after {
  content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px;
  background: var(--ksp-tab-line);
}
.ksp-panel { outline: none; }
.ksp-pad {
  position: relative; width: 100%; aspect-ratio: 462 / 202;
  background: var(--ksp-pad); border: 1px solid var(--ksp-border); border-radius: 8px;
}
.ksp-canvas {
  display: block; width: 100%; height: 100%; border-radius: 7px;
  touch-action: none; cursor: crosshair;
}
.ksp-colour {
  position: absolute; top: 7px; right: 12px; height: 24px;
  display: inline-flex; align-items: center; gap: 5px; padding: 2px;
  border: 0; border-radius: 6px; background: transparent; cursor: pointer;
  font: inherit; font-size: 14px; line-height: 20px; font-weight: 400; color: var(--ksp-text);
}
.ksp-colour svg { width: 12px; height: 12px; margin-left: -6px; }
.ksp-colour .ksp-dot { width: 12px; height: 12px; }
.ksp-dot {
  width: 10px; height: 10px; border-radius: 9999px; flex: none;
  box-shadow: 0 0 0 1px rgba(127, 127, 127, 0.25);
}
.ksp-clear {
  position: absolute; bottom: 12px; right: 12px; padding: 0 2px;
  border: 0; background: transparent; cursor: pointer; border-radius: 4px;
  font: inherit; font-size: 11px; line-height: 16.5px; color: var(--ksp-clear);
  transition: color 150ms;
}
.ksp-clear:hover { color: var(--ksp-text); }
.ksp-undo {
  position: absolute; bottom: 12px; left: 12px; width: 24px; height: 24px; padding: 0;
  display: grid; place-items: center; border: 0; background: transparent; cursor: pointer;
  border-radius: 4px; color: var(--ksp-muted);
}
.ksp-undo:hover { color: var(--ksp-text); }
.ksp-undo svg { width: 16px; height: 16px; }
.ksp-typed {
  position: absolute; inset: 0; width: 100%; height: 100%; padding: 0 16px;
  border: 0; border-radius: 7px; background: transparent; color: var(--ksp-text);
  font-family: var(--ksp-script); font-size: 72px; line-height: 72px; text-align: center;
}
.ksp-typed:focus-visible { outline-offset: -2px; }
@media (max-width: 639.98px) { .ksp-typed { font-size: 52px; line-height: 52px; } }
.ksp-upload {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 8px; padding: 16px; border-radius: 7px;
  color: var(--ksp-muted); font-size: 14px; text-align: center;
}
.ksp-upload[data-drag] { outline: 2px dashed var(--ksp-ring); outline-offset: -6px; }
.ksp-upload img { max-width: 100%; max-height: 100%; object-fit: contain; }
.ksp-upload-btn {
  display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px;
  border: 1px solid var(--ksp-border); border-radius: 6px; background: var(--ksp-bg);
  color: var(--ksp-text); font: inherit; font-size: 14px; font-weight: 500; cursor: pointer;
}
.ksp-upload-btn svg { width: 16px; height: 16px; }
.ksp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.ksp-legal { display: grid; gap: 8px; font-size: 12px; line-height: 16px; color: var(--ksp-muted); }
.ksp-legal p { margin: 0; }
.ksp-legal a { color: var(--ksp-link); text-decoration: underline; text-underline-offset: 2px; border-radius: 2px; }
.ksp-footer { display: flex; justify-content: flex-end; gap: 8px; }
.ksp-btn {
  display: inline-flex; align-items: center; justify-content: center; height: 40px;
  padding: 8px 16px; border: 0; border-radius: 6px; cursor: pointer;
  font: inherit; font-size: 14px; line-height: 20px; font-weight: 500;
  transition: background-color 150ms, color 150ms;
}
.ksp-btn:disabled { opacity: 0.5; cursor: default; pointer-events: none; }
.ksp-cancel { background: var(--ksp-cancel-bg); color: var(--ksp-cancel-fg); }
.ksp-cancel:hover { background: var(--ksp-cancel-bg-hover); }
.ksp-sign { background: var(--ksp-accent); color: var(--ksp-accent-fg); }
.ksp-sign:hover { background: var(--ksp-accent-hover); }
.ksp-menu {
  z-index: 60; min-width: 128px; padding: 4px; border-radius: 6px;
  background: var(--ksp-bg); color: var(--ksp-text); border: 1px solid var(--ksp-border);
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);
  font-family: var(--ksp-font); font-size: 14px; line-height: 20px;
}
.ksp-menu-item {
  display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 4px;
  cursor: pointer; outline: none; user-select: none;
}
.ksp-menu-item[data-highlighted] { background: var(--ksp-menu-hover); }
.ksp-menu-item[data-state="checked"] { font-weight: 500; }
.ksp-field {
  display: inline-flex; align-items: center; justify-content: center;
  width: 224px; height: 68px; padding: 0 12px; cursor: pointer;
  border: 2px solid #a2e771; border-radius: 4px; background: rgba(162, 231, 113, 0.12);
  color: inherit; font-family: Caveat, "Segoe Script", "Bradley Hand", cursive; font-size: 28px;
}
.ksp-field:focus-visible { outline: 2px solid #3f7a14; outline-offset: 2px; }
.ksp-field img { max-width: 100%; max-height: 100%; object-fit: contain; }
`;

const FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Caveat:wght@400;500&family=Inter:wght@400;500;600&display=swap";

function useKitStyles(loadFonts: boolean) {
  React.useInsertionEffect(() => {
    if (!document.getElementById("ksp-styles")) {
      const style = document.createElement("style");
      style.id = "ksp-styles";
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    if (loadFonts && !document.getElementById("ksp-fonts")) {
      const link = document.createElement("link");
      link.id = "ksp-fonts";
      link.rel = "stylesheet";
      link.href = FONTS_HREF;
      document.head.appendChild(link);
    }
  }, [loadFonts]);
}

/* -------------------------------------------------------------------------- */
/* Drawing pad                                                                */
/* -------------------------------------------------------------------------- */

type Point = { x: number; y: number };
type Stroke = { colour: string; points: Point[] };
const PEN_WIDTH = 3.75;

function resolveColour(el: Element, value: string) {
  if (value !== "pen") return value;
  return getComputedStyle(el).getPropertyValue("--ksp-pen").trim() || "#000000";
}

// Ease the turns: drop samples under 2px apart, then two passes of a [1/4, 1/2, 1/4] kernel.
// The ends stay put, so ink starts and stops under the pointer.
function smooth(points: Point[]): Point[] {
  let pts: Point[] = [];
  for (const [i, p] of points.entries()) {
    const q = pts[pts.length - 1];
    if (!q || i === points.length - 1 || Math.hypot(p.x - q.x, p.y - q.y) >= 2) pts.push(p);
  }
  for (let pass = 0; pass < 2 && pts.length > 2; pass++) {
    pts = pts.map((p, i) => {
      if (i === 0 || i === pts.length - 1) return p;
      const a = pts[i - 1];
      const c = pts[i + 1];
      return { x: (a.x + 2 * p.x + c.x) / 4, y: (a.y + 2 * p.y + c.y) / 4 };
    });
  }
  return pts;
}

function paint(canvas: HTMLCanvasElement, strokes: Stroke[]) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = canvas.width / Math.max(canvas.clientWidth, 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = PEN_WIDTH;
  for (const s of strokes) {
    const pts = smooth(s.points);
    const colour = resolveColour(canvas, s.colour);
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, PEN_WIDTH / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    // Quadratic curves through the midpoints: a smooth line through the sampled points.
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  }
}

function DrawPad({
  colour,
  colours,
  onColour,
  strokes,
  setStrokes,
  canvasRef,
}: {
  colour: SignatureColour;
  colours: SignatureColour[];
  onColour: (c: SignatureColour) => void;
  strokes: Stroke[];
  setStrokes: React.Dispatch<React.SetStateAction<Stroke[]>>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}) {
  const drawing = React.useRef<Stroke | null>(null);
  const strokesRef = React.useRef(strokes);
  strokesRef.current = strokes;

  // Keep the backing store at the device pixel ratio, and repaint on resize and theme change.
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      paint(
        canvas,
        drawing.current ? [...strokesRef.current, drawing.current] : strokesRef.current,
      );
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    const mo = new MutationObserver(fit);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", fit);
    return () => {
      ro.disconnect();
      mo.disconnect();
      mq.removeEventListener("change", fit);
    };
  }, [canvasRef]);

  React.useEffect(() => {
    if (canvasRef.current) paint(canvasRef.current, strokes);
  }, [strokes, canvasRef]);

  const at = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // A synthetic pointer: no capture, the stroke still draws.
    }
    drawing.current = { colour: colour.value, points: [at(e)] };
    paint(e.currentTarget, [...strokes, drawing.current]);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    drawing.current.points.push(at(e));
    paint(e.currentTarget, [...strokes, drawing.current]);
  };
  const end = () => {
    const s = drawing.current;
    drawing.current = null;
    if (s) setStrokes((prev) => [...prev, s]);
  };

  return (
    <div className="ksp-pad">
      <canvas
        ref={canvasRef}
        className="ksp-canvas"
        role="img"
        aria-label="Signature pad"
        data-kesai-pad=""
        data-kesai-target="filled"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={end}
        onPointerCancel={end}
      />
      <DropdownMenuPrimitive.Root modal={false}>
        <DropdownMenuPrimitive.Trigger
          className="ksp-colour"
          aria-label={`Pen colour: ${colour.name}`}
        >
          <span
            className="ksp-dot"
            style={{ background: colour.value === "pen" ? "#000000" : colour.value }}
          />
          {colour.name}
          <ChevronDown aria-hidden="true" />
        </DropdownMenuPrimitive.Trigger>
        <DropdownMenuPrimitive.Portal>
          <DropdownMenuPrimitive.Content className="ksp ksp-menu" align="end" sideOffset={4}>
            <DropdownMenuPrimitive.RadioGroup
              value={colour.name}
              onValueChange={(name) => {
                const c = colours.find((x) => x.name === name);
                if (c) onColour(c);
              }}
            >
              {colours.map((c) => (
                <DropdownMenuPrimitive.RadioItem
                  key={c.name}
                  value={c.name}
                  className="ksp-menu-item"
                >
                  <span
                    className="ksp-dot"
                    style={{ background: c.value === "pen" ? "#000000" : c.value }}
                  />
                  {c.name}
                </DropdownMenuPrimitive.RadioItem>
              ))}
            </DropdownMenuPrimitive.RadioGroup>
          </DropdownMenuPrimitive.Content>
        </DropdownMenuPrimitive.Portal>
      </DropdownMenuPrimitive.Root>
      {strokes.length > 0 && (
        <button
          type="button"
          className="ksp-undo"
          aria-label="Undo last stroke"
          onClick={() => setStrokes((prev) => prev.slice(0, -1))}
        >
          <Undo2 aria-hidden="true" />
        </button>
      )}
      <button type="button" className="ksp-clear" onClick={() => setStrokes([])}>
        Clear Signature
      </button>
    </div>
  );
}

function UploadPad({
  image,
  onImage,
}: {
  image: string | null;
  onImage: (dataUrl: string | null) => void;
}) {
  const input = React.useRef<HTMLInputElement>(null);
  const [drag, setDrag] = React.useState(false);
  const read = (file: File | undefined) => {
    if (!file?.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => onImage(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(file);
  };
  return (
    <div className="ksp-pad">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a drop target; the button inside is the keyboard path */}
      <div
        className="ksp-upload"
        data-drag={drag ? "" : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          read(e.dataTransfer.files[0]);
        }}
      >
        {image ? (
          <>
            <img src={image} alt="Uploaded signature" style={{ maxHeight: "70%" }} />
            <button type="button" className="ksp-clear" onClick={() => onImage(null)}>
              Clear Signature
            </button>
          </>
        ) : (
          <>
            <button type="button" className="ksp-upload-btn" onClick={() => input.current?.click()}>
              <CloudUpload aria-hidden="true" />
              Upload Signature
            </button>
            <span>or drop an image here</span>
          </>
        )}
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="ksp-sr"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            read(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

const TABS: { kind: SignatureKind; label: string; Icon: typeof Signature }[] = [
  { kind: "draw", label: "Draw", Icon: Signature },
  { kind: "type", label: "Type", Icon: Keyboard },
  { kind: "upload", label: "Upload", Icon: CloudUpload },
];

/**
 * Draw / Type / Upload as a WAI-ARIA tablist: one Tab stop (the current tab), arrows and
 * Home/End move focus, Enter or Space (a click) picks the focused tab.
 */
function SignatureTabs({
  id,
  tab,
  onTab,
}: {
  id: string;
  tab: SignatureKind;
  onTab: (kind: SignatureKind) => void;
}) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = React.useState(() => TABS.findIndex((t) => t.kind === tab));
  React.useEffect(() => setFocusIndex(TABS.findIndex((t) => t.kind === tab)), [tab]);
  const move = (to: number) => {
    const i = (to + TABS.length) % TABS.length;
    setFocusIndex(i);
    refs.current[i]?.focus();
  };
  return (
    <div
      role="tablist"
      aria-label="Signature method"
      className="ksp-tablist"
      onKeyDown={(e) => {
        const at = refs.current.indexOf(document.activeElement as HTMLButtonElement);
        if (at < 0) return;
        const to =
          e.key === "ArrowRight"
            ? at + 1
            : e.key === "ArrowLeft"
              ? at - 1
              : e.key === "Home"
                ? 0
                : e.key === "End"
                  ? TABS.length - 1
                  : null;
        if (to === null) return;
        e.preventDefault();
        move(to);
      }}
    >
      {TABS.map(({ kind, label, Icon }, i) => (
        <button
          key={kind}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="tab"
          id={`${id}-tab-${kind}`}
          aria-selected={tab === kind}
          aria-controls={tab === kind ? `${id}-panel-${kind}` : undefined}
          data-state={tab === kind ? "active" : "inactive"}
          tabIndex={i === focusIndex ? 0 : -1}
          className="ksp-tab"
          data-kesai-target={kind === "type" ? "hover focus selected" : undefined}
          onFocus={() => setFocusIndex(i)}
          onClick={() => onTab(kind)}
        >
          <Icon aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Dialog                                                                     */
/* -------------------------------------------------------------------------- */

export function SignatureDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  fullName = "Jonah Bramwell",
  onSign,
  title = "Sign Signature Field",
  colours = defaultSignatureColours,
  disclosure = DISCLOSURE,
  disclosureHref = "#signature-disclosure",
  loadFonts = true,
  returnFocus,
}: SignatureDialogProps) {
  useKitStyles(loadFonts);
  const [openState, setOpenState] = React.useState(defaultOpen);
  const open = openProp ?? openState;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };

  const [tab, setTab] = React.useState<SignatureKind>("draw");
  const [strokes, setStrokes] = React.useState<Stroke[]>([]);
  const [colour, setColour] = React.useState<SignatureColour>(colours[0]);
  const [typed, setTyped] = React.useState(fullName);
  const [image, setImage] = React.useState<string | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const id = React.useId();
  const returnTo = React.useRef<HTMLElement | null>(null);

  // A fresh dialog each time it opens.
  React.useEffect(() => {
    if (!open) return;
    setTab("draw");
    setStrokes([]);
    setTyped(fullName);
    setImage(null);
  }, [open, fullName]);

  const ready =
    tab === "draw" ? strokes.length > 0 : tab === "type" ? typed.trim().length > 0 : !!image;

  const sign = () => {
    if (!ready) return;
    let value = "";
    if (tab === "draw") value = canvasRef.current?.toDataURL("image/png") ?? "";
    else if (tab === "type") value = typed.trim();
    else value = image ?? "";
    onSign?.({ kind: tab, value });
    document.dispatchEvent(new CustomEvent("kesai:run", { bubbles: true, detail: { value: tab } }));
    setOpen(false);
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="ksp ksp-overlay" />
        <DialogPrimitive.Content
          className="ksp ksp-dialog"
          data-kesai-part="signature-pad"
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            const active = document.activeElement;
            returnTo.current =
              active instanceof HTMLElement && active !== document.body ? active : null;
            // Focus the panel itself (named by its title), not the first tab: no ring until the
            // user moves, and the next Tab lands on the current tab.
            e.preventDefault();
            (e.currentTarget as HTMLElement | null)?.focus();
          }}
          onCloseAutoFocus={(e) => {
            // Back to whatever opened it (Radix only does this for its own Trigger).
            const target = returnTo.current?.isConnected ? returnTo.current : returnFocus?.current;
            if (target) {
              e.preventDefault();
              target.focus();
            }
          }}
        >
          <div style={{ display: "grid", gap: 16 }}>
            <div>
              <DialogPrimitive.Title className="ksp-title">{title}</DialogPrimitive.Title>
              <SignatureTabs id={id} tab={tab} onTab={setTab} />
            </div>
            <div
              role="tabpanel"
              id={`${id}-panel-${tab}`}
              aria-labelledby={`${id}-tab-${tab}`}
              className="ksp-panel"
            >
              {tab === "draw" ? (
                <DrawPad
                  colour={colour}
                  colours={colours}
                  onColour={setColour}
                  strokes={strokes}
                  setStrokes={setStrokes}
                  canvasRef={canvasRef}
                />
              ) : tab === "type" ? (
                <div className="ksp-pad">
                  <input
                    className="ksp-typed"
                    aria-label="Type your signature"
                    autoComplete="name"
                    spellCheck={false}
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                  />
                </div>
              ) : (
                <UploadPad image={image} onImage={setImage} />
              )}
            </div>
          </div>
          <div className="ksp-legal">
            <p>{disclosure}</p>
            <p>
              Read the full <a href={disclosureHref}>signature disclosure</a>.
            </p>
          </div>
          <div className="ksp-footer">
            <DialogPrimitive.Close className="ksp-btn ksp-cancel">Cancel</DialogPrimitive.Close>
            <button
              type="button"
              className="ksp-btn ksp-sign"
              data-kesai-confirm=""
              disabled={!ready}
              onClick={sign}
            >
              Sign
            </button>
          </div>
          <DialogPrimitive.Close className="ksp-close" aria-label="Close">
            <X aria-hidden="true" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* Field stand-in and the all-in-one                                          */
/* -------------------------------------------------------------------------- */

export function SignatureFieldTrigger({
  signerName = "Jonah Bramwell",
  signature,
  className,
  ...props
}: React.ComponentProps<"button"> & { signerName?: string; signature?: SignatureResult | null }) {
  useKitStyles(true);
  return (
    <button
      type="button"
      aria-label={`Signature field, ${signerName}${signature ? ", signed" : ""}`}
      data-kesai-trigger=""
      className={["ksp-field", className].filter(Boolean).join(" ")}
      {...props}
    >
      {signature?.kind === "type" ? (
        signature.value
      ) : signature ? (
        <img src={signature.value} alt="" />
      ) : (
        "Signature"
      )}
    </button>
  );
}

export interface DocumensoSignaturePadProps extends Omit<SignatureDialogProps, "open"> {
  className?: string;
}

/** The field and its dialog, unwired: click or press Enter on the field to sign it. */
export function DocumensoSignaturePad({
  defaultOpen = false,
  onOpenChange,
  onSign,
  fullName = "Jonah Bramwell",
  className,
  ...rest
}: DocumensoSignaturePadProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const [signature, setSignature] = React.useState<SignatureResult | null>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  return (
    <>
      <SignatureFieldTrigger
        ref={trigger}
        className={className}
        signerName={fullName}
        signature={signature}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setOpen(true);
          onOpenChange?.(true);
        }}
      />
      <SignatureDialog
        returnFocus={trigger}
        {...rest}
        fullName={fullName}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          onOpenChange?.(next);
        }}
        onSign={(s) => {
          setSignature(s);
          onSign?.(s);
        }}
      />
    </>
  );
}

export default DocumensoSignaturePad;

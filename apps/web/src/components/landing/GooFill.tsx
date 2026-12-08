// The landing's button fill. Kesai's mark is two pills, one picked in cobalt. On hover (or focus,
// or while `hold` is set) a button fills with those pills: each rises on its own spring, and where
// they touch they fuse into one glossy mass (a blur + alpha-threshold "goo" filter) lit by a
// specular light that follows the pointer. While full, the surface keeps breathing; leaving sinks
// the pills back one by one. The loop runs only while something moves; the blur scales with the
// button, so small buttons fuse as cleanly as large ones. Reduced motion gets a plain colour change.
import { useEffect, useId, useRef } from "react";
import { reduceMotion } from "../../lib/reveal.ts";

export type GooTone = "cobalt" | "silver";

/** Rise order per pill (×delay): uneven, so the fill bubbles up rather than sweeping. */
const ORDER = [2, 0, 3, 1, 4, 0, 2, 3, 1];
const DELAY_MS = 85;

interface Body {
  el: HTMLSpanElement;
  bubble: boolean;
  /** Offset from the hidden resting place, px; negative is up. */
  y: number;
  v: number;
  rise: number;
  delay: number;
  stiffness: number;
  damping: number;
  phase: number;
}

export function useGooFill<T extends HTMLElement>({
  pills = 7,
  bubbles = 4,
  tone = "cobalt",
  hold = false,
}: {
  pills?: number;
  bubbles?: number;
  tone?: GooTone;
  hold?: boolean;
} = {}) {
  const filterId = `goo-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const ref = useRef<T>(null);
  const light = useRef<SVGFEPointLightElement>(null);
  const blur = useRef<SVGFEGaussianBlurElement>(null);
  const control = useRef<{ want: (key: string, on: boolean) => void } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduceMotion()) return;
    const nodes = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-goo-body]"));
    const mass = el.querySelector<HTMLSpanElement>(".goo-mass");
    // The filter is attached only while there's a fill to draw: an empty button costs nothing,
    // even while the page around it animates.
    const paint = (on: boolean) => {
      if (mass) mass.style.filter = on ? `url(#${filterId})` : "";
    };
    let bodies: Body[] = [];
    let h = 0;
    const maxDelay = Math.max(...ORDER.slice(0, pills)) * DELAY_MS;

    const layout = () => {
      const r = el.getBoundingClientRect();
      h = r.height;
      blur.current?.setAttribute("stdDeviation", String(Math.max(3, h / 8)));
      const slot = r.width / (pills - 1.4);
      bodies = nodes.map((node, i) => {
        const bubble = i >= pills;
        const w = bubble ? h * 0.34 : slot * 1.05;
        const x = bubble
          ? r.width * (0.2 + 0.6 * ((i - pills) / Math.max(1, bubbles - 1))) - w / 2
          : (i - 0.2) * slot - w / 2;
        node.style.width = `${w}px`;
        node.style.height = `${bubble ? w : h * 1.9}px`;
        node.style.left = `${x}px`;
        node.style.top = `${h + 10}px`;
        const prev = bodies[i];
        return {
          el: node,
          bubble,
          y: prev?.y ?? 0,
          v: prev?.v ?? 0,
          // Pills end with their round tops well above the brim; bubbles run up and fuse at the top.
          rise: bubble ? h * 0.98 : h * 1.55 + 10,
          delay: bubble ? (i - pills) * 50 : (ORDER[i] ?? 0) * DELAY_MS,
          stiffness: bubble ? 160 : 70 + ((i * 37) % 35),
          damping: bubble ? 13 : 9.5,
          phase: i * 1.7,
        };
      });
    };
    layout();

    let raf = 0;
    let last = 0;
    let filled = false;
    let since = 0;
    const reasons = new Set<string>();

    const step = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      const t = now - since;
      let moving = false;
      let level = 0;
      for (const b of bodies) {
        // Filling: wait your turn, spring up, then breathe. Draining: roughly the reverse order.
        const wait = filled ? b.delay : (maxDelay - b.delay) * 0.45;
        let target = b.y;
        if (t > wait) {
          target = filled ? -b.rise + (b.bubble ? 0 : Math.sin(now / 480 + b.phase) * h * 0.07) : 0;
        }
        const a = (target - b.y) * b.stiffness - b.v * b.damping;
        b.v += a * dt;
        b.y += b.v * dt;
        if (Math.abs(b.v) > 0.4 || Math.abs(target - b.y) > 0.4 || t <= wait) moving = true;
        b.el.style.transform = `translate3d(0, ${b.y.toFixed(2)}px, 0)`;
        if (!b.bubble) level += Math.min(1, Math.max(0, -b.y / (h + 10)));
      }
      el.toggleAttribute("data-full", level / pills > 0.6);
      raf = moving || filled ? requestAnimationFrame(step) : 0;
      if (!raf) paint(false);
    };

    const want = (key: string, on: boolean) => {
      if (on) reasons.add(key);
      else reasons.delete(key);
      const next = reasons.size > 0;
      if (next === filled) return;
      filled = next;
      since = performance.now();
      paint(true);
      if (!raf) {
        last = since;
        raf = requestAnimationFrame(step);
      }
    };
    control.current = { want };

    // The highlight sits above and follows the pointer, so the gloss slides across the surface.
    let rect: DOMRect | null = null;
    const aim = (e: PointerEvent) => {
      rect ??= el.getBoundingClientRect();
      const r = rect;
      light.current?.setAttribute("x", String(Math.round(e.clientX - r.left)));
      light.current?.setAttribute("y", String(Math.round(e.clientY - r.top - h)));
    };
    const enter = () => {
      rect = el.getBoundingClientRect();
      want("hover", true);
    };
    const leave = () => {
      rect = null;
      want("hover", false);
    };
    const focus = () => want("focus", el.matches(":focus-visible"));
    const blurred = () => want("focus", false);

    const ro = new ResizeObserver(layout);
    ro.observe(el);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointermove", aim);
    el.addEventListener("focus", focus);
    el.addEventListener("blur", blurred);
    return () => {
      control.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointermove", aim);
      el.removeEventListener("focus", focus);
      el.removeEventListener("blur", blurred);
    };
  }, [pills, bubbles, filterId]);

  useEffect(() => {
    control.current?.want("hold", hold);
  }, [hold]);

  const layer = (
    <>
      <svg
        className="goo-defs pointer-events-none absolute size-0 overflow-hidden"
        width={0}
        height={0}
        aria-hidden="true"
        focusable="false"
      >
        <filter
          id={filterId}
          // Just past the button (enough for the blur at its edges): everything beyond is clipped.
          x="-8%"
          y="-25%"
          width="116%"
          height="150%"
          colorInterpolationFilters="sRGB"
        >
          {/* Fuse: blur the bodies together, then cut the alpha back to a crisp edge. */}
          <feGaussianBlur ref={blur} in="SourceGraphic" stdDeviation="7" result="soft" />
          <feColorMatrix
            in="soft"
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11"
            result="goo"
          />
          {/* Light it: a rounded height map of the fused shape under a moving specular light. */}
          <feGaussianBlur in="goo" stdDeviation="4" result="height" />
          <feSpecularLighting
            in="height"
            surfaceScale="5"
            specularConstant={tone === "silver" ? 0.55 : 0.9}
            specularExponent="22"
            lightingColor="#e4e9ff"
            result="spec"
          >
            <fePointLight ref={light} x="70" y="-50" z="90" />
          </feSpecularLighting>
          <feComposite in="spec" in2="goo" operator="in" result="gloss" />
          <feComposite in="goo" in2="gloss" operator="arithmetic" k1="0" k2="1" k3="0.85" k4="0" />
        </filter>
      </svg>
      <span
        className="goo-mass pointer-events-none absolute inset-0 overflow-hidden"
        data-tone={tone}
        aria-hidden="true"
      >
        {Array.from({ length: pills + bubbles }, (_, i) => (
          <span key={i} data-goo-body="" className={i >= pills ? "goo-bubble" : "goo-pill"} />
        ))}
      </span>
    </>
  );

  return { ref, layer };
}

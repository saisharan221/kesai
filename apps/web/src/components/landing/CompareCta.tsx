// The main call to action. Kesai's mark is two pills, one picked in cobalt. On hover the button
// fills with those pills: each rises on its own spring, and where they touch they fuse into one
// glossy cobalt mass (a blur + alpha-threshold "goo" filter), lit by a specular light that follows
// the pointer. While held, the surface keeps breathing; leaving sinks the pills back one by one.
// The loop runs only while something is moving. Reduced motion gets a plain colour change.
import { button, cn, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { useEffect, useId, useRef } from "react";
import { reduceMotion } from "../../lib/reveal.ts";

/** Pills across the button, plus a few quicker bubbles that lead the fill. */
const PILLS = 7;
const BUBBLES = 4;
/** Rise order per pill (×delay): uneven, so the fill bubbles up rather than sweeping. */
const ORDER = [2, 0, 3, 1, 4, 0, 2];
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

export function CompareCta({ className }: { className?: string }) {
  const filterId = `cta-goo-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const root = useRef<HTMLAnchorElement>(null);
  const light = useRef<SVGFEPointLightElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || reduceMotion()) return;
    const nodes = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-body]"));
    let bodies: Body[] = [];
    let h = 0;

    const layout = () => {
      const r = el.getBoundingClientRect();
      h = r.height;
      const slot = r.width / (PILLS - 1.4);
      bodies = nodes.map((node, i) => {
        const bubble = i >= PILLS;
        const w = bubble ? h * 0.34 : slot * 1.05;
        const tall = bubble ? w : h * 1.9;
        const x = bubble
          ? r.width * (0.2 + 0.6 * ((i - PILLS) / (BUBBLES - 1))) - w / 2
          : (i - 0.2) * slot - w / 2;
        node.style.width = `${w}px`;
        node.style.height = `${tall}px`;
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
          delay: bubble ? (i - PILLS) * 50 : (ORDER[i] ?? 0) * DELAY_MS,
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
    const maxDelay = Math.max(...ORDER) * DELAY_MS;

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
      el.toggleAttribute("data-full", level / PILLS > 0.6);
      raf = moving || filled ? requestAnimationFrame(step) : 0;
    };

    const run = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };
    const fill = () => {
      if (filled) return;
      filled = true;
      since = performance.now();
      run();
    };
    const drain = () => {
      if (!filled) return;
      filled = false;
      since = performance.now();
      run();
    };
    // The highlight sits above and follows the pointer, so the gloss slides across the surface.
    const aim = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      light.current?.setAttribute("x", String(Math.round(e.clientX - r.left)));
      light.current?.setAttribute("y", String(Math.round(e.clientY - r.top - h)));
    };

    const ro = new ResizeObserver(layout);
    ro.observe(el);
    el.addEventListener("pointerenter", fill);
    el.addEventListener("pointerleave", drain);
    el.addEventListener("pointermove", aim);
    el.addEventListener("focus", fill);
    el.addEventListener("blur", drain);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerenter", fill);
      el.removeEventListener("pointerleave", drain);
      el.removeEventListener("pointermove", aim);
      el.removeEventListener("focus", fill);
      el.removeEventListener("blur", drain);
    };
  }, []);

  return (
    <Link ref={root} to="/compare" className={cn(button("primary", "xl"), "cta-fill", className)}>
      <svg className="cta-defs" aria-hidden="true" focusable="false">
        <filter
          id={filterId}
          x="-20%"
          y="-60%"
          width="140%"
          height="220%"
          colorInterpolationFilters="sRGB"
        >
          {/* Fuse: blur the bodies together, then cut the alpha back to a crisp edge. */}
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="soft" />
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
            specularConstant="0.9"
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
      <span className="cta-mass" style={{ filter: `url(#${filterId})` }} aria-hidden="true">
        {Array.from({ length: PILLS + BUBBLES }, (_, i) => (
          <span key={i} data-body="" className={i >= PILLS ? "cta-bubble" : "cta-pill"} />
        ))}
      </span>
      <span className="cta-label">Start comparing</span>
      <span className="cta-arrow" aria-hidden="true">
        <Icon name="arrowRight" size={18} />
      </span>
    </Link>
  );
}

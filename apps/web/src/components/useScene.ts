// An app an agent built, running in a sandboxed frame: starting it and keeping its theme in step with
// the page. The other end is the few lines tools/design/src/publish-app.ts adds to the app.
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { track } from "../lib/track.ts";
import { useDocumentTheme } from "./sites/useDocumentTheme.ts";

export interface SceneHandle {
  frame: RefObject<HTMLIFrameElement | null>;
  /** The frame's address, or null while nothing runs yet. */
  src: string | null;
  /** The app is drawn, so it can take over from its picture. */
  ready: boolean;
  start: () => void;
}

export function useScene(path: string): SceneHandle {
  const theme = useDocumentTheme();
  const frame = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const start = useCallback(() => {
    const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    setReady(false);
    setSrc(`${path}?theme=${theme}`);
  }, [path]);

  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      if (e.data?.source === "kesai-scene" && e.data.type === "ready") setReady(true);
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);

  useEffect(() => {
    // The frame's origin is opaque (it is sandboxed), so there is no origin to name.
    if (ready) frame.current?.contentWindow?.postMessage({ source: "kesai-page", theme }, "*");
  }, [theme, ready]);

  return { frame, src, ready, start };
}

/** Leaving the page with Tab blurs it this soon after the key (ms). */
const TABBED = 150;

/**
 * Counts a running screen as tried, once: when someone clicks into it, or when the caller sees them
 * use it and calls the function this returns. Pointing at it or tabbing past it is not trying it.
 */
export function useTried(frame: RefObject<HTMLIFrameElement | null>, screen: string): () => void {
  const name = useRef(screen);
  name.current = screen;
  const counted = useRef(false);
  const count = useCallback(() => {
    if (counted.current) return;
    counted.current = true;
    track("try_screen", { screen: name.current });
  }, []);
  useEffect(() => {
    let tab = Number.NEGATIVE_INFINITY;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") tab = e.timeStamp;
    };
    // What happens in the frame can't be seen from here, but a click moves the focus into it.
    const onBlur = (e: FocusEvent) => {
      if (e.timeStamp - tab < TABBED) return;
      window.setTimeout(() => {
        if (frame.current && document.activeElement === frame.current) count();
      });
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("blur", onBlur);
    };
  }, [count, frame]);
  return count;
}

/**
 * Calls `start` once, when the element comes near the screen and the page has settled. Only with a
 * mouse and no data saver: on a phone the picture stays, so scrolling past is cheap.
 */
export function useStartNearby(el: RefObject<HTMLElement | null>, start: () => void) {
  const run = useRef(start);
  run.current = start;
  useEffect(() => {
    const target = el.current;
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!target || saver || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let timer = 0;
    const settle = () => {
      timer = window.setTimeout(() => run.current(), 1200);
    };
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        if (document.readyState === "complete") settle();
        else window.addEventListener("load", settle, { once: true });
      },
      { rootMargin: "400px 0px" },
    );
    near.observe(target);
    return () => {
      near.disconnect();
      window.removeEventListener("load", settle);
      window.clearTimeout(timer);
    };
  }, [el]);
}

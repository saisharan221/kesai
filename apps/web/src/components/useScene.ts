// One screen running in a sandboxed frame: starting it, keeping its theme in step with the page, and
// passing messages. The other end is tools/kits-demo/src/scene-app.tsx, or for a whole app an agent
// built, the few lines tools/design/src/publish-app.ts adds to it.
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { DEMO_PATH } from "../lib/http-policy.ts";
import { track } from "../lib/track.ts";
import { useDocumentTheme } from "./sites/useDocumentTheme.ts";

export type SceneMessage =
  | { type: "point" | "take"; scene: string; part: string | null }
  /** What the screen has just said to a screen reader. */
  | { type: "say"; scene: string; text: string };

export interface SceneHandle {
  frame: RefObject<HTMLIFrameElement | null>;
  /** The frame's address, or null while nothing runs yet. */
  src: string | null;
  /** The scene is drawn, so it can take over from its picture. */
  ready: boolean;
  /** Starts a scene, or swaps the running one for it. */
  show: (query: Record<string, string>) => void;
  /** Reaches the scene once it is ready; before that, nothing is listening. */
  send: (message: Record<string, unknown>) => void;
}

const pageTheme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

export function useScene(
  onMessage?: (message: SceneMessage) => void,
  /** The page to run: the kits' demo, unless it is something else. */
  path: string = DEMO_PATH,
): SceneHandle {
  const theme = useDocumentTheme();
  const frame = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const listener = useRef(onMessage);
  listener.current = onMessage;

  const show = useCallback(
    (query: Record<string, string>) => {
      setReady(false);
      setSrc(`${path}?${new URLSearchParams({ ...query, theme: pageTheme() })}`);
    },
    [path],
  );
  const send = useCallback((message: Record<string, unknown>) => {
    // The frame's origin is opaque (it is sandboxed), so there is no origin to name.
    frame.current?.contentWindow?.postMessage({ source: "kesai-page", ...message }, "*");
  }, []);

  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const d = e.data as
        | { source?: string; type?: string; scene?: string; part?: string | null; text?: string }
        | undefined;
      if (d?.source !== "kesai-scene") return;
      const scene = d.scene ?? "";
      if (d.type === "ready") setReady(true);
      if (d.type === "say") listener.current?.({ type: "say", scene, text: d.text ?? "" });
      if (d.type === "point" || d.type === "take")
        listener.current?.({ type: d.type, scene, part: d.part ?? null });
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);

  useEffect(() => {
    if (ready) send({ theme });
  }, [theme, ready, send]);

  return { frame, src, ready, show, send };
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
 * mouse and no data saver: on a phone a screen waits for a tap, so scrolling past stays cheap.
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

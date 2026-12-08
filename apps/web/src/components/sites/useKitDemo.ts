// The kit's running demo, served beside its registry (`<origin>/demo/?part=<site>/<part>`, the part from `registryPath`). It is
// offered only when it can load: a localhost registry only on a localhost page, and only once a
// probe of the demo answered. Otherwise the page keeps the stills and says nothing about it.
import { useEffect, useState } from "react";
import type { PartKit } from "../../lib/teardown.ts";

const LOCAL = /^(localhost|127\.0\.0\.1)$/;

/** The demo URL for a kit (null when its registry URL isn't `<origin>/r/<site>/<part>.json`). */
export function kitDemoUrl(
  kit: Pick<PartKit, "registryUrl" | "registryPath">,
  opts: { theme?: "light" | "dark"; state?: string } = {},
): string | null {
  let u: URL;
  try {
    u = new URL(kit.registryUrl);
  } catch {
    return null;
  }
  const path = kit.registryPath ?? u.pathname.replace(/^\//, "");
  const id = path.match(/^(?:.*\/)?r\/(.+)\.json$/)?.[1];
  if (!id) return null;
  // Dev only: point demos at another local kit server (a fresh proof build on a spare port).
  const override = import.meta.env?.DEV ? import.meta.env.VITE_KITS_ORIGIN : undefined;
  const demo = new URL("/demo/", typeof override === "string" && override ? override : u.origin);
  demo.searchParams.set("part", id);
  if (opts.theme) demo.searchParams.set("theme", opts.theme);
  if (opts.state) demo.searchParams.set("state", opts.state);
  return demo.toString().replace(/%2F/g, "/");
}

/** Whether this page may frame that demo at all (known without asking the host). */
export function canFrame(url: string): boolean {
  const target = new URL(url);
  // A demo on someone's own machine means nothing to a visitor on the public site.
  if (LOCAL.test(target.hostname) && !LOCAL.test(window.location.hostname)) return false;
  // An https page can't frame an http demo.
  return !(window.location.protocol === "https:" && target.protocol === "http:");
}

/** Whether the kit's demo can be shown here: checked once per kit, in the browser. */
export function useKitDemo(
  kit: Pick<PartKit, "registryUrl" | "registryPath"> | null | undefined,
): boolean {
  const [ok, setOk] = useState(false);
  const url = kit ? kitDemoUrl(kit) : null;
  useEffect(() => {
    setOk(false);
    if (!url || !canFrame(url)) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 4000);
    fetch(url, { mode: "no-cors", signal: ctrl.signal })
      .then(() => setOk(true))
      .catch(() => setOk(false))
      .finally(() => window.clearTimeout(timer));
    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
    };
  }, [url]);
  return ok;
}

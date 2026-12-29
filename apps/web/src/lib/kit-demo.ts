// Where a Teardowns part runs: this site's own /demo page (public/demo, see scripts/parts.ts).
import { DEMO_PATH } from "./http-policy.ts";
import type { PartKit } from "./teardown.ts";

/**
 * What a running part may do in its frame. Leaving out `allow-same-origin` keeps it away from this
 * page, its storage and its cookies, although the file comes from the same site.
 */
export const DEMO_SANDBOX = "allow-scripts allow-forms";

/** `<site>/<part>` from a kit's registry path (`r/<site>/<part>.json`), or null. */
function demoPart(kit: Pick<PartKit, "registryUrl" | "registryPath">): string | null {
  let path = kit.registryPath;
  if (!path) {
    try {
      path = new URL(kit.registryUrl).pathname;
    } catch {
      return null;
    }
  }
  return path.match(/^(?:.*\/)?r\/([a-z0-9-]+\/[a-z0-9-]+)\.json$/)?.[1] ?? null;
}

/** The part's running page, optionally in one theme and one of its states. */
export function kitDemoUrl(
  kit: Pick<PartKit, "registryUrl" | "registryPath">,
  opts: { theme?: "light" | "dark"; state?: string } = {},
): string | null {
  const part = demoPart(kit);
  if (!part) return null;
  const query = new URLSearchParams({ part, ...opts });
  return `${DEMO_PATH}?${query}`.replace(/%2F/g, "/");
}

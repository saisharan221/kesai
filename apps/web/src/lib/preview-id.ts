/** Split a preview id, `lib/item/with/slashes`, into the `/c/$lib/$` route params. */
export function componentParams(id: string): { lib: string; _splat: string } | null {
  const at = id.indexOf("/");
  if (at <= 0 || at === id.length - 1) return null;
  return { lib: id.slice(0, at), _splat: id.slice(at + 1) };
}

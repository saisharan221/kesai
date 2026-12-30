/** A picture for a WebGL texture. Safari now and then refuses an image element that it has just
    decoded, and then draws it black. It takes this, and nothing on the page waits for the decoding. */
export async function bitmap(src: string): Promise<ImageBitmap> {
  const file = await fetch(src);
  if (!file.ok) throw new Error(`${src}: HTTP ${file.status}`);
  return createImageBitmap(await file.blob(), { premultiplyAlpha: "premultiply" });
}

// Per-item stage tones: the background colour each preview paints (light and dark), read from the
// corner pixel of its thumbnails. The site paints the stage behind a preview in that colour, so a
// thumbnail or live frame blends into its tile instead of sitting as a band.
// Writes dist/<lib>/tones.json: { item: { light: "#rrggbb", dark: "#rrggbb" } }.
// Also measures where the component sits in its desktop thumbnails (closed and, for overlays, open),
// so every tile can centre the component the same way. Runs after open-thumbs.mjs.
// Writes dist/<lib>/frames.json: { item: { closed?: box, open?: box } }, boxes in capture CSS px.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { contentBox } from "./frame.mjs";

const DIST = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../dist");
const hex = (b) => `#${[b[0], b[1], b[2]].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
async function corner(file) {
  if (!fs.existsSync(file)) return null;
  const { data } = await sharp(file)
    .extract({ left: 2, top: 2, width: 1, height: 1 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return hex(data);
}

const manifest = JSON.parse(fs.readFileSync(path.join(DIST, "manifest.json"), "utf8"));
let n = 0;
let framed = 0;
for (const [lib, m] of Object.entries(manifest.libraries)) {
  const tones = {};
  const frames = {};
  for (const [name, it] of Object.entries(m.items)) {
    const lightThumb = path.join(DIST, it.thumbs.light);
    const [closed, open] = await Promise.all([
      contentBox(lightThumb),
      contentBox(lightThumb.replace(/-light\.webp$/, "-open-light.webp")),
    ]);
    if (closed || open) {
      frames[name] = { ...(closed ? { closed } : {}), ...(open ? { open } : {}) };
      framed++;
    }
    const [light, dark] = await Promise.all([
      corner(path.join(DIST, it.thumbs.light)),
      corner(path.join(DIST, it.thumbs.dark)),
    ]);
    if (light && dark) {
      tones[name] = { light, dark };
      n++;
    }
  }
  if (Object.keys(tones).length)
    fs.writeFileSync(path.join(DIST, lib, "tones.json"), JSON.stringify(tones));
  if (Object.keys(frames).length)
    fs.writeFileSync(path.join(DIST, lib, "frames.json"), JSON.stringify(frames));
}
console.log(`tones for ${n} previews, content frames for ${framed}`);

import sharp from "sharp";
const [out, cols, ...files] = process.argv.slice(2);
const W = 720;
const tiles = await Promise.all(files.map((f) => sharp(f).resize(W, 450, { fit: "contain", background: "#888" }).png().toBuffer()));
const n = Number(cols);
await sharp({ create: { width: W * n, height: 450 * Math.ceil(files.length / n), channels: 3, background: "#888" } })
  .composite(tiles.map((input, i) => ({ input, left: (i % n) * W, top: Math.floor(i / n) * 450 })))
  .png().toFile(out);

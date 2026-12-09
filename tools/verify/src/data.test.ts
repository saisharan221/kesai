import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CONTENT_DIR, fetchContent, loadPart } from "./data.ts";
import { originalElementSize, originalSizeFor } from "./run.ts";

describe("part data", () => {
  test("loads from a URL serving the content layout, the same as from the repo", async () => {
    // Serve the repo's content folder, minus one screenshot.
    const drop = fs
      .readdirSync(path.join(CONTENT_DIR, "twenty"))
      .find((f) => f.endsWith(".command-menu.hover.dark.webp"));
    const server = Bun.serve({
      port: 0,
      fetch(req) {
        const rel = decodeURIComponent(new URL(req.url).pathname).slice(1);
        const file = path.join(CONTENT_DIR, rel);
        if (rel.includes("..") || path.basename(file) === drop || !fs.existsSync(file)) {
          return new Response("not found", { status: 404 });
        }
        return new Response(Bun.file(file));
      },
    });
    try {
      const cache = fs.mkdtempSync(path.join(os.tmpdir(), "kesai-content-"));
      const dir = await fetchContent(
        `http://localhost:${server.port}/`,
        "twenty",
        "command-menu",
        cache,
      );
      const fetched = loadPart("twenty", "command-menu", dir);
      const local = loadPart("twenty", "command-menu");
      expect(fetched.checks).toEqual(local.checks);
      // The screenshot the server lacked is reported missing, not dropped.
      expect(drop).toBeDefined();
      expect(fetched.states).toHaveLength(local.states.length - 1);
      expect(fetched.missing).toContainEqual(
        expect.objectContaining({ state: "hover", variant: "dark" }),
      );
    } finally {
      server.stop(true);
    }
  });

  test("the original's element size is its box less the capture pad; a clamped edge is a range", () => {
    const vp = { width: 1440, height: 900 };
    const base = { state: "default", variant: "light" as const, file: "", margin: 10 };
    // Excalidraw's help dialog: x 224–1216, y 24–876 at 1440×900, pad 16 → exactly 960×820.
    const dialog = {
      ...base,
      pad: 16,
      box: { x: 224 / 1440, y: 24 / 900, w: 992 / 1440, h: 852 / 900 },
    };
    expect(originalElementSize(dialog, vp)).toEqual({
      w: { min: 960, max: 960 },
      h: { min: 820, max: 820 },
    });
    // Excalidraw's toolbar: 76 px tall from the top edge, pad 16 → 44 to 60 px; a 44 px kit fits,
    // a 30 px one is compared with 44.
    const toolbar = { ...base, pad: 16, box: { x: 429 / 1440, y: 0, w: 582 / 1440, h: 76 / 900 } };
    const range = originalElementSize(toolbar, vp);
    expect(range.h).toEqual({ min: 44, max: 60 });
    const fit = originalSizeFor(range, { w: 550, h: 44 });
    expect([Math.round(fit.w), fit.h]).toEqual([550, 44]);
    expect(originalSizeFor(range, { w: 550, h: 30 }).h).toBe(44);
  });
});

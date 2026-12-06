import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CONTENT_DIR, fetchContent, loadPart } from "./data.ts";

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
});

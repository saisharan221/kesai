/**
 * Approve parts for Teardowns: a page on this computer that puts each part next to the original,
 * with the evidence for all 13 checks of CHECKLIST.md beside the box to tick. A decision goes
 * straight into content/<site>/site.json; publishing still happens when that is merged.
 *
 *   bun run review                 the shortlist (shortlist.json), best parts first
 *   bun run review --site umami    every installable part of one product
 *   bun run review --all           every installable part, the shortlist first
 *   bun run review --rebuild       build the running parts again (done anyway when they changed)
 *
 * It is for a person: every check starts empty, and nothing is ticked or signed for you.
 */
import fs from "node:fs";
import path from "node:path";
import type { PartState, ScreenVariant } from "@cc/core/sites";
import sharp from "sharp";
import {
  Approvals,
  decisionSchema,
  evidence,
  type Found,
  installableParts,
  type QueueItem,
  queueItem,
  Refused,
  reviewQueue,
} from "./approvals.ts";
import { cropMargin, cropRect } from "./build.ts";
import { stateSourceFile } from "./content.ts";
import { CACHE_DIR, CONTENT_DIR, flagValue, hasFlag, REPO_ROOT, SITES_DIR } from "./paths.ts";
import { loadTeardowns } from "./records.ts";
import page from "./review/index.html";

const DEMO_DIR = path.join(REPO_ROOT, "tools/kits-demo");
const DEMO_OUT = path.join(CACHE_DIR, "review-demo");
/** What the running parts are built from; the rest of kits-demo/src is generated from it. */
const DEMO_SOURCES = [
  path.join(REPO_ROOT, "bun.lock"),
  path.join(REPO_ROOT, "tools/kits/items"),
  path.join(REPO_ROOT, "tools/kits/proof/app"),
  ...[
    "index.html",
    "vite.config.ts",
    "scripts",
    "src/base.css",
    "src/components/ui",
    "src/fonts.css",
    "src/frame.ts",
    "src/lib",
    "src/main.tsx",
    "src/part-app.tsx",
    "src/parts.css",
    "src/shadcn.css",
  ].map((file) => path.join(DEMO_DIR, file)),
];

/** When the newest file under these paths was changed. */
export function newest(paths: readonly string[]): number {
  let time = 0;
  for (const p of paths) {
    const stat = fs.statSync(p, { throwIfNoEntry: false });
    if (!stat) continue;
    time = Math.max(
      time,
      stat.isDirectory()
        ? newest(
            fs
              .readdirSync(p)
              .filter((name) => name !== "node_modules")
              .map((name) => path.join(p, name)),
          )
        : stat.mtimeMs,
    );
  }
  return time;
}

function run(cmd: string[], env: Record<string, string> = {}) {
  const done = Bun.spawnSync(cmd, {
    cwd: DEMO_DIR,
    env: { ...process.env, ...env },
    stdout: "ignore",
    stderr: "inherit",
  });
  if (!done.success) throw new Error(`${cmd.join(" ")} failed in tools/kits-demo`);
}

/** The running parts, all of them: the public build only has the approved ones. */
function buildDemo(force: boolean) {
  const built = fs.statSync(path.join(DEMO_OUT, "index.html"), { throwIfNoEntry: false });
  if (!force && built && built.mtimeMs > newest(DEMO_SOURCES)) return;
  console.log("Building the running parts. This takes about half a minute.");
  run(["bun", "run", "scripts/sync.ts", "--all"]);
  run([path.join(DEMO_DIR, "node_modules/.bin/vite"), "build", "--outDir", DEMO_OUT], {
    NODE_ENV: "production",
  });
}

/** The product's own screen in this state: only the part, or all of it. */
async function original({ site, screen, part }: Found, state: PartState, variant: ScreenVariant) {
  const st = part.states?.find((s) => s.state === state);
  const box = variant === "phone" ? (st?.boxPhone ?? part.boxPhone) : (st?.box ?? part.box);
  const file = stateSourceFile(site.slug, screen, part.slug, state, variant);
  if (!box || !file) return null;
  const meta = await sharp(file).metadata();
  const width = meta.width ?? 1;
  const height = meta.height ?? 1;
  const rect = cropRect(box, width, height, cropMargin(part));
  const screenWidth = (variant === "phone" ? screen.phoneWidth : screen.width) ?? width;
  return { file, rect, box, screenWidth, scale: width / screenWidth };
}

/** A picture with the width people see it at in CSS px: the file holds more pixels than that. */
const picture = (data: Uint8Array<ArrayBuffer>, width: number, box?: unknown) =>
  new Response(data, {
    headers: {
      "content-type": "image/webp",
      "cache-control": "no-store",
      "x-width": String(Math.round(width)),
      ...(box ? { "x-box": JSON.stringify(box) } : {}),
    },
  });
const missing = () => new Response("Not here", { status: 404 });

/** The parts as the files have them now, with the hidden ones: a part can be hidden here too. */
const readParts = () => installableParts(loadTeardowns(), { hidden: true });

export function createReview(
  ids: readonly string[],
  approvals = new Approvals(),
  read: () => Map<string, Found> = readParts,
) {
  // Read again when the page loads and after a decision, so an edit to a file shows as well.
  let parts = read();

  const json = (data: unknown, status = 200) => Response.json(data, { status });
  const get = (id: string): Found => {
    const found = parts.get(id);
    if (!found || !ids.includes(id)) throw new Refused([`${id} is not in this list.`]);
    return found;
  };
  /** Without the parts whose record went away since the start. */
  const queue = (): QueueItem[] =>
    ids.flatMap((id) => {
      const found = parts.get(id);
      return found ? [queueItem(id, found)] : [];
    });

  return {
    async fetch(req: Request): Promise<Response> {
      const url = new URL(req.url);
      const id = url.searchParams.get("id") ?? "";
      try {
        if (url.pathname === "/api/decide" && req.method === "POST") {
          // Only this page may write: another site open in the same browser can't.
          const typed = req.headers.get("content-type")?.startsWith("application/json");
          if (req.headers.get("origin") !== url.origin || !typed) return missing();
          const parsed = decisionSchema.safeParse(await req.json());
          if (!parsed.success) throw new Refused(parsed.error.issues.map((i) => i.message));
          get(parsed.data.id);
          const item = await approvals.decide(parsed.data);
          parts = read();
          return json({ item, queue: queue() });
        }
        if (req.method !== "GET") return missing();
        if (url.pathname === "/api/queue") {
          parts = read();
          return json(queue());
        }
        if (url.pathname === "/api/part") {
          return json(evidence(id, get(id)));
        }
        if (url.pathname === "/picture") {
          const found = get(id);
          const of = url.searchParams.get("of");
          const state = url.searchParams.get("state") as PartState;
          const variant = url.searchParams.get("variant") as ScreenVariant;
          const shot = await original(found, state, variant);
          if (!shot) return missing();
          if (of === "installed") {
            const render = found.part.verification?.renders?.find(
              (r) => r.state === state && r.variant === variant,
            );
            if (!render) return missing();
            const data = await Bun.file(path.join(REPO_ROOT, render.key)).bytes();
            const { width = 1 } = await sharp(data).metadata();
            return picture(data, width / shot.scale);
          }
          if (of === "screen") {
            const data = await Bun.file(shot.file).bytes();
            return picture(data, shot.screenWidth, shot.box);
          }
          const cut = await sharp(shot.file).extract(shot.rect).webp({ quality: 92 }).toBuffer();
          return picture(new Uint8Array(cut), shot.rect.width / shot.scale);
        }
        if (url.pathname.startsWith("/demo/")) {
          const rel = path.normalize(decodeURIComponent(url.pathname.slice("/demo/".length)));
          const file = path.join(DEMO_OUT, rel === "." || rel === "" ? "index.html" : rel);
          if (!file.startsWith(DEMO_OUT + path.sep) || !fs.existsSync(file)) return missing();
          // As on kesai.dev: the parts run in a sandbox of their own, so they can't reach this page.
          return new Response(Bun.file(file), {
            headers: {
              "access-control-allow-origin": "*",
              "content-security-policy": "sandbox allow-scripts allow-forms; form-action 'none'",
            },
          });
        }
        return missing();
      } catch (error) {
        if (error instanceof Refused) return json({ reasons: error.reasons }, 409);
        console.error(error);
        return json({ reasons: [error instanceof Error ? error.message : String(error)] }, 500);
      }
    },
  };
}

if (import.meta.main) {
  const argv = process.argv.slice(2);
  const port = Number(flagValue(argv, "port") ?? 3425);
  const site = flagValue(argv, "site");
  const shortlist: string[] = JSON.parse(
    fs.readFileSync(path.join(SITES_DIR, "shortlist.json"), "utf8"),
  );
  const ids = reviewQueue(shortlist, installableParts(), {
    ...(site ? { site } : {}),
    all: hasFlag(argv, "all"),
  });
  if (!ids.length) {
    console.error(site ? `${site} has no installable parts.` : "Nothing to review.");
    process.exit(1);
  }
  buildDemo(hasFlag(argv, "rebuild"));
  const review = createReview(ids);
  const hosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`]);
  Bun.serve({
    port,
    hostname: "127.0.0.1",
    development: false,
    routes: { "/": page },
    fetch: (req) => (hosts.has(req.headers.get("host") ?? "") ? review.fetch(req) : missing()),
  });
  console.log(`\n${ids.length} parts to look at: http://localhost:${port}\n`);
  console.log(`Decisions are saved in ${path.relative(process.cwd(), CONTENT_DIR)}. Ctrl+C stops.`);
}

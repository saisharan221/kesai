// The pinned Twenty release and the local checkout it was built from (see up.sh).
import fs from "node:fs";
import path from "node:path";
import type { Lock } from "../../src/partrun.ts";

export const LOCK = JSON.parse(
  fs.readFileSync(path.join(import.meta.dir, "twenty.lock.json"), "utf8"),
) as Lock;

export const CHECKOUT =
  process.env.TWENTY_SRC ?? path.join(process.env.HOME ?? "", ".cache/kesai-sites/twenty");

/**
 * Runs one of the verify suite's checks on the original, with its adapter from
 * tools/verify/src/original.ts, as a capture's keyboard check. The capture and a kit's run then
 * answer the same question in the same way.
 */
import type { Page } from "playwright";
import "../../../../verify/src/checks.ts";
import { ORIGINALS } from "../../../../verify/src/original.ts";
import { type Adapter, CHECKS } from "../../../../verify/src/suite.ts";
import type { KeyboardResult } from "../../../src/partrun.ts";

/** The original's adapter for `site/part`. */
export function originalAdapter(target: string): Adapter {
  const o = ORIGINALS[target];
  if (!o) throw new Error(`${target} has no original adapter in tools/verify/src/original.ts`);
  return o.adapter;
}

/** A keyboard check's `run`: the suite's check `id` on the original. */
export const suiteCheck =
  (a: Adapter, id: string) =>
  async (page: Page): Promise<KeyboardResult> => {
    const check = CHECKS[id];
    if (!check) throw new Error(`no suite check ${id}`);
    const r = await check(page, a);
    // The site record keeps notes to 200 characters.
    return {
      pass: r.pass,
      ...(r.note ? { note: r.note.slice(0, 200) } : {}),
      observed: r.observed,
    };
  };

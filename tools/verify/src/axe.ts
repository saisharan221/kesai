/**
 * The CLI's axe runner: axe-core injected into the page, scoped to the part. The same axe-core
 * version the capture used on the original (tools/sites), with its default rules.
 */
import axe from "axe-core";
import type { Page } from "playwright";
import type { AxeRunner, AxeViolation } from "./suite.ts";

export const runAxe: AxeRunner = async (page: Page, include: string) => {
  if (!(await page.evaluate(() => "axe" in window)))
    await page.addScriptTag({ content: axe.source });
  return page.evaluate(async (sel) => {
    // biome-ignore lint/suspicious/noExplicitAny: axe is injected at runtime
    const w = window as any;
    const r = await w.axe.run({ include: [sel] }, { resultTypes: ["violations"] });
    return r.violations.map(
      (v: { id: string; impact: string | null; help: string; nodes: unknown[] }) =>
        ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          nodes: v.nodes.length,
        }) satisfies AxeViolation,
    );
  }, include);
};

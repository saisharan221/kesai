/**
 * What a screen reader announces, from inside the captured page: `@guidepup/virtual-screen-reader`
 * (a spec-based virtual screen reader that reads the accessibility tree and follows focus and
 * live regions) bundled once and injected as `window.__kesaiVsr`. It is not VoiceOver or NVDA:
 * dossiers quote it as "a virtual screen reader announces", never as a specific product.
 */
import path from "node:path";
import type { Page } from "playwright";

const PKG = "@guidepup/virtual-screen-reader";
let bundle: Promise<{ code: string; version: string }> | undefined;

function vsrBundle(): Promise<{ code: string; version: string }> {
  bundle ??= (async () => {
    const dir = path.dirname(Bun.resolveSync(`${PKG}/package.json`, import.meta.dir));
    const version = (await Bun.file(path.join(dir, "package.json")).json()).version as string;
    const entry = path.join(import.meta.dir, ".vsr-entry.ts");
    await Bun.write(
      entry,
      `import { virtual } from "${PKG}/browser.js";\n(window as any).__kesaiVsr = virtual;\n`,
    );
    const out = await Bun.build({ entrypoints: [entry], format: "iife", target: "browser" });
    await Bun.file(entry).delete?.();
    if (!out.success) throw new Error(`could not bundle ${PKG}: ${out.logs.join("\n")}`);
    const first = out.outputs[0];
    if (!first) throw new Error(`could not bundle ${PKG}`);
    return { code: await first.text(), version };
  })();
  return bundle;
}

/** The tool string recorded with the output, e.g. "@guidepup/virtual-screen-reader@0.33.0". */
export async function screenReaderTool(): Promise<string> {
  return `${PKG}@${(await vsrBundle()).version}`;
}

/** Inject (once per document) and start the virtual screen reader on the whole document. */
export async function startScreenReader(page: Page): Promise<void> {
  if (!(await page.evaluate(() => "__kesaiVsr" in window))) {
    await page.addScriptTag({ content: (await vsrBundle()).code });
  }
  await page.evaluate(async () => {
    // biome-ignore lint/suspicious/noExplicitAny: injected at runtime
    const vsr = (window as any).__kesaiVsr;
    await vsr.stop?.().catch?.(() => {});
    await vsr.start({ container: document.body });
    await vsr.clearSpokenPhraseLog();
  });
}

/** Everything announced since the last call (and clear the log). */
export function spokenSince(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    // biome-ignore lint/suspicious/noExplicitAny: injected at runtime
    const vsr = (window as any).__kesaiVsr;
    const log = (await vsr.spokenPhraseLog()) as string[];
    await vsr.clearSpokenPhraseLog();
    return log;
  });
}

export function stopScreenReader(page: Page): Promise<void> {
  return page.evaluate(async () => {
    // biome-ignore lint/suspicious/noExplicitAny: injected at runtime
    await (window as any).__kesaiVsr?.stop?.();
  });
}

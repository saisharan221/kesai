// Capture session for the local Excalidraw. There is no account: "logging in" means loading the
// fictional seed scene (seed/scene.ts) into the browser, the way the app stores a drawing.
// Loaded by src/selfhost.ts; its storage state is reused by every capture context.
import type { Page } from "playwright";
import { seedAppState, seedScene } from "./seed/scene.ts";

export const origin = `http://localhost:${process.env.EXCALIDRAW_PORT ?? 3030}`;

export async function login(page: Page): Promise<void> {
  // Written before any app script runs: the app saves its own (empty) scene on unload, so
  // setting it after load and reloading would be overwritten.
  await page.addInitScript(
    ({ elements, appState }) => {
      if (sessionStorage.getItem("kesai-seeded")) return;
      localStorage.setItem("excalidraw", JSON.stringify(elements));
      localStorage.setItem("excalidraw-state", JSON.stringify(appState));
      // The app's own "System" theme: follows prefers-color-scheme, so dark captures are dark.
      localStorage.setItem("excalidraw-theme", "system");
      sessionStorage.setItem("kesai-seeded", "1");
    },
    { elements: seedScene(), appState: seedAppState },
  );
  await page.goto(origin, { waitUntil: "load" });
  await page.locator(".excalidraw .App-menu_top").waitFor({ timeout: 30_000 });
  const count = await page.evaluate(
    () => (JSON.parse(localStorage.getItem("excalidraw") ?? "[]") as unknown[]).length,
  );
  if (count < seedScene().length) throw new Error(`seed scene did not load (${count} elements)`);
}

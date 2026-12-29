import type { JSX } from "react";

export type SceneTheme = "light" | "dark";
export interface SceneProps {
  theme: SceneTheme;
  /** The business the "brand" scene dresses as (brands.ts). */
  brand?: string;
}

type SceneModule = { default: (props: SceneProps) => JSX.Element };

/** The landing page's product screens, built from the parts. Each loads on demand. */
export const SCENES: ReadonlyMap<string, () => Promise<SceneModule>> = new Map([
  ["analytics", () => import("./analytics")],
  ["crm", () => import("./crm")],
  ["projects", () => import("./projects")],
  ["scheduling", () => import("./scheduling")],
  ["orders", () => import("./orders")],
  ["docs", () => import("./docs")],
  ["brand", () => import("./brand")],
  ["board", () => import("./board")],
]);

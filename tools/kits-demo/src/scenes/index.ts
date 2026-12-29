import type { JSX } from "react";

export type SceneTheme = "light" | "dark";
export interface SceneProps {
  theme: SceneTheme;
  /** The business the "brand" scene dresses as (brands.ts). */
  brand?: string;
}

type SceneModule = { default: (props: SceneProps) => JSX.Element };

/** Full product screens built from the kits, for the landing page. Each loads on demand. */
export const SCENES: Record<string, () => Promise<SceneModule>> = {
  analytics: () => import("./analytics"),
  crm: () => import("./crm"),
  projects: () => import("./projects"),
  scheduling: () => import("./scheduling"),
  booking: () => import("./booking"),
  orders: () => import("./orders"),
  docs: () => import("./docs"),
  brand: () => import("./brand"),
  board: () => import("./board"),
};

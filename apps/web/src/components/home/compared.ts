// The parts and libraries in the home page's comparison. The pictures, their sizes and each
// library's page colour come from tools/kits-demo/scripts/libraries.ts, which writes the JSON.
import shots from "./compare-shots.json" with { type: "json" };

export const COMPARED = [
  { type: "dropdown-menu", label: "Menu", plural: "menus" },
  { type: "chart", label: "Chart", plural: "charts" },
  { type: "calendar", label: "Calendar", plural: "calendars" },
  { type: "form", label: "Form", plural: "forms" },
] as const;

export type ComparedType = (typeof COMPARED)[number]["type"];

export interface Shot {
  width: number;
  height: number;
  /** The library's own page colour. */
  page: string;
}

/** By type, then `<library>/<item>`, in the order they are shown. */
export const SHOTS: Record<ComparedType, Record<string, Record<"dark" | "light", Shot>>> = shots;

export const LIBRARY_NAMES: Record<string, string> = {
  "ant-design": "Ant Design",
  heroui: "HeroUI",
  mantine: "Mantine",
  mui: "MUI",
  shadcn: "shadcn/ui",
};

export const pictureOf = (id: string, theme: string) =>
  `/media/compare/${id.replace("/", "-")}-${theme}.webp`;

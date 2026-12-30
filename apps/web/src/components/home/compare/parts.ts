// What is on the pads of "Compare component libraries": a component each, as several libraries draw
// it. scripts/paper-prints.ts photographs the pages from their live previews; parts.test.ts keeps
// the two together, and the names the same as in the catalogue.

/** The libraries on the pads, by their slug. */
export const DRAWN = {
  shadcn: "shadcn/ui",
  mui: "MUI",
  mantine: "Mantine",
  heroui: "HeroUI",
  "ant-design": "Ant Design",
  "chakra-ui": "Chakra UI",
  "react-aria-components": "React Aria",
  "radix-themes": "Radix Themes",
} as const;
export type Library = keyof typeof DRAWN;

export interface Part {
  /** As in /compare/$type. */
  type: string;
  name: string;
  /** Whose pages are on the pad on the left, and on the right, from the top. */
  pads: readonly [readonly Library[], readonly Library[]];
}

export const PARTS: readonly Part[] = [
  {
    type: "calendar",
    name: "Calendar",
    pads: [
      ["shadcn", "mantine", "ant-design"],
      ["mui", "heroui", "react-aria-components"],
    ],
  },
  {
    type: "date-picker",
    name: "Date picker",
    pads: [
      ["mantine", "ant-design"],
      ["mui", "heroui", "react-aria-components"],
    ],
  },
  {
    type: "form",
    name: "Form",
    pads: [
      ["mantine", "chakra-ui", "ant-design"],
      ["mui", "heroui", "react-aria-components"],
    ],
  },
  {
    type: "data-table",
    name: "Data table",
    pads: [
      ["mantine", "ant-design", "chakra-ui"],
      ["mui", "heroui", "react-aria-components"],
    ],
  },
  {
    type: "chart",
    name: "Chart",
    pads: [
      ["shadcn", "mantine", "chakra-ui"],
      ["mui", "ant-design"],
    ],
  },
  {
    type: "dropdown-menu",
    name: "Dropdown menu",
    pads: [
      ["shadcn", "mantine", "chakra-ui"],
      ["mui", "heroui", "radix-themes"],
    ],
  },
  {
    type: "sidebar",
    name: "Sidebar",
    pads: [
      ["shadcn", "mantine"],
      ["mui", "ant-design", "react-aria-components"],
    ],
  },
  {
    type: "combobox",
    name: "Combobox",
    pads: [
      ["shadcn", "mantine", "chakra-ui"],
      ["mui", "heroui", "react-aria-components"],
    ],
  },
  {
    type: "select",
    name: "Select",
    pads: [
      ["shadcn", "mantine", "ant-design"],
      ["mui", "heroui", "react-aria-components"],
    ],
  },
  {
    type: "dialog",
    name: "Dialog",
    pads: [
      ["shadcn", "ant-design", "chakra-ui"],
      ["mui", "heroui", "radix-themes"],
    ],
  },
  {
    type: "toast",
    name: "Toast",
    pads: [
      ["mantine", "ant-design", "chakra-ui"],
      ["mui", "heroui", "react-aria-components"],
    ],
  },
  {
    type: "accordion",
    name: "Accordion",
    pads: [
      ["shadcn", "mantine", "ant-design"],
      ["mui", "heroui", "chakra-ui"],
    ],
  },
];

/** Libraries to go on from: the ones people look for most, then the smaller ones they ask after. */
export const LIBRARIES = [
  ["shadcn", "shadcn/ui"],
  ["mui", "MUI"],
  ["mantine", "Mantine"],
  ["chakra-ui", "Chakra UI"],
  ["ant-design", "Ant Design"],
  ["heroui", "HeroUI"],
  ["radix-themes", "Radix Themes"],
  ["react-aria-components", "React Aria"],
  ["headless-ui", "Headless UI"],
  ["daisyui", "daisyUI"],
  ["flowbite", "Flowbite"],
  ["tremor", "Tremor"],
  ["magicui", "Magic UI"],
  ["aceternity", "Aceternity UI"],
  ["react-bits", "React Bits"],
  ["animate-ui", "Animate UI"],
  ["motion-primitives", "Motion Primitives"],
  ["cult-ui", "Cult UI"],
  ["kokonutui", "Kokonut UI"],
  ["coss", "Origin UI"],
  ["reui", "ReUI"],
  ["kibo-ui", "Kibo UI"],
] as const;

/** A page's size, as it is printed. */
export const PAGE = { w: 400, h: 560 };
export const pageOf = (type: string, library: Library) =>
  `/media/home/compare/${type}-${library}.webp`;

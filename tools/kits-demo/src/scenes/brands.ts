// Four made-up businesses, to show one part taking on a site's own theme. The landing page names them
// and colours its panel from here (@cc/kits-demo/brands); brand-themes.ts has the rest.

export const BRANDS = [
  {
    id: "fennel",
    name: "Fennel Clinic",
    panel: "oklch(0.47 0.105 158)",
    onPanel: "oklch(0.98 0.02 130)",
  },
  {
    id: "voltline",
    name: "Voltline",
    panel: "oklch(0.88 0.185 102)",
    onPanel: "oklch(0.2 0.03 100)",
  },
  {
    id: "halden",
    name: "Halden & Moss",
    panel: "oklch(0.44 0.095 32)",
    onPanel: "oklch(0.96 0.02 70)",
  },
  { id: "osprey", name: "Osprey", panel: "oklch(0.73 0.1 236)", onPanel: "oklch(0.21 0.05 255)" },
] as const;

export type Brand = (typeof BRANDS)[number];
export type BrandId = Brand["id"];

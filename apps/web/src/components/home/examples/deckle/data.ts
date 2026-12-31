// Deckle, the made-up print shop whose orders page an agent builds on the home page: what it sells,
// today's orders, and how they lie on the sheet that is being printed. data.test.ts checks that the
// numbers agree and that nothing overlaps.

/** Its artworks, drawn by scripts/print-pictures.ts. */
export const PRINTS = {
  "first-light": "First Light",
  "low-tide": "Low Tide",
  canyon: "Canyon",
  undergrowth: "Undergrowth",
  moonrise: "Moonrise",
  dunes: "Dunes",
  swell: "Swell",
  koi: "Koi",
} as const;
export type PrintId = keyof typeof PRINTS;

/** The size of each one's file, in pixels, in the order the script draws them. */
export const PIXELS: Record<PrintId, { w: number; h: number }> = {
  "first-light": { w: 400, h: 560 },
  "low-tide": { w: 560, h: 400 },
  canyon: { w: 360, h: 540 },
  undergrowth: { w: 400, h: 560 },
  moonrise: { w: 400, h: 400 },
  dunes: { w: 600, h: 450 },
  swell: { w: 400, h: 500 },
  koi: { w: 400, h: 400 },
};

/** What each size costs, in euros. The sizes are in cm, across by up. */
const PRICES = {
  "50 × 70": 48,
  "70 × 50": 48,
  "30 × 30": 24,
  "40 × 40": 32,
  "40 × 50": 38,
  "40 × 60": 42,
  "80 × 60": 64,
  "28 × 21": 9,
} as const;
type Size = keyof typeof PRICES;

/** The sheet, in cm, and how much paper stays white between two prints. */
export const SHEET = { w: 394, h: 90, gap: 3 };

export interface Placed {
  order: string;
  print: PrintId;
  size: Size;
  /** Its upper left corner on the sheet. */
  x: number;
  y: number;
}

export const PLACED = [
  { order: "2051", print: "first-light", size: "50 × 70", x: 3, y: 10 },
  { order: "2052", print: "low-tide", size: "70 × 50", x: 56, y: 3 },
  { order: "2053", print: "moonrise", size: "30 × 30", x: 56, y: 56 },
  { order: "2053", print: "koi", size: "30 × 30", x: 89, y: 56 },
  { order: "2054", print: "undergrowth", size: "50 × 70", x: 129, y: 10 },
  { order: "2055", print: "dunes", size: "80 × 60", x: 182, y: 3 },
  { order: "2055", print: "dunes", size: "28 × 21", x: 182, y: 66 },
  { order: "2055", print: "dunes", size: "28 × 21", x: 213, y: 66 },
  { order: "2056", print: "canyon", size: "40 × 60", x: 265, y: 15 },
  { order: "2057", print: "moonrise", size: "40 × 40", x: 308, y: 3 },
  { order: "2057", print: "koi", size: "40 × 40", x: 308, y: 46 },
  { order: "2058", print: "swell", size: "40 × 50", x: 351, y: 3 },
  { order: "2058", print: "moonrise", size: "30 × 30", x: 351, y: 56 },
] as const satisfies readonly Placed[];

/** How large a print is, in cm. */
export const measure = (size: Size) => {
  const [w = 0, h = 0] = size.split(" × ").map(Number);
  return { w, h };
};

export interface Order {
  id: string;
  name: string;
  /** Nothing can be sent without one. */
  address: readonly [street: string, town: string] | null;
}

export const ORDERS = [
  { id: "2051", name: "Elif Demirci", address: ["9 Quay Street", "Halden"] },
  { id: "2052", name: "Tom Adeyemi", address: ["4 Mill Lane", "Eastwick"] },
  { id: "2053", name: "Mina Sato", address: ["27 Garden Row", "Norvale"] },
  { id: "2054", name: "Oskar Lind", address: ["112 Station Road", "Eastwick"] },
  { id: "2055", name: "Café Lumen", address: ["3 Market Square", "Halden"] },
  { id: "2056", name: "Priya Nair", address: null },
  { id: "2057", name: "Jonas Weiss", address: ["58 Orchard Way", "Norvale"] },
  { id: "2058", name: "Ada Kimura", address: ["16 Chapel Hill", "Brandon"] },
] as const satisfies readonly Order[];

/** What is in an order, as its title, and what it costs. */
export function contents(order: string) {
  const items = PLACED.filter((p) => p.order === order);
  const names = [...new Set(items.map((p) => PRINTS[p.print]))];
  return {
    items,
    title:
      names.length < items.length ? `${names[0]}, ${items.length} prints` : names.join(" and "),
    price: items.reduce((sum, p) => sum + PRICES[p.size], 0),
  };
}

/** What it is sent in: flat with 5 cm to spare, or rolled up once a side is longer than 70 cm. */
export function box(order: string) {
  const sizes = contents(order).items.map((p) => measure(p.size));
  const [w, h] = [Math.max(...sizes.map((s) => s.w)), Math.max(...sizes.map((s) => s.h))];
  return Math.max(w, h) > 70 ? `Tube, ${Math.min(w, h) + 5} cm` : `Flat, ${w + 5} × ${h + 5}`;
}

/** Where the printer is when the page opens: this many cm of the sheet are done. */
export const PRINTED = 207;

/** The orders the agent opens to check the page. It packs the second one. */
export const TRIED = ["2053", "2054"] as const;

export type State = "packed" | "ready" | "printing" | "waiting" | "stuck";

/** How far an order is, once this much of the sheet is printed. */
export function stateOf({ id, address }: Order, at: number, packed: readonly string[]): State {
  if (packed.includes(id)) return "packed";
  const items = contents(id).items.map((p) => ({ from: p.x, to: p.x + measure(p.size).w }));
  if (address === null) return "stuck";
  if (items.every((i) => i.to <= at)) return "ready";
  return items.some((i) => i.from < at) ? "printing" : "waiting";
}

/** How many of the sheet's prints are done. */
export const done = (at: number) => PLACED.filter((p) => p.x + measure(p.size).w <= at).length;

/** Today's sales in euros, against the same day last week. */
export const SOLD = { today: 1284, lastWeek: 1088 };
export const CHANGE = Math.round((SOLD.today / SOLD.lastWeek - 1) * 100);

/** What sold most this week. */
export const BEST = [
  { print: "first-light", sold: 38 },
  { print: "swell", sold: 31 },
  { print: "koi", sold: 24 },
  { print: "canyon", sold: 17 },
] as const satisfies readonly { print: PrintId; sold: number }[];

/** 1284 as €1,284, the same on the server and in every browser. */
export const euros = (n: number) => `€${String(n).replace(/\B(?=(\d{3})+$)/g, ",")}`;

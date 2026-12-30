// What the example screen shows. The companies are made up, the numbers add up (habits.test.ts).

/** Whole pounds, as "£1,240". */
export const pounds = (sum: number) => `£${sum.toLocaleString("en-GB")}`;

export const STATS = [
  { label: "Outstanding", sum: 4120, sub: "Total amount awaiting payment", tone: "violet" },
  { label: "Overdue", sum: 760, sub: "Requires your attention", tone: "amber" },
  { label: "Paid in December", sum: 12480, sub: "Total received this month", tone: "green" },
] as const;

export const INVOICES = [
  { to: "Marlow Bakery", mark: "loaf", id: "INV-2041", when: "due 4 Jan", state: "Due", sum: 1240 },
  {
    to: "Tessel Studio",
    mark: "tiles",
    id: "INV-2040",
    when: "due 2 Jan",
    state: "Due",
    sum: 2120,
  },
  {
    to: "Fenwick Cycles",
    mark: "wheel",
    id: "INV-2037",
    when: "due 22 Dec",
    state: "Overdue",
    sum: 760,
  },
  { to: "Quill & Page", mark: "quill", id: "INV-2039", when: "22 Dec", state: "Paid", sum: 1620 },
  {
    to: "Orrin & Daughters",
    mark: "rings",
    id: "INV-2038",
    when: "21 Dec",
    state: "Paid",
    sum: 3150,
  },
  {
    to: "Nocturne Records",
    mark: "moon",
    id: "INV-2036",
    when: "16 Dec",
    state: "Paid",
    sum: 2310,
  },
  { to: "Lumen Dental", mark: "sun", id: "INV-2035", when: "8 Dec", state: "Paid", sum: 1990 },
  { to: "Saffron Lane", mark: "flower", id: "INV-2033", when: "5 Dec", state: "Paid", sum: 1150 },
  { to: "Alder Physio", mark: "leaf", id: "INV-2032", when: "3 Dec", state: "Paid", sum: 980 },
  { to: "Harbour Yoga", mark: "waves", id: "INV-2030", when: "2 Dec", state: "Paid", sum: 1280 },
] as const;

/** What was paid in each of the last twelve weeks. The last four are December. */
export const WEEKS = [
  2100, 3000, 1600, 2700, 3800, 2400, 3300, 2900, 3410, 1990, 2310, 4770,
] as const;
export const MONTHS = [
  { name: "Oct", from: 0 },
  { name: "Nov", from: 4 },
  { name: "Dec", from: 8 },
] as const;

export type Mark = (typeof INVOICES)[number]["mark"];

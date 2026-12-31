// What the example screen shows. The companies are made up, the numbers add up (habits.test.ts).

/** Whole pounds, as "£1,240". */
export const pounds = (sum: number) => `£${sum.toLocaleString("en-GB")}`;

export const STATS = [
  { label: "Outstanding", sum: 4120, sub: "Total amount awaiting payment", tone: "violet" },
  { label: "Overdue", sum: 760, sub: "Requires your attention", tone: "amber" },
  { label: "Paid in December", sum: 11630, sub: "Total received this month", tone: "green" },
] as const;

export const INVOICES = [
  { to: "Marlow Bakery", mark: "loaf", id: "INV-2041", when: "4 Jan", state: "Due", sum: 1240 },
  {
    to: "Tessel Studio",
    mark: "tiles",
    id: "INV-2040",
    when: "2 Jan",
    state: "Due",
    sum: 2120,
  },
  {
    to: "Fenwick Cycles",
    mark: "wheel",
    id: "INV-2037",
    when: "22 Dec",
    state: "Overdue",
    sum: 760,
  },
  { to: "Quill & Page", mark: "quill", id: "INV-2039", when: "22 Dec", state: "Paid", sum: 4180 },
  {
    to: "Nocturne Records",
    mark: "moon",
    id: "INV-2038",
    when: "16 Dec",
    state: "Paid",
    sum: 2310,
  },
  {
    to: "Orrin & Daughters",
    mark: "rings",
    id: "INV-2036",
    when: "9 Dec",
    state: "Paid",
    sum: 3150,
  },
  { to: "Lumen Dental", mark: "sun", id: "INV-2035", when: "3 Dec", state: "Paid", sum: 1990 },
] as const;

/** What was paid in each of the last twelve weeks. The last four are December. */
export const WEEKS = [
  2100, 3000, 1600, 2700, 3800, 2400, 3300, 2900, 1990, 3150, 2310, 4180,
] as const;
export const MONTHS = [
  { name: "Oct", from: 0 },
  { name: "Nov", from: 4 },
  { name: "Dec", from: 8 },
] as const;

export type Mark = (typeof INVOICES)[number]["mark"];

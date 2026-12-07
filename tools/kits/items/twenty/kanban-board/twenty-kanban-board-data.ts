export type BoardHueName = keyof typeof BOARD_HUES;

// SPDX-License-Identifier: MIT
// Behaviour modelled on Twenty (AGPL-3.0); no Twenty code
//
// Shipped content for the kanban board kit: five fictional opportunity stages and fourteen
// fictional cards, plus the pastel avatar colours the chips use.

/** A pastel pair for letter avatars: light background and letter, dark background and letter. */
export type BoardHue = [bg: string, fg: string, darkBg: string, darkFg: string];

export const BOARD_HUES = {
  sand: ["#eae4de", "#3b352b", "#302a24", "#e8e2d9"],
  gray: ["#f0f0f0", "#333333", "#1e1e1e", "#ebebeb"],
  purple: ["#f6e5ff", "#5a2f7d", "#3c244e", "#ecd9fa"],
  pink: ["#ffe0f6", "#651249", "#481236", "#fdd3f0"],
  green: ["#d8f0e4", "#193b2d", "#063c2a", "#b1f1cb"],
  indigo: ["#dee4ff", "#1f2d5c", "#243060", "#d4dbff"],
  yellow: ["#fcf0a2", "#473b1f", "#362a00", "#f5e9b8"],
  tomato: ["#fcded2", "#5c271f", "#4e1812", "#fbd3cb"],
  sky: ["#d2f0fc", "#1d3e56", "#123654", "#c2f3ff"],
  teal: ["#ccf0ea", "#0d3d38", "#003c36", "#adf0dd"],
  red: ["#ffded8", "#641723", "#4e180c", "#ffd1d9"],
  crimson: ["#ffd2e4", "#621639", "#48122a", "#fdd3e8"],
  iris: ["#eaeaff", "#272962", "#2a2a60", "#e0dffe"],
  amber: ["#ffdeb4", "#4f3422", "#481e00", "#ffe7b3"],
  grass: ["#def0de", "#203c25", "#1e361e", "#c2f0c2"],
  cyan: ["#d2f6f6", "#0d3c48", "#003648", "#b6ecf7"],
  ruby: ["#ffd8de", "#64172b", "#4e121e", "#ffd3e2"],
  plum: ["#fcd8f0", "#53195d", "#421836", "#f8d7f4"],
  lime: ["#e6f4c6", "#37401c", "#2a360c", "#d4f0a0"],
} satisfies Record<string, BoardHue>;

const HUE_ORDER = Object.keys(BOARD_HUES) as BoardHueName[];

/** A name's avatar colours: the given hue, else one picked from the name. */
export function hueOf(name: string, hue?: BoardHueName): BoardHue {
  if (hue) return BOARD_HUES[hue];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return BOARD_HUES[HUE_ORDER[h % HUE_ORDER.length] ?? "gray"];
}

export interface BoardStage {
  id: string;
  label: string;
  /** The stage tag's colours: [light bg, light text, dark bg, dark text]. */
  color: BoardHue;
}

/** A chip value: a name and, optionally, its avatar hue. */
export interface BoardChip {
  name: string;
  hue?: BoardHueName;
}

export interface BoardCard {
  id: string;
  stage: string;
  title: string;
  titleHue?: BoardHueName;
  href?: string;
  /** In euros. */
  amount: number;
  /** ISO date-time, shown as "17 Mar, 2027 00:00". */
  closeDate: string;
  createdBy?: string;
  company: BoardChip;
  contact: BoardChip;
}

export const defaultBoardStages: BoardStage[] = [
  { id: "new", label: "New", color: ["#feebec", "#ce2c31", "#3b1219", "#ff8a88"] },
  { id: "screening", label: "Screening", color: ["#f7edfd", "#8145b5", "#2f1c3b", "#d59cff"] },
  { id: "meeting", label: "Meeting", color: ["#e1f6fd", "#00749e", "#112840", "#75c7f0"] },
  { id: "proposal", label: "Proposal", color: ["#e0f8f3", "#007560", "#0d2d2a", "#0ad8b6"] },
  { id: "customer", label: "Customer", color: ["#fffab8", "#8f6200", "#2c2305", "#f5e147"] },
];

const LHB: BoardChip = { name: "Lumen Harbor Bank", hue: "sand" };
const HALCYON: BoardChip = { name: "Halcyon Freight", hue: "yellow" };
const NORTHWIND: BoardChip = { name: "Northwind Robotics", hue: "pink" };

const card = (
  id: string,
  stage: string,
  title: string,
  titleHue: BoardHueName,
  amount: number,
  closeDate: string,
  company: BoardChip,
  contact: BoardChip,
): BoardCard => ({
  id,
  stage,
  title,
  titleHue,
  href: `#opportunity-${id}`,
  amount,
  closeDate: `${closeDate}T00:00:00`,
  createdBy: "Kesai seed",
  company,
  contact,
});

export const defaultBoardCards: BoardCard[] = [
  card("lumen-portal", "new", "Lumen Harbor partner portal", "sand", 145_000, "2027-03-17", LHB, {
    name: "Nadia Brannstrom",
    hue: "gray",
  }),
  card(
    "saffron-loyalty",
    "new",
    "Saffron Lane loyalty integration",
    "purple",
    330_000,
    "2027-04-06",
    { name: "Saffron Lane Retail", hue: "pink" },
    { name: "Giulia Ferraresi", hue: "green" },
  ),
  card(
    "halcyon-bremen",
    "new",
    "Halcyon Bremen depot expansion",
    "indigo",
    75_000,
    "2027-03-07",
    HALCYON,
    { name: "Mara Okonkwo", hue: "pink" },
  ),
  card(
    "lumen-onboarding",
    "screening",
    "Lumen Harbor client onboarding",
    "tomato",
    520_000,
    "2027-02-20",
    LHB,
    { name: "Hugo Weyland-Diaz", hue: "green" },
  ),
  card(
    "quartzline-forecasting",
    "screening",
    "Quartzline forecasting module",
    "indigo",
    64_000,
    "2027-01-26",
    { name: "Quartzline Energy", hue: "sky" },
    { name: "Duarte Pinheiro", hue: "purple" },
  ),
  card(
    "copperleaf-cold-chain",
    "screening",
    "Copperleaf cold-chain tracking",
    "sand",
    180_000,
    "2027-02-05",
    { name: "Copperleaf Foods", hue: "purple" },
    { name: "Céline Marchetti", hue: "teal" },
  ),
  card(
    "pinecrest-licences",
    "meeting",
    "Pinecrest campus licences",
    "red",
    18_500,
    "2027-01-16",
    { name: "Pinecrest Learning", hue: "teal" },
    { name: "Pieter Claeysen", hue: "crimson" },
  ),
  card(
    "marigold-migration",
    "meeting",
    "Marigold records migration",
    "lime",
    120_000,
    "2027-01-11",
    { name: "Marigold Health", hue: "sand" },
    { name: "Priya Ramaswamy", hue: "yellow" },
  ),
  card(
    "bluefjord-licence",
    "meeting",
    "Bluefjord platform licence",
    "amber",
    96_000,
    "2027-01-21",
    { name: "Bluefjord Analytics", hue: "gray" },
    { name: "Sigrid Aaland", hue: "iris" },
  ),
  card(
    "ironbark-audit",
    "proposal",
    "Ironbark audit workspace",
    "tomato",
    52_000,
    "2027-01-04",
    { name: "Ironbark Security", hue: "gray" },
    { name: "Kaspar Tamm", hue: "teal" },
  ),
  card(
    "halcyon-renewal",
    "proposal",
    "Halcyon annual renewal",
    "indigo",
    410_000,
    "2026-12-21",
    HALCYON,
    { name: "Jonas Ebner", hue: "grass" },
  ),
  card(
    "northwind-fleet",
    "proposal",
    "Northwind warehouse fleet rollout",
    "pink",
    240_000,
    "2026-12-28",
    NORTHWIND,
    { name: "Ines Vandermolen", hue: "grass" },
  ),
  card(
    "tidewater-starter",
    "customer",
    "Tidewater starter plan",
    "ruby",
    6_000,
    "2026-11-25",
    { name: "Tidewater Studio", hue: "cyan" },
    { name: "Aoife Brennagh", hue: "plum" },
  ),
  card(
    "northwind-pilot",
    "customer",
    "Northwind picking pilot",
    "crimson",
    38_000,
    "2026-11-07",
    NORTHWIND,
    { name: "Tobias Krell", hue: "sky" },
  ),
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2027-03-17T00:00:00" → "17 Mar, 2027 00:00" (read as written, no time zone shift). */
export function formatCloseDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso);
  if (!m) return iso;
  const [, y, mo, d, hh = "00", mm = "00"] = m;
  return `${Number(d)} ${MONTHS[Number(mo) - 1] ?? mo}, ${y} ${hh}:${mm}`;
}

/** Euros in thousands: 145000 → "145k", 18500 → "18.5k". */
export function formatThousands(n: number): string {
  if (n < 1000) return String(n);
  const k = Math.round(n / 100) / 10;
  return `${k}k`;
}

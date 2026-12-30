// Skerry, the made-up ferry company whose app an agent builds on the home page: its boats, today's
// sailings and how many people are on the move. data.test.ts checks that the numbers agree.

export interface Vessel {
  name: string;
  /** Rows of seats along the boat; every row is five across, two on one side of the aisle. */
  rows: number;
}

export const SEATS_ACROSS = 5;

export const VESSELS = {
  linnet: { name: "Linnet", rows: 50 },
  petrel: { name: "Petrel", rows: 50 },
  dunlin: { name: "Dunlin", rows: 28 },
  teal: { name: "Teal", rows: 28 },
  fulmar: { name: "Fulmar", rows: 64 },
  guillemot: { name: "Guillemot", rows: 64 },
} as const satisfies Record<string, Vessel>;

export type VesselId = keyof typeof VESSELS;

export const seats = (id: VesselId) => VESSELS[id].rows * SEATS_ACROSS;

export type RouteId = "holm" | "tarn" | "sandry" | "innis";

export interface Sailing {
  id: string;
  time: string;
  to: string;
  route: RouteId;
  arrives: string;
  vessel: VesselId;
  berth: number;
  booked: number;
  /** Already up the ramp. */
  aboard: number;
  state: "boarding" | "on-time" | "late";
  /** What the list says about it. */
  note: string;
}

export const SAILINGS = [
  {
    id: "1420",
    time: "14:20",
    to: "Holm",
    route: "holm",
    arrives: "14:52",
    vessel: "linnet",
    berth: 2,
    booked: 212,
    aboard: 164,
    state: "boarding",
    note: "Boarding",
  },
  {
    id: "1435",
    time: "14:35",
    to: "Tarn",
    route: "tarn",
    arrives: "15:20",
    vessel: "dunlin",
    berth: 1,
    booked: 96,
    aboard: 0,
    state: "on-time",
    note: "On time",
  },
  {
    id: "1505",
    time: "15:05",
    to: "Sandry",
    route: "sandry",
    arrives: "16:23",
    vessel: "petrel",
    berth: 3,
    booked: 141,
    aboard: 0,
    state: "late",
    note: "8 min late",
  },
  {
    id: "1520",
    time: "15:20",
    to: "Innis",
    route: "innis",
    arrives: "16:25",
    vessel: "fulmar",
    berth: 4,
    booked: 187,
    aboard: 0,
    state: "on-time",
    note: "On time",
  },
  {
    id: "1540",
    time: "15:40",
    to: "Tarn",
    route: "tarn",
    arrives: "16:25",
    vessel: "teal",
    berth: 1,
    booked: 74,
    aboard: 0,
    state: "on-time",
    note: "On time",
  },
  {
    id: "1610",
    time: "16:10",
    to: "Holm",
    route: "holm",
    arrives: "16:42",
    vessel: "guillemot",
    berth: 2,
    booked: 268,
    aboard: 0,
    state: "on-time",
    note: "On time",
  },
] as const satisfies readonly Sailing[];

/** The scene's clock. */
export const NOW = { hour: 14, label: "14:12" };

/** Who is out there now: how far from the harbour (0) to the island (1), and which way. */
export const AFLOAT = [
  { vessel: "linnet", route: "holm", at: 0, heading: "out" },
  { vessel: "dunlin", route: "tarn", at: 0.3, heading: "in" },
  { vessel: "teal", route: "tarn", at: 0.55, heading: "out" },
  { vessel: "petrel", route: "sandry", at: 0.73, heading: "in" },
  { vessel: "fulmar", route: "innis", at: 0.8, heading: "in" },
  { vessel: "guillemot", route: "holm", at: 0.62, heading: "out" },
] as const satisfies readonly {
  vessel: VesselId;
  route: RouteId;
  at: number;
  heading: "out" | "in";
}[];

/** Passengers by the hour they sail in: today against the same day last week. */
export const HOURS = [
  { hour: 6, today: 84, lastWeek: 76 },
  { hour: 7, today: 212, lastWeek: 196 },
  { hour: 8, today: 388, lastWeek: 352 },
  { hour: 9, today: 356, lastWeek: 330 },
  { hour: 10, today: 298, lastWeek: 248 },
  { hour: 11, today: 274, lastWeek: 262 },
  { hour: 12, today: 312, lastWeek: 286 },
  { hour: 13, today: 336, lastWeek: 270 },
  { hour: 14, today: 341, lastWeek: 318 },
  { hour: 15, today: 402, lastWeek: 346 },
  { hour: 16, today: 468, lastWeek: 402 },
  { hour: 17, today: 512, lastWeek: 446 },
  { hour: 18, today: 404, lastWeek: 372 },
  { hour: 19, today: 236, lastWeek: 214 },
  { hour: 20, today: 118, lastWeek: 106 },
  { hour: 21, today: 52, lastWeek: 48 },
  { hour: 22, today: 19, lastWeek: 24 },
] as const satisfies readonly { hour: number; today: number; lastWeek: number }[];

const sum = (key: "today" | "lastWeek") => HOURS.reduce((n, h) => n + h[key], 0);
export const TOTAL = { today: sum("today"), lastWeek: sum("lastWeek") };
export const CHANGE = Math.round((TOTAL.today / TOTAL.lastWeek - 1) * 100);

/** 4812 as 4,812, the same on the server and in every browser. */
export const count = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");

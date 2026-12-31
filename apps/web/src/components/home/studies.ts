// The three real screens the home page looks at closely, and what an agent takes from each. The
// lessons are approved notes of tools/sites/content/<id>/site.json, in plainer words.

export interface Study {
  /** The product's folder in tools/sites/content, and its logo in public/media/home. */
  id: "plane" | "umami" | "calcom";
  name: string;
  lesson: string;
  /** The capture there, and the part of it that is shown, in the screen's own pixels: always as
      wide for its height as a whole screen. */
  capture: string;
  part: { x: number; y: number; w: number; h: number };
  /** What the agent takes from it, cut out of the screen: each piece in the same pixels. Those in
      front of the others come first. */
  pieces: readonly Piece[];
  /** How far they come out: so high, so much larger, and so far turned up to the reader (radians).
      `round` is the radius of their corners (px). */
  out: { high: number; larger: number; turn: number; round: number };
  /** What a phone looks at, which shows no more than a part of it. */
  look: readonly [x: number, y: number];
}
export type Piece = readonly [x: number, y: number, w: number, h: number];

/** The open days of the booking page: 7 to 11 December, and the three weeks after. */
const DAYS = [28, 29, 30, 31, 21, 22, 23, 24, 25, 14, 15, 16, 17, 18, 7, 8, 9, 10, 11];
const day = (date: number): Piece => {
  const [week, weekday] = [Math.floor(date / 7) - 1, date % 7];
  return [500.8 + weekday * 63.35, 328.9 + week * 63.4, 59.4, 59.6];
};

export const STUDIES = [
  {
    id: "plane",
    name: "Plane",
    lesson: "The title leads, the code stays grey",
    capture: "work-items",
    part: { x: 0, y: 0, w: 1440, h: 900 },
    pieces: [[247, 526, 1186, 48]],
    out: { high: 40, larger: 1.04, turn: 0.3, round: 4 },
    look: [446, 550],
  },
  {
    id: "umami",
    name: "Umami",
    lesson: "One number is large, the rest is small",
    capture: "overview",
    part: { x: 0, y: 0, w: 1440, h: 900 },
    pieces: [[280.3, 220.8, 1135.5, 138.4]],
    out: { high: 44, larger: 1.04, turn: 0.3, round: 5.5 },
    look: [444, 288],
  },
  {
    id: "calcom",
    name: "Cal.com",
    lesson: "You see what is open before you read",
    capture: "booker",
    part: { x: 164, y: 80, w: 1112, h: 695 },
    pieces: DAYS.map(day),
    out: { high: 17, larger: 1, turn: 0, round: 8 },
    look: [706, 429],
  },
] as const satisfies readonly Study[];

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
  /** What the lens lies on, by its middle, in the same pixels, and how much it enlarges it. */
  lens: { x: number; y: number; w: number; h: number; zoom: number };
}

export const STUDIES = [
  {
    id: "plane",
    name: "Plane",
    lesson: "The title leads, the code stays grey",
    capture: "work-items",
    part: { x: 0, y: 0, w: 1440, h: 900 },
    lens: { x: 446, y: 550, w: 376, h: 54, zoom: 1.45 },
  },
  {
    id: "umami",
    name: "Umami",
    lesson: "One number is large, the rest is small",
    capture: "overview",
    part: { x: 0, y: 0, w: 1440, h: 900 },
    lens: { x: 444, y: 288, w: 316, h: 124, zoom: 1.4 },
  },
  {
    id: "calcom",
    name: "Cal.com",
    lesson: "You see what is open before you read",
    capture: "booker",
    part: { x: 164, y: 80, w: 1112, h: 695 },
    lens: { x: 706, y: 429, w: 456, h: 74, zoom: 1.28 },
  },
] as const satisfies readonly Study[];

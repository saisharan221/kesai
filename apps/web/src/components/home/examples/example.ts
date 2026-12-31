// The made-up companies whose apps an agent builds on the first screen: what it was asked for, whose
// screens it looked at, and what it adds, in that order (Room.tsx plays it).
import type { SCREENS } from "../world/places.ts";

type Capture = (typeof SCREENS)[number]["capture"];

export interface Example {
  id: string;
  /** Its name in the row of examples. */
  tab: string;
  /** What the agent was asked. */
  prompt: string;
  /** Real screens of Kesai's library that taught it something: approved notes of tools/sites/content. */
  studied: readonly { id: string; name: string; capture: Capture }[];
  /** The three parts it adds. */
  adds: readonly [string, string, string];
  /** How wide the agent's capsule is for each of these, from the prompt to "Checking the page"
      (rem): 2.625 before the words, 1.375 after them. */
  widths: readonly [number, number, number, number, number, number];
}

export const DECKLE = {
  id: "deckle",
  tab: "Print shop",
  prompt: "Build an orders page for my print shop",
  studied: [
    { id: "medusa", name: "Medusa", capture: "medusa/order" },
    { id: "umami", name: "Umami", capture: "umami/overview" },
    { id: "calcom", name: "Cal.com", capture: "calcom/booker" },
  ],
  adds: ["Adding the print sheet", "Adding orders to pack", "Adding sales"],
  widths: [19.25, 25, 13.125, 12.875, 9.1875, 11.625],
} as const satisfies Example;

export const SKERRY = {
  id: "skerry",
  tab: "Ferry line",
  prompt: "Build a live view for our ferries",
  studied: [
    { id: "plane", name: "Plane", capture: "plane/board" },
    { id: "umami", name: "Umami", capture: "umami/overview" },
    { id: "calcom", name: "Cal.com", capture: "calcom/booker" },
  ],
  adds: ["Adding next departures", "Adding passengers today", "Adding the deck plan"],
  widths: [15.9375, 24.0625, 13.5625, 14.25, 12.5, 11.625],
} as const satisfies Example;

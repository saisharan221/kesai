// The example board: a made-up team at work on a hiking app. Four of the cards have a picture, cut
// from paper by scripts/paper-scenes.ts and put on them in styles/board.css.
import type { BoardCard, BoardColumn, BoardMember } from "@cc/kits-demo/board";

export const COLUMNS: BoardColumn[] = [
  { id: "ideas", name: "Ideas", color: "var(--state-ideas)", group: "backlog" },
  { id: "next", name: "Next", color: "var(--state-next)", group: "unstarted" },
  { id: "building", name: "Building", color: "var(--state-building)", group: "started" },
  {
    id: "testing",
    name: "Testing",
    color: "var(--state-testing)",
    group: "started",
    shape: "double-ring",
  },
  { id: "released", name: "Released", color: "var(--state-released)", group: "completed" },
];

export const MEMBERS: BoardMember[] = [
  { id: "ines", name: "Ines", color: "#c2410c" },
  { id: "tomas", name: "Tomas", color: "#0f766e" },
  { id: "priya", name: "Priya", color: "#7c3aed" },
  { id: "joel", name: "Joel", color: "#b4235f" },
];

/** The card the keys move until somebody picks up another one. */
export const FIRST = "T-24";

export const CARDS: BoardCard[] = [
  {
    id: "T-24",
    column: "ideas",
    title: "Night map for early starts",
    priority: "high",
    assignees: ["ines"],
  },
  {
    id: "T-28",
    column: "ideas",
    title: "Postcards from a route",
    priority: "low",
    assignees: ["joel"],
  },
  {
    id: "T-26",
    column: "ideas",
    title: "Bigger buttons for gloved hands",
    priority: "medium",
    assignees: ["priya"],
  },
  {
    id: "T-21",
    column: "next",
    title: "Huts with a free bed tonight",
    priority: "high",
    assignees: ["tomas", "ines"],
  },
  {
    id: "T-22",
    column: "next",
    title: "Warn when snow is on the way",
    priority: "urgent",
    assignees: ["priya"],
  },
  {
    id: "T-17",
    column: "building",
    title: "Sunrise and sunset for each day",
    priority: "medium",
    assignees: ["joel"],
  },
  {
    id: "T-16",
    column: "building",
    title: "Keep the whole trail offline",
    priority: "high",
    assignees: ["tomas"],
  },
  {
    id: "T-14",
    column: "testing",
    title: "Smoother zoom on old phones",
    priority: "medium",
    assignees: ["ines"],
  },
  {
    id: "T-12",
    column: "testing",
    title: "Share where you are with family",
    priority: "high",
    assignees: ["priya", "joel"],
  },
  {
    id: "T-9",
    column: "released",
    title: "Crossings that flood in spring",
    priority: "high",
    assignees: ["tomas"],
  },
  {
    id: "T-7",
    column: "released",
    title: "Photos pinned to the map",
    priority: "low",
    assignees: ["joel"],
  },
];

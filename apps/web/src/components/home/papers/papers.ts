// What is printed on the papers of three parts, taken from their records (tools/kits/records), and
// the calendar pages beside them. scripts/paper-prints.ts prints both; papers.test.ts keeps what is
// said here the same as in the records.

export interface Papers {
  /** `<product>/<part>`, as the record is called. */
  part: string;
  name: string;
  /** The product, as its key and picture are called. */
  id: "umami" | "calcom" | "plane";
  product: string;
  /** Where its code is from, as the record has it: the product's own, or written anew. */
  code: string;
  own: boolean;
  /** One line for each fix in the record, in its order. */
  fixed: readonly string[];
  /** The start of the record's checksum, which is also what the bars say. */
  checksum: string;
  /** The picture's size on the page (px). */
  h: number;
}

export const LICENCE = "MIT";
export const PAPERS: readonly Papers[] = [
  {
    part: "umami/pageviews-chart",
    name: "Page views chart",
    id: "umami",
    product: "Umami",
    code: "Umami’s own, v3.5.1",
    own: true,
    fixed: [
      "The chart has a name",
      "Its numbers are a table too",
      "The legend works by keyboard",
      "A hidden line says it is hidden",
    ],
    checksum: "912fe98bc54c",
    h: 582,
  },
  {
    part: "calcom/booker",
    name: "Booking page",
    id: "calcom",
    product: "Cal.com",
    code: "Rebuilt from a spec",
    own: false,
    fixed: [
      "Each day says its full date",
      "One Tab stop, then arrow keys",
      "The picked day is announced",
    ],
    checksum: "1076b6ff5fa3",
    h: 582,
  },
  {
    part: "plane/kanban-board",
    name: "Kanban board",
    id: "plane",
    product: "Plane",
    code: "Rebuilt from a spec",
    own: false,
    fixed: ["Every card and button has a name", "The focused card has a ring"],
    checksum: "1d1c991130f3",
    h: 558,
  },
];

/** Every page of the calendar is the same month, as another library draws it. */
export const LIBRARIES = [
  { id: "shadcn", name: "shadcn/ui" },
  { id: "mui", name: "MUI" },
  { id: "mantine", name: "Mantine" },
  { id: "heroui", name: "HeroUI" },
] as const;

export const RECEIPT_W = 328;
export const PAGE = { w: 400, h: 520 };

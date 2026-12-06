/**
 * The fictional seed for the local Excalidraw: a small flow of neutral shapes (three steps, a
 * decision, a note), no names, brands, logos or images. Excalidraw keeps the scene in the
 * browser, so session.ts writes this into localStorage under the app's own keys
 * (excalidraw-app/app_constants.ts STORAGE_KEYS) and the app restores it on load.
 */
type Shape = "rectangle" | "ellipse" | "diamond";

let n = 0;
const base = (type: string, x: number, y: number, width: number, height: number) => {
  n += 1;
  return {
    id: `kesai-seed-${n}`,
    type,
    x,
    y,
    width,
    height,
    angle: 0,
    strokeColor: "#1e1e1e",
    backgroundColor: "transparent",
    fillStyle: "solid",
    strokeWidth: 2,
    strokeStyle: "solid",
    roughness: 1,
    opacity: 100,
    groupIds: [] as string[],
    frameId: null,
    roundness:
      type === "rectangle" ? { type: 3 } : type === "line" || type === "arrow" ? { type: 2 } : null,
    seed: 1000 + n,
    version: 1,
    versionNonce: 2000 + n,
    isDeleted: false,
    boundElements: null as { id: string; type: string }[] | null,
    updated: 1_765_000_000_000,
    link: null,
    locked: false,
  };
};

const shape = (type: Shape, x: number, y: number, w: number, h: number, bg: string) => ({
  ...base(type, x, y, w, h),
  backgroundColor: bg,
});

const label = (
  container: {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    boundElements: unknown;
  },
  text: string,
) => {
  const t = {
    ...base("text", container.x, container.y + container.height / 2 - 12, container.width, 25),
    text,
    originalText: text,
    fontSize: 20,
    fontFamily: 5,
    textAlign: "center",
    verticalAlign: "middle",
    containerId: container.id,
    lineHeight: 1.25,
    autoResize: true,
  };
  container.boundElements = [{ id: t.id, type: "text" }];
  return t;
};

const arrow = (x: number, y: number, dx: number, dy: number) => ({
  ...base("arrow", x, y, Math.abs(dx), Math.abs(dy)),
  points: [
    [0, 0],
    [dx, dy],
  ],
  lastCommittedPoint: null,
  startBinding: null,
  endBinding: null,
  startArrowhead: null,
  endArrowhead: "arrow",
  elbowed: false,
});

export function seedScene() {
  n = 0;
  const draft = shape("rectangle", 120, 160, 200, 90, "#a5d8ff");
  const review = shape("rectangle", 440, 160, 200, 90, "#ffec99");
  const decide = shape("diamond", 760, 140, 180, 130, "#ffc9c9");
  const done = shape("ellipse", 1060, 160, 180, 90, "#b2f2bb");
  const note = shape("rectangle", 440, 380, 200, 90, "transparent");
  return [
    draft,
    label(draft, "Draft"),
    review,
    label(review, "Review"),
    decide,
    label(decide, "Ready?"),
    done,
    label(done, "Done"),
    note,
    label(note, "Revise"),
    arrow(330, 205, 100, 0),
    arrow(650, 205, 100, 0),
    arrow(950, 205, 100, 0),
    arrow(850, 280, -200, 145),
    arrow(540, 375, 0, -115),
  ];
}

/** App state saved next to the scene: the default view, with the canvas scrolled to the flow. */
export const seedAppState = { scrollX: 40, scrollY: 80, zoom: { value: 1 } };

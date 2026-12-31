/**
 * Cuts and lights the paper of the home page that isn't drawn by its landscape. Writes
 *
 *   src/components/home/apart/outlines.ts    the sheets a part is made of
 *   src/components/home/brands/tears.ts      where the sheets of the four brands are torn
 *   public/media/home/tear-*.webp            the paper below each of those tears
 *   public/media/home/page-*.webp            the edge of the page around them
 *   public/media/home/trays-*.webp           the trays the board's cards lie in, side by side
 *   public/media/stage/hole-*.webp           the hole a whole app lies in, on /design and /skill
 *
 *   bun run apps/web/scripts/paper-edges.ts [apart|brands|trays|hole]
 */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import {
  blend,
  contour,
  type Field,
  fbm,
  mix,
  oklch,
  paint,
  type Relief,
  rgb,
  simpler,
  smooth,
  steps,
} from "./paper.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const sharp = createRequire(`${root}tools/sites/package.json`)("sharp");
const only = process.argv[2];

const write = async (file: string, text: string) => {
  await Bun.write(`${root}apps/web/src/components/home/${file}`, text);
  console.log(file, `${(text.length / 1024).toFixed(1)} KB`);
};
const picture = async (file: string, relief: Relief) => {
  const { data, info } = paint(relief, 2);
  const { size } = await sharp(data, { raw: info })
    .webp({ quality: 80, alphaQuality: 90, smartSubsample: true, effort: 6 })
    .toFile(`${root}apps/web/public/media/${file}.webp`);
  console.log(`${file}.webp`, `${(size / 1024).toFixed(1)} KB`);
};
const list = (paths: readonly string[]) => `[\n${paths.map((d) => `  "${d}",`).join("\n")}\n]`;

/* ---------- The sheets of a part ---------- */
/** The sheets' own pixels, and what lies in the middle of them. */
const SHEET = { w: 1080, h: 680 };
const SCREEN = { w: 768, h: 369, round: 40 };
/** How far out each sheet reaches from the screen: the top one, and those below. */
const REACH = [22, 40, 57, 74, 92];

/** How far a point is outside the screen; the edge wanders. */
const sheet: Field = (left, top) => {
  const [x, y] = [left - SHEET.w / 2, top - SHEET.h / 2];
  const wander = 46;
  const px = x + fbm(x * 0.0092 + 3, y * 0.0092, 4) * wander;
  const py = y + fbm(x * 0.0092 + 19, y * 0.0092 + 7, 4) * wander;
  const dx = Math.abs(px) - SCREEN.w / 2 + SCREEN.round;
  const dy = Math.abs(py) - SCREEN.h / 2 + SCREEN.round;
  const box =
    Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - SCREEN.round;
  return box + fbm(x * 0.02 + 40, y * 0.02, 4) * 40 + fbm(x * 0.09, y * 0.09 + 5, 2) * 5;
};
if (!only || only === "apart") {
  const outlines = REACH.map((reach) => {
    const line = contour((x, y) => sheet(x, y) - reach, SHEET);
    const half = Math.floor(line.length / 2);
    const closed = [...simpler(line.slice(0, half + 1)).slice(0, -1), ...simpler(line.slice(half))];
    return `${steps(closed, 2)}z`;
  });
  await write(
    "apart/outlines.ts",
    `// Written by scripts/paper-edges.ts: the edges of the sheets, in half pixels, from the top one.
export const SHEET = { w: ${SHEET.w}, h: ${SHEET.h} };
export const OUTLINES = ${list(outlines)} as const;
`,
  );
}

/* ---------- The sheets of the four brands ---------- */
/** How high the edge of a sheet still is, so far out from where it is torn (px): it falls steeply
    at first, and `soft` says how soon it flattens. */
const falls = (out: number, soft: number) =>
  out < 0 ? 1 - Math.exp(out / 60) : 0.98 * (Math.exp(-out / soft) - 1);

/** The colour of a brand's sheet, from the stylesheet. */
const styles = await Bun.file(`${root}apps/web/src/styles/brands.css`).text();
const panel = (id: string) => {
  const found = new RegExp(
    `data-brand="${id}"\\] \\{[^}]*--panel: oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)`,
  );
  const [, l, c, h] = (found.exec(styles) ?? []).map(Number);
  if (l === undefined || c === undefined || h === undefined) throw new Error(`no --panel: ${id}`);
  return { l, c, h };
};
/** What each is torn from: how dark the lowest sheet is, how far its colour has turned by then, and
    the shadow on the next one. */
const TORN = [
  { id: "halden", deep: 0.46, turn: -8, shadow: oklch(0.2, 0.05, 80) },
  { id: "voltline", deep: 0.6, turn: -18, shadow: oklch(0.13, 0.03, 165) },
  { id: "fennel", deep: 0.46, turn: 6, shadow: oklch(0.2, 0.05, 255) },
];
const DOWN = [0.075, 0.17, 0.285, 0.42, 0.575, 0.75];

/** A tear runs from top to bottom beside what is printed, or on a narrow window from left to right
    below it. It is `at` from the left of its picture, or from the top. */
const TEAR = { long: 1100, wide: 120, at: 34 };

const tears: { beside: string; below: string }[] = [];
if (!only || only === "brands") {
  for (const [n, { id, deep, turn, shadow }] of TORN.entries()) {
    const { l, c, h } = panel(id);
    const tone = oklch(l, c, h);
    const seed = 11.3 + n * 36.7;
    /** Along the tear it wanders far and slowly, and near and fast. */
    const height = (along: number, across: number) => {
      const bend = fbm(along * 0.0062 + seed, 3.7, 3) * 54;
      const h = falls(across - TEAR.at - bend, 15);
      const near = smooth(-0.98, -0.5, h);
      return (
        h +
        fbm(along * 0.021 + seed * 3.1, across * 0.021 + 9, 4) * 0.72 * near +
        fbm(along * 0.075 + seed, across * 0.075 + 5, 3) * 0.16 * near
      );
    };
    const paper = {
      sheets: DOWN.map((down, i) => {
        const t = i / (DOWN.length - 1);
        return {
          down,
          tone: oklch(l * mix(1.08, deep, t ** 0.9), c * mix(1.04, 0.74, t), h + turn * t),
        };
      }),
      top: { tone: () => tone, rim: tone, there: () => 1 },
      shade: 0.8,
      lit: [0.22, 1],
      shadow: { off: 13, soft: 15, dark: 0.62, tone: shadow },
    } as const;
    const beside = { w: TEAR.wide, h: TEAR.long, height: (x: number, y: number) => height(y, x) };
    const under = { w: TEAR.long, h: TEAR.wide, height };
    await picture(`home/tear-${id}`, { ...paper, ...beside });
    await picture(`home/tear-${id}-flat`, { ...paper, ...under });
    tears.push({
      beside: steps(simpler(contour((x, y) => -beside.height(x, y), beside)), 1),
      below: steps(simpler(contour((x, y) => under.height(x, y), under)), 1),
    });
  }
  await write(
    "brands/tears.ts",
    `// Written by scripts/paper-edges.ts, in pixels: where each sheet is torn, from top to bottom at
// its right side, and from left to right at its lower one. TEAR is the size of their pictures.
export const TEAR = { long: ${TEAR.long}, wide: ${TEAR.wide}, at: ${TEAR.at} };
export const TEARS = [
${tears.map((t) => `  {\n    beside: "${t.beside}",\n    below: "${t.below}",\n  },`).join("\n")}
] as const;
`,
  );
}

/* ---------- The page around them ---------- */
/** One picture is laid side by side with itself, so its ends have to meet. */
const EDGE = { w: 1600, h: 128, at: 32, meet: 320 };
const around =
  (field: Field): Field =>
  (x, y) => {
    const into = ((x % EDGE.w) + EDGE.w) % EDGE.w;
    const t = smooth(EDGE.w - EDGE.meet, EDGE.w, into);
    return t > 0 ? mix(field(into, y), field(into - EDGE.w, y), t) : field(into, y);
  };
/** The colours of the landscape's sheets: 0 is the highest one below the page, 1 the deepest. */
const COBALT = {
  dark: (t: number) =>
    t < 0.4
      ? blend(rgb(94, 132, 250), rgb(28, 48, 132), (t / 0.4) ** 0.66)
      : blend(rgb(28, 48, 132), rgb(12, 18, 46), ((t - 0.4) / 0.6) ** 0.7),
  light: (t: number) =>
    t < 0.45
      ? blend(rgb(236, 242, 254), rgb(186, 208, 250), t / 0.45)
      : blend(rgb(186, 208, 250), rgb(143, 176, 243), (t - 0.45) / 0.55),
};
const PAGE = {
  dark: { ground: rgb(9, 9, 11), shore: rgb(20, 22, 29), rim: rgb(74, 92, 150) },
  light: { ground: rgb(249, 250, 252), shore: rgb(249, 250, 252), rim: rgb(255, 255, 255) },
};
const FLOORS = [0.04, 0.095, 0.165, 0.255, 0.365, 0.495, 0.645];

if (!only || only === "brands") {
  for (const side of ["above", "below"] as const) {
    const height = around((x, out) => {
      const seed = side === "above" ? 131.7 : 71.2;
      const bend = fbm(x * 0.0046 + seed, 8.3, 3) * 36;
      const h = falls(out - EDGE.at - bend, 26);
      const near = smooth(-0.98, -0.5, h);
      return (
        h +
        fbm(x * 0.006 + seed, out * 0.006 + 40, 3) * 0.34 * near +
        fbm(x * 0.017 + seed, out * 0.017 + 11, 5) * 0.62 * near +
        fbm(x * 0.062 + seed, out * 0.062 + 5, 3) * 0.09 * near
      );
    });
    for (const theme of ["dark", "light"] as const) {
      const { ground, shore, rim } = PAGE[theme];
      const day = theme === "light";
      await picture(`home/page-${side}-${theme}`, {
        w: EDGE.w,
        h: EDGE.h,
        height: side === "above" ? height : (x, y) => height(x, EDGE.h - y),
        sheets: FLOORS.map((down, i) => ({ down, tone: COBALT[theme](i / 7) })),
        top: {
          tone: (inside) => blend(ground, shore, Math.exp(-inside / 12) * 0.5),
          rim,
          there: (_, y) => smooth(0, 12, side === "above" ? y : EDGE.h - y),
        },
        shade: day ? 0.34 : 1,
        lit: day ? [0, 0.1] : [0, 0.85],
        shadow: { off: 16, soft: 22, dark: day ? 0.3 : 0.5, tone: rgb(6, 9, 24) },
      });
    }
  }
}

/** How low the paper is, so far in from the rim of a hole. The page is cut with a knife, and so is the
    sheet below it. The others were torn, each a little further in: `off` is by how much. */
const CUT = 1.5;
const tear = (d: number, off: number, x: number, y: number) => {
  const least = d * (0.4 + fbm(x + 11, y + 3, 3) * 0.3);
  return -Math.max(d + off, least, Math.min(d, CUT)) / 40;
};

/* ---------- The trays of the board ---------- */
/** The same sizes as in styles/board.css. */
const TRAYS = { n: 5, w: 336, h: 576, between: 20, round: 26, around: 4 };
if (!only || only === "trays") {
  const pitch = TRAYS.w + TRAYS.between;
  const size = {
    w: pitch * TRAYS.n - TRAYS.between + 2 * TRAYS.around,
    h: TRAYS.h + 2 * TRAYS.around,
  };
  /** How far in from the rim of the nearest tray, less than nothing on the page. */
  const into: Field = (left, top) => {
    const [x, y] = [left - TRAYS.around, top - TRAYS.around];
    const n = Math.min(Math.max(Math.floor((x + TRAYS.between / 2) / pitch), 0), TRAYS.n - 1);
    const dx = Math.abs(x - n * pitch - TRAYS.w / 2) - TRAYS.w / 2 + TRAYS.round;
    const dy = Math.abs(y - TRAYS.h / 2) - TRAYS.h / 2 + TRAYS.round;
    return (
      TRAYS.round - Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - Math.min(Math.max(dx, dy), 0)
    );
  };
  const height: Field = (x, y) => {
    const d = into(x, y);
    if (d < 0) return -d / 40;
    const torn = smooth(0.5, 9, d) * smooth(60, 24, d);
    const off = fbm(x * 0.016 + 5, y * 0.016 + 60, 4) * 26 + fbm(x * 0.07 + 31, y * 0.07, 3) * 7;
    return tear(d, off * torn, x * 0.05, y * 0.05);
  };
  /** The walls away from the light are in the shade, and those towards it get all of it. */
  const turned: Field = (x, y) => {
    const out = [into(x + 1, y) - into(x - 1, y), into(x, y + 1) - into(x, y - 1)] as const;
    return -(out[0] * 0.56 + out[1] * 0.83) / 2;
  };
  const DEEP = [1.4, 4.2, 7.6, 11.8, 17];
  for (const theme of ["dark", "light"] as const) {
    const { rim, shore } = PAGE[theme];
    const day = theme === "light";
    await picture(`home/trays-${theme}`, {
      ...size,
      height,
      sheets: [
        ...DEEP.map((d, i) => ({
          down: d / 40,
          tone: COBALT[theme](0.02 + (i / DEEP.length) * 0.62),
        })),
        { down: 99, tone: day ? rgb(203, 218, 250) : rgb(13, 17, 38) },
      ],
      top: { tone: () => shore, rim, there: (x, y) => smooth(-2.5, -0.5, into(x, y)) },
      shade: day ? 0.5 : 1,
      lit: day ? [0, 0.12] : [0, 0.85],
      reached: (x, y) => {
        const d = into(x, y);
        const wall = smooth(44, 20, d) * turned(x, y);
        return day ? 1 + wall * 0.09 : 1 + wall * (wall < 0 ? 0.62 : 0.3);
      },
      shadow: { off: 0, soft: 1, dark: 0, tone: rgb(6, 9, 24) },
    });
  }
}

/* ---------- The hole an app lies in ---------- */
/** As large as the stages in styles/run.css and styles/skill.css, or nearly: they stretch it a
    little. `reach` is how far the torn sheets come in at the sides, above and below, counted from
    those of a tray; below they come over the app, which is longer than the hole. `turns` is over how
    much of the sides one goes over into the other (px), and `fine` how close together the tears are:
    the same everywhere, for where that changed the edge would be drawn out. `seed` is a place in the
    grain where no scrap of a sheet is left lying by itself. */
const HOLES = [
  {
    ...{ file: "", w: 1216, h: 796, round: 28, turns: 190, fine: 0.0092, seed: 88.5 },
    reach: { sides: 1.75, above: 1.75, below: 3.6 },
  },
  {
    ...{ file: "-phone", w: 374, h: 610, round: 22, turns: 64, fine: 0.0112, seed: 71 },
    reach: { sides: 0.42, above: 0.6, below: 2.7 },
  },
];
if (!only || only === "hole") {
  for (const { file, w, h, round, turns, fine, seed, reach } of HOLES) {
    /** How far in from the rim. */
    const into: Field = (x, y) => {
      const dx = Math.abs(x - w / 2) - w / 2 + round;
      const dy = Math.abs(y - h / 2) - h / 2 + round;
      return round - Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - Math.min(Math.max(dx, dy), 0);
    };
    /** The same as if it were a tray. */
    const wide: Field = (_, y) => {
      const above = mix(reach.sides, reach.above, smooth(120, 12, y));
      return mix(above, reach.below, smooth(turns, turns / 14, h - y));
    };
    const height: Field = (x, y) => {
      const k = wide(x, y);
      const d = into(x, y) / k;
      if (d < 0) return -d / 40;
      const torn = smooth(0.4, 8, d) * smooth(60, 22, d);
      const off =
        fbm(x * fine + seed, y * fine + 8, 4) * 24 + fbm(x * fine * 4.2 + 3, y * fine * 4.2, 3) * 6;
      return tear(d, off * torn, x * fine * 3, y * fine * 3);
    };
    const turned: Field = (x, y) => {
      const out = [into(x + 1, y) - into(x - 1, y), into(x, y + 1) - into(x, y - 1)] as const;
      return -(out[0] * 0.56 + out[1] * 0.83) / 2;
    };
    const DEEP = [1.1, 3.1, 5.6, 8.6, 12.2, 16.4];
    for (const theme of ["dark", "light"] as const) {
      const { rim, shore } = PAGE[theme];
      const day = theme === "light";
      await picture(`stage/hole-${theme}${file}`, {
        ...{ w, h, height },
        sheets: DEEP.map((d, i) => ({
          down: d / 40,
          tone: COBALT[theme](0.02 + (i / DEEP.length) * 0.66),
        })),
        top: { tone: () => shore, rim, there: (x, y) => smooth(-2.5, -0.5, into(x, y)) },
        shade: day ? 0.5 : 1,
        lit: day ? [0, 0.12] : [0, 0.85],
        reached: (x, y) => {
          const wall = smooth(44, 20, into(x, y) / wide(x, y)) * turned(x, y);
          return day ? 1 + wall * 0.09 : 1 + wall * (wall < 0 ? 0.62 : 0.3);
        },
        shadow: { off: 15, soft: 20, dark: day ? 0.34 : 0.66, tone: rgb(6, 9, 24) },
      });
    }
  }
}

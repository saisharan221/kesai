import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import {
  BIG_STEP,
  type CompareImage,
  CompareSlider,
  clampPosition,
  DIFF_FLOOR,
  DIFF_GAIN,
  differenceMap,
  fallbackNote,
  isWindowed,
  MIN_SLIDE_WIDTH,
  paneWidth,
  positionForKey,
  ROW_GAP,
  ROW_MIN,
  resolveMode,
  STEP,
  sameSize,
  shownHeight,
  shownWidth,
  sliderAria,
  WINDOW_H,
} from "./CompareSlider.tsx";

const original: CompareImage = {
  src: "/original.webp",
  alt: "Twenty command menu, open",
  width: 600,
  height: 1350,
  tone: "#fdfdfd",
};
const kit: CompareImage = { src: "/kit.webp", alt: "The kit's command menu, open" };
const sized = { ...kit, width: 600, height: 1350 };

/** The attributes of the first element with this role in the server-rendered markup. */
function attrsOf(html: string, role: string): Record<string, string> {
  const tag = html.match(new RegExp(`<[a-z]+[^>]*role="${role}"[^>]*>`))?.[0] ?? "";
  return Object.fromEntries([...tag.matchAll(/([a-z-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
}

/** Each mode's radio: checked, and unavailable. */
function radios(html: string): Record<string, { checked: boolean; disabled: boolean }> {
  const out: Record<string, { checked: boolean; disabled: boolean }> = {};
  for (const m of html.matchAll(/<button[^>]*role="radio"[^>]*>/g)) {
    const mode = m[0].match(/data-mode="([a-z]+)"/)?.[1] ?? "";
    out[mode] = {
      checked: m[0].includes('aria-checked="true"'),
      disabled: m[0].includes('aria-disabled="true"'),
    };
  }
  return out;
}

describe("keyboard", () => {
  it("moves 2% on an arrow key", () => {
    expect(STEP).toBe(2);
    expect(positionForKey(50, "ArrowRight")).toBe(52);
    expect(positionForKey(50, "ArrowLeft")).toBe(48);
    expect(positionForKey(50, "ArrowUp")).toBe(52);
    expect(positionForKey(50, "ArrowDown")).toBe(48);
  });

  it("moves 10% with Shift, and on Page Up and Page Down", () => {
    expect(BIG_STEP).toBe(10);
    expect(positionForKey(50, "ArrowRight", true)).toBe(60);
    expect(positionForKey(50, "ArrowLeft", true)).toBe(40);
    expect(positionForKey(50, "PageUp")).toBe(60);
    expect(positionForKey(50, "PageDown")).toBe(40);
  });

  it("jumps to the ends on Home and End", () => {
    expect(positionForKey(37, "Home")).toBe(0);
    expect(positionForKey(37, "End")).toBe(100);
  });

  it("stops at the ends", () => {
    expect(positionForKey(99, "ArrowRight")).toBe(100);
    expect(positionForKey(100, "ArrowRight")).toBe(100);
    expect(positionForKey(1, "ArrowLeft")).toBe(0);
    expect(positionForKey(4, "ArrowLeft", true)).toBe(0);
  });

  it("steps from the whole number a drag left it near", () => {
    expect(positionForKey(51.6, "ArrowRight")).toBe(54);
    expect(positionForKey(51.4, "ArrowLeft")).toBe(49);
  });

  it("ignores every other key, so Tab and typing pass through", () => {
    for (const key of ["Tab", "Enter", " ", "Escape", "a"]) {
      expect(positionForKey(50, key)).toBeNull();
    }
  });
});

describe("aria values", () => {
  it("says the original's share as a whole number", () => {
    expect(sliderAria(52)).toEqual({
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-valuenow": 52,
      "aria-valuetext": "52% original",
    });
    expect(sliderAria(33.4)["aria-valuenow"]).toBe(33);
    expect(sliderAria(33.5)["aria-valuetext"]).toBe("34% original");
  });

  it("never reports a value outside 0–100", () => {
    expect(sliderAria(-20)["aria-valuenow"]).toBe(0);
    expect(sliderAria(140)["aria-valuetext"]).toBe("100% original");
    expect(clampPosition(Number.NaN)).toBe(50);
  });

  it("renders the divider as a focusable horizontal slider at 50%", () => {
    const html = renderToStaticMarkup(
      <CompareSlider original={original} kit={sized} productName="Twenty" />,
    );
    expect(attrsOf(html, "slider")).toMatchObject({
      role: "slider",
      tabindex: "0",
      "aria-orientation": "horizontal",
      "aria-valuemin": "0",
      "aria-valuemax": "100",
      "aria-valuenow": "50",
      "aria-valuetext": "50% original",
      "aria-label": "Twenty against its kit",
    });
  });

  it("names the mode switch and checks the mode on screen", () => {
    const html = renderToStaticMarkup(<CompareSlider original={original} kit={sized} />);
    expect(attrsOf(html, "radiogroup")["aria-label"]).toBe("Comparison view");
    expect(radios(html)).toEqual({
      slide: { checked: true, disabled: false },
      difference: { checked: false, disabled: false },
      side: { checked: false, disabled: false },
    });
  });

  it("labels the two sides: the product's name, and Kit", () => {
    const html = renderToStaticMarkup(
      <CompareSlider original={original} kit={sized} productName="Twenty" />,
    );
    expect(html).toContain(">Twenty</span>");
    expect(html).toContain(">Kit</span>");
    expect(renderToStaticMarkup(<CompareSlider original={original} kit={sized} />)).toContain(
      ">Original</span>",
    );
  });

  it("reserves each image's box from the sizes given", () => {
    const html = renderToStaticMarkup(<CompareSlider original={original} kit={sized} />);
    expect(html.match(/<img[^>]*width="600"[^>]*height="1350"/g)?.length).toBe(2);
  });
});

describe("fallbacks", () => {
  const roomy = { diffBlock: null, width: 424 };

  it("shows the mode asked for when nothing is in the way", () => {
    expect(resolveMode("slide", roomy)).toBe("slide");
    expect(resolveMode("difference", roomy)).toBe("difference");
    expect(resolveMode("side", roomy)).toBe("side");
  });

  it("Difference falls back to Slide when the images differ in size", () => {
    expect(resolveMode("difference", { diffBlock: "size", width: 424 })).toBe("slide");
  });

  it("Difference falls back to Slide when the images can't be read (a tainted canvas)", () => {
    expect(resolveMode("difference", { diffBlock: "unreadable", width: 424 })).toBe("slide");
  });

  it("Slide falls back to Side by side in a box too narrow to drag across", () => {
    expect(resolveMode("slide", { diffBlock: null, width: MIN_SLIDE_WIDTH - 1 })).toBe("side");
    expect(resolveMode("slide", { diffBlock: null, width: MIN_SLIDE_WIDTH })).toBe("slide");
  });

  it("keeps Slide until the box's width is known", () => {
    expect(resolveMode("slide", { diffBlock: null, width: null })).toBe("slide");
  });

  it("chains: an unreadable Difference in a narrow box is Side by side", () => {
    expect(resolveMode("difference", { diffBlock: "unreadable", width: 150 })).toBe("side");
  });

  it("Difference itself doesn't need the room", () => {
    expect(resolveMode("difference", { diffBlock: null, width: 150 })).toBe("difference");
  });

  it("explains a fallback in one line, and says nothing otherwise", () => {
    expect(fallbackNote("slide", "slide", null)).toBeNull();
    expect(fallbackNote("difference", "slide", "size")).toBe(
      "Difference needs two same-size images.",
    );
    expect(fallbackNote("difference", "slide", "unreadable")).toBe(
      "Difference can't read these images.",
    );
    expect(fallbackNote("slide", "side", null)).toBe("Too narrow to slide here.");
  });

  it("compares sizes exactly", () => {
    expect(sameSize({ width: 600, height: 1350 }, { width: 600, height: 1350 })).toBe(true);
    expect(sameSize({ width: 600, height: 1350 }, { width: 600, height: 1349 })).toBe(false);
  });

  it("marks Difference unavailable from the start when the given sizes differ", () => {
    const html = renderToStaticMarkup(
      <CompareSlider original={original} kit={{ ...kit, width: 580, height: 1320 }} />,
    );
    expect(radios(html).difference).toEqual({ checked: false, disabled: true });
    // …and a default of Difference renders as Slide, with the slider there to use.
    const asked = renderToStaticMarkup(
      <CompareSlider
        original={original}
        kit={{ ...kit, width: 580, height: 1320 }}
        defaultMode="difference"
      />,
    );
    expect(radios(asked).slide?.checked).toBe(true);
    expect(attrsOf(asked, "slider").role).toBe("slider");
  });

  it("opens a part too small to slide across as Side by side, with Slide unavailable", () => {
    const small = { ...original, width: 180, height: 60 };
    const html = renderToStaticMarkup(
      <CompareSlider original={small} kit={{ ...kit, width: 180, height: 60 }} />,
    );
    expect(shownWidth(small, 1.5)).toBeLessThan(MIN_SLIDE_WIDTH);
    expect(radios(html)).toMatchObject({
      slide: { checked: false, disabled: true },
      side: { checked: true, disabled: false },
    });
    expect(html).not.toContain('role="slider"');
  });

  it("keeps a wanted Difference on Slide until the pixels are read (no canvas on the server)", () => {
    const html = renderToStaticMarkup(
      <CompareSlider original={original} kit={sized} defaultMode="difference" />,
    );
    expect(radios(html).difference?.checked).toBe(true);
    expect(html).not.toContain("<canvas");
    expect(html).toContain('role="slider"');
  });

  it("shows the original alone, with no mode switch, when there is no kit render", () => {
    const html = renderToStaticMarkup(<CompareSlider original={original} kit={null} />);
    expect(html).not.toContain('role="radiogroup"');
    expect(html).not.toContain('role="slider"');
    expect(html.match(/<img/g)?.length).toBe(1);
    expect(html).toContain("Not reached.");
    expect(html).toContain("The check couldn&#x27;t get the kit to this state.");
  });

  it("says why the kit wasn't reached, in the check's words", () => {
    const html = renderToStaticMarkup(
      <CompareSlider original={original} kit={null} notReached="The kit has no hover style." />,
    );
    expect(html).toContain("Not reached.");
    expect(html).toContain("The kit has no hover style.");
    expect(html).not.toContain("The check couldn");
  });
});

describe("window", () => {
  it("gives the original the room there is, up to its real size", () => {
    expect(paneWidth(null, 424)).toBe(424);
    expect(paneWidth(960, 424)).toBe(424);
    expect(paneWidth(294, 424)).toBe(294);
    // No size yet: the room is all there is to go on.
    expect(paneWidth(294, null)).toBe(294);
    expect(paneWidth(null, null)).toBeNull();
  });

  it("shares a row between the two, side by side, once the row is wide enough", () => {
    // Both fit whole.
    expect(paneWidth(960, 424, 424)).toBe(424);
    // Too tight: each gives way in proportion.
    expect(paneWidth(700, 424, 424)).toBe((700 - ROW_GAP) / 2);
    // Stacked below the row's width: each has the column.
    expect(paneWidth(ROW_MIN - 1, 424, 424)).toBe(424);
    expect(paneWidth(294, 424, 424)).toBe(294);
  });

  it("measures both at the original's scale, mat included", () => {
    const size = { width: 600, height: 1350 };
    expect(shownHeight(1350, size, 424)).toBe(924);
    // A kit 30 image pixels shorter is 20 CSS px shorter at 1.5×.
    expect(shownHeight(1320, size, 424)).toBe(904);
    // On a phone the same part is narrower, so shorter.
    expect(shownHeight(1350, size, 294)).toBe(632);
  });

  it("opens a tall part in the window, and leaves alone one the window would barely cut", () => {
    expect(isWindowed(924)).toBe(true);
    expect(isWindowed(WINDOW_H)).toBe(false);
    expect(isWindowed(WINDOW_H + 60)).toBe(false);
    expect(isWindowed(null)).toBe(false);
  });

  it("cuts a tall pair to the window and offers the full height", () => {
    const html = renderToStaticMarkup(<CompareSlider original={original} kit={sized} />);
    expect(html).toContain(`--window:${WINDOW_H}px`);
    expect(html).toContain("max-h-(--window)");
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>.*Show full height<\/button>/);
  });

  it("shows a short pair whole, with nothing to expand", () => {
    const wide = { width: 1200, height: 600 };
    const html = renderToStaticMarkup(
      <CompareSlider original={{ ...original, ...wide }} kit={{ ...kit, ...wide }} />,
    );
    expect(html).not.toContain("max-h-(--window)");
    expect(html).not.toContain("Show full height");
  });

  it("cuts the original alone the same way when there is no kit", () => {
    const html = renderToStaticMarkup(<CompareSlider original={original} kit={null} />);
    expect(html).toContain("max-h-(--window)");
    expect(html).toContain("Show full height");
  });
});

describe("layout", () => {
  it("shows a part at its real size: small ones up to 1.25×, tall ones at 1×, plus the mat", () => {
    // 600×1350 image pixels at 1.5× is a 400×900 panel: tall, so exactly 400 + 24.
    expect(shownWidth({ width: 600, height: 1350 }, 1.5)).toBe(424);
    // A 1200×600 dialog is 800 wide on screen: shown up to 1000 + 24.
    expect(shownWidth({ width: 1200, height: 600 }, 1.5)).toBe(1024);
    // Phone captures are 2×.
    expect(shownWidth({ width: 780, height: 1688 }, 2)).toBe(414);
  });

  it("draws a kit of another size at the original's scale, never stretched to fit", () => {
    const html = renderToStaticMarkup(
      <CompareSlider original={original} kit={{ ...kit, width: 580, height: 1320 }} />,
    );
    // 580 / 600 of the original's width; its height follows from its own ratio.
    expect(html).toContain("width:96.667%");
    expect(html).not.toContain("object-fit");
  });
});

describe("differenceMap", () => {
  const px = (...rgb: number[]) => new Uint8ClampedArray([...rgb, 255]);

  it("is zero where the two images agree", () => {
    const a = new Uint8ClampedArray([10, 20, 30, 255, 200, 100, 0, 255]);
    expect([...differenceMap(a, a.slice())]).toEqual([0, 0]);
  });

  it("takes the largest channel's absolute difference, either way round", () => {
    const a = px(100, 100, 100);
    const b = px(100, 130, 110);
    const want = (30 - DIFF_FLOOR) * DIFF_GAIN;
    expect(differenceMap(a, b)[0]).toBe(want);
    expect(differenceMap(b, a)[0]).toBe(want);
  });

  it("drops compression noise under the floor", () => {
    expect(differenceMap(px(100, 100, 100), px(100 + DIFF_FLOOR, 100, 100))[0]).toBe(0);
    expect(differenceMap(px(100, 100, 100), px(101 + DIFF_FLOOR, 100, 100))[0]).toBe(DIFF_GAIN);
  });

  it("amplifies, and caps at full strength", () => {
    expect(differenceMap(px(0, 0, 0), px(255, 255, 255))[0]).toBe(255);
    expect(differenceMap(px(0, 0, 0), px(40, 0, 0), 2, 0)[0]).toBe(80);
  });

  it("ignores alpha", () => {
    const a = new Uint8ClampedArray([50, 50, 50, 255]);
    const b = new Uint8ClampedArray([50, 50, 50, 0]);
    expect(differenceMap(a, b)[0]).toBe(0);
  });
});

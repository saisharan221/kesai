import { describe, expect, test } from "bun:test";
import { heldMode, stagePictures, stageTone } from "./preview-theme.ts";

const thumbs = { light: "l.webp", dark: "d.webp", phone: "p.webp" };

describe("preview theme", () => {
  test("follows the page until the reader picks one", () => {
    expect(heldMode({ lib: "shadcn" }, undefined)).toBeUndefined();
    expect(heldMode({ lib: "shadcn" }, "dark")).toBe("dark");
  });

  test("keeps a library with no dark design in light, unless asked", () => {
    expect(heldMode({ lib: "astryx" }, undefined)).toBe("light");
    expect(heldMode({ lib: "astryx" }, "dark")).toBe("dark");
  });

  test("sends both captures while the theme is unknown, and one once it is", () => {
    expect(stagePictures({ thumbs }, "desktop", undefined).map((p) => p.src)).toEqual([
      "l.webp",
      "d.webp",
    ]);
    expect(stagePictures({ thumbs }, "desktop", "dark")).toEqual([
      { src: "d.webp", className: "" },
    ]);
    expect(stagePictures({ thumbs }, "phone", undefined).map((p) => p.src)).toEqual(["p.webp"]);
    expect(
      stagePictures({ thumbs: { light: "", dark: "", phone: "" } }, "desktop", "light"),
    ).toEqual([]);
  });

  test("paints the stage in the preview's own colour", () => {
    const tone = { light: "#fafafa", dark: "#111111" };
    expect(stageTone({ tone }, "dark").style).toEqual({ backgroundColor: "#111111" });
    expect(stageTone({ tone }, undefined)).toMatchObject({
      className: "tone-stage",
      style: { "--tone-light": "#fafafa", "--tone-dark": "#111111" },
    });
    expect(stageTone({}, "light").style).toEqual({ backgroundColor: "#ffffff" });
  });
});

import { describe, expect, test } from "bun:test";
import { braille } from "./braille.ts";

const read = (lines: number[][]) =>
  lines.map((cells) => String.fromCharCode(...cells.map((c) => c + 0x2800)));

describe("braille", () => {
  test("capitals, numbers and marks", () => {
    expect(read(braille("T-24", 40))).toEqual(["⠠⠞⠤⠼⠃⠙"]);
    expect(read(braille("Moved to Next, position 1 of 3.", 40))).toEqual([
      "⠠⠍⠕⠧⠑⠙⠀⠞⠕⠀⠠⠝⠑⠭⠞⠂⠀⠏⠕⠎⠊⠞⠊⠕⠝⠀⠼⠁⠀⠕⠋⠀⠼⠉⠲",
    ]);
    expect(read(braille("10", 40))).toEqual(["⠼⠁⠚"]);
  });
  test("every letter is its own sign, as Unicode names them", () => {
    const dots =
      "1 12 14 145 15 124 1245 125 24 245 13 123 134 1345 135 1234 12345 1235 234 2345 136 1236 2456 1346 13456 1356";
    const cells = dots
      .split(" ")
      .map((d) => [...d].reduce((sum, n) => sum + 2 ** (Number(n) - 1), 0));
    expect(braille("abcdefghijklmnopqrstuvwxyz", 40)).toEqual([cells]);
  });
  test("a word goes to the next line whole", () => {
    expect(read(braille("ab cd ef", 5))).toEqual(["⠁⠃⠀⠉⠙", "⠑⠋"]);
  });
});

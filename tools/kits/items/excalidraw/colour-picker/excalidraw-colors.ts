export type ColorTuple = readonly [string, string, string, string, string];
// The type comes first on purpose: the shadcn CLI drops a comment block that opens a file, and
// the notice below has to reach your copy.
//
// SPDX-License-Identifier: MIT
// From Excalidraw v0.18.1 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2020 Excalidraw
//
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software
// and associated documentation files (the "Software"), to deal in the Software without
// restriction, including without limitation the rights to use, copy, modify, merge, publish,
// distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
// Software is furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all copies or
// substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
// BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
// DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
//
// Source: packages/excalidraw/colors.ts. The palette's colours are open-color 1.9.1 (MIT,
// Copyright (c) 2016 heeyeun): shades 0, 2, 4, 6 and 8 of each hue, as getSpecificColorShades
// picks them, written out here instead of imported.

/** A palette: a single colour, or five shades of one. Its order is the 5×3 grid's. */
export type ColorPaletteCustom = { [key: string]: ColorTuple | string };

export const MAX_CUSTOM_COLORS_USED_IN_CANVAS = 5;
export const COLORS_PER_ROW = 5;
export const DEFAULT_ELEMENT_STROKE_COLOR_INDEX = 4;
export const DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX = 1;

export const COLOR_PALETTE = {
  transparent: "transparent",
  black: "#1e1e1e",
  white: "#ffffff",
  gray: ["#f8f9fa", "#e9ecef", "#ced4da", "#868e96", "#343a40"],
  red: ["#fff5f5", "#ffc9c9", "#ff8787", "#fa5252", "#e03131"],
  pink: ["#fff0f6", "#fcc2d7", "#f783ac", "#e64980", "#c2255c"],
  grape: ["#f8f0fc", "#eebefa", "#da77f2", "#be4bdb", "#9c36b5"],
  violet: ["#f3f0ff", "#d0bfff", "#9775fa", "#7950f2", "#6741d9"],
  blue: ["#e7f5ff", "#a5d8ff", "#4dabf7", "#228be6", "#1971c2"],
  cyan: ["#e3fafc", "#99e9f2", "#3bc9db", "#15aabf", "#0c8599"],
  teal: ["#e6fcf5", "#96f2d7", "#38d9a9", "#12b886", "#099268"],
  green: ["#ebfbee", "#b2f2bb", "#69db7c", "#40c057", "#2f9e44"],
  yellow: ["#fff9db", "#ffec99", "#ffd43b", "#fab005", "#f08c00"],
  orange: ["#fff4e6", "#ffd8a8", "#ffa94d", "#fd7e14", "#e8590c"],
  // radix bronze shades 3,5,7,9,11
  bronze: ["#f8f1ee", "#eaddd7", "#d2bab0", "#a18072", "#846358"],
} as const;

const COMMON_ELEMENT_SHADES = {
  cyan: COLOR_PALETTE.cyan,
  blue: COLOR_PALETTE.blue,
  violet: COLOR_PALETTE.violet,
  grape: COLOR_PALETTE.grape,
  pink: COLOR_PALETTE.pink,
  green: COLOR_PALETTE.green,
  teal: COLOR_PALETTE.teal,
  yellow: COLOR_PALETTE.yellow,
  orange: COLOR_PALETTE.orange,
  red: COLOR_PALETTE.red,
};

// ORDER matters for positioning in quick picker
export const DEFAULT_ELEMENT_STROKE_PICKS: ColorTuple = [
  COLOR_PALETTE.black,
  COLOR_PALETTE.red[DEFAULT_ELEMENT_STROKE_COLOR_INDEX],
  COLOR_PALETTE.green[DEFAULT_ELEMENT_STROKE_COLOR_INDEX],
  COLOR_PALETTE.blue[DEFAULT_ELEMENT_STROKE_COLOR_INDEX],
  COLOR_PALETTE.yellow[DEFAULT_ELEMENT_STROKE_COLOR_INDEX],
];
export const DEFAULT_ELEMENT_BACKGROUND_PICKS: ColorTuple = [
  COLOR_PALETTE.transparent,
  COLOR_PALETTE.red[DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX],
  COLOR_PALETTE.green[DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX],
  COLOR_PALETTE.blue[DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX],
  COLOR_PALETTE.yellow[DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX],
];
export const DEFAULT_CANVAS_BACKGROUND_PICKS: ColorTuple = [
  COLOR_PALETTE.white,
  "#f8f9fa", // radix slate2
  "#f5faff", // radix blue2
  "#fffce8", // radix yellow2
  "#fdf8f6", // radix bronze2
];

// ORDER matters for positioning in pallete (5x3 grid)
export const DEFAULT_ELEMENT_STROKE_COLOR_PALETTE: ColorPaletteCustom = {
  transparent: COLOR_PALETTE.transparent,
  white: COLOR_PALETTE.white,
  gray: COLOR_PALETTE.gray,
  black: COLOR_PALETTE.black,
  bronze: COLOR_PALETTE.bronze,
  ...COMMON_ELEMENT_SHADES,
};
export const DEFAULT_ELEMENT_BACKGROUND_COLOR_PALETTE: ColorPaletteCustom = {
  ...DEFAULT_ELEMENT_STROKE_COLOR_PALETTE,
};

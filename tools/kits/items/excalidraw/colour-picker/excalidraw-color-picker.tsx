"use client";
// The directive comes first on purpose: the shadcn CLI drops a comment block that opens a file,
// and the notice below has to reach your copy.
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
// Source: packages/excalidraw/components/ColorPicker/ColorPicker.tsx (ColorPicker, its trigger and
// popup content, getColor), Picker.tsx, PickerColorList.tsx, ShadeList.tsx, CustomColorList.tsx,
// TopPicks.tsx, ColorInput.tsx, HotkeyLabel.tsx, PickerHeading.tsx, colorPickerUtils.ts,
// keyboardNavHandlers.ts, PropertiesPopover.tsx, Island.tsx, ButtonSeparator.tsx and keys.ts
// (colors.ts is excalidraw-colors.ts). Their SCSS (ColorPicker, EyeDropper, Island, css/theme, css/styles) is Tailwind classes
// over CSS variables set on the picker itself, so nothing reaches the host's styles.
// Made standalone: the colour is a prop (or kept here when left out) instead of the selected
// shapes' stroke; the active section is component state instead of a Jotai atom; the custom
// colours are a prop instead of being counted from the scene; English strings from
// locales/en.json inlined in place of t(); a media query in place of the editor's device context.
// The eyedropper uses the browser's EyeDropper API (it picks from the screen, as the editor's
// picks from the canvas), where the browser has one.
// Fixed, otherwise Excalidraw's own code:
// - current-exposed: every swatch and shade says whether it is the current colour
//   (aria-pressed). In the editor only a class marked it.
// - arrow-moves: an arrow key moves to the next colour, applies it and marks it current; in the
//   editor focus and colour moved, but nothing marked the new colour (as above).
// - escape-restores-focus: closing returns focus to the swatch that opened the picker. The editor
//   prevented that and sent focus to its canvas container.
// - button-name: the "no shades" placeholder is no longer an empty, unnamed button.
// - focus-visible: the current swatch, the current shade and the hex field are Tab stops (a roving
//   tabindex), and the swatches draw their keyboard ring as a box-shadow. In the editor nothing in
//   the picker could be tabbed to; the picker moved focus itself.
// - color-contrast: a key label is black or white, whichever contrasts more with its swatch. The
//   editor's YIQ brightness rule put white on mid colours under 4.5:1 (⇧4 on bronze, "c" on
//   yellow), so its labels on the second and third rows are white there and black here.
// Also changed, though the capture records no failure for it: Escape in the hex field closes the
// picker (the editor sent focus to the eyedropper, which can't take it).
import * as Popover from "@radix-ui/react-popover";
import {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type SetStateAction,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  COLOR_PALETTE,
  COLORS_PER_ROW,
  type ColorPaletteCustom,
  type ColorTuple,
  DEFAULT_CANVAS_BACKGROUND_PICKS,
  DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX,
  DEFAULT_ELEMENT_BACKGROUND_PICKS,
  DEFAULT_ELEMENT_STROKE_COLOR_INDEX,
  DEFAULT_ELEMENT_STROKE_COLOR_PALETTE,
  DEFAULT_ELEMENT_STROKE_PICKS,
  MAX_CUSTOM_COLORS_USED_IN_CANVAS,
} from "./excalidraw-colors";

// ---------------------------------------------------------------------------------------------
// keys.ts, locales/en.json

const KEYS = { ESCAPE: "Escape", TAB: "Tab", ALT: "Alt", I: "i" } as const;

const COLOR_NAMES: Record<string, string> = {
  transparent: "Transparent",
  black: "Black",
  white: "White",
  red: "Red",
  pink: "Pink",
  grape: "Grape",
  violet: "Violet",
  gray: "Gray",
  blue: "Blue",
  cyan: "Cyan",
  teal: "Teal",
  green: "Green",
  yellow: "Yellow",
  orange: "Orange",
  bronze: "Bronze",
};
const STRINGS = {
  colorPicker: "Color picker",
  mostUsedCustomColors: "Most used custom colors",
  colors: "Colors",
  shades: "Shades",
  hexCode: "Hex code",
  noShades: "No shades available for this color",
  showStroke: "Show stroke color picker",
  showBackground: "Show background color picker",
  eyeDropper: "Pick color from canvas",
};

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

// ---------------------------------------------------------------------------------------------
// colorPickerUtils.ts

export type ColorPickerType = "canvasBackground" | "elementBackground" | "elementStroke";
type ActiveSection = "custom" | "baseColors" | "shades" | "hex" | null;

export const getColorNameAndShadeFromColor = ({
  palette,
  color,
}: {
  palette: ColorPaletteCustom;
  color: string;
}): { colorName: string; shade: number | null } | null => {
  for (const [colorName, colorVal] of Object.entries(palette)) {
    if (Array.isArray(colorVal)) {
      const shade = colorVal.indexOf(color);
      if (shade > -1) return { colorName, shade };
    } else if (colorVal === color) {
      return { colorName, shade: null };
    }
  }
  return null;
};

export const colorPickerHotkeyBindings = [
  ["q", "w", "e", "r", "t"],
  ["a", "s", "d", "f", "g"],
  ["z", "x", "c", "v", "b"],
].flat();

export const isCustomColor = ({ color, palette }: { color: string; palette: ColorPaletteCustom }) =>
  !Object.values(palette).flat().includes(color);

// WCAG relative luminance of an sRGB channel (0–255).
const channel = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

// The editor picked black or white by YIQ brightness (>= 160 is black), which left white labels
// on mid colours under 4.5:1 (⇧4 on bronze, "c" on yellow). Here the label takes whichever of
// the two contrasts more with its swatch.
const calculateContrast = (r: number, g: number, b: number) => {
  const l = 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "black" : "white";
};

// inspiration from https://stackoverflow.com/a/11868398
export const getContrastYIQ = (bgHex: string, isCustomColor: boolean) => {
  if (isCustomColor) {
    const style = new Option().style;
    style.color = bgHex;
    if (style.color) {
      const rgb = style.color
        .replace(/^(rgb|rgba)\(/, "")
        .replace(/\)$/, "")
        .replace(/\s/g, "")
        .split(",");
      return calculateContrast(
        Number.parseInt(rgb[0] ?? "0", 10),
        Number.parseInt(rgb[1] ?? "0", 10),
        Number.parseInt(rgb[2] ?? "0", 10),
      );
    }
  }
  if (bgHex === "transparent") return "black";
  const r = Number.parseInt(bgHex.substring(1, 3), 16);
  const g = Number.parseInt(bgHex.substring(3, 5), 16);
  const b = Number.parseInt(bgHex.substring(5, 7), 16);
  return calculateContrast(r, g, b);
};

// utils.ts
const isTransparent = (color: string) =>
  (color.length === 5 && color.substring(4, 5) === "0") ||
  (color.length === 9 && color.substring(7, 9) === "00") ||
  color === COLOR_PALETTE.transparent;

const isValidColor = (color: string) => {
  const style = new Option().style;
  style.color = color;
  return !!style.color;
};

/** ColorPicker.tsx: a typed value as a colour (a hex without its #, or any CSS colour), or null. */
export const getColor = (color: string): string | null => {
  if (isTransparent(color)) return color;
  // testing for `#` first fixes a bug on Electron (more specfically, an Obsidian popout window),
  // where a hex color without `#` is (incorrectly) considered valid
  return isValidColor(`#${color}`) ? `#${color}` : isValidColor(color) ? color : null;
};

// ---------------------------------------------------------------------------------------------
// keyboardNavHandlers.ts

const arrowHandler = (eventKey: string, currentIndex: number | null, length: number) => {
  const rows = Math.ceil(length / COLORS_PER_ROW);
  const index = currentIndex ?? -1;
  switch (eventKey) {
    case "ArrowLeft": {
      const prevIndex = index - 1;
      return prevIndex < 0 ? length - 1 : prevIndex;
    }
    case "ArrowRight":
      return (index + 1) % length;
    case "ArrowDown": {
      const nextIndex = index + COLORS_PER_ROW;
      return nextIndex >= length ? index % COLORS_PER_ROW : nextIndex;
    }
    case "ArrowUp": {
      const prevIndex = index - COLORS_PER_ROW;
      const newIndex = prevIndex < 0 ? COLORS_PER_ROW * rows + prevIndex : prevIndex;
      return newIndex >= length ? undefined : newIndex;
    }
  }
  return undefined;
};

const shadeOf = (value: ColorTuple | string | undefined, shade: number) =>
  (Array.isArray(value) ? value[shade] : value) as string;

interface KeyNavProps {
  event: ReactKeyboardEvent;
  activeSection: ActiveSection;
  palette: ColorPaletteCustom;
  color: string;
  onChange: (color: string) => void;
  customColors: readonly string[];
  setActiveSection: (update: SetStateAction<ActiveSection>) => void;
  activeShade: number;
  onEyeDropper: () => void;
  onEscape: () => void;
}

/** @returns true if the event was handled */
const hotkeyHandler = ({
  event: e,
  colorObj,
  onChange,
  palette,
  customColors,
  setActiveSection,
  activeShade,
}: Pick<
  KeyNavProps,
  "event" | "onChange" | "palette" | "customColors" | "setActiveSection" | "activeShade"
> & { colorObj: ReturnType<typeof getColorNameAndShadeFromColor> }): boolean => {
  if (colorObj?.shade != null) {
    // shift + numpad is extremely messed up on windows apparently
    if (["Digit1", "Digit2", "Digit3", "Digit4", "Digit5"].includes(e.code) && e.shiftKey) {
      const newShade = Number(e.code.slice(-1)) - 1;
      onChange(shadeOf(palette[colorObj.colorName], newShade));
      setActiveSection("shades");
      return true;
    }
  }
  if (["1", "2", "3", "4", "5"].includes(e.key)) {
    const c = customColors[Number(e.key) - 1];
    if (c) {
      onChange(c);
      setActiveSection("custom");
      return true;
    }
  }
  if (colorPickerHotkeyBindings.includes(e.key)) {
    const index = colorPickerHotkeyBindings.indexOf(e.key);
    const paletteKey = Object.keys(palette)[index];
    if (paletteKey === undefined) return false;
    onChange(shadeOf(palette[paletteKey], activeShade));
    setActiveSection("baseColors");
    return true;
  }
  return false;
};

/** @returns true if the event was handled */
export const colorPickerKeyNavHandler = ({
  event,
  activeSection,
  palette,
  color,
  onChange,
  customColors,
  setActiveSection,
  activeShade,
  onEyeDropper,
  onEscape,
}: KeyNavProps): boolean => {
  if (event.ctrlKey || event.metaKey) return false;
  if (event.key === KEYS.ESCAPE) {
    onEscape();
    return true;
  }
  if (event.key === KEYS.I) {
    onEyeDropper();
    return true;
  }

  const colorObj = getColorNameAndShadeFromColor({ color, palette });

  if (event.key === KEYS.TAB) {
    const sectionsMap: Record<NonNullable<ActiveSection>, boolean> = {
      custom: !!customColors.length,
      baseColors: true,
      shades: colorObj?.shade != null,
      hex: true,
    };
    const sections = (Object.keys(sectionsMap) as NonNullable<ActiveSection>[]).filter(
      (key) => sectionsMap[key],
    );
    const activeSectionIndex = sections.indexOf(activeSection as NonNullable<ActiveSection>);
    const indexOffset = event.shiftKey ? -1 : 1;
    const nextSectionIndex =
      activeSectionIndex + indexOffset > sections.length - 1
        ? 0
        : activeSectionIndex + indexOffset < 0
          ? sections.length - 1
          : activeSectionIndex + indexOffset;
    const nextSection = sections[nextSectionIndex];
    if (nextSection) setActiveSection(nextSection);
    if (nextSection === "custom" && customColors[0]) {
      onChange(customColors[0]);
    } else if (nextSection === "baseColors") {
      const inPalette = Object.values(palette).some((shades) =>
        Array.isArray(shades) ? shades.includes(color) : shades === color,
      );
      if (!inPalette) onChange(COLOR_PALETTE.black);
    }
    event.preventDefault();
    event.stopPropagation();
    return true;
  }

  if (
    hotkeyHandler({
      event,
      colorObj,
      onChange,
      palette,
      customColors,
      setActiveSection,
      activeShade,
    })
  ) {
    return true;
  }

  if (activeSection === "shades" && colorObj) {
    const newShade = arrowHandler(event.key, colorObj.shade, COLORS_PER_ROW);
    if (newShade !== undefined) {
      onChange(shadeOf(palette[colorObj.colorName], newShade));
      return true;
    }
  }

  if (activeSection === "baseColors" && colorObj) {
    const colorNames = Object.keys(palette);
    const newColorIndex = arrowHandler(
      event.key,
      colorNames.indexOf(colorObj.colorName),
      colorNames.length,
    );
    if (newColorIndex !== undefined) {
      onChange(shadeOf(palette[colorNames[newColorIndex] ?? ""], activeShade));
      return true;
    }
  }

  if (activeSection === "custom") {
    const newColorIndex = arrowHandler(event.key, customColors.indexOf(color), customColors.length);
    if (newColorIndex !== undefined) {
      const next = customColors[newColorIndex];
      if (next) onChange(next);
      return true;
    }
  }
  return false;
};

// ---------------------------------------------------------------------------------------------
// Theme: css/theme.scss, light then dark, set on the picker itself.

const THEME_EXCALIDRAW = [
  "[--excalidraw-island-bg:#ffffff] dark:[--excalidraw-island-bg:#232329]",
  "[--excalidraw-text:#1b1b1f] dark:[--excalidraw-text:#e3e3e8]",
  "[--excalidraw-gray-30:#d6d6d6]",
  "[--excalidraw-primary-darkest:#4a47b1] dark:[--excalidraw-primary-darkest:#beb9ff]",
  "[--excalidraw-brand-hover:#5753d0] dark:[--excalidraw-brand-hover:#bbb8ff]",
  "[--excalidraw-focus-highlight:#a5d8ff] dark:[--excalidraw-focus-highlight:#228be6]",
  "[--excalidraw-default-border:#f1f0ff] dark:[--excalidraw-default-border:hsl(245,10%,21%)]",
  "[--excalidraw-surface-high:#f1f0ff] dark:[--excalidraw-surface-high:hsl(245,10%,21%)]",
  "[--excalidraw-primary:#6965db] dark:[--excalidraw-primary:#a8a5ff]",
  "[--excalidraw-primary-light:#e3e2fe] dark:[--excalidraw-primary-light:#4f4d6f]",
  "[--excalidraw-theme-filter:none] dark:[--excalidraw-theme-filter:invert(93%)_hue-rotate(180deg)]",
  "[--excalidraw-shadow-island:0px_0px_0.9310142993927002px_0px_rgba(0,0,0,0.17),0px_0px_3.1270833015441895px_0px_rgba(0,0,0,0.08),0px_7px_14px_0px_rgba(0,0,0,0.05)]",
  "[--excalidraw-radius-lg:0.5rem]",
  "[--excalidraw-ui-font:Assistant,system-ui,BlinkMacSystemFont,-apple-system,Segoe_UI,Roboto,Helvetica,Arial,sans-serif]",
].join(" ");

// theme="host": the same variables from the host's shadcn tokens (with stock fallbacks). The
// swatches keep their real colours: no dark-mode filter.
const THEME_HOST = [
  "[--excalidraw-island-bg:var(--popover,#ffffff)]",
  "[--excalidraw-text:var(--popover-foreground,#0a0a0a)]",
  "[--excalidraw-gray-30:var(--border,#e5e5e5)]",
  "[--excalidraw-primary-darkest:var(--primary,#171717)]",
  "[--excalidraw-brand-hover:var(--ring,#a1a1a1)]",
  "[--excalidraw-focus-highlight:var(--ring,#a1a1a1)]",
  "[--excalidraw-default-border:var(--border,#e5e5e5)]",
  "[--excalidraw-surface-high:var(--accent,#f5f5f5)]",
  "[--excalidraw-primary:var(--primary,#171717)]",
  "[--excalidraw-primary-light:var(--accent,#f5f5f5)]",
  "[--excalidraw-theme-filter:none]",
  "[--excalidraw-shadow-island:0_0_0_1px_var(--border,#e5e5e5),0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-2px_rgba(0,0,0,0.1)]",
  "[--excalidraw-radius-lg:var(--radius,0.5rem)]",
  "[--excalidraw-ui-font:inherit]",
].join(" ");

// The ".excalidraw" root: font, colour, and line height "normal" (Tailwind's preflight makes it
// 1.5).
const ROOT = "font-(family-name:--excalidraw-ui-font) leading-[normal] text-(--excalidraw-text)";

// ColorPicker.scss: .color-picker__button. Its size and --radius come from one of the three
// variants below (a class here would lose to them or win by stylesheet order, not intent).
// The keyboard ring is the swatch's own 3px ring (an ::after border in the editor, drawn over its
// 1px button ring), as a box-shadow here. It shows once a key is pressed inside the picker
// (data-keyboard), so opening the picker from its swatch shows the current colour's outline, as
// the editor does, and moving with the keyboard shows the ring.
const SWATCH =
  "relative m-0 box-border cursor-pointer rounded-(--radius) border border-solid border-(--excalidraw-gray-30) bg-(--swatch-color) bg-position-[left_center] p-0 font-[inherit] [filter:var(--excalidraw-theme-filter)] hover:after:absolute hover:after:-inset-[2px] hover:after:rounded-[calc(var(--radius)+1px)] hover:after:[box-shadow:0_0_0_1px_var(--excalidraw-gray-30)] hover:after:[filter:var(--excalidraw-theme-filter)] hover:after:content-[''] focus-visible:[outline:transparent] [[data-keyboard]_&:focus-visible]:[box-shadow:0_0_0_3px_var(--excalidraw-focus-highlight)] [[data-keyboard]_&:focus-visible>[data-outline]]:hidden";
// Quick colours: 1.35rem, radius 0.25rem.
const SWATCH_SMALL = "size-[1.35rem] [--radius:0.25rem]";
// --large: the palette, shades and custom colours.
const SWATCH_LARGE = "size-[1.875rem] [--radius:0.5rem]";
// .active-color: the trigger, which shows the current colour. Not inside the picker, so its
// keyboard ring is the editor's button rule.
const SWATCH_TRIGGER =
  "size-[1.625rem] [--radius:calc(0.25rem+1px)] focus-visible:[box-shadow:0_0_0_1px_var(--excalidraw-brand-hover)]";
const TRANSPARENT =
  "bg-[url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAMUlEQVQ4T2NkYGAQYcAP3uCTZhw1gGGYhAGBZIA/nYDCgBDAm9BGDWAAJyRCgLaBCAAgXwixzAS0pgAAAABJRU5ErkJggg==)]";
// .color-picker__button.active .color-picker__button-outline (hidden while the ring shows)
const OUTLINE =
  "absolute -inset-[2px] z-[1] rounded-[calc(var(--radius)+1px)] [box-shadow:0_0_0_1px_var(--excalidraw-primary-darkest)] [filter:var(--excalidraw-theme-filter)]";
const HOTKEY = "absolute right-1 bottom-1 text-[11px] [filter:none]";
const HEADING = "px-2 text-left text-[0.75rem]";
const GRID = "grid grid-cols-[repeat(5,1.875rem)] gap-1 rounded-[4px] p-2";

// ---------------------------------------------------------------------------------------------
// HotkeyLabel.tsx, PickerHeading.tsx

const HotkeyLabel = ({
  color,
  keyLabel,
  isCustomColor = false,
  isShade = false,
}: {
  color: string;
  keyLabel: string | number;
  isCustomColor?: boolean;
  isShade?: boolean;
}) => (
  <div
    className={HOTKEY}
    style={{ color: getContrastYIQ(color, isCustomColor) }}
    aria-hidden="true"
  >
    {isShade && "⇧"}
    {keyLabel}
  </div>
);

const PickerHeading = ({ children, id }: { children: ReactNode; id?: string }) => (
  <div className={HEADING} id={id}>
    {children}
  </div>
);

const swatchStyle = (color: string) =>
  (color ? { "--swatch-color": color } : undefined) as CSSProperties | undefined;

/** The ring around the current colour. */
const Outline = ({ active }: { active: boolean }) =>
  active ? <div className={OUTLINE} data-outline="" /> : null;

// ---------------------------------------------------------------------------------------------
// CustomColorList.tsx

const CustomColorList = ({
  colors,
  color,
  onChange,
  label,
  activeSection,
  setActiveSection,
}: {
  colors: readonly string[];
  color: string;
  onChange: (color: string) => void;
  label: string;
  activeSection: ActiveSection;
  setActiveSection: (s: ActiveSection) => void;
}) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (btnRef.current && activeSection === "custom") btnRef.current.focus();
  }, [color, activeSection]);
  const current = colors.includes(color) ? color : colors[0];
  return (
    <div className={GRID}>
      {colors.map((c, i) => (
        <button
          ref={color === c ? btnRef : undefined}
          tabIndex={c === current ? 0 : -1}
          type="button"
          className={cx(SWATCH, SWATCH_LARGE)}
          onClick={() => {
            onChange(c);
            setActiveSection("custom");
          }}
          title={c}
          aria-label={`${label} ${c} — ${i + 1}`}
          aria-pressed={color === c}
          style={swatchStyle(c)}
          key={c}
        >
          <Outline active={color === c} />
          <HotkeyLabel color={c} keyLabel={i + 1} isCustomColor />
        </button>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------------------------------------
// PickerColorList.tsx

const PickerColorList = ({
  palette,
  color,
  onChange,
  activeShade,
  activeSection,
  setActiveSection,
}: {
  palette: ColorPaletteCustom;
  color: string;
  onChange: (color: string) => void;
  activeShade: number;
  activeSection: ActiveSection;
  setActiveSection: (s: ActiveSection) => void;
}) => {
  const colorObj = getColorNameAndShadeFromColor({ color: color || "transparent", palette });
  const btnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (btnRef.current && activeSection === "baseColors") btnRef.current.focus();
  }, [colorObj?.colorName, activeSection]);
  const keys = Object.keys(palette);
  // The Tab stop: the current colour, else the first.
  const stop = colorObj && keys.includes(colorObj.colorName) ? colorObj.colorName : keys[0];

  return (
    <div className={GRID}>
      {Object.entries(palette).map(([key, value], index) => {
        const swatch = (Array.isArray(value) ? value[activeShade] : value) || "transparent";
        const keybinding = colorPickerHotkeyBindings[index];
        const label = COLOR_NAMES[key.replace(/\d+/, "")] ?? "";
        const active = colorObj?.colorName === key;
        return (
          <button
            ref={active ? btnRef : undefined}
            tabIndex={key === stop ? 0 : -1}
            type="button"
            className={cx(
              SWATCH,
              SWATCH_LARGE,
              (swatch === "transparent" || !swatch) && TRANSPARENT,
            )}
            onClick={() => {
              onChange(swatch);
              setActiveSection("baseColors");
            }}
            title={`${label}${swatch.startsWith("#") ? ` ${swatch}` : ""} — ${keybinding}`}
            aria-label={`${label} — ${keybinding}`}
            aria-pressed={active}
            aria-keyshortcuts={keybinding?.toUpperCase()}
            style={swatchStyle(swatch)}
            data-testid={`color-${key}`}
            data-kesai-item=""
            data-highlighted={active ? "" : undefined}
            key={key}
          >
            <Outline active={active} />
            {keybinding && <HotkeyLabel color={swatch} keyLabel={keybinding} />}
          </button>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------------------------------------
// ShadeList.tsx

const ShadeList = ({
  hex,
  onChange,
  palette,
  activeSection,
  setActiveSection,
}: {
  hex: string;
  onChange: (color: string) => void;
  palette: ColorPaletteCustom;
  activeSection: ActiveSection;
  setActiveSection: (s: ActiveSection) => void;
}) => {
  const colorObj = getColorNameAndShadeFromColor({ color: hex || "transparent", palette });
  const btnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (btnRef.current && activeSection === "shades") btnRef.current.focus();
  }, [colorObj?.shade, colorObj?.colorName, activeSection]);

  if (colorObj) {
    const { colorName, shade } = colorObj;
    const shades = palette[colorName];
    if (Array.isArray(shades)) {
      return (
        <div className={GRID}>
          {shades.map((c, i) => (
            <button
              ref={i === shade && activeSection === "shades" ? btnRef : undefined}
              tabIndex={i === shade ? 0 : -1}
              key={i}
              type="button"
              className={cx(SWATCH, SWATCH_LARGE)}
              aria-label={`Shade ${i + 1}`}
              aria-pressed={i === shade}
              aria-keyshortcuts={`Shift+${i + 1}`}
              title={`${colorName} - ${i + 1}`}
              style={swatchStyle(c)}
              onClick={() => {
                onChange(c);
                setActiveSection("shades");
              }}
            >
              <Outline active={i === shade} />
              <HotkeyLabel color={c} keyLabel={i + 1} isShade />
            </button>
          ))}
        </div>
      );
    }
  }

  // No shades: a swatch-sized space with the message over it (the editor's empty button, which
  // had no name, is a plain box here).
  return (
    <div className={cx(GRID, "relative")}>
      <div className="size-[1.875rem]" />
      <div className="absolute inset-0 flex items-center justify-center text-center text-[0.75rem]">
        {STRINGS.noShades}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------------------------
// ColorInput.tsx, and the eyedropper (EyeDropper.scss: .excalidraw-eye-dropper-trigger)

const eyedropperIcon = (
  <svg
    aria-hidden="true"
    focusable="false"
    role="img"
    viewBox="0 0 24 24"
    fill="none"
    strokeWidth="2"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <g strokeWidth="1.25">
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M11 7l6 6" />
      <path d="M4 16l11.7 -11.7a1 1 0 0 1 1.4 0l2.6 2.6a1 1 0 0 1 0 1.4l-11.7 11.7h-4v-4z" />
    </g>
  </svg>
);

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };
const eyeDropperApi = () =>
  typeof window === "undefined"
    ? undefined
    : (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;

const ColorInput = ({
  color,
  onChange,
  label,
  activeSection,
  setActiveSection,
  onEscape,
  onEyeDropper,
  eyeDropperActive,
  showEyeDropper,
}: {
  color: string;
  onChange: (color: string) => void;
  label: string;
  activeSection: ActiveSection;
  setActiveSection: (s: ActiveSection) => void;
  onEscape: () => void;
  onEyeDropper: () => void;
  eyeDropperActive: boolean;
  showEyeDropper: boolean;
}) => {
  const [innerValue, setInnerValue] = useState(color);
  useEffect(() => {
    setInnerValue(color);
  }, [color]);

  const changeColor = useCallback(
    (inputValue: string) => {
      const value = inputValue.toLowerCase();
      const next = getColor(value);
      if (next) onChange(next);
      setInnerValue(value);
    },
    [onChange],
  );

  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (inputRef.current && activeSection === "hex") inputRef.current.focus();
  }, [activeSection]);

  return (
    <div className="m-2 box-border grid grid-cols-[auto_1fr_auto_auto] items-center gap-2 rounded-[8px] border border-solid border-(--excalidraw-default-border) px-3 focus-within:rounded-(--excalidraw-radius-lg) focus-within:[box-shadow:0_0_0_1px_var(--excalidraw-primary-darkest)]">
      <div className="px-1" aria-hidden="true">
        #
      </div>
      <input
        ref={inputRef}
        spellCheck={false}
        className="m-0 box-border h-8 w-full appearance-none rounded-[0_var(--excalidraw-radius-lg)_var(--excalidraw-radius-lg)_0] border-0 bg-transparent p-0 font-[inherit] text-[0.875rem] tracking-[0.4px] text-(--excalidraw-text) outline-none"
        aria-label={label}
        onChange={(event) => changeColor(event.target.value)}
        value={(innerValue || "").replace(/^#/, "")}
        onBlur={() => setInnerValue(color)}
        tabIndex={0}
        onFocus={() => setActiveSection("hex")}
        onKeyDown={(event) => {
          if (event.key === KEYS.TAB) return;
          if (event.key === KEYS.ESCAPE) {
            onEscape();
            event.preventDefault();
          }
          event.stopPropagation();
        }}
      />
      {showEyeDropper && (
        <>
          <div className="h-5 w-px bg-(--excalidraw-default-border)" />
          <button
            type="button"
            tabIndex={-1}
            className={cx(
              "-mr-1 -ml-0.5 box-content size-5 cursor-pointer rounded-[0.5rem] border-0 bg-transparent p-1 text-(--excalidraw-text) hover:bg-(--excalidraw-surface-high) disabled:cursor-default disabled:hover:bg-transparent",
              eyeDropperActive &&
                "bg-(--excalidraw-primary-light) text-(--excalidraw-primary) hover:bg-(--excalidraw-primary-light)",
            )}
            onClick={onEyeDropper}
            disabled={!eyeDropperApi()}
            aria-label={STRINGS.eyeDropper}
            aria-keyshortcuts="I"
            title={`${STRINGS.eyeDropper} — I`}
          >
            {eyedropperIcon}
          </button>
        </>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------------------------
// Picker.tsx

const Picker = ({
  color,
  onChange,
  label,
  type,
  palette,
  customColors,
  onEscape,
}: {
  color: string;
  onChange: (color: string) => void;
  label: string;
  type: ColorPickerType;
  palette: ColorPaletteCustom;
  customColors: readonly string[];
  onEscape: () => void;
}) => {
  const [activeSection, setActiveSection] = useState<ActiveSection>(null);
  const colorObj = getColorNameAndShadeFromColor({ color, palette });

  useEffect(() => {
    if (!activeSection) {
      const isCustom = isCustomColor({ color, palette });
      const isCustomButNotInList = isCustom && !customColors.includes(color);
      setActiveSection(
        isCustomButNotInList
          ? "hex"
          : isCustom
            ? "custom"
            : colorObj?.shade != null
              ? "shades"
              : "baseColors",
      );
    }
  }, [activeSection, color, palette, colorObj, customColors]);

  const [activeShade, setActiveShade] = useState(
    colorObj?.shade ??
      (type === "elementBackground"
        ? DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX
        : DEFAULT_ELEMENT_STROKE_COLOR_INDEX),
  );
  useEffect(() => {
    if (colorObj?.shade != null) setActiveShade(colorObj.shade);
  }, [colorObj?.shade]);

  const [eyeDropperActive, setEyeDropperActive] = useState(false);
  const onEyeDropper = useCallback(() => {
    const Api = eyeDropperApi();
    if (!Api || eyeDropperActive) return;
    setEyeDropperActive(true);
    new Api()
      .open()
      .then((result) => onChange(result.sRGBHex))
      .catch(() => {})
      .finally(() => setEyeDropperActive(false));
  }, [eyeDropperActive, onChange]);

  const [showEyeDropper] = useState(() => !isMobileNow());
  // A key was pressed inside the picker: show the keyboard ring from now on.
  const [keyboard, setKeyboard] = useState(false);

  return (
    // The picker's keys (arrows, letters, Tab between sections) are handled where they bubble to,
    // as in the editor; the controls inside are the buttons and the hex field.
    // biome-ignore lint/a11y/noStaticElementInteractions: a keyboard handler for its controls
    <div
      onKeyDown={(event) => {
        setKeyboard(true);
        const handled = colorPickerKeyNavHandler({
          event,
          activeSection,
          palette,
          color,
          onChange,
          customColors,
          setActiveSection,
          activeShade,
          onEyeDropper,
          onEscape,
        });
        if (handled) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      className="flex flex-col gap-3 outline-none"
      data-keyboard={keyboard ? "" : undefined}
      data-slot="color-picker-content"
      data-kesai-part="colour-picker"
      // to allow focusing by clicking but not by tabbing
      tabIndex={-1}
    >
      {!!customColors.length && (
        <div>
          <PickerHeading>{STRINGS.mostUsedCustomColors}</PickerHeading>
          <CustomColorList
            colors={customColors}
            color={color}
            label={STRINGS.mostUsedCustomColors}
            onChange={onChange}
            activeSection={activeSection}
            setActiveSection={setActiveSection}
          />
        </div>
      )}
      <div>
        <PickerHeading>{STRINGS.colors}</PickerHeading>
        <PickerColorList
          color={color}
          palette={palette}
          onChange={onChange}
          activeShade={activeShade}
          activeSection={activeSection}
          setActiveSection={setActiveSection}
        />
      </div>
      <div>
        <PickerHeading>{STRINGS.shades}</PickerHeading>
        <ShadeList
          hex={color}
          onChange={onChange}
          palette={palette}
          activeSection={activeSection}
          setActiveSection={setActiveSection}
        />
      </div>
      <div>
        <PickerHeading>{STRINGS.hexCode}</PickerHeading>
        <ColorInput
          color={color}
          label={label}
          onChange={onChange}
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          onEscape={onEscape}
          onEyeDropper={onEyeDropper}
          eyeDropperActive={eyeDropperActive}
          showEyeDropper={showEyeDropper}
        />
      </div>
    </div>
  );
};

// The editor's mobile breakpoint (constants.MQ_*): narrower than 730px, or a landscape phone.
const MOBILE_QUERY = "(max-width: 729.98px), (max-height: 499.98px) and (max-width: 999.98px)";
const subscribeMobile = (onChange: () => void) => {
  const mq = window.matchMedia(MOBILE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const useIsMobile = () =>
  useSyncExternalStore(
    subscribeMobile,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  );
const isMobileNow = () => typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches;

// ---------------------------------------------------------------------------------------------
// TopPicks.tsx, ButtonSeparator.tsx

export const TopPicks = ({
  onChange,
  type,
  activeColor,
  topPicks,
}: {
  onChange: (color: string) => void;
  type: ColorPickerType;
  activeColor: string;
  topPicks?: readonly string[];
}) => {
  const colors =
    topPicks ??
    (type === "elementStroke"
      ? DEFAULT_ELEMENT_STROKE_PICKS
      : type === "elementBackground"
        ? DEFAULT_ELEMENT_BACKGROUND_PICKS
        : DEFAULT_CANVAS_BACKGROUND_PICKS);
  return (
    <div className="flex justify-between">
      {colors.map((c) => (
        <button
          className={cx(SWATCH, SWATCH_SMALL, (c === "transparent" || !c) && TRANSPARENT)}
          style={swatchStyle(c)}
          key={c}
          type="button"
          title={c}
          aria-label={c}
          aria-pressed={c === activeColor}
          onClick={() => onChange(c)}
          data-testid={`color-top-pick-${c}`}
        >
          <Outline active={c === activeColor} />
        </button>
      ))}
    </div>
  );
};

const ButtonSeparator = () => <div className="mx-auto h-4 w-px bg-(--excalidraw-default-border)" />;

// ---------------------------------------------------------------------------------------------
// ColorPicker.tsx, with PropertiesPopover.tsx and Island.tsx

export type ColorPickerProps = {
  /** Which picker: it picks the quick colours and the shade a hue starts at. */
  type?: ColorPickerType;
  /** The current colour. Leave it out to let the picker keep it. */
  color?: string;
  /** The starting colour when `color` is left out. */
  defaultColor?: string;
  onChange?: (color: string) => void;
  /** The control's name: "Stroke", "Background". Also the hex field's name. */
  label: string;
  palette?: ColorPaletteCustom;
  /** The five quick colours beside the trigger. */
  topPicks?: ColorTuple;
  /** Show the quick colours (the editor always does). */
  showTopPicks?: boolean;
  /** Up to five custom colours to offer first (the editor counts them from the canvas). */
  customColors?: readonly string[];
  /** Whether the popover is open. Leave it out to let the picker keep it. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** "excalidraw" (its own colours) or "host" (your shadcn tokens). */
  theme?: "excalidraw" | "host";
  className?: string;
};

export function ColorPicker({
  type = "elementStroke",
  color: colorProp,
  defaultColor = COLOR_PALETTE.black,
  onChange,
  label,
  palette = DEFAULT_ELEMENT_STROKE_COLOR_PALETTE,
  topPicks,
  showTopPicks = true,
  customColors = [],
  open: openProp,
  onOpenChange,
  theme = "excalidraw",
  className,
}: ColorPickerProps) {
  const [ownColor, setOwnColor] = useState(defaultColor);
  const color = colorProp ?? ownColor;
  const setColor = useCallback(
    (next: string) => {
      if (colorProp === undefined) setOwnColor(next);
      onChange?.(next);
    },
    [colorProp, onChange],
  );
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openProp ?? ownOpen;
  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOwnOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );
  const isMobile = useIsMobile();
  const themeClass = theme === "host" ? THEME_HOST : THEME_EXCALIDRAW;
  const picks = customColors.slice(0, MAX_CUSTOM_COLORS_USED_IN_CANVAS);

  return (
    <div
      className={cx(themeClass, ROOT, className)}
      data-slot="color-picker"
      data-kesai-theme={theme}
    >
      <div
        className={cx(
          "grid grid-cols-[1fr_20px_1.625rem] items-center py-1",
          isMobile && "max-w-44",
          !showTopPicks && "grid-cols-[1.625rem]",
        )}
      >
        {showTopPicks && (
          <>
            <TopPicks activeColor={color} onChange={setColor} type={type} topPicks={topPicks} />
            <ButtonSeparator />
          </>
        )}
        <Popover.Root open={open} onOpenChange={setOpen}>
          {/* serves as an active color indicator as well */}
          <Popover.Trigger
            type="button"
            className={cx(
              SWATCH,
              SWATCH_TRIGGER,
              (color === "transparent" || !color) && TRANSPARENT,
            )}
            aria-label={label}
            style={swatchStyle(color)}
            title={type === "elementStroke" ? STRINGS.showStroke : STRINGS.showBackground}
            data-kesai-trigger=""
          >
            <div className="hidden" />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              className={cx(themeClass, ROOT, "z-50 outline-none")}
              data-kesai-theme={theme}
              side={isMobile ? "bottom" : "right"}
              align={isMobile ? "center" : "start"}
              alignOffset={-16}
              sideOffset={20}
              collisionPadding={8}
              // Focus goes where the picker puts it (the current colour), not the first button.
              onOpenAutoFocus={(event) => event.preventDefault()}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label={STRINGS.colorPicker}
                className="relative box-border max-w-[13rem] rounded-(--excalidraw-radius-lg) bg-(--excalidraw-island-bg) p-3 [box-shadow:var(--excalidraw-shadow-island)]"
              >
                <Picker
                  color={color}
                  onChange={setColor}
                  label={label}
                  type={type}
                  palette={palette}
                  customColors={picks}
                  onEscape={() => setOpen(false)}
                />
              </div>
              <Popover.Arrow
                width={20}
                height={10}
                style={{
                  fill: "var(--excalidraw-island-bg)",
                  filter: "drop-shadow(rgba(0, 0, 0, 0.05) 0px 3px 2px)",
                }}
              />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </div>
  );
}

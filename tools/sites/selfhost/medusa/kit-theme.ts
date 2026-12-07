/**
 * Medusa UI's design tokens for a Medusa kit: writes `cssVars` and `css` into
 * `tools/kits/items/medusa/<part>/kit.json` from @medusajs/ui-preset's generated theme.css (the
 * same 2.23.2 release the admin runs, built from packages/design-system/ui-preset/src/theme), so
 * the kit keeps Medusa UI's own class names (`bg-ui-bg-base`, `txt-compact-small`,
 * `shadow-elevation-flyout`) and shadcn adds just the tokens those classes need:
 *
 *   cssVars.theme   `--color-ui-*`, `--shadow-*` as Tailwind theme entries (`@theme inline`)
 *   cssVars.light   their values, renamed `--medusa-*` so they never meet the host's variables
 *   cssVars.dark    the dark values
 *   css             the `@utility` text styles the kit uses, and Medusa's border colour, scoped to
 *                   `.medusa-ui` (Medusa UI relies on a global `* { border-color }`)
 *
 * Only tokens the kit's files mention are written. Inside `.medusa-ui`, `font-sans` is Inter, as
 * in the admin (Medusa UI's Text sets `font-sans`, which would otherwise be the host's font).
 *
 * It also writes the kit's portable spec (`<part>.kesai.spec.ts`, when the kit ships one): the
 * spec @kesai/verify generates from the part's recorded checks, under the kit's licence header.
 *
 *   cd tools/sites && bun run selfhost/medusa/kit-theme.ts prompt-dialog [more parts…]
 */
import fs from "node:fs";
import path from "node:path";
import { loadPart } from "../../../verify/src/data.ts";
import { generateSpec } from "../../../verify/src/generate.ts";

const THEME = path.join(
  process.env.MEDUSA_APP ?? path.join(process.env.HOME ?? "", ".cache/kesai-sites/medusa-app"),
  "node_modules/@medusajs/ui-preset/dist/theme.css",
);
const ITEMS = path.resolve(import.meta.dir, "../../../kits/items/medusa");

const css = fs.readFileSync(THEME, "utf8");

/** `--name: value;` pairs of the block that starts at `head` (one level of braces). */
function block(head: RegExp): Map<string, string> {
  const m = head.exec(css);
  if (!m) throw new Error(`theme.css: no ${head}`);
  let depth = 0;
  // The brace that ends `head` (not the first brace after the match start: `@layer base {` comes
  // before `:root {`).
  let i = m.index + m[0].length - 1;
  const start = i + 1;
  for (; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) break;
  }
  const body = css.slice(start, i);
  const out = new Map<string, string>();
  for (const d of body.matchAll(/^\s*--([\w-]+):\s*([^;]+);/gm))
    out.set(d[1] as string, d[2] as string);
  return out;
}

const theme = block(/@theme inline \{/);
const light = block(/@layer base \{[\s\S]*?:root \{/);
const dark = block(/\.dark, \[data-mode="dark"\] \{/);
const utilities = new Map<string, Record<string, string>>();
for (const u of css.matchAll(/@utility ([\w-]+) \{([^}]*)\}/g)) {
  const props: Record<string, string> = {};
  for (const d of (u[2] as string).matchAll(/([\w-]+):\s*([^;]+);/g))
    props[d[1] as string] = d[2] as string;
  utilities.set(u[1] as string, props);
}

const rename = (v: string) => v.replace(/var\(--([\w-]+)\)/g, (_, n) => `var(--medusa-${n})`);
const mentions = (src: string, token: string) =>
  new RegExp(
    `(^|[^\\w-])([\\w-]+-)?${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`,
  ).test(src);

for (const part of process.argv.slice(2)) {
  const dir = path.join(ITEMS, part);
  const file = path.join(dir, "kit.json");
  const kit = JSON.parse(fs.readFileSync(file, "utf8"));
  const src = (kit.files as { path: string }[])
    .filter((f) => /\.tsx?$/.test(f.path) && !f.path.endsWith(".spec.ts"))
    .map((f) => fs.readFileSync(path.join(dir, f.path), "utf8"))
    .join("\n");

  const themeVars: Record<string, string> = {};
  const used = new Set<string>(["border-base"]);
  for (const [name, value] of theme) {
    // Tailwind theme entries: colours (`bg-ui-bg-base` → `ui-bg-base`) and shadows.
    const m = /^(color|shadow)-(.+)$/.exec(name);
    if (!m) continue;
    const token = m[2] as string;
    if (!mentions(src, m[1] === "color" ? token : `shadow-${token}`)) continue;
    themeVars[name] = rename(value);
    for (const v of value.matchAll(/var\(--([\w-]+)\)/g)) used.add(v[1] as string);
  }
  const pick = (from: Map<string, string>) =>
    Object.fromEntries(
      [...from].filter(([n]) => used.has(n)).map(([n, v]) => [`medusa-${n}`, rename(v)]),
    );
  kit.cssVars = { theme: themeVars, light: pick(light), dark: pick(dark) };

  const INTER =
    "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, Noto Sans, sans-serif";
  const cssOut: Record<string, unknown> = {
    // Medusa UI draws its hairlines with a bare `border`, coloured by a global rule in its own
    // stylesheet; here that rule is scoped to the kit's roots (and their portals).
    ".medusa-ui, .medusa-ui *": { "border-color": "var(--medusa-border-base)" },
    // Medusa UI's Text sets `font-sans`; in the admin that is Inter, so it is here too (a host's
    // `@theme inline` bakes its own font into `.font-sans`, so the family is set, not the variable).
    ".medusa-ui, .medusa-ui .font-sans": { "font-family": INTER },
    // The admin's root renders text with grayscale smoothing, which reads lighter (most in dark).
    ".medusa-ui": {
      "-webkit-font-smoothing": "antialiased",
      "-moz-osx-font-smoothing": "grayscale",
      "text-rendering": "optimizeLegibility",
    },
  };
  for (const [name, props] of utilities) {
    if (mentions(src, name)) cssOut[`@utility ${name}`] = props;
  }
  kit.css = cssOut;
  fs.writeFileSync(file, `${JSON.stringify(kit, null, 2)}\n`);

  const spec = (kit.files as { path: string }[]).find((f) => f.path.endsWith(".kesai.spec.ts"));
  if (spec) {
    const header = [
      `// SPDX-License-Identifier: ${kit.licence}`,
      `// ${kit.credit}`,
      "// Copyright (c) 2021 Medusajs. This test file is Kesai's (generated by @kesai/verify); no Medusa code.",
    ].join("\n");
    const body = generateSpec(loadPart("medusa", part));
    fs.writeFileSync(path.join(dir, spec.path), `${header}\n${body}`);
  }
  console.log(
    `${part}: ${Object.keys(themeVars).length} theme tokens, ${Object.keys(kit.cssVars.light).length} values, ${Object.keys(cssOut).length - 1} utilities`,
  );
}

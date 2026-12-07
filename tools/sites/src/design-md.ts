// DESIGN.md from source: reads a product's theme and token files at its pinned commit (not
// scraped CSS) and writes its design system with every value linked to the line that defines it.
//
//   bun run src/design-md.ts twenty      → content/twenty/DESIGN.md
//   bun run src/design-md.ts excalidraw  → content/excalidraw/DESIGN.md
//   bun run src/design-md.ts umami       → content/umami/DESIGN.md
//   KESAI_SOURCES=~/.cache/kesai-sites (default) holds the product clones; files are read with
//   `git show <commit>:<path>`, so the working tree's state never matters.
//
// The parser is deliberately small: CSS custom properties (`--name: value;`, multi-line values
// included) in plain CSS or SCSS, with a light/dark split by file or by a `.theme--dark` block,
// and SCSS `#{$var}` interpolations resolved from a named palette file.

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

// ---------------------------------------------------------------------------------------------
// Types

export type Theme = "light" | "dark";

export interface Token {
  name: string;
  value: string;
  /** The value with `var()` / SCSS palette references resolved, when it differs. */
  resolved?: string;
  theme: Theme;
  file: string;
  line: number;
}

export interface SourceFile {
  path: string;
  text: string;
  /** The theme every token in this file belongs to; omit to split on `darkBlock`. */
  theme?: Theme;
  /** Raw link base for this file (repo blob at the commit, or another pinned source). */
  url: string;
}

export interface Component {
  name: string;
  group: string;
  path: string;
  line: number;
  url: string;
}

export interface Product {
  slug: string;
  name: string;
  repo: string;
  commit: string;
  tag?: string;
  licence: string;
  /** Strip this from token names when printing (`--t-`). */
  prefix?: string;
  /** Opening line of the dark theme block inside a mixed file, e.g. `&.theme--dark {`. */
  darkBlock?: RegExp;
  /** Where the tokens come from, one sentence, e.g. "generated from design-tokens". */
  origin: string;
}

export const CATEGORIES = [
  "colour",
  "type",
  "spacing",
  "radius",
  "shadow",
  "motion",
  "sizing",
] as const;
export type Category = (typeof CATEGORIES)[number];

// ---------------------------------------------------------------------------------------------
// Parsing

/** Every `--name: value;` in a CSS/SCSS file, with its 1-based line and theme. */
export function parseCustomProperties(file: SourceFile, darkBlock?: RegExp): Token[] {
  const lines = file.text.split("\n");
  const out: Token[] = [];
  let depth = 0;
  let darkDepth: number | null = null;
  let i = 0;
  while (i < lines.length) {
    const raw = lines[i] ?? "";
    // SCSS `//` comments only at line start or after whitespace (base64 and URLs contain `//`).
    // Block comments after a value (`0.375rem; /* 6px */`) go too: left in, the `;` isn't last,
    // so the value never ends and swallows the lines after it. An unclosed `/*` ends the line.
    const line = /^\s*\/\//.test(raw)
      ? ""
      : raw
          .replace(/\/\*.*?\*\//g, "")
          .replace(/\/\*.*$/, "")
          .replace(/\s\/\/\s.*$/, "");
    if (darkBlock && darkDepth === null && darkBlock.test(line)) darkDepth = depth;
    const decl = /^\s*(--[A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line);
    if (decl?.[1]) {
      // Values may span lines (shadows, gradients): read until the `;` outside parentheses.
      let value = decl[2] ?? "";
      let end = i;
      while (!endsDeclaration(value) && end + 1 < lines.length) {
        end++;
        value += ` ${(lines[end] ?? "").replace(/\/\*.*?\*\//g, "").trim()}`;
      }
      out.push({
        name: decl[1],
        value: value.replace(/;\s*$/, "").replace(/\s+/g, " ").trim(),
        theme: file.theme ?? (darkDepth !== null ? "dark" : "light"),
        file: file.path,
        line: i + 1,
      });
      i = end + 1;
      continue;
    }
    for (const ch of line) {
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (darkDepth !== null && depth <= darkDepth) darkDepth = null;
      }
    }
    i++;
  }
  return out;
}

function endsDeclaration(value: string): boolean {
  let paren = 0;
  for (const ch of value) {
    if (ch === "(") paren++;
    else if (ch === ")") paren--;
  }
  return paren <= 0 && /;\s*$/.test(value);
}

/**
 * SCSS `$name: value;` variables of a palette file such as open-color, with `map-get($list,
 * "k")` resolved from `$list: ("k": value, …);` maps so every entry ends as a literal colour.
 */
export function parseScssVariables(text: string): Map<string, { value: string; line: number }> {
  const out = new Map<string, { value: string; line: number }>();
  const maps = new Map<string, Map<string, string>>();
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const open = /^\s*\$([A-Za-z0-9_-]+)\s*:\s*\($/.exec(lines[i] ?? "");
    if (open?.[1]) {
      const entries = new Map<string, string>();
      for (i++; i < lines.length && !/^\s*\);/.test(lines[i] ?? ""); i++) {
        const e = /^\s*"([^"]+)"\s*:\s*([^,]+),?\s*$/.exec(lines[i] ?? "");
        if (e?.[1] && e[2]) entries.set(e[1], e[2].trim());
      }
      maps.set(open[1], entries);
      continue;
    }
    const m = /^\s*\$([A-Za-z0-9_-]+)\s*:\s*([^;]+);/.exec(lines[i] ?? "");
    if (!m?.[1] || !m[2]) continue;
    const ref = /^map-get\(\$([A-Za-z0-9_-]+),\s*"([^"]+)"\)$/.exec(m[2].trim());
    const value = ref?.[1] && ref[2] ? (maps.get(ref[1])?.get(ref[2]) ?? m[2].trim()) : m[2].trim();
    out.set(m[1], { value, line: i + 1 });
  }
  return out;
}

/** Resolve `#{$oc-gray-2}` and `var(--x)` references; `transparentize()` is kept as written. */
export function resolveTokens(
  tokens: readonly Token[],
  palette?: Map<string, { value: string }>,
): Token[] {
  const byTheme = (theme: Theme) =>
    new Map(
      tokens
        .filter((t) => t.theme === "light" || t.theme === theme)
        .sort((a, b) => (a.theme === b.theme ? 0 : a.theme === "light" ? -1 : 1))
        .map((t) => [t.name, t.value]),
    );
  const scopes = { light: byTheme("light"), dark: byTheme("dark") };
  return tokens.map((t) => {
    let v = t.value.replace(/#\{\$([A-Za-z0-9_-]+)\}/g, (all, name: string) => {
      return palette?.get(name)?.value ?? all;
    });
    for (let n = 0; n < 5 && /var\(--/.test(v); n++) {
      v = v.replace(/var\((--[A-Za-z0-9_-]+)(?:,\s*([^)]+))?\)/g, (all, name: string) => {
        return scopes[t.theme].get(name) ?? all;
      });
    }
    return v !== t.value ? { ...t, resolved: v } : t;
  });
}

// ---------------------------------------------------------------------------------------------
// Classification

/** Raw palette scales (`--color-red-3`, `--t-color-transparent-…`) are summarised, not listed. */
export function isRawScale(name: string): boolean {
  return (
    /^--(t-)?color-[a-z]+(-[a-z]+)?-?\d+$/.test(name) ||
    /^--(t-)?color-transparent-/.test(name) ||
    /^--t-gray-scale-/.test(name) ||
    /^--t-tag-/.test(name) ||
    /^--t-accent-accent\d+/.test(name) ||
    /^--t-color-[a-z]+$/.test(name)
  );
}

export function categorize(name: string, value: string): Category | null {
  const n = name.toLowerCase();
  if (/data:|url\(/.test(value)) return null;
  if (/(font-family|ui-font|font-size|font-weight|line-height|letter-spacing)/.test(n))
    return "type";
  if (/(radius)/.test(n)) return "radius";
  if (/(shadow|blur)/.test(n) && !/shadow-color/.test(n)) return "shadow";
  if (/(animation|duration|transition|easing|ease)/.test(n)) return "motion";
  if (/(spacing|space-factor|gap|padding|margin)/.test(n)) return "spacing";
  if (
    /(color|background|bg|border|accent|fill|selection|primary|danger|warning|success|surface|overlay)/.test(
      n,
    )
  )
    return "colour";
  if (/(size|width|height)/.test(n)) return "sizing";
  return null;
}

// ---------------------------------------------------------------------------------------------
// Rendering

export interface DesignMdInput {
  product: Product;
  tokens: Token[];
  components: Component[];
  /** Raw palette summary lines, e.g. "open-color 1.9.1 (MIT): 13 hues × 10 steps". */
  paletteNotes?: string[];
  generatedAt?: string;
}

const lineUrl = (base: string, line: number) => `${base}#L${line}`;

function cell(t: Token): string {
  const v =
    t.resolved && t.resolved !== t.value ? `\`${t.resolved}\` (\`${t.value}\`)` : `\`${t.value}\``;
  // Escape backslashes too, so a value ending in `\` cannot un-escape the next pipe.
  return v.replace(/[\\|]/g, "\\$&");
}

export function renderDesignMd(input: DesignMdInput, urls: Map<string, string>): string {
  const { product: p } = input;
  const strip = (n: string) => (p.prefix ? n.replace(p.prefix, "--") : n);
  const link = (t: Token) => `[L${t.line}](${lineUrl(urls.get(t.file) ?? "", t.line)})`;
  const fileList = [...new Set(input.tokens.map((t) => t.file))]
    .map((f) => `[\`${f}\`](${urls.get(f)})`)
    .join(", ");

  const shown = input.tokens.filter((t) => !isRawScale(t.name));
  const raw = input.tokens.filter((t) => isRawScale(t.name) && t.theme === "light");
  const byCat = new Map<Category, Map<string, { light?: Token; dark?: Token }>>();
  for (const t of shown) {
    const cat = categorize(t.name, t.value);
    if (!cat) continue;
    const rows = byCat.get(cat) ?? new Map();
    const row = rows.get(t.name) ?? {};
    // First definition per theme wins (later ones are media-query overrides).
    if (!row[t.theme]) row[t.theme] = t;
    rows.set(t.name, row);
    byCat.set(cat, rows);
  }

  const titles: Record<Category, string> = {
    colour: "Colour",
    type: "Type",
    spacing: "Spacing",
    radius: "Radius",
    shadow: "Shadow and blur",
    motion: "Motion",
    sizing: "Sizing",
  };
  const out: string[] = [
    `# ${p.name} design system`,
    "",
    `Generated from ${p.name}'s source at [\`${p.tag ?? p.commit.slice(0, 7)}\`](${p.repo}/tree/${p.commit}) (${p.licence}). ${p.origin} Every value links to the line that defines it in ${fileList}.`,
    "",
  ];
  const missing = CATEGORIES.filter((c) => c !== "sizing" && !byCat.get(c)?.size);
  for (const cat of CATEGORIES) {
    const rows = byCat.get(cat);
    if (!rows?.size) continue;
    const hasDark = [...rows.values()].some((r) => r.dark);
    out.push(`## ${titles[cat]}`, "");
    out.push(hasDark ? "| Token | Light | Dark |" : "| Token | Value |");
    out.push(hasDark ? "|---|---|---|" : "|---|---|");
    for (const [name, r] of rows) {
      const light = r.light ? `${cell(r.light)} ${link(r.light)}` : "—";
      const dark =
        r.dark &&
        (!r.light || (r.dark.resolved ?? r.dark.value) !== (r.light.resolved ?? r.light.value))
          ? `${cell(r.dark)} ${link(r.dark)}`
          : "same";
      out.push(
        hasDark
          ? `| \`${strip(name)}\` | ${light} | ${dark} |`
          : `| \`${strip(name)}\` | ${light} |`,
      );
    }
    if (cat === "colour" && (raw.length || input.paletteNotes?.length)) {
      out.push("");
      if (raw.length) {
        const files = [...new Set(raw.map((t) => t.file))];
        for (const f of files) {
          const inFile = raw.filter((t) => t.file === f);
          const first = inFile[0];
          const last = inFile[inFile.length - 1];
          if (first && last)
            out.push(
              `Raw scales: ${inFile.length} values in [${f.split("/").pop()}:${first.line}–${last.line}](${urls.get(f)}#L${first.line}-L${last.line}), used through the tokens above.`,
            );
        }
      }
      for (const n of input.paletteNotes ?? []) out.push(n);
    }
    out.push("");
  }

  if (missing.length) {
    out.push(
      "## Not tokenised",
      "",
      `${missing.map((c) => titles[c]).join(", ")}: ${p.name} has no tokens for ${missing.length === 1 ? "this" : "these"} in the files above; the values are written inline in component styles.`,
      "",
    );
  }
  if (input.components.length) {
    out.push("## Components", "");
    const groups = new Map<string, Component[]>();
    for (const c of input.components) groups.set(c.group, [...(groups.get(c.group) ?? []), c]);
    for (const [group, list] of [...groups].sort((a, b) => a[0].localeCompare(b[0]))) {
      out.push(
        `- **${group}** (${list.length}): ${list
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((c) => `[${c.name}](${lineUrl(c.url, c.line)})`)
          .join(", ")}`,
      );
    }
    out.push("");
  }
  out.push(
    `_Generated by Kesai (tools/sites/src/design-md.ts)${input.generatedAt ? ` on ${input.generatedAt.slice(0, 10)}` : ""}. Values are ${p.name}'s; the licence above applies to its code, not to these facts._`,
    "",
  );
  return out.join("\n");
}

// ---------------------------------------------------------------------------------------------
// Products (read from git at the pinned commit)

function git(repoDir: string, args: string[]): string {
  return execFileSync("git", ["-C", repoDir, ...args], { encoding: "utf8", maxBuffer: 64 << 20 });
}

const blob = (repo: string, commit: string, path: string) => `${repo}/blob/${commit}/${path}`;

/** Exported components: `export const Name = ` / `export function Name(` / `export default`. */
function componentsIn(
  repoDir: string,
  product: Product,
  paths: string[],
  groupOf: (path: string) => string,
): Component[] {
  const out: Component[] = [];
  for (const path of paths) {
    const text = git(repoDir, ["show", `${product.commit}:${path}`]);
    const lines = text.split("\n");
    const idx = lines.findIndex((l) => /^export (const|function) [A-Z][A-Za-z0-9]*\b/.test(l));
    if (idx < 0) continue;
    const name = /^export (?:const|function) ([A-Z][A-Za-z0-9]*)/.exec(lines[idx] ?? "")?.[1];
    if (!name) continue;
    out.push({
      name,
      group: groupOf(path),
      path,
      line: idx + 1,
      url: blob(product.repo, product.commit, path),
    });
  }
  return out;
}

interface Built {
  input: DesignMdInput;
  urls: Map<string, string>;
}

function buildTwenty(root: string): Built {
  const dir = join(root, "twenty");
  const product: Product = {
    slug: "twenty",
    name: "Twenty",
    repo: "https://github.com/twentyhq/twenty",
    commit: "39f1800726f42361ac719098c9e96965cf490047",
    tag: "twenty/v2.68.1",
    licence: "AGPL-3.0",
    prefix: "--t-",
    origin:
      "Tokens are the CSS variables of the `twenty-ui` theme package (themselves generated from its design-tokens by `scripts/generateThemeTokens.ts`).",
  };
  const base = "packages/twenty-ui/src/theme";
  const files: SourceFile[] = (["light", "dark"] as const).map((theme) => {
    const path = `${base}/theme-${theme}.css`;
    return {
      path,
      theme,
      text: git(dir, ["show", `${product.commit}:${path}`]),
      url: blob(product.repo, product.commit, path),
    };
  });
  const tokens = resolveTokens(files.flatMap((f) => parseCustomProperties(f)));
  const paths = git(dir, ["ls-tree", "-r", "--name-only", product.commit, "packages/twenty-ui/src"])
    .split("\n")
    .filter(
      (p) =>
        /\/components\/[A-Z][A-Za-z0-9]*\.tsx$/.test(p) &&
        !/(__stories__|__tests__|\.stories\.|\.test\.)/.test(p),
    );
  const components = componentsIn(dir, product, paths, (p) => p.split("/")[3] ?? "other");
  return {
    input: { product, tokens, components, generatedAt: new Date().toISOString() },
    urls: new Map(files.map((f) => [f.path, f.url])),
  };
}

function buildExcalidraw(root: string): Built {
  const dir = join(root, "excalidraw");
  const commit = git(dir, ["rev-parse", "HEAD"]).trim();
  const tag = (() => {
    try {
      return git(dir, ["describe", "--tags", "--exact-match", commit]).trim();
    } catch {
      return undefined;
    }
  })();
  const product: Product = {
    slug: "excalidraw",
    name: "Excalidraw",
    repo: "https://github.com/excalidraw/excalidraw",
    commit,
    tag,
    licence: "MIT",
    darkBlock: /&\.theme--dark\s*\{/,
    origin:
      "Tokens are the CSS custom properties in `packages/excalidraw/css` (SCSS), with `$oc-*` references resolved from open-color.",
  };
  const paths = ["packages/excalidraw/css/theme.scss", "packages/excalidraw/css/styles.scss"];
  const files: SourceFile[] = paths.map((path) => ({
    path,
    text: git(dir, ["show", `${commit}:${path}`]),
    url: blob(product.repo, commit, path),
  }));
  // open-color is a dependency (MIT), not in the repo: read the installed copy and link its tag.
  const ocPkg = JSON.parse(
    readFileSync(join(dir, "node_modules/open-color/package.json"), "utf8"),
  ) as { version: string };
  const ocText = readFileSync(join(dir, "node_modules/open-color/open-color.scss"), "utf8");
  const palette = parseScssVariables(ocText);
  const tokens = resolveTokens(
    files.flatMap((f) => parseCustomProperties(f, product.darkBlock)),
    palette,
  );
  const compPaths = git(dir, [
    "ls-tree",
    "-r",
    "--name-only",
    commit,
    "packages/excalidraw/components",
  ])
    .split("\n")
    .filter((p) => /\/[A-Z][A-Za-z0-9]*\.tsx$/.test(p) && !/\.test\.tsx$/.test(p));
  const components = componentsIn(dir, product, compPaths, (p) => {
    const rest = p.replace("packages/excalidraw/components/", "").split("/");
    return rest.length > 1 ? (rest[0] ?? "components") : "components";
  });
  return {
    input: {
      product,
      tokens,
      components,
      paletteNotes: [
        `\`$oc-*\` values come from [open-color ${ocPkg.version}](https://github.com/yeun/open-color/blob/v${ocPkg.version}/open-color.scss) (MIT), ${palette.size} variables.`,
      ],
      generatedAt: new Date().toISOString(),
    },
    urls: new Map(files.map((f) => [f.path, f.url])),
  };
}

/** The one installed copy of a pnpm dependency, e.g. `@umami/react-zen`; throws if 0 or 2+. */
function pnpmPackage(dir: string, name: string): string {
  const prefix = `${name.replace("/", "+")}@`;
  const hits = readdirSync(join(dir, "node_modules/.pnpm")).filter((d) => d.startsWith(prefix));
  const versions = [...new Set(hits.map((d) => d.slice(prefix.length).split("_")[0]))];
  if (versions.length !== 1)
    throw new Error(
      `${name}: expected one installed version in ${dir}, found ${versions.join(", ") || "none"} (run pnpm install at the pinned commit)`,
    );
  return join(dir, "node_modules/.pnpm", hits[0] ?? "", "node_modules", name);
}

function buildUmami(root: string): Built {
  const dir = join(root, "umami");
  const product: Product = {
    slug: "umami",
    name: "Umami",
    repo: "https://github.com/umami-software/umami",
    commit: "4ec811d74d063710dc8f1785b629e8f02fe2c92b",
    tag: "v3.5.1",
    licence: "MIT",
    prefix: "--zen-",
    darkBlock: /^\s*(\[data-theme="dark"\]|\.dark)\s*[,{]/,
    origin:
      "Tokens are the `--zen-*` CSS custom properties of @umami/react-zen (Umami's own component library, a dependency), with Umami's `src/app/global.css` overriding the brand primary for both themes.",
  };
  // Umami's override comes first: the first definition per theme wins. Its primary pair sits
  // under `:root, [data-theme=light], [data-theme=dark], .dark`, so it holds in both themes;
  // its font family is set once on :root.
  const globalPath = "src/app/global.css";
  const global: SourceFile = {
    path: globalPath,
    theme: "light",
    text: git(dir, ["show", `${product.commit}:${globalPath}`]),
    url: blob(product.repo, product.commit, globalPath),
  };
  const overrides = parseCustomProperties(global).flatMap((t) =>
    t.name === "--zen-font-family" ? [t] : [t, { ...t, theme: "dark" as const }],
  );
  // react-zen is installed, not in the repo: read the installed copy and link its exact version.
  const zenDir = pnpmPackage(dir, "@umami/react-zen");
  const zenPkg = JSON.parse(readFileSync(join(zenDir, "package.json"), "utf8")) as {
    version: string;
    license: string;
  };
  const zenPath = `@umami/react-zen@${zenPkg.version}/styles.css`;
  const zen: SourceFile = {
    path: zenPath,
    text: readFileSync(join(zenDir, "styles.css"), "utf8"),
    url: `https://unpkg.com/${zenPath}`,
  };
  const tokens = resolveTokens([...overrides, ...parseCustomProperties(zen, product.darkBlock)]);
  const paths = git(dir, ["ls-tree", "-r", "--name-only", product.commit, "src/components"])
    .split("\n")
    .filter((p) => /\/[A-Z][A-Za-z0-9]*\.tsx$/.test(p) && !/\.test\.tsx$/.test(p));
  const components = componentsIn(dir, product, paths, (p) => p.split("/")[2] ?? "components");
  return {
    input: {
      product,
      tokens,
      components,
      paletteNotes: [
        `Base values come from [@umami/react-zen ${zenPkg.version}](https://www.npmjs.com/package/@umami/react-zen/v/${zenPkg.version}) (${zenPkg.license}), \`styles.css\`; Umami overrides only the primary pair and the font family.`,
      ],
      generatedAt: new Date().toISOString(),
    },
    urls: new Map([
      [global.path, global.url],
      [zen.path, zen.url],
    ]),
  };
}

const PRODUCTS: Record<string, (root: string) => Built> = {
  twenty: buildTwenty,
  excalidraw: buildExcalidraw,
  umami: buildUmami,
};

if (import.meta.main) {
  const slug = process.argv[2] ?? "";
  const build = PRODUCTS[slug];
  if (!build) {
    console.error(`Usage: bun run src/design-md.ts <${Object.keys(PRODUCTS).join("|")}> [out]`);
    process.exit(1);
  }
  const root = process.env.KESAI_SOURCES ?? join(homedir(), ".cache/kesai-sites");
  const { input, urls } = build(root);
  const md = renderDesignMd(input, urls);
  const out = process.argv[3] ?? join(import.meta.dir, "..", "content", slug, "DESIGN.md");
  writeFileSync(out, md);
  console.log(
    `${slug}: ${input.tokens.length} tokens, ${input.components.length} components → ${out}`,
  );
}

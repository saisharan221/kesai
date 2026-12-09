// Kesai capture tooling, local builds only. Never upstreamed, never shipped.
//
// A source transform that stamps JSX host elements with where they were written:
//
//   <div data-kesai-src="packages/twenty-front/src/…/Foo.tsx:42" data-kesai-component="Foo">
//
// React 19 dropped `_debugSource`, so the location has to be baked in at build time. "Host
// element" means an intrinsic tag (`<div>`, `<button>`) or a wyw/linaria styled element
// (`<StyledFoo>`, which renders one intrinsic tag and forwards `data-*`), or a framer-motion
// element (`<motion.div>`). Composite components (`<Button>`) are left alone: their own host
// elements carry their own file and line. Not covered: dynamic tags (`<Component>` where
// `Component = as ?? 'button'`); those elements carry no tag and the nearest tagged ancestor is
// used instead.
//
// `forwarding` names packages whose components pass `data-*` props to their root host element
// (a design system built on Base UI, say). Components imported from those are stamped too, with
// `data-kesai-el="<Name>"`: the stamp still means "written here, in this product's source".
//
// The element's line is the line of its opening `<` in the original file (this runs before any
// other transform). `data-kesai-component` is the nearest enclosing PascalCase function or
// variable, i.e. the React component that renders it. Styled elements also get
// `data-kesai-el="StyledFoo"` so a reviewer can find the styled declaration.
//
// Two front ends share `stampSourceTags`: a Vite plugin (`kesaiSourceTags`) and a webpack /
// Turbopack loader (kesai-source-tags-loader.cjs).
import { createRequire } from "node:module";
import path from "node:path";

const FILE_RE = /\.[jt]sx$/;

/**
 * @param {string} code
 * @param {string} file absolute path
 * @param {{ repoRoot: string, roots: string[], ts: any, forwarding?: string[] }} options
 * @returns {{ code: string, count: number } | null}
 */
export function stampSourceTags(code, file, { repoRoot, roots, ts, forwarding = [] }) {
  if (!FILE_RE.test(file) || !roots.some((root) => file.startsWith(root))) return null;
  if (file.includes("/node_modules/") || /\.(stories|test|spec)\.tsx$/.test(file)) return null;
  const rel = path.relative(repoRoot, file).split(path.sep).join("/");
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  /** @type {{ at: number, text: string }[]} */
  const inserts = [];

  // Local names imported from a forwarding package: `import { Row, Text as T } from 'zen'`.
  const forwarded = new Set();
  if (forwarding.length) {
    for (const st of source.statements) {
      if (!ts.isImportDeclaration(st) || !ts.isStringLiteral(st.moduleSpecifier)) continue;
      if (!forwarding.includes(st.moduleSpecifier.text)) continue;
      const named = st.importClause?.namedBindings;
      if (named && ts.isNamedImports(named)) {
        for (const el of named.elements) {
          if (!el.isTypeOnly && /^[A-Z]/.test(el.name.text)) forwarded.add(el.name.text);
        }
      }
    }
  }

  const componentOf = (node) => {
    for (let n = node.parent; n; n = n.parent) {
      let name;
      if ((ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n)) && n.name) name = n.name.text;
      else if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name)) name = n.name.text;
      if (name && /^[A-Z]/.test(name)) return name;
    }
    return undefined;
  };

  const visit = (node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(source);
      const intrinsic = /^[a-z][\w-]*$/.test(tag);
      const styled = /^Styled[A-Z]\w*$/.test(tag);
      // framer-motion's `motion.div` etc. render exactly that host element.
      const motion = /^motion\.[a-z][\w-]*$/.test(tag);
      const forwards = forwarded.has(tag);
      const already = node.attributes.properties.some(
        (a) => ts.isJsxAttribute(a) && a.name.getText(source) === "data-kesai-src",
      );
      if ((intrinsic || styled || motion || forwards) && !already) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
        const component = componentOf(node);
        let text = ` data-kesai-src="${rel}:${line + 1}"`;
        if (component) text += ` data-kesai-component="${component}"`;
        if (styled || motion || forwards) text += ` data-kesai-el="${tag}"`;
        // After any type arguments (`<Box<"button">`): where the attributes begin.
        inserts.push({ at: node.attributes.pos, text });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (!inserts.length) return null;
  inserts.sort((a, b) => b.at - a.at);
  let out = code;
  for (const { at, text } of inserts) out = out.slice(0, at) + text + out.slice(at);
  return { code: out, count: inserts.length };
}

/** @param {string} repoRoot @param {string[]} include */
export function sourceRoots(repoRoot, include) {
  return include.map((dir) => path.resolve(repoRoot, dir) + path.sep);
}

/** @param {{ repoRoot: string, include: string[], forwarding?: string[] }} options */
export function kesaiSourceTags({ repoRoot, include, forwarding = [] }) {
  const require = createRequire(path.join(repoRoot, "package.json"));
  const ts = require("typescript");
  const roots = sourceRoots(repoRoot, include);
  let stamped = 0;

  return {
    name: "kesai-source-tags",
    enforce: "pre",
    transform(code, id) {
      const result = stampSourceTags(code, id.split("?")[0], { repoRoot, roots, ts, forwarding });
      if (!result) return null;
      stamped += result.count;
      return { code: result.code, map: null };
    },
    buildEnd() {
      console.log(`[kesai-source-tags] stamped ${stamped} host elements`);
    },
  };
}

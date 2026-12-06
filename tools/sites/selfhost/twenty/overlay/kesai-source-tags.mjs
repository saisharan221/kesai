// Kesai capture tooling, local builds only. Never upstreamed, never shipped.
//
// A Vite `pre` transform that stamps JSX host elements with where they were written:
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
// The element's line is the line of its opening `<` in the original file (this runs before any
// other transform). `data-kesai-component` is the nearest enclosing PascalCase function or
// variable, i.e. the React component that renders it. Styled elements also get
// `data-kesai-el="StyledFoo"` so a reviewer can find the styled declaration.
import { createRequire } from "node:module";
import path from "node:path";

const FILE_RE = /\.[jt]sx$/;

/** @param {{ repoRoot: string, include: string[] }} options */
export function kesaiSourceTags({ repoRoot, include }) {
  const require = createRequire(path.join(repoRoot, "package.json"));
  const ts = require("typescript");
  const roots = include.map((dir) => path.resolve(repoRoot, dir) + path.sep);
  let stamped = 0;

  return {
    name: "kesai-source-tags",
    enforce: "pre",
    transform(code, id) {
      const file = id.split("?")[0];
      if (!FILE_RE.test(file) || !roots.some((root) => file.startsWith(root))) return null;
      if (file.includes("/node_modules/") || /\.(stories|test|spec)\.tsx$/.test(file)) return null;
      const rel = path.relative(repoRoot, file).split(path.sep).join("/");
      const source = ts.createSourceFile(
        file,
        code,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      /** @type {{ at: number, text: string }[]} */
      const inserts = [];

      const componentOf = (node) => {
        for (let n = node.parent; n; n = n.parent) {
          let name;
          if ((ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n)) && n.name)
            name = n.name.text;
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
          const already = node.attributes.properties.some(
            (a) => ts.isJsxAttribute(a) && a.name.getText(source) === "data-kesai-src",
          );
          if ((intrinsic || styled || motion) && !already) {
            const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
            const component = componentOf(node);
            let text = ` data-kesai-src="${rel}:${line + 1}"`;
            if (component) text += ` data-kesai-component="${component}"`;
            if (styled || motion) text += ` data-kesai-el="${tag}"`;
            inserts.push({ at: node.tagName.end, text });
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
      if (!inserts.length) return null;
      inserts.sort((a, b) => b.at - a.at);
      let out = code;
      for (const { at, text } of inserts) out = out.slice(0, at) + text + out.slice(at);
      stamped += inserts.length;
      return { code: out, map: null };
    },
    buildEnd() {
      console.log(`[kesai-source-tags] stamped ${stamped} host elements`);
    },
  };
}

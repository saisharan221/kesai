import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { kitRecord, lintKit, registryItem } from "./build.ts";
import { ITEMS_DIR, kitManifestSchema, type LoadedKit, loadKits } from "./manifest.ts";
import { resolveDistPath } from "./serve.ts";

const credit = "Behaviour modelled on Acme (AGPL-3.0); no Acme code";
const base = {
  site: "acme",
  screen: "home",
  part: "menu",
  title: "Acme menu",
  description: "A fictional menu used in tests.",
  kind: "rebuild",
  licence: "MIT",
  basis: { library: "shadcn", item: "command" },
  credit,
  cleanRoom: { specPath: "tools/kits/specs/acme/menu.md", builderSawSource: false },
  dependencies: ["cmdk@^1"],
  registryDependencies: ["command"],
  files: [
    { path: "acme-menu.tsx", type: "registry:component" },
    { path: "acme-menu-data.ts", type: "registry:lib" },
  ],
};
const header = `// SPDX-License-Identifier: MIT\n// ${credit}\n`;

function kit(overrides: Record<string, unknown> = {}, files?: Record<string, string>): LoadedKit {
  const manifest = kitManifestSchema.parse({ ...base, ...overrides });
  const contents = new Map(
    Object.entries(
      files ?? {
        "acme-menu.tsx": `${header}import { Command } from "@/components/ui/command";\nimport { items } from "./acme-menu-data";\nimport { useState } from "react";\n`,
        "acme-menu-data.ts": `${header}export const items = [];\n`,
      },
    ),
  );
  return { dir: "/x", manifest, contents };
}

describe("manifest", () => {
  test("a rebuild needs a basis and a clean room", () => {
    const r = kitManifestSchema.safeParse({ ...base, basis: undefined, cleanRoom: undefined });
    expect(r.success).toBe(false);
  });
  test("an extracted kit cannot claim a clean room", () => {
    expect(kitManifestSchema.safeParse({ ...base, kind: "extracted" }).success).toBe(false);
  });
  test("file names must be unique because they install flat", () => {
    const files = [
      { path: "a/x.tsx", type: "registry:component" },
      { path: "b/x.tsx", type: "registry:component" },
    ];
    expect(kitManifestSchema.safeParse({ ...base, files }).success).toBe(false);
  });
});

describe("lint", () => {
  test("a good kit passes", () => expect(lintKit(kit())).toEqual([]));
  test("missing credit, licence header and undeclared imports are caught", () => {
    const problems = lintKit(
      kit(
        {},
        {
          "acme-menu.tsx": `import { motion } from "motion/react";\nimport { x } from "./nope";\n`,
          "acme-menu-data.ts": `${header}`,
        },
      ),
    );
    expect(problems.join("\n")).toContain("credit");
    expect(problems.join("\n")).toContain("SPDX");
    expect(problems.join("\n")).toContain("motion is not in dependencies");
    expect(problems.join("\n")).toContain("./nope");
  });
  test("from inside a string or template is not an import", () => {
    const files = {
      "acme-menu.tsx": `${header}import { items } from "./acme-menu-data";\nconst s = \`from "\${x}"\`;\n`,
      "acme-menu-data.ts": header,
    };
    expect(lintKit(kit({}, files))).toEqual([]);
  });
  test("extracted files keep the copyright notice", () => {
    const k = kit({ kind: "extracted", cleanRoom: undefined, basis: undefined });
    expect(lintKit(k).some((p) => p.includes("copyright"))).toBe(true);
  });
});

describe("outputs", () => {
  test("registry item and record", () => {
    const item = registryItem(kit());
    expect(item.name).toBe("acme-menu");
    expect(item.files[0]?.path).toBe("registry/kesai/acme-menu/acme-menu.tsx");
    expect(item.registryDependencies).toEqual(["command"]);
    const rec = kitRecord(kit().manifest, "https://kits.example/");
    expect(rec.registryUrl).toBe("https://kits.example/r/acme/menu.json");
    expect(rec.installCmd).toBe("npx shadcn@latest add https://kits.example/r/acme/menu.json");
    expect(rec.files).toEqual(["components/acme-menu.tsx", "lib/acme-menu-data.ts"]);
  });
  test("records follow the sites contract", () => {
    const extracted = kit({ kind: "extracted", cleanRoom: undefined, basis: undefined }).manifest;
    expect(() => kitRecord(extracted)).toThrow("sourceFiles");
    const ok = kitRecord({ ...extracted, sourceFiles: ["src/menu.tsx"] });
    expect(ok.sourceFiles).toEqual(["src/menu.tsx"]);
    expect(() => kitRecord({ ...kit().manifest, licence: "AGPL-3.0-only" })).toThrow(
      "closed-source",
    );
  });
  test("dev files install at their target and declare dev deps", () => {
    const files = [
      ...base.files,
      { path: "menu.kesai.spec.ts", type: "registry:file", target: "~/tests/menu.kesai.spec.ts" },
    ];
    const k = kit(
      { files, devDependencies: ["@playwright/test"] },
      {
        "acme-menu.tsx": `${header}import { items } from "./acme-menu-data";\n`,
        "acme-menu-data.ts": header,
        "menu.kesai.spec.ts": `${header}import { test } from "@playwright/test";\n`,
      },
    );
    expect(lintKit(k)).toEqual([]);
    expect(registryItem(k).files[2]).toMatchObject({ target: "~/tests/menu.kesai.spec.ts" });
    expect(kitRecord(k.manifest).files[2]).toBe("tests/menu.kesai.spec.ts");
    const noTarget = [{ path: "x.spec.ts", type: "registry:file" }];
    expect(kitManifestSchema.safeParse({ ...base, files: noTarget }).success).toBe(false);
  });
  test("loadKits checks folder names", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kits-"));
    fs.mkdirSync(path.join(dir, "acme", "wrong"), { recursive: true });
    fs.writeFileSync(path.join(dir, "acme", "wrong", "kit.json"), JSON.stringify(base));
    expect(() => loadKits(dir)).toThrow("must match its folder");
  });
  test("every committed kit is valid and lint-clean", () => {
    for (const k of loadKits(ITEMS_DIR)) expect(lintKit(k)).toEqual([]);
  });
});

describe("serve", () => {
  test("refuses paths outside dist", () => {
    expect(resolveDistPath("/r/../../package.json", "/srv/dist")).toBeNull();
    expect(resolveDistPath("/r/twenty/command-menu.json", "/srv/dist")).toBe(
      "/srv/dist/r/twenty/command-menu.json",
    );
  });
});

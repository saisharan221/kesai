import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { kitHash } from "@cc/core/kit-hash";
import { checkOrigin, kitRecord, lintKit, registryItem } from "./build.ts";
import { ITEMS_DIR, kitManifestSchema, type LoadedKit, loadKits } from "./manifest.ts";
import { type ProvenancePaths, provenanceProblems } from "./provenance.ts";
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
        "acme-menu.tsx": `import { Command } from "@/components/ui/command";\n${header}import { items } from "./acme-menu-data";\nimport { useState } from "react";\n`,
        "acme-menu-data.ts": `export const items = [];\n${header}`,
      },
    ),
  );
  // Files on disk too: the record's hash reads the shipped bytes.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kit-"));
  for (const [file, content] of contents) fs.writeFileSync(path.join(dir, file), content);
  return { dir, manifest, contents };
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
          "acme-menu-data.ts": `export const items = [];\n${header}`,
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
      "acme-menu.tsx": `import { items } from "./acme-menu-data";\n${header}const s = \`from "\${x}"\`;\n`,
      "acme-menu-data.ts": `export const items = [];\n${header}`,
    };
    expect(lintKit(kit({}, files))).toEqual([]);
  });
  test("a component file must not open with a comment (shadcn drops it); a registry:file may", () => {
    const files = {
      "acme-menu.tsx": `${header}import { items } from "./acme-menu-data";\n`,
      "acme-menu-data.ts": `"use client";\n${header}export const items = [];\n`,
    };
    const problems = lintKit(kit({}, files));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("acme-menu.tsx: starts with a comment");
  });
  test("thirdParty is written to the record and must be copyable", () => {
    const thirdParty = [
      { package: "acme-ui", version: "1.0.0", licence: "MIT", note: "button styles" },
    ];
    expect(kitRecord(kit({ thirdParty })).thirdParty).toEqual(thirdParty);
    const gpl = [{ package: "acme-ui", version: "1.0.0", licence: "GPL-3.0-only" }];
    expect(
      provenanceProblems(kitManifestSchema.parse({ ...base, thirdParty: gpl })),
    ).toContainEqual(expect.stringContaining("not copyable"));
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
    const rec = kitRecord(kit(), "https://kits.example/");
    expect(rec.registryUrl).toBe("https://kits.example/r/acme/menu.json");
    expect(rec.installCmd).toBe("npx shadcn@latest add https://kits.example/r/acme/menu.json");
    expect(rec.files).toEqual(["components/acme-menu.tsx", "lib/acme-menu-data.ts"]);
  });
  test("records carry the kh1 hash of the shipped files", () => {
    const k = kit();
    const files = [
      {
        path: "components/acme-menu.tsx",
        bytes: Buffer.from(k.contents.get("acme-menu.tsx") ?? ""),
      },
      {
        path: "lib/acme-menu-data.ts",
        bytes: Buffer.from(k.contents.get("acme-menu-data.ts") ?? ""),
      },
    ];
    expect(kitRecord(k).hash).toBe(kitHash(files));
    expect(kitRecord(k).hash).toMatch(/^kh1:sha256:[0-9a-f]{64}$/);
  });
  test("records follow the sites contract", () => {
    const extracted = kit({ kind: "extracted", cleanRoom: undefined, basis: undefined });
    expect(() => kitRecord(extracted)).toThrow("sourceFiles");
    const ok = kitRecord({
      ...extracted,
      manifest: { ...extracted.manifest, sourceFiles: ["src/menu.tsx"] },
    });
    expect(ok.sourceFiles).toEqual(["src/menu.tsx"]);
    expect(() =>
      kitRecord({ ...kit(), manifest: { ...kit().manifest, licence: "AGPL-3.0-only" } }),
    ).toThrow("closed-source");
  });
  test("dev files install at their target and declare dev deps", () => {
    const files = [
      ...base.files,
      { path: "menu.kesai.spec.ts", type: "registry:file", target: "~/tests/menu.kesai.spec.ts" },
    ];
    const k = kit(
      { files, devDependencies: ["@playwright/test"] },
      {
        "acme-menu.tsx": `import { items } from "./acme-menu-data";\n${header}`,
        "acme-menu-data.ts": `export const items = [];\n${header}`,
        "menu.kesai.spec.ts": `${header}import { test } from "@playwright/test";\n`,
      },
    );
    expect(lintKit(k)).toEqual([]);
    expect(registryItem(k).files[2]).toMatchObject({ target: "~/tests/menu.kesai.spec.ts" });
    expect(kitRecord(k).files[2]).toBe("tests/menu.kesai.spec.ts");
    const noTarget = [{ path: "x.spec.ts", type: "registry:file" }];
    expect(kitManifestSchema.safeParse({ ...base, files: noTarget }).success).toBe(false);
  });
  test("loadKits checks folder names", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kits-"));
    fs.mkdirSync(path.join(dir, "acme", "wrong"), { recursive: true });
    fs.writeFileSync(path.join(dir, "acme", "wrong", "kit.json"), JSON.stringify(base));
    expect(() => loadKits(dir)).toThrow("must match its folder");
  });
  test("every committed kit is valid, lint-clean and passes provenance", () => {
    for (const k of loadKits(ITEMS_DIR)) {
      expect([...lintKit(k), ...provenanceProblems(k.manifest)]).toEqual([]);
    }
  });
  test("origins: https, or http only on localhost", () => {
    expect(checkOrigin("http://localhost:3421")).toBeNull();
    expect(checkOrigin("https://kits.example")).toBeNull();
    expect(checkOrigin("http://kits.example")).toContain("https");
    expect(checkOrigin("https://kits.example/r")).toContain("origin only");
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

describe("provenance", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kits-prov-"));
  const paths: ProvenancePaths = {
    repoRoot: dir,
    contentDir: path.join(dir, "content"),
    licencesDir: path.join(dir, "licences"),
  };
  fs.mkdirSync(path.join(dir, "content/acme"), { recursive: true });
  fs.mkdirSync(path.join(dir, "licences"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "content/acme/site.json"),
    JSON.stringify({
      screens: [
        {
          slug: "home",
          parts: [
            {
              slug: "menu",
              a11y: {
                keyboard: [{ id: "escape-closes" }],
                axe: { rules: [{ id: "aria-dialog-name" }] },
              },
            },
          ],
        },
      ],
    }),
  );
  fs.writeFileSync(
    path.join(dir, "licences/acme.json"),
    JSON.stringify({
      files: {
        "src/ok.tsx": { licence: "MIT" },
        "src/agpl.tsx": { licence: "AGPL-3.0-only" },
        "ee/paid.tsx": { licence: "MIT", excluded: true },
      },
    }),
  );
  const fix = (check: string) => [{ check, note: "A fixed check, in tests." }];

  test("a rebuild needs its spec on disk and copies no files", () => {
    const m = kit().manifest;
    expect(provenanceProblems(m, paths).join()).toContain("specPath");
    fs.mkdirSync(path.join(dir, "tools/kits/specs/acme"), { recursive: true });
    fs.writeFileSync(path.join(dir, m.cleanRoom?.specPath ?? "x"), "spec");
    expect(provenanceProblems(m, paths)).toEqual([]);
    expect(provenanceProblems({ ...m, sourceFiles: ["src/ok.tsx"] }, paths).join()).toContain(
      "no sourceFiles",
    );
  });
  test("an extracted kit's files must be scanned and copyable", () => {
    const m = {
      ...kit({ kind: "extracted", cleanRoom: undefined, basis: undefined }).manifest,
      sourceFiles: ["src/ok.tsx", "src/agpl.tsx", "ee/paid.tsx", "src/unscanned.tsx"],
    };
    const problems = provenanceProblems(m, paths).join("\n");
    expect(problems).not.toContain("src/ok.tsx");
    expect(problems).toContain("src/agpl.tsx is AGPL-3.0-only");
    expect(problems).toContain("ee/paid.tsx is in an excluded folder");
    expect(problems).toContain("src/unscanned.tsx is not in the acme licence scan");
  });
  test("fixes name keyboard or axe checks recorded for the part", () => {
    const m = kit().manifest;
    expect(provenanceProblems({ ...m, fixes: fix("escape-closes") }, paths)).toEqual([]);
    expect(provenanceProblems({ ...m, fixes: fix("aria-dialog-name") }, paths)).toEqual([]);
    expect(provenanceProblems({ ...m, fixes: fix("made-up") }, paths).join()).toContain(
      '"made-up" is not a check',
    );
  });
});

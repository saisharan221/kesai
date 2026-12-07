// Teardowns phase 0 in tools/sites: kit and verification records merged into parts, and the
// per-file licence scan at the pinned commit.
import { describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { kitHashFromDir } from "@cc/core/kit-hash";
import { parseSite, type Site } from "./content.ts";
import {
  classifyLicenceFile,
  fileLicence,
  fileProblem,
  type LicenceRecord,
  type ReadAt,
  touchedFiles,
} from "./licences.ts";
import { attachRecords } from "./records.ts";

const SHA = "0123456789abcdef0123456789abcdef01234567";

function site(slugs = ["sort", "filter"]): Site {
  return parseSite({
    slug: "twenty",
    name: "Twenty",
    url: "https://twenty.com",
    category: "productivity",
    summary: "Open-source CRM, captured self-hosted at a pinned release.",
    screens: [
      {
        slug: "people",
        title: "People",
        url: "https://demo.twenty.com/objects/people",
        capturedAt: "2026-12-01T00:00:00.000Z",
        width: 1440,
        height: 900,
        variants: ["light"],
        parts: slugs.map((slug) => ({
          slug,
          label: slug,
          type: "select",
          box: { x: 0.1, y: 0.1, w: 0.2, h: 0.05 },
          status: "draft",
          matches: [],
        })),
      },
    ],
  });
}

const KIT = {
  kind: "rebuild",
  licence: "MIT",
  registryUrl: "http://localhost:3421/r/twenty-sort.json",
  installCmd: "npx shadcn@latest add http://localhost:3421/r/twenty-sort.json",
  files: ["components/kesai/sort.tsx"],
  credit: "Clean-room rebuild of Twenty's sort menu (AGPL-3.0), behaviour only.",
  cleanRoom: { specPath: "tools/kits/specs/twenty/sort.md", builderSawSource: false },
};
const RESULT = {
  behaviour: { passed: 1, total: 1, checks: [{ id: "escape-closes", pass: true }] },
  visual: { score: 0.9, perState: [] },
  against: "kit",
  checkedAt: "2026-12-06T10:00:00.000Z",
  original: {
    behaviour: { passed: 1, total: 1, checks: [{ id: "escape-closes", pass: true }] },
    against: "original",
    checkedAt: "2026-12-06T10:00:00.000Z",
  },
  runs: [{ raw: "playwright output" }],
};

function dirs(kits: Record<string, unknown> = {}, results: Record<string, unknown> = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "records-"));
  const write = (base: string, files: Record<string, unknown>) => {
    fs.mkdirSync(path.join(root, base, "twenty"), { recursive: true });
    for (const [slug, body] of Object.entries(files)) {
      const text = typeof body === "string" ? body : JSON.stringify(body);
      fs.writeFileSync(path.join(root, base, "twenty", `${slug}.json`), text);
    }
  };
  write("kits", kits);
  write("verify", results);
  return {
    kits: path.join(root, "kits"),
    verify: path.join(root, "verify"),
    content: path.join(root, "content"),
  };
}

const parts = (s: Site) => s.screens.flatMap((sc) => sc.parts);

describe("kit and verification records", () => {
  it("attaches each record to its part and drops the raw runs", () => {
    const out = attachRecords(site(), dirs({ sort: KIT }, { sort: RESULT }));
    const [sort, filter] = parts(out);
    expect(sort?.kit?.kind).toBe("rebuild");
    expect(sort?.verification?.original?.against).toBe("original");
    expect(sort?.verification && "runs" in sort.verification).toBe(false);
    expect(filter?.kit).toBeUndefined();
  });

  it("skips a results file that has only raw runs so far (no kit run yet)", () => {
    const out = attachRecords(site(), dirs({ sort: KIT }, { sort: { runs: RESULT.runs } }));
    expect(parts(out)[0]?.kit?.kind).toBe("rebuild");
    expect(parts(out)[0]?.verification).toBeUndefined();
  });

  it("attaches A's evidence file as the part's deep capture", () => {
    const d = dirs();
    const content = d.content;
    fs.mkdirSync(path.join(content, "twenty", "evidence"), { recursive: true });
    fs.writeFileSync(
      path.join(content, "twenty", "evidence", "sort.json"),
      JSON.stringify({
        capturedAt: "2026-12-06T10:00:00.000Z",
        states: [],
        screenReader: {
          tool: "@guidepup/virtual-screen-reader@0.33.0",
          flow: "open",
          steps: [{ key: "Enter", spoken: ["listbox"] }],
          checkedAt: "2026-12-06T10:00:00.000Z",
        },
      }),
    );
    expect(() => attachRecords(site(), { ...d, content })).toThrow(
      /screen reader run, but no a11y/,
    );
    const withA11y = site();
    const sort = parts(withA11y)[0];
    if (!sort) throw new Error("no part");
    sort.a11y = { role: "listbox", keyboard: [] };
    const out = attachRecords(withA11y, { ...d, content });
    expect(parts(out)[0]?.a11y?.screenReader?.steps[0]?.key).toBe("Enter");
    expect(parts(out)[0]?.a11y?.role).toBe("listbox");
    expect(parts(out)[1]?.a11y).toBeUndefined();
    fs.writeFileSync(
      path.join(content, "twenty", "evidence", "sort.json"),
      JSON.stringify({ measured: { values: "nope" } }),
    );
    expect(() => attachRecords(site(), { ...d, content })).toThrow(/evidence record .* invalid/);
  });

  it("leaves a site without records untouched", () => {
    const s = site();
    expect(attachRecords(s, dirs())).toBe(s);
  });

  it("refuses a record for a part that does not exist, or is on several screens", () => {
    expect(() => attachRecords(site(), dirs({ gone: KIT }))).toThrow(/no part "gone"/);
    const twice = site();
    const screen = twice.screens[0];
    if (!screen) throw new Error("no screen");
    twice.screens.push({ ...screen, slug: "companies" });
    expect(() => attachRecords(twice, dirs({ sort: KIT }))).toThrow(/several screens/);
  });

  it("refuses invalid JSON, an invalid record, or a record that duplicates an inline one", () => {
    expect(() => attachRecords(site(), dirs({ sort: "{" }))).toThrow(/not valid JSON/);
    expect(() => attachRecords(site(), dirs({ sort: { ...KIT, licence: "AGPL-3.0" } }))).toThrow(
      /kit record twenty\/sort.json is invalid/,
    );
    const once = attachRecords(site(), dirs({ sort: KIT }));
    expect(() => attachRecords(once, dirs({ sort: KIT }))).toThrow(/also has one inline/);
  });

  it("recomputes the kit hash from the item files and refuses a stale declared one", () => {
    const items = fs.mkdtempSync(path.join(os.tmpdir(), "items-"));
    fs.mkdirSync(path.join(items, "twenty", "sort"), { recursive: true });
    fs.writeFileSync(path.join(items, "twenty", "sort", "sort.tsx"), "export const Sort = 1;\n");
    const hash = kitHashFromDir(KIT.files, path.join(items, "twenty", "sort"));
    const fresh = dirs({ sort: { ...KIT, hash, registryPath: "r/twenty/sort.json" } });
    const kit = parts(attachRecords(site(), { ...fresh, items }))[0]?.kit;
    expect(kit?.hash).toBe(hash ?? "-");
    expect(kit?.registryPath).toBe("r/twenty/sort.json");
    const stale = dirs({ sort: { ...KIT, hash: `kh1:sha256:${"0".repeat(64)}` } });
    expect(() => attachRecords(site(), { ...stale, items })).toThrow(/is not the kit files'/);
    expect(parts(attachRecords(site(), { ...dirs({ sort: KIT }), items }))[0]?.kit?.hash).toBe(
      hash ?? "-",
    );
    expect(() =>
      attachRecords(site(), { ...dirs({ sort: { ...KIT, registryPath: "/r/x.json" } }), items }),
    ).toThrow(/invalid/);
  });
});

/** A repo at one commit, as a path → text map. */
const repo =
  (files: Record<string, string>): ReadAt =>
  async (p) =>
    files[p] ?? null;

const AGPL = "GNU AFFERO GENERAL PUBLIC LICENSE\nVersion 3, 19 November 2007";
const MIT =
  "MIT License\n\nPermission is hereby granted, free of charge, to any person obtaining a copy";

describe("licence per file", () => {
  it("classifies the common licence files", () => {
    expect(classifyLicenceFile(AGPL)).toBe("AGPL-3.0");
    expect(classifyLicenceFile("GNU GENERAL PUBLIC LICENSE\nVersion 3, 29 June 2007")).toBe(
      "GPL-3.0",
    );
    expect(classifyLicenceFile("GNU GENERAL PUBLIC LICENSE\nVersion 2, June 1991")).toBe("GPL-2.0");
    expect(classifyLicenceFile("Apache License\nVersion 2.0, January 2004")).toBe("Apache-2.0");
    expect(classifyLicenceFile(MIT)).toBe("MIT");
    expect(classifyLicenceFile("Twenty Enterprise License. All rights reserved.")).toBe(
      "LicenseRef-commercial",
    );
    expect(classifyLicenceFile("Do what you like.")).toBeNull();
  });

  it("reads a split licence by the text after its preamble", () => {
    const split = [
      "Copyright (c) 2020-present Example, Inc.",
      "Portions of this software are licensed as follows:",
      '* All content under packages/features/ee (Commercial License) is licensed under "ee/LICENSE".',
      '* Content outside of the above mentioned directories is available under the "AGPLv3" license as defined below.',
      AGPL,
    ].join("\n");
    expect(classifyLicenceFile(split)).toBe("AGPL-3.0");
    expect(
      classifyLicenceFile("Portions of this software are licensed as follows: Commercial License"),
    ).toBe("LicenseRef-commercial");
  });

  it("reads an open-core LICENSE as its open licence: the marked files are caught by their header", () => {
    const twenty = `This project is mostly licensed under the GNU Affero General Public License v3.0 (AGPLv3) as described below, with two qualifications:
1. Certain files are licensed under a commercial license. These files are clearly marked with the following comment at the top of the file: /* @license Enterprise */
${AGPL}`;
    expect(classifyLicenceFile(twenty)).toBe("AGPL-3.0");
    // A licence that is commercial throughout still is.
    expect(classifyLicenceFile("Acme commercial license. All rights reserved.")).toBe(
      "LicenseRef-commercial",
    );
  });

  it("takes the nearest evidence: header, @license, LICENSE, package.json", async () => {
    const read = repo({
      LICENSE: AGPL,
      "packages/ui/package.json": JSON.stringify({ license: "MIT" }),
      "packages/ui/src/Button.tsx": "export const Button = 1;",
      "packages/front/src/Select.tsx": "export const Select = 1;",
      "packages/front/src/Header.tsx": "// SPDX-License-Identifier: Apache-2.0\nexport {};",
      "packages/front/src/Billing.tsx": "/* @license Enterprise */\nexport {};",
      "packages/front/src/Docs.tsx": "/** @license MIT */\nexport {};",
    });
    expect(await fileLicence("packages/front/src/Select.tsx", read)).toEqual({
      licence: "AGPL-3.0",
      evidence: "LICENSE at /",
    });
    expect(await fileLicence("packages/ui/src/Button.tsx", read)).toEqual({
      licence: "MIT",
      evidence: "package.json at packages/ui",
    });
    expect(await fileLicence("packages/front/src/Header.tsx", read)).toMatchObject({
      licence: "Apache-2.0",
      evidence: "header",
    });
    expect(await fileLicence("packages/front/src/Billing.tsx", read)).toMatchObject({
      licence: "LicenseRef-commercial",
      excluded: true,
    });
    expect(await fileLicence("packages/front/src/Docs.tsx", read)).toMatchObject({
      licence: "MIT",
    });
    expect(await fileLicence("packages/front/src/Gone.tsx", read)).toMatchObject({
      licence: null,
    });
  });

  it("excludes ee/, enterprise/ and commercial/ folders outright", async () => {
    const read = repo({ LICENSE: AGPL, "packages/front/src/ee/Sso.tsx": "export {};" });
    expect(await fileLicence("packages/front/src/ee/Sso.tsx", read)).toMatchObject({
      excluded: true,
    });
  });

  it("explains every reason a file may not be used", () => {
    const record: LicenceRecord = {
      site: "twenty",
      repo: "https://github.com/twentyhq/twenty",
      commit: SHA,
      generatedAt: "2026-12-06T00:00:00.000Z",
      files: {
        "a.tsx": { licence: "AGPL-3.0-only", evidence: "header" },
        "b.tsx": { licence: "MIT", evidence: "package.json at packages/ui" },
        "c.tsx": { licence: "LicenseRef-commercial", evidence: "excluded folder", excluded: true },
        "d.tsx": { licence: null, evidence: "no licence header, LICENSE or package.json found" },
      },
    };
    expect(fileProblem("a.tsx", "AGPL-3.0", record, SHA)).toBeNull();
    expect(fileProblem("a.tsx", "AGPL-3.0", null, SHA)).toMatch(/no licence scan/);
    expect(fileProblem("a.tsx", "AGPL-3.0", record, "f".repeat(40))).toMatch(/not the pinned/);
    expect(fileProblem("b.tsx", "AGPL-3.0", record, SHA)).toMatch(/is MIT/);
    expect(fileProblem("c.tsx", "AGPL-3.0", record, SHA)).toMatch(/commercially licensed/);
    expect(fileProblem("d.tsx", "AGPL-3.0", record, SHA)).toMatch(/no licence header/);
    expect(fileProblem("e.tsx", "AGPL-3.0", record, SHA)).toMatch(/not in the licence scan/);
  });

  it("lists every file a site's parts and kits touch", () => {
    const s = site(["sort"]);
    const part = parts(s)[0];
    if (!part) throw new Error("no part");
    part.source = {
      path: "packages/front/src/Select.tsx",
      line: 1,
      component: "Select",
      url: `https://github.com/twentyhq/twenty/blob/${SHA}/packages/front/src/Select.tsx#L1`,
    };
    expect(touchedFiles(s)).toEqual(["packages/front/src/Select.tsx"]);
  });
});

describe("review fixes: licences and publish guards", () => {
  it("excludes commercial paths by folder and by name", async () => {
    const { isExcludedPath } = await import("./licences.ts");
    for (const f of [
      "packages/ee/Sso.tsx",
      "src/enterprise/billing/x.ts",
      "src/billing/Plan.ee.tsx",
      "src/(ee)/page.tsx",
      "src/ee-billing/Plan.tsx",
      "src/billing/enterprise-sso.ts",
    ]) {
      expect(isExcludedPath(f)).toBe(true);
    }
    for (const f of [
      "src/free/see.tsx",
      "src/components/Tree.tsx",
      "src/agree-terms.ts",
      "lib/feed.ts",
    ]) {
      expect(isExcludedPath(f)).toBe(false);
    }
  });

  it("reads source-available licences before the permissive ones they quote", () => {
    expect(
      classifyLicenceFile(
        "Business Source License 1.1\nChange License: Apache License, Version 2.0",
      ),
    ).toBe("BUSL-1.1");
    expect(classifyLicenceFile("Functional Source License, Version 1.1, MIT Future License")).toBe(
      "FSL-1.1-MIT",
    );
    expect(
      classifyLicenceFile(
        "Copyright (c) 2024 Someone. All rights reserved.\nRedistribution and use in source and binary forms, with or without modification, are permitted. Neither the name",
      ),
    ).toBe("BSD-3-Clause");
    expect(classifyLicenceFile("Copyright Acme Inc. All rights reserved.")).toBe(
      "LicenseRef-commercial",
    );
  });

  it("refuses to publish against an empty or halved catalogue", async () => {
    const { refusePreviews } = await import("./publish.ts");
    const parts = [
      { matches: [{ id: "shadcn/select" }, { id: "shadcn/command" }, { id: "radix/dialog" }] },
    ] as unknown as Parameters<typeof refusePreviews>[0]["parts"];
    expect(refusePreviews({ parts }, new Set())).toMatch(/empty/);
    expect(refusePreviews({ parts }, new Set(["shadcn/select"]))).toMatch(/only 1 of 3/);
    expect(refusePreviews({ parts }, new Set(["shadcn/select"]), true)).toBeNull();
    expect(refusePreviews({ parts }, new Set(["shadcn/select", "shadcn/command"]))).toBeNull();
  });
});

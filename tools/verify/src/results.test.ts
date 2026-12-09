import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { verificationFileSchema } from "@cc/core/sites";
import { loadPart } from "./data.ts";
import { generatedPath, generateSpec } from "./generate.ts";
import { recordedOriginal, verificationFile, writeResults } from "./results.ts";
import type { Run } from "./run.ts";

const part = loadPart("twenty", "command-menu");
const HASH = `kh1:sha256:${"a".repeat(64)}`;
const kit: Run = {
  against: "kit",
  origin: "live",
  kitHash: HASH,
  url: "http://localhost:5173/",
  checkedAt: "2026-12-06T20:00:00.000Z",
  behaviour: {
    passed: 9,
    total: 9,
    checks: part.checks.map((c) => ({
      id: c.id,
      pass: true,
      kind: "keyboard" as const,
      observed: { raw: true },
    })),
  },
  visual: {
    score: 81,
    perState: [
      {
        state: "default",
        variant: "light",
        score: 84,
        structure: 0.9,
        colour: 0.98,
        reached: true,
        size: 0.97,
        sizes: { kit: { w: 400, h: 860 }, original: { w: 410, h: 860 } },
        render: "kit-default-light.webp",
      },
      {
        state: "open",
        variant: "phone",
        score: 0,
        structure: 0,
        colour: 0,
        reached: false,
        note: "No section toggle",
      },
    ],
    missing: [{ state: "hover", variant: "dark", reason: "no screenshot" }],
    size: 0.97,
  },
};
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "kesai-verify-"));

describe("results file", () => {
  test("validates against the contract, with the original and scores as 0–1", () => {
    const file = verificationFile(kit, recordedOriginal(part));
    const parsed = verificationFileSchema.parse(file);
    expect(parsed.visual?.score).toBe(0.81);
    expect(parsed.original?.behaviour.passed).toBe(7);
    expect(parsed.behaviour.checks[0]).toEqual({
      id: "open-focuses-input",
      pass: true,
      kind: "keyboard",
    });
    expect(parsed.original?.behaviour.checks[0]?.kind).toBe("keyboard");
    expect("runs" in parsed).toBe(false);
    expect(parsed.kitHash).toBe(HASH);
    expect(parsed.origin).toBe("live");
    expect(parsed.original?.origin).toBe("recorded");
  });

  test("renders list only reached states; the unreached and missing ones stay in runs", () => {
    const dir = tmp();
    const file = writeResults(part, { kit }, dir, HASH);
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    const parsed = verificationFileSchema.parse(raw);
    expect(parsed.renders).toEqual([
      {
        state: "default",
        variant: "light",
        key: path.relative(
          path.resolve(import.meta.dir, "..", "..", ".."),
          path.join(dir, "twenty", "command-menu", "kit-default-light.webp"),
        ),
      },
    ]);
    expect(parsed.visual?.perState[1]).toEqual({
      state: "open",
      variant: "phone",
      score: 0,
      reached: false,
      note: "No section toggle",
    });
    expect(parsed.visual?.missing).toEqual([
      { state: "hover", variant: "dark", why: "no screenshot" },
    ]);
    expect(parsed.visual?.size?.score).toBe(0.97);
    expect(parsed.visual?.size?.perState[0]?.original).toEqual({ w: 410, h: 860 });
    expect(parsed.behaviour.checks.every((c) => c.kind === "keyboard")).toBe(true);
    const run = raw.runs[0] as Run;
    expect(run.visual?.perState[1]).toMatchObject({ reached: false, note: "No section toggle" });
    expect(run.visual?.missing).toHaveLength(1);
  });

  test("a --no-visual kit run is refused as results", () => {
    expect(() => writeResults(part, { kit: { ...kit, visual: null } }, tmp(), HASH)).toThrow(
      /--no-visual/,
    );
  });

  test("re-running only the original never reuses a kit run of another kit", () => {
    const dir = tmp();
    writeResults(part, { kit }, dir, HASH);
    const original = recordedOriginal(part);
    // Same kit: the stored kit run is kept.
    expect(() => writeResults(part, { original }, dir, HASH)).not.toThrow();
    // The kit changed since: refused, the file is left as it was.
    const other = `kh1:sha256:${"b".repeat(64)}`;
    expect(() => writeResults(part, { original }, dir, other)).toThrow(/re-run the kit/);
    // A stored kit run with no hash can't be tied to any kit.
    const noHash = { ...kit, kitHash: undefined };
    const dir2 = tmp();
    writeResults(part, { kit: noHash }, dir2, HASH);
    expect(() => writeResults(part, { original }, dir2, HASH)).toThrow(/unhashed/);
  });

  test("the original's recorded axe rules become failing checks; kit-only axe ids pass on it", () => {
    const dialog = {
      ...part,
      axe: { rules: [{ id: "aria-dialog-name", impact: "serious", help: "Dialogs need a name" }] },
    };
    const original = recordedOriginal(dialog);
    expect(original.behaviour.checks.at(-1)).toMatchObject({ id: "aria-dialog-name", pass: false });
    const withNew: Run = {
      ...kit,
      behaviour: {
        ...kit.behaviour,
        passed: 9,
        total: 10,
        checks: [...kit.behaviour.checks, { id: "color-contrast", pass: false, note: "New: …" }],
      },
    };
    const file = verificationFileSchema.parse(verificationFile(withNew, original));
    const o = file.original?.behaviour.checks ?? [];
    expect(o.find((c) => c.id === "color-contrast")).toMatchObject({ pass: true });
    expect(o.find((c) => c.id === "aria-dialog-name")).toMatchObject({ pass: false });
    expect(file.original?.behaviour.total).toBe(11);
  });

  test("an original run alone is kept until a kit run arrives, then merged", () => {
    const dir = tmp();
    const file = writeResults(part, { original: recordedOriginal(part) }, dir, HASH);
    expect(JSON.parse(fs.readFileSync(file, "utf8")).runs).toHaveLength(1);
    writeResults(part, { kit }, dir, HASH);
    const merged = verificationFileSchema.parse(JSON.parse(fs.readFileSync(file, "utf8")));
    expect(merged.original?.behaviour.total).toBe(9);
    expect(merged.behaviour.passed).toBe(9);
  });

  test("the committed portable spec is in step with the suite", () => {
    expect(fs.readFileSync(generatedPath("twenty", "command-menu"), "utf8")).toBe(
      generateSpec(part),
    );
  });
});

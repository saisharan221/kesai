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
const kit: Run = {
  against: "kit",
  url: "http://localhost:5173/",
  checkedAt: "2026-12-06T20:00:00.000Z",
  behaviour: {
    passed: 9,
    total: 9,
    checks: part.checks.map((c) => ({ id: c.id, pass: true, observed: { raw: true } })),
  },
  visual: {
    score: 81,
    perState: [
      { state: "default", variant: "light", score: 84, structure: 0.9, colour: 0.98 },
      { state: "open", variant: "phone", score: 0, structure: 0, colour: 0, skipped: "no toggle" },
    ],
  },
};

describe("results file", () => {
  test("validates against the contract, with the original and scores as 0–1", () => {
    const file = verificationFile(kit, recordedOriginal(part));
    const parsed = verificationFileSchema.parse(file);
    expect(parsed.visual?.score).toBe(0.81);
    expect(parsed.original?.behaviour.passed).toBe(7);
    expect(parsed.behaviour.checks[0]).toEqual({ id: "open-focuses-input", pass: true });
    expect("runs" in parsed).toBe(false);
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
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kesai-verify-"));
    const file = writeResults(part, { original: recordedOriginal(part) }, dir);
    expect(JSON.parse(fs.readFileSync(file, "utf8")).runs).toHaveLength(1);
    writeResults(part, { kit }, dir);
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

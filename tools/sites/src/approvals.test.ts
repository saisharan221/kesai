// `bun run review`: the shortlist is real, nothing is ticked for anyone, and a decision only reaches
// site.json when the whole checklist came from the reviewer and the gate agrees.
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { REVIEW_CHECKLIST_KEYS } from "@cc/core/sites";
import shortlist from "../shortlist.json";
import {
  Approvals,
  type Decision,
  evidence,
  installableParts,
  Refused,
  reviewQueue,
  statements,
} from "./approvals.ts";
import { loadSite, siteFile } from "./content.ts";
import { CONTENT_DIR, LICENCES_DIR } from "./paths.ts";
import { createReview } from "./review.ts";

const parts = installableParts();
const ID = "umami/date-filter";
const NOW = new Date("2026-12-30T08:00:00.000Z");
const approve = (ticked: readonly string[] = REVIEW_CHECKLIST_KEYS): Decision => ({
  action: "approve",
  id: ID,
  by: "reviewer",
  ticked: [...ticked],
});

describe("the parts to go through", () => {
  it("shortlists parts that can be installed, each once", () => {
    expect(shortlist.filter((id) => !parts.has(id))).toEqual([]);
    expect(new Set(shortlist).size).toBe(shortlist.length);
  });

  it("starts with the shortlist, and can go on with one product or all of them", () => {
    expect(reviewQueue(shortlist, parts)).toEqual(shortlist);
    const all = reviewQueue(shortlist, parts, { all: true });
    expect(all.slice(0, shortlist.length)).toEqual(shortlist);
    expect([...all].sort()).toEqual([...parts.keys()].sort());
    const umami = reviewQueue(shortlist, parts, { site: "umami" });
    expect(umami.length).toBeGreaterThan(5);
    expect(umami.every((id) => id.startsWith("umami/"))).toBe(true);
  });

  it("has evidence and a plain statement for every check of every part", () => {
    for (const [id, found] of parts) {
      const says = statements(found);
      expect(Object.keys(says).sort()).toEqual([...REVIEW_CHECKLIST_KEYS].sort());
      expect(Object.values(says).filter((s) => /undefined|\?/.test(s))).toEqual([]);
      expect(evidence(id, found).keyboard.length).toBeGreaterThan(0);
    }
  });
});

describe("a decision", () => {
  let dir: string;
  let content: string;
  let file: string;
  let before: string;
  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "kesai-review-"));
    content = path.join(dir, "content");
    fs.cpSync(path.join(CONTENT_DIR, "umami"), path.join(content, "umami"), { recursive: true });
    fs.cpSync(LICENCES_DIR, path.join(dir, "licences"), { recursive: true });
    file = siteFile("umami", content);
    before = fs.readFileSync(file, "utf8");
  });
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));
  const part = () =>
    loadSite("umami", content)
      .screens.flatMap((s) => s.parts)
      .find((p) => p.slug === "date-filter");

  it("is refused until all 13 are ticked, and the file stays as it was", async () => {
    const approvals = new Approvals(content);
    const some = REVIEW_CHECKLIST_KEYS.slice(1);
    await expect(approvals.decide(approve(some), NOW)).rejects.toThrow("type-correct");
    await expect(approvals.decide(approve([]), NOW)).rejects.toBeInstanceOf(Refused);
    expect(fs.readFileSync(file, "utf8")).toBe(before);
  });

  it("signs with the reviewer's name and time, and undo puts back the same file", async () => {
    const approvals = new Approvals(content);
    const item = await approvals.decide(approve(), NOW);
    expect(item).toMatchObject({ id: ID, status: "approved", by: "reviewer" });
    expect(part()?.review).toEqual({
      checklist: Object.fromEntries(REVIEW_CHECKLIST_KEYS.map((k) => [k, true])),
      by: "reviewer",
      at: NOW.toISOString(),
    });
    await approvals.decide({ action: "undo", id: ID });
    expect(fs.readFileSync(file, "utf8")).toBe(before);
  });

  it("does not approve a part the gate refuses", async () => {
    const empty = path.join(dir, "no-verification");
    fs.mkdirSync(empty, { recursive: true });
    const approvals = new Approvals(content, { verify: empty });
    await expect(approvals.decide(approve(), NOW)).rejects.toThrow("needs a verification run");
    expect(fs.readFileSync(file, "utf8")).toBe(before);
  });

  it("keeps the note of a part left for later or hidden, and never hides a site's cover", async () => {
    const approvals = new Approvals(content);
    await approvals.decide({ action: "draft", id: ID, note: "The phone picture is cut off." });
    expect(part()).toMatchObject({
      status: "draft",
      review: { note: "The phone picture is cut off." },
    });
    await approvals.decide({ action: "hide", id: ID, note: "Too close to a plain select." });
    expect(part()?.status).toBe("hidden");
    await approvals.decide({ action: "undo", id: ID });
    expect(fs.readFileSync(file, "utf8")).toBe(before);
    const cover = loadSite("umami", content).hero?.split("/")[1];
    await expect(
      approvals.decide({ action: "hide", id: `umami/${cover}`, note: "No." }),
    ).rejects.toThrow("is the cover of Umami");
  });
});

describe("the local page", () => {
  const review = createReview([ID]);
  const post = (headers: Record<string, string>) =>
    review.fetch(
      new Request("http://localhost:3425/api/decide", {
        method: "POST",
        headers,
        body: JSON.stringify(approve([])),
      }),
    );

  it("shows what the files say, not what was decided before", async () => {
    const status = (to: "draft" | "approved" | "hidden") => {
      const found = parts.get(ID);
      if (!found) throw new Error(`${ID} is gone`);
      return new Map([[ID, { ...found, part: { ...found.part, status: to } }]]);
    };
    let now = status("draft");
    const page = createReview([ID], new Approvals(), () => now);
    const queue = async () =>
      (await page.fetch(new Request("http://localhost:3425/api/queue"))).json();
    expect(await queue()).toMatchObject([{ id: ID, status: "draft" }]);
    now = status("hidden");
    expect(await queue()).toMatchObject([{ id: ID, status: "hidden" }]);
    now = new Map();
    expect(await queue()).toEqual([]);
  });

  it("takes decisions only from itself", async () => {
    const type = { "content-type": "application/json" };
    expect((await post({ ...type, origin: "https://example.com" })).status).toBe(404);
    expect((await post({ ...type, origin: "null" })).status).toBe(404);
    expect((await post({ ...type })).status).toBe(404);
    expect(
      (await post({ "content-type": "text/plain", origin: "http://localhost:3425" })).status,
    ).toBe(404);
    const refused = await post({ ...type, origin: "http://localhost:3425" });
    expect(refused.status).toBe(409);
    expect((await refused.json()).reasons[0]).toContain("Not ticked yet");
  });

  it("shows the original and the installed part, and nothing outside the list", async () => {
    const get = (url: string) => review.fetch(new Request(`http://localhost:3425${url}`));
    const query = `id=${encodeURIComponent(ID)}&state=default&variant=light`;
    for (const of of ["original", "installed", "screen"]) {
      const res = await get(`/picture?${query}&of=${of}`);
      expect(res.headers.get("content-type")).toBe("image/webp");
      expect(Number(res.headers.get("x-width"))).toBeGreaterThan(100);
    }
    expect((await get("/api/part?id=umami%2Fpages-table")).status).toBe(409);
    expect((await get("/demo/..%2f..%2fpackage.json")).status).toBe(404);
  });
});

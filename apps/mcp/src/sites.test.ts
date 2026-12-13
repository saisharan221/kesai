// MCP site tools end to end: real Hono routing and Streamable HTTP transport, in-memory catalog
// and sites, so visibility rules (approved only, archived hidden) are tested through the wire.
import { describe, expect, test } from "bun:test";
import { createApp } from "./app.ts";
import { createMemorySites, emptySites, findPart, type PartRecord, partUrl } from "./sites.ts";
import { fakeFetch, fixtureCatalog, TEST_ENV } from "./testing.ts";

const part = (
  id: string,
  extra: Partial<PartRecord> & { status: "draft" | "approved" | "hidden" },
): PartRecord & { status: "draft" | "approved" | "hidden" } => {
  const [siteSlug = "", screenSlug = "", slug = ""] = id.split("/");
  return {
    id,
    siteSlug,
    screenSlug,
    slug,
    label: slug,
    componentType: "dialog",
    builtWith: null,
    notes: null,
    matches: [],
    legacy: false,
    ...extra,
  };
};

export function fixtureSites() {
  return createMemorySites({
    sites: [
      {
        slug: "grafana",
        name: "Grafana",
        url: "https://play.grafana.org",
        category: "observability",
        summary: "Open-source dashboards.",
        ossAlternativeTo: "Datadog",
        builtWith: [
          {
            name: "@grafana/ui",
            tag: "confirmed",
            url: "https://github.com/grafana/grafana",
            note: null,
          },
        ],
      },
      {
        slug: "gone",
        name: "Taken down",
        url: "https://gone.example",
        category: "social",
        summary: "Archived after a takedown request.",
        ossAlternativeTo: null,
        builtWith: [],
        archived: true,
      },
    ],
    screens: [
      {
        id: "grafana/dashboard",
        siteSlug: "grafana",
        slug: "dashboard",
        title: "Dashboard",
        imageLight: "sites/grafana/dashboard-light-abc.webp",
        imageDark: "sites/grafana/dashboard-dark-abc.webp",
        sourceUrl: "https://play.grafana.org/d/x",
        capturedAt: "2026-12-01T00:00:00.000Z",
      },
    ],
    parts: [
      part("grafana/dashboard/settings", {
        status: "approved",
        label: "Settings dialog",
        componentType: "dialog",
        crop: "sites/grafana/dashboard-settings-crop-light-abc.webp",
        notes: "Dark modal with a footer bar.",
        builtWith: {
          name: "@grafana/ui Modal",
          tag: "confirmed",
          url: "https://github.com/grafana/grafana/blob/main/packages/grafana-ui/src/components/Modal/Modal.tsx",
          note: null,
        },
        matches: [
          { id: "mui/dialog", score: 0.9 },
          { id: "deleted/dialog", score: 0.95 },
          { id: "shadcn/dialog", score: 0.8 },
        ],
      }),
      part("grafana/dashboard/draft-thing", { status: "draft", label: "Draft thing" }),
      part("grafana/dashboard/weak", { status: "hidden", label: "Weak match" }),
      part("gone/home/dialog", { status: "approved", matches: [{ id: "mui/dialog", score: 1 }] }),
    ],
  });
}

const ACCEPT = "application/json, text/event-stream";

function setup(sites = fixtureSites) {
  const app = createApp({
    catalog: () => fixtureCatalog(),
    sites: () => sites(),
    fetch: fakeFetch().fetch,
  });
  let id = 1;
  return async (name: string, args: Record<string, unknown> = {}) => {
    const res = await app.request(
      "/mcp",
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: ACCEPT },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: id++,
          method: "tools/call",
          params: { name, arguments: args },
        }),
      },
      TEST_ENV,
    );
    expect(res.status).toBe(200);
    // biome-ignore lint/suspicious/noExplicitAny: structured tool output.
    const body = (await res.json()) as any;
    return body.result as {
      isError?: boolean;
      content: { text: string }[];
      // biome-ignore lint/suspicious/noExplicitAny: structured tool output.
      structuredContent?: any;
    };
  };
}

describe("get_site", () => {
  test("lists live sites only", async () => {
    const call = setup();
    const res = await call("get_site");
    expect(res.structuredContent.sites.map((s: { slug: string }) => s.slug)).toEqual(["grafana"]);
    expect(res.structuredContent.sites[0].kesaiUrl).toBe("https://kesai.test/sites/grafana");
  });

  test("returns approved parts with live matches, evidence and credit", async () => {
    const call = setup();
    const res = await call("get_site", { slug: "grafana" });
    const data = res.structuredContent;
    expect(data.parts.map((p: { label: string }) => p.label)).toEqual(["Settings dialog"]);
    const [settings] = data.parts;
    expect(settings.matches.map((m: { id: string }) => m.id)).toEqual([
      "mui/dialog",
      "shadcn/dialog",
    ]);
    expect(settings.matches[0]).toMatchObject({
      library: "MUI",
      installCmd: "npm i @mui/material",
      imageLight: "https://previews.test/mui/cards/dialog-light.webp",
      imageDark: "https://previews.test/mui/cards/dialog-dark.webp",
      kesaiUrl: "https://kesai.test/c/mui/dialog",
    });
    expect(settings.matches[1]).toMatchObject({
      id: "shadcn/dialog",
      imageLight: null,
      imageDark: null,
    });
    expect(settings.builtWith).toMatchObject({ name: "@grafana/ui Modal", evidence: "Confirmed" });
    expect(settings.kesaiUrl).toBe("https://kesai.test/sites/grafana?part=dashboard%2Fsettings");
    expect(data.screens[0].image).toBe(
      "https://previews.test/sites/grafana/dashboard-light-abc.webp",
    );
    expect(data.screens[0].imageDark).toBe(
      "https://previews.test/sites/grafana/dashboard-dark-abc.webp",
    );
    expect(data.credit).toContain("https://play.grafana.org");
    expect(settings.image).toBe(
      "https://previews.test/sites/grafana/dashboard-settings-crop-light-abc.webp",
    );
    expect(res.content[0]?.text).toContain("**Settings dialog**");
    expect(res.content[0]?.text).toContain(
      "[img](https://previews.test/mui/cards/dialog-light.webp)",
    );
  });

  test("hides archived sites and errors on unknown ones with available slugs inline", async () => {
    const call = setup();
    const gone = await call("get_site", { slug: "gone" });
    expect(gone.isError).toBe(true);
    expect(gone.content[0]?.text).toContain("Available sites: `grafana`");
    expect(gone.content[0]?.text).not.toContain("Available sites: `gone`");

    const unknown = await call("get_site", { slug: "sana" });
    expect(unknown.isError).toBe(true);
    expect(unknown.content[0]?.text).toContain("No site `sana` on Kesai.");
    expect(unknown.content[0]?.text).toContain("Available sites: `grafana`");

    const bad = await call("get_site", { slug: "Not A Slug" });
    expect(bad.isError).toBe(true);
    expect(bad.content[0]?.text).toContain("get_site without arguments");
    expect(bad.content[0]?.text).not.toContain("grafana");
  });

  test("site lookup errors only suggest published teardowns, never reference-only sites", async () => {
    const call = setup(() =>
      createMemorySites({
        sites: ["plane", "twenty"].map((slug) => ({
          slug,
          name: slug,
          url: `https://${slug}.example`,
          category: "productivity",
          summary: "Reference only",
          ossAlternativeTo: null,
          builtWith: [],
        })),
        screens: [],
        parts: [
          part("plane/home/badge", { status: "approved", legacy: true }),
          part("twenty/home/table", { status: "draft" }),
        ],
      }),
    );
    const list = await call("get_site");
    expect(list.structuredContent.sites).toEqual([]);
    for (const result of [
      await call("get_site", { slug: "gitlab" }),
      await call("find_components_like", { site: "plane", type: "badge" }),
    ]) {
      expect(result.isError).toBe(true);
      expect(result.content[0]?.text).not.toContain("Available sites:");
      expect(result.content[0]?.text).toContain("No site teardowns are published yet.");
      expect(result.content[0]?.text).toContain("compare_components");
    }
    expect(list.content[0]?.text).toContain("find_references");
  });

  test("handles empty published site catalog when slug is unknown", async () => {
    const call = setup(() => createMemorySites({ sites: [], screens: [], parts: [] }));
    const res = await call("get_site", { slug: "sana" });
    expect(res.isError).toBe(true);
    expect(res.content[0]?.text).toContain("No site `sana` on Kesai.");
    expect(res.content[0]?.text).toContain("No site teardowns are published yet.");
    expect(res.content[0]?.text).not.toContain("Available sites:");
  });
});

describe("find_components_like", () => {
  test("site + part returns matches and a ready prompt", async () => {
    const call = setup();
    const res = await call("find_components_like", {
      site: "grafana",
      part: "settings dialog",
    });
    const [view] = res.structuredContent.parts;
    expect(view.matches[0].id).toBe("mui/dialog");
    expect(view.matches[0].imageLight).toBe("https://previews.test/mui/cards/dialog-light.webp");
    expect(view.matches[0].imageDark).toBe("https://previews.test/mui/cards/dialog-dark.webp");
    expect(view.prompt).toContain('Build a dialog component like the "Settings dialog" in Grafana');
    expect(view.prompt).toContain("Install: npm i @mui/material");
    expect(res.content[0]?.text).toContain("Prompt:");
  });

  test("type finds parts across live sites only", async () => {
    const call = setup();
    const res = await call("find_components_like", { type: "Dialog" });
    expect(res.structuredContent.type).toBe("dialog");
    expect(res.structuredContent.parts.map((p: { id: string }) => p.id)).toEqual([
      "grafana/dashboard/settings",
    ]);
  });

  test("explains what is missing instead of guessing", async () => {
    const call = setup();
    expect((await call("find_components_like", {})).isError).toBe(true);
    const unknownSite = await call("find_components_like", { site: "sana" });
    expect(unknownSite.isError).toBe(true);
    expect(unknownSite.content[0]?.text).toContain("Available sites: `grafana`");
    expect(unknownSite.content[0]?.text).not.toContain("`gone`");
    const unknown = await call("find_components_like", { site: "grafana", part: "nope" });
    expect(unknown.isError).toBe(true);
    expect(unknown.content[0]?.text).toContain("dashboard/settings");
    const none = await call("find_components_like", { type: "kanban" });
    expect(none.content[0]?.text).toContain("No site part of type `kanban`");
  });

  test("says so when no database is configured", async () => {
    const call = setup(() => emptySites);
    const res = await call("find_components_like", { type: "dialog" });
    expect(res.structuredContent.dbConfigured).toBe(false);
  });
});

describe("helpers", () => {
  const parts = [
    part("s/home/time-range", { status: "approved", label: "Time range picker" }),
    part("s/home/menu", { status: "approved", label: "Side menu" }),
  ];
  test("findPart accepts screen/part, slug or label words", () => {
    expect(findPart(parts, "home/menu")?.slug).toBe("menu");
    expect(findPart(parts, "time-range")?.slug).toBe("time-range");
    expect(findPart(parts, "range picker")?.slug).toBe("time-range");
    expect(findPart(parts, "calendar")).toBeUndefined();
  });

  test("partUrl deep-links the part", () => {
    expect(partUrl("https://kesai.dev/", { siteSlug: "a", screenSlug: "b", slug: "c" })).toBe(
      "https://kesai.dev/sites/a?part=b%2Fc",
    );
  });
});

describe("Sites v2 fields", () => {
  const SHA = "0123456789abcdef0123456789abcdef01234567";
  const FILE = "packages/twenty-front/src/modules/ui/layout/modal/components/Modal.tsx";
  const twenty = () =>
    createMemorySites({
      sites: [
        {
          slug: "twenty",
          name: "Twenty",
          url: "https://twenty.com",
          category: "productivity",
          summary: "Open-source CRM.",
          ossAlternativeTo: "Salesforce",
          builtWith: [],
          captureMethod: "self-hosted",
          licence: "AGPL-3.0",
          repo: "https://github.com/twentyhq/twenty",
          version: { tag: "v0.40.0", commit: SHA },
        },
      ],
      screens: [],
      parts: [
        part("twenty/people/modal", {
          status: "approved",
          label: "Delete modal",
          source: {
            path: FILE,
            line: 12,
            component: "Modal",
            url: `https://github.com/twentyhq/twenty/blob/${SHA}/${FILE}#L12`,
          },
          states: [
            {
              state: "default",
              variants: ["light"],
              crops: {
                light: {
                  key: "sites/twenty/people-modal-default-light-abc.webp",
                  width: 400,
                  height: 300,
                  tone: "#ffffff",
                },
              },
            },
            { state: "focus", variants: ["light"] },
          ],
          gate: { pass: true, failures: [], checkedAt: "2026-12-06T09:00:00.000Z" },
          reviewedBy: "keenan",
          reviewedAt: "2026-12-06T09:00:00.000Z",
          matches: [
            { id: "mui/dialog", score: 0.9 },
            {
              id: "shadcn/dialog",
              score: 0.6,
              grade: "close",
              diff: { same: ["Focus-trapped modal"], missing: ["Danger footer"], differs: [] },
            },
          ],
        }),
        part("twenty/people/editor", {
          status: "approved",
          label: "Field editor",
          noMatch: { reason: "No catalogued dialog edits a typed record field in place." },
          matches: [{ id: "mui/dialog", score: 0.9 }],
        }),
      ],
    });

  test("get_site carries licence, the copy verdict, source, states and graded matches", async () => {
    const call = setup(twenty);
    const res = await call("get_site", { slug: "twenty" });
    const data = res.structuredContent;
    expect(data.source).toMatchObject({
      licence: "AGPL-3.0",
      captureMethod: "self-hosted",
      canCopyIntoClosedSource: false,
      version: { tag: "v0.40.0", commit: SHA },
    });
    const [modal, editor] = data.parts;
    expect(modal.source.component).toBe("Modal");
    expect(modal.states.map((s: { state: string }) => s.state)).toEqual(["default", "focus"]);
    expect(modal.reviewed).toEqual({ by: "keenan", at: "2026-12-06T09:00:00.000Z" });
    expect(modal.states[0].images).toEqual({
      light: "https://previews.test/sites/twenty/people-modal-default-light-abc.webp",
    });
    expect(modal.states[1].images).toEqual({});
    expect(modal.gate).toEqual({ pass: true, failures: [] });
    // Reviewed grades outrank raw similarity.
    expect(modal.matches.map((m: { id: string; grade: string | null }) => [m.id, m.grade])).toEqual(
      [
        ["shadcn/dialog", "close"],
        ["mui/dialog", null],
      ],
    );
    expect(modal.matches[0].diff.missing).toEqual(["Danger footer"]);
    expect(editor.matches).toEqual([]);
    expect(editor.noMatch.reason).toContain("typed record field");
    expect(res.content[0]?.text).toContain("do not copy into closed source");
    expect(res.content[0]?.text).toContain("No installable match");
  });

  test("the prompt names the source, the licence verdict, the states and the gaps", async () => {
    const call = setup(twenty);
    const res = await call("find_components_like", {
      site: "twenty",
      part: "delete modal",
    });
    const { prompt } = res.structuredContent.parts[0];
    expect(prompt).toContain(`Twenty renders it with Modal in ${FILE}:12 at v0.40.0`);
    expect(prompt).toContain("do not copy its code into a closed-source project");
    expect(prompt).toContain("States to support: default; focus.");
    expect(prompt).toContain("a close match");
    expect(prompt).toContain("It lacks, so add: Danger footer.");
    const none = await call("find_components_like", {
      site: "twenty",
      part: "field editor",
    });
    expect(none.structuredContent.parts[0].prompt).toContain("No installable component is close");
    expect(none.content[0]?.text).not.toContain("Closest components");
  });
});

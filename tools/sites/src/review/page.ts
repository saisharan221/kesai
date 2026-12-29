// The page of `bun run review`: one part at a time, the evidence for each check next to its box.
// Everything is built from DOM nodes, so text from the content can never turn into markup.
import { KIT_PHONE_VIEWPORT_H, KIT_PHONE_WIDTH, type KitRect, kitFrame } from "@cc/core/kit-frame";
import type { PartState, ReviewChecklistKey, ScreenVariant } from "@cc/core/sites";
import type { Decision, Evidence, QueueItem } from "../approvals.ts";

type Child = Node | string | null | false | undefined;
type Props = Record<string, string | number | boolean | ((e: Event) => void) | undefined>;

/** A DOM node: `on…` props are listeners, the rest attributes. */
function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: (Child | Child[])[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (typeof value === "function") el.addEventListener(name.slice(2), value);
    else if (value === true) el.setAttribute(name, "");
    else if (value !== false && value !== undefined) el.setAttribute(name, String(value));
  }
  el.append(...children.flat().filter((c): c is Node | string => Boolean(c)));
  return el;
}
const link = (href: string, text: string) =>
  h("a", { href, target: "_blank", rel: "noreferrer" }, text);

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing`);
  return el as T;
}
const main = byId<HTMLElement>("main");
const bar = byId<HTMLDivElement>("bar");
const pick = byId<HTMLSelectElement>("pick");

const PICTURE: ReviewChecklistKey[] = [
  "type-correct",
  "box-tight",
  "states-seen",
  "no-personal-data",
  "seed-fictional",
];
const KEYS: ReviewChecklistKey[] = ["a11y-tried"];
const SOURCE: ReviewChecklistKey[] = ["source-opened", "built-with-sourced", "licence-right"];
const NOTES: ReviewChecklistKey[] = ["specs-sane", "notes-mechanism"];
const SIMILAR: ReviewChecklistKey[] = ["grades-honest", "diff-concrete"];
const ALL = [...PICTURE, ...KEYS, ...SOURCE, ...NOTES, ...SIMILAR];

const VARIANT_NAMES: Record<ScreenVariant, string> = {
  light: "Light",
  dark: "Dark",
  phone: "Phone",
};
const GRADE_NAMES: Record<string, string> = {
  exact: "Exact: you could ship it as it is",
  close: "Close: the same component, with gaps you could fill in an hour",
  adapt: "Adapt: a starting point that needs real work",
};
/** "mutedText" → "Muted text" */
const sentence = (name: string) => {
  const words = name.replace(/([a-z])([A-Z])/g, (_, a, b) => `${a} ${b.toLowerCase()}`);
  return words.charAt(0).toUpperCase() + words.slice(1);
};

let queue: QueueItem[] = [];
let part: Evidence | null = null;
/** What this person ticked so far, per part; nothing starts ticked. */
const ticks = new Map<string, Set<ReviewChecklistKey>>();
let look: { state: PartState; variant: ScreenVariant } = { state: "default", variant: "light" };
let last: QueueItem | null = null;
let problems: string[] = [];
/** What is being typed about a part that isn't ready, or null when nobody was asked. */
let why: string | null = null;

const NAME = "kesai-reviewer";
const reviewer = () => localStorage.getItem(NAME) ?? "";
const decided = (q: QueueItem) => q.status !== "draft";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error("refused"), { reasons: data.reasons ?? [] });
  return data as T;
}

async function decide(decision: Decision) {
  try {
    const done = await api<{ item: QueueItem; queue: QueueItem[] }>("/api/decide", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(decision),
    });
    queue = done.queue;
    problems = [];
    why = null;
    if (decision.action === "undo") {
      last = null;
      await open(decision.id);
      return;
    }
    last = done.item;
    const at = queue.findIndex((q) => q.id === decision.id);
    const next = [...queue.slice(at + 1), ...queue.slice(0, at)].find(
      (q) => !decided(q) && !q.note,
    );
    await open(next?.id ?? null);
  } catch (error) {
    problems = (error as { reasons?: string[] }).reasons ?? [String(error)];
    drawBar();
  }
}

/** The boxes to tick for one group of evidence. */
function checks(keys: ReviewChecklistKey[]) {
  const shown = part;
  if (!shown) return null;
  const ticked = ticks.get(shown.id) ?? new Set<ReviewChecklistKey>();
  ticks.set(shown.id, ticked);
  return h(
    "div",
    { class: "checks" },
    keys.map((key) => {
      const box = h("input", {
        type: "checkbox",
        id: `check-${key}`,
        onchange: () => {
          if (box.checked) ticked.add(key);
          else ticked.delete(key);
          drawBar();
        },
      });
      box.checked = ticked.has(key);
      return h(
        "label",
        { class: "check", for: `check-${key}` },
        box,
        h("b", {}, shown.checks[key].says),
        h("small", {}, shown.checks[key].rule),
      );
    }),
  );
}

const url = (of: string, p: Evidence) =>
  `/picture?${new URLSearchParams({ id: p.id, of, state: look.state, variant: look.variant })}`;

/** Load a picture at the size people see it, and say where the part is on it (whole screens). */
async function show(img: HTMLImageElement, src: string): Promise<Record<string, number> | null> {
  const res = await fetch(src);
  if (!res.ok) {
    img.replaceWith(h("p", {}, "There is no picture of this."));
    return null;
  }
  img.width = Number(res.headers.get("x-width"));
  img.src = URL.createObjectURL(await res.blob());
  img.addEventListener("load", () => URL.revokeObjectURL(img.src), { once: true });
  return JSON.parse(res.headers.get("x-box") ?? "null");
}

function drawPicture(p: Evidence, box: HTMLElement) {
  const at = p.states.find((s) => s.state === look.state) ?? p.states[0];
  const variants = at?.variants ?? [];
  const score = p.match.find((m) => m.state === look.state && m.variant === look.variant)?.score;
  const shot = (of: "original" | "installed", caption: string) => {
    const img = h("img", { class: "shot", alt: caption });
    void show(img, url(of, p));
    return h("figure", {}, h("figcaption", {}, caption), img);
  };
  const whole = h(
    "details",
    {},
    h("summary", {}, `Show it on the whole screen, “${p.screenTitle}”`),
  );
  whole.addEventListener("toggle", async () => {
    if (!whole.open || whole.querySelector(".whole")) return;
    const img = h("img", { class: "shot", alt: p.screenTitle });
    const mark = h("span");
    whole.append(h("div", { class: "whole" }, img, mark));
    const box = await show(img, url("screen", p));
    const percent = (n = 0) => `${n * 100}%`;
    if (box) {
      Object.assign(mark.style, {
        left: percent(box.x),
        top: percent(box.y),
        width: percent(box.w),
        height: percent(box.h),
      });
    }
  });
  box.replaceChildren(
    h(
      "div",
      { class: "row" },
      p.states.map((s) =>
        h(
          "button",
          {
            type: "button",
            "aria-pressed": String(s.state === look.state),
            onclick: () => {
              const variant = s.variants.includes(look.variant) ? look.variant : s.variants[0];
              look = { state: s.state, variant: variant ?? "light" };
              redraw(p);
            },
          },
          sentence(s.state),
        ),
      ),
    ),
    h(
      "div",
      { class: "row" },
      variants.map((v) =>
        h(
          "button",
          {
            type: "button",
            "aria-pressed": String(v === look.variant),
            onclick: () => {
              look = { ...look, variant: v };
              redraw(p);
            },
          },
          VARIANT_NAMES[v],
        ),
      ),
    ),
    at?.note ? h("p", { class: "lede" }, `${at.note}.`.replace(/\.\.$/, ".")) : "",
    h(
      "div",
      { class: "pair" },
      shot("original", `The original in ${p.product}`),
      shot(
        "installed",
        score === undefined
          ? "What people install"
          : `What people install, ${Math.round(score * 100)}% the same`,
      ),
    ),
    whole,
  );
}

let stopLive = () => {};

/** The installed part running, cropped to where it says it is. */
function drawLive(p: Evidence, box: HTMLElement) {
  stopLive();
  const phone = look.variant === "phone";
  const viewport = phone
    ? { vw: KIT_PHONE_WIDTH, vh: KIT_PHONE_VIEWPORT_H }
    : { vw: 1440, vh: 900 };
  const params = new URLSearchParams({
    part: p.id,
    theme: look.variant === "dark" ? "dark" : "light",
    ...(look.state === "default" ? {} : { state: look.state }),
  });
  const frame = h("iframe", {
    title: `${p.label}, running`,
    sandbox: "allow-scripts allow-forms",
    src: `/demo/?${params}&embed`,
    width: viewport.vw,
    height: viewport.vh,
  });
  const live = h("div", { class: "live" }, frame);
  const place = (rect: KitRect) => {
    const f = kitFrame(rect, viewport, phone ? "phone" : "desktop");
    const scale = Math.min(f.width, box.clientWidth) / f.w;
    live.style.width = `${f.w * scale}px`;
    live.style.height = `${f.h * scale}px`;
    frame.style.transform = `scale(${scale}) translate(${-f.x}px, ${-f.y}px)`;
  };
  place({ x: 0, y: 0, w: viewport.vw, h: 480 });
  const hear = (e: MessageEvent) => {
    const d = e.data as { source?: string; part?: string; rect?: KitRect } | null;
    if (
      e.source === frame.contentWindow &&
      d?.source === "kesai-kit" &&
      d.part === p.id &&
      d.rect
    ) {
      place(d.rect);
    }
  };
  window.addEventListener("message", hear);
  stopLive = () => window.removeEventListener("message", hear);
  box.replaceChildren(
    live,
    h("p", { class: "lede" }, link(`/demo/?${params}`, "Open it on its own page")),
  );
}

let redraw: (p: Evidence) => void = () => {};

function drawPart(p: Evidence) {
  const picture = h("div");
  const live = h("div");
  redraw = (now) => {
    drawPicture(now, picture);
    drawLive(now, live);
  };
  const passes = (value: boolean | null) =>
    value === null
      ? h("td", {}, "Not run")
      : h("td", { class: value ? "yes" : "no" }, value ? "Works" : "Fails");
  const fact = (name: string, ...value: (Child | Child[])[]) => [
    h("dt", {}, name),
    h("dd", {}, ...value),
  ];
  main.replaceChildren(
    h("h1", {}, p.label),
    h("p", { class: "lede" }, `From ${p.product}. ${p.summary ?? ""}`),
    p.status === "approved" && p.by ? h("p", { class: "lede" }, `Approved by ${p.by}.`) : "",
    p.note ? h("p", { class: "warn" }, `Noted earlier: ${p.note}`) : "",
    h(
      "section",
      {},
      h("h2", {}, "The picture"),
      picture,
      p.seed ? h("p", { class: "lede" }, `The sample data: ${p.seed}`) : "",
      checks(PICTURE),
    ),
    h(
      "section",
      {},
      h("h2", {}, "Try it"),
      h(
        "p",
        { class: "lede" },
        "This is the part people install, running. Use the mouse and the keys.",
      ),
      live,
      h(
        "table",
        {},
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("th", { scope: "col" }, "Check"),
            h("th", { scope: "col" }, `In ${p.product}`),
            h("th", { scope: "col" }, "Installed"),
          ),
        ),
        h(
          "tbody",
          {},
          p.keyboard.map((k) =>
            h(
              "tr",
              {},
              h("td", {}, k.check, k.note ? h("small", {}, `In ${p.product}: ${k.note}`) : ""),
              passes(k.original),
              passes(k.installed),
            ),
          ),
        ),
      ),
      checks(KEYS),
    ),
    h(
      "section",
      {},
      h("h2", {}, "Where it comes from"),
      h(
        "dl",
        {},
        p.source &&
          fact(
            "Source",
            h("p", {}, link(p.source.url, `${p.source.component} in ${p.source.path}`)),
            h("p", {}, `Line ${p.source.line}, at the captured release`),
          ),
        p.builtWith &&
          fact(
            "Built with",
            h(
              "p",
              {},
              p.builtWith.url ? link(p.builtWith.url, p.builtWith.name) : p.builtWith.name,
            ),
            h("p", {}, [sentence(p.builtWith.tag), p.builtWith.note].filter(Boolean).join(". ")),
          ),
        fact(
          `${p.product}'s licence`,
          h("p", {}, link(p.licence.tree, `${p.licence.product}, release ${p.licence.version}`)),
          h("p", {}, p.licence.verdict),
        ),
        fact(
          "What people install",
          h(
            "p",
            {},
            p.licence.ownCode
              ? `${p.product}'s own code, under ${p.licence.installed}`
              : `Written again from scratch, under ${p.licence.installed}`,
          ),
          h("p", {}, p.licence.credit),
        ),
      ),
      checks(SOURCE),
    ),
    h(
      "section",
      {},
      h("h2", {}, "Notes and sizes"),
      h(
        "dl",
        {},
        p.notes && fact("Notes", p.notes),
        p.measured.length > 0 &&
          fact(
            "Measured",
            h(
              "ul",
              {},
              p.measured.map((m) => h("li", {}, sentence(m))),
            ),
          ),
        p.colours.length > 0 &&
          fact(
            "Colours",
            h(
              "div",
              { class: "colours" },
              p.colours.map((c) => {
                const swatch = h("i");
                swatch.style.background = c.value;
                return h("span", {}, swatch, `${sentence(c.name)} ${c.value}`);
              }),
            ),
          ),
      ),
      checks(NOTES),
    ),
    h(
      "section",
      {},
      h("h2", {}, "The closest components in the catalogue"),
      p.noMatch ? h("p", { class: "lede" }, `None is close: ${p.noMatch}`) : "",
      p.matches.map((m) => {
        const lines = (title: string, items: string[]) =>
          items.length > 0 && [
            h("p", {}, title),
            h(
              "ul",
              {},
              items.map((i) => h("li", {}, i)),
            ),
          ];
        return h(
          "div",
          { class: "match" },
          h("h3", {}, link(`https://kesai.dev/c/${m.id}`, m.id)),
          h("p", {}, GRADE_NAMES[m.grade ?? ""] ?? "Not graded"),
          lines("The same", m.same),
          lines("It lacks", m.missing),
          lines("Different", m.differs),
        );
      }),
      checks(SIMILAR),
    ),
  );
  redraw(p);
}

function drawBar() {
  const undo = last
    ? h(
        "button",
        {
          type: "button",
          class: "text",
          onclick: () => last && decide({ action: "undo", id: last.id }),
        },
        "Undo",
      )
    : null;
  const did = last
    ? `${last.label} is ${last.status === "draft" ? "left for later" : last.status}. `
    : "";
  const warn = problems.length > 0 && h("p", { class: "warn", role: "alert" }, problems.join(" "));
  const p = part;
  if (!p) {
    bar.replaceChildren(h("div", { class: "row" }, h("span", { class: "state" }, did), undo));
    return;
  }
  if (why !== null) {
    const text = h("textarea", {
      id: "why",
      maxlength: 300,
      oninput: () => {
        why = text.value;
      },
    });
    text.value = why;
    const send = (action: "draft" | "hide") => decide({ action, id: p.id, note: text.value });
    bar.replaceChildren(
      h("label", { for: "why" }, "What is wrong with it?"),
      text,
      ...(warn ? [warn] : []),
      h(
        "div",
        { class: "row" },
        h(
          "button",
          { type: "button", class: "main", onclick: () => send("draft") },
          "Leave for later",
        ),
        h("button", { type: "button", onclick: () => send("hide") }, "Hide it"),
        h(
          "button",
          {
            type: "button",
            class: "text",
            onclick: () => {
              why = null;
              problems = [];
              drawBar();
            },
          },
          "Cancel",
        ),
      ),
    );
    text.focus();
    return;
  }
  const ticked = ticks.get(p.id) ?? new Set();
  const approved = p.status === "approved";
  const name = h("input", {
    type: "text",
    "aria-label": "Your name or GitHub handle",
    placeholder: "Your name or GitHub handle",
    maxlength: 60,
    autocomplete: "off",
    oninput: () => {
      localStorage.setItem(NAME, name.value.trim());
      approve.disabled = !ready();
    },
  });
  name.value = reviewer();
  const ready = () => ticked.size === ALL.length && reviewer().length > 1;
  const approve = h(
    "button",
    {
      type: "button",
      class: "main",
      onclick: () =>
        decide({
          action: "approve",
          id: p.id,
          by: reviewer(),
          ticked: ALL.filter((k) => ticked.has(k)),
        }),
    },
    "Approve",
  );
  approve.disabled = !ready();
  bar.replaceChildren(
    ...(warn ? [warn] : []),
    h(
      "div",
      { class: "row" },
      h(
        "span",
        { class: "state", "aria-live": "polite" },
        did,
        approved ? "This one is approved." : `${ticked.size} of ${ALL.length} ticked`,
      ),
      undo,
      !approved && name,
      !approved &&
        h(
          "button",
          {
            type: "button",
            onclick: () => {
              why = p.note ?? "";
              drawBar();
            },
          },
          "Not yet",
        ),
      approved
        ? h(
            "button",
            { type: "button", onclick: () => decide({ action: "undo", id: p.id }) },
            "Take back",
          )
        : approve,
    ),
  );
}

function drawEnd() {
  const done = queue.filter((q) => q.status === "approved");
  const open = queue.filter((q) => q.status === "draft");
  const few = (n: number) => `${n} ${n === 1 ? "part" : "parts"}`;
  main.replaceChildren(
    h("h1", {}, open.length ? "Where you are" : "All done"),
    h(
      "p",
      { class: "lede" },
      `${few(done.length)} approved, ${open.length} left. What you approved can be installed from kesai.dev once this is merged.`,
    ),
    ...(done.length
      ? [
          h(
            "ul",
            { class: "done" },
            done.map((q) => h("li", {}, `${q.label} from ${q.product}`)),
          ),
          h(
            "section",
            {},
            h("h2", {}, "Save it"),
            h(
              "pre",
              {},
              [
                "git add tools/sites/content",
                `git commit -m "feat(teardowns): approve ${few(done.length)}"`,
                "git push",
              ].join("\n"),
            ),
          ),
        ]
      : []),
  );
}

const END = "";

async function open(id: string | null) {
  problems = [];
  why = null;
  stopLive();
  part = id ? await api<Evidence>(`/api/part?id=${encodeURIComponent(id)}`) : null;
  if (part) {
    look = {
      state: part.states[0]?.state ?? "default",
      variant: part.states[0]?.variants[0] ?? "light",
    };
  }
  history.replaceState(null, "", part ? `#${part.id}` : "#end");
  document.title = part ? `${part.label}: approve parts` : "Approve parts";
  pick.replaceChildren(
    ...queue.map((q) =>
      h(
        "option",
        { value: q.id },
        `${q.label}, ${q.product}${q.status === "draft" ? (q.note ? " (later)" : "") : ` (${q.status})`}`,
      ),
    ),
    h("option", { value: END }, "Finish"),
  );
  pick.value = part?.id ?? END;
  const approved = queue.filter((q) => q.status === "approved").length;
  byId("count").textContent = `${approved} of ${queue.length} approved`;
  if (part) drawPart(part);
  else drawEnd();
  drawBar();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

function step(by: number) {
  const at = part ? queue.findIndex((q) => q.id === part?.id) : queue.length;
  void open(queue[Math.max(0, at + by)]?.id ?? null);
}
pick.addEventListener("change", () => void open(pick.value || null));
byId("prev").addEventListener("click", () => step(-1));
byId("next").addEventListener("click", () => step(1));

queue = await api<QueueItem[]>("/api/queue");
const asked = decodeURIComponent(location.hash.slice(1));
const first = queue.find((q) => q.id === asked) ?? queue.find((q) => !decided(q)) ?? null;
await open(first?.id ?? null);

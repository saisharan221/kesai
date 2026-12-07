// Fictional data for the local Langfuse: Harbourlight Labs, an invented company, with two made-up
// products. The org, first project, admin and keys come from LANGFUSE_INIT_* (env.sh); everything
// else goes through Langfuse's own public API on this machine. No model is called. Idempotent: ids
// are fixed, so a second run writes the same rows.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

export const ADMIN = {
  email: "ines.marlowe@harbourlight.example",
  password: "kesai-local-Only-1!",
};
export const PROJECT = "kesai-concierge";

const origin = `http://localhost:${process.env.LANGFUSE_PORT ?? 3160}`;
const KEYS = {
  [PROJECT]: ["pk-lf-fake-0000-concierge", "sk-lf-fake-0000-concierge"],
} as const;

async function api(path: string, body: unknown) {
  const [pk, sk] = KEYS[PROJECT];
  const res = await fetch(origin + path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Basic ${Buffer.from(`${pk}:${sk}`).toString("base64")}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok && res.status !== 409) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json().catch(() => null);
}

const sql = (q: string) =>
  execFileSync("docker", [
    "exec",
    "kesai-pg",
    "psql",
    "-U",
    "postgres",
    "-d",
    "langfuse",
    "-qc",
    q,
  ]);

let state = 7;
const rand = () => {
  state = (state * 48271) % 2147483647;
  return state / 2147483647;
};
const pick = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)] as T;

const USERS = [
  "mira.okafor",
  "theo.vance",
  "juniper.hale",
  "soren.adair",
  "lio.fenwick",
  "nadia.quill",
];
const MODELS = ["gpt-4o-mini", "claude-3-5-haiku-20241022", "gpt-4o"];
const FLOWS = [
  {
    name: "answer-guest-question",
    q: "Is late check-out possible on Sunday?",
    a: "Yes. Sunday check-out can move to 1 pm when the room is not booked for that night.",
  },
  {
    name: "plan-day-trip",
    q: "Plan a rainy day near the harbour.",
    a: "Start at the net loft museum, lunch at the covered market, then the tide-clock tour at three.",
  },
  {
    name: "summarise-feedback",
    q: "Summarise this week's room comments.",
    a: "Guests liked the quiet rooms; two reports of a slow shower on the second floor.",
  },
  {
    name: "draft-reply",
    q: "Reply to a guest asking about a cot.",
    a: "We can put a travel cot in the room before you arrive. There is no extra charge.",
  },
];

const hex = (key: string, length: number) =>
  createHash("sha256").update(key).digest("hex").slice(0, length);

/** OTLP/JSON attribute list; objects travel as JSON strings, as Langfuse's SDKs send them. */
const attrs = (o: Record<string, unknown>) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined)
    .map(([key, v]) => ({
      key,
      value:
        Array.isArray(v) && v.every((x) => typeof x === "string")
          ? { arrayValue: { values: v.map((stringValue) => ({ stringValue })) } }
          : { stringValue: typeof v === "string" ? v : JSON.stringify(v) },
    }));

/** Traces go in as OpenTelemetry spans (v4's own write path); scores through the ingestion API. */
async function ingest() {
  const now = Date.now();
  const spans: unknown[] = [];
  const scores: unknown[] = [];
  let n = 0;
  for (let i = 0; i < 90; i++) {
    const flow = FLOWS[i % FLOWS.length] as (typeof FLOWS)[number];
    const traceId = hex(`trace-${i}`, 32);
    const start = now - i * 47 * 60_000 - Math.floor(rand() * 600_000);
    const t = (ms: number) => new Date(start + ms).toISOString();
    const nano = (ms: number) => `${BigInt(start + Math.round(ms)) * 1_000_000n}`;
    const model = pick(MODELS);
    const total = 900 + Math.floor(rand() * 3200);
    const environment = i % 9 === 0 ? "staging" : "production";
    const shared = {
      "langfuse.trace.name": flow.name,
      "user.id": pick(USERS),
      "session.id": `stay-${1000 + (i % 18)}`,
      "langfuse.environment": environment,
      "langfuse.trace.tags": [pick(["web", "kiosk", "sms"]), pick(["en", "fr", "nl"])],
      "langfuse.trace.metadata.property": pick(["Quay House", "Lamp Row", "Saltmarsh Inn"]),
      "langfuse.release": "2026.11.3",
    };
    const id = (key: string) => hex(`${traceId}-${key}`, 16);
    const span = (
      key: string,
      name: string,
      type: string,
      from: number,
      to: number,
      parent: string | null,
      extra: Record<string, unknown> = {},
    ) =>
      spans.push({
        traceId,
        spanId: id(key),
        parentSpanId: parent ? id(parent) : undefined,
        name,
        kind: 1,
        startTimeUnixNano: nano(from),
        endTimeUnixNano: nano(to),
        attributes: attrs({ ...shared, "langfuse.observation.type": type, ...extra }),
      });
    const io = (input: unknown, output: unknown) => ({
      "langfuse.observation.input": input,
      "langfuse.observation.output": output,
    });
    const gen = (
      key: string,
      name: string,
      from: number,
      to: number,
      input: unknown,
      output: unknown,
    ) =>
      span(key, name, "generation", from, to, "root", {
        ...io(input, output),
        "langfuse.observation.model.name": model,
        "langfuse.observation.model.parameters": { temperature: 0.2, max_tokens: 512 },
        "langfuse.observation.completion_start_time": JSON.stringify(t(from + 180)),
        "langfuse.observation.usage_details": {
          input: 400 + Math.floor(rand() * 900),
          output: 60 + Math.floor(rand() * 240),
        },
        "langfuse.observation.cost_details": {
          input: 0.0004 + rand() * 0.002,
          output: 0.0002 + rand() * 0.003,
        },
      });
    const level = (hit: boolean, name: string, message: string) =>
      hit
        ? { "langfuse.observation.level": name, "langfuse.observation.status_message": message }
        : {};
    span("root", "concierge-agent", "agent", 0, total, null, {
      ...io({ question: flow.q }, { answer: flow.a }),
      "langfuse.trace.input": { question: flow.q },
      "langfuse.trace.output": { answer: flow.a },
    });
    gen(
      "route",
      "route-intent",
      20,
      total * 0.18,
      [
        { role: "system", content: "Pick the intent of the guest message." },
        { role: "user", content: flow.q },
      ],
      { intent: flow.name },
    );
    span(
      "retrieve",
      "retrieve-house-notes",
      "retriever",
      total * 0.2,
      total * 0.45,
      "root",
      io(
        { query: flow.q, k: 4 },
        {
          documents: [
            { id: "note-12", title: "Check-out times", score: 0.88 },
            { id: "note-31", title: "Weekend rules", score: 0.74 },
          ],
        },
      ),
    );
    span("embed", "embed-query", "embedding", total * 0.2, total * 0.27, "retrieve");
    span(
      "search",
      "vector-search",
      "tool",
      total * 0.28,
      total * 0.44,
      "retrieve",
      level(i % 11 === 3, "WARNING", "Index replica lagging"),
    );
    gen(
      "answer",
      "write-answer",
      total * 0.47,
      total * 0.93,
      [
        {
          role: "system",
          content: "You are the concierge for Harbourlight's guesthouses. Be brief and exact.",
        },
        { role: "user", content: flow.q },
      ],
      { role: "assistant", content: flow.a },
    );
    span(
      "guard",
      "check-policy",
      "guardrail",
      total * 0.94,
      total - 10,
      "root",
      level(i % 23 === 5, "ERROR", "Policy service timed out"),
    );
    const score = (name: string, value: number | string, dataType: string, comment?: string) =>
      scores.push({
        id: `evt-${n++}`,
        type: "score-create",
        timestamp: t(total),
        body: {
          id: `${traceId}-${name}`,
          traceId,
          name,
          value,
          dataType,
          comment,
          environment,
          timestamp: t(total),
        },
      });
    score("helpfulness", Math.round((0.55 + rand() * 0.45) * 100) / 100, "NUMERIC");
    if (i % 2 === 0)
      score(
        "user-feedback",
        pick(["good", "good", "good", "poor"]),
        "CATEGORICAL",
        i % 6 === 0 ? "Answered in one go" : undefined,
      );
    if (i % 3 === 0) score("grounded", rand() > 0.15 ? 1 : 0, "BOOLEAN");
  }
  for (let i = 0; i < spans.length; i += 100)
    await api("/api/public/otel/v1/traces", {
      resourceSpans: [
        {
          resource: { attributes: attrs({ "service.name": "concierge" }) },
          scopeSpans: [{ scope: { name: "kesai-seed" }, spans: spans.slice(i, i + 100) }],
        },
      ],
    });
  for (let i = 0; i < scores.length; i += 100)
    await api("/api/public/ingestion", { batch: scores.slice(i, i + 100) });
  return spans.length;
}

async function prompts() {
  const make = (name: string, versions: [string, string, string[]][], tags: string[]) =>
    versions.reduce(
      (p, [text, commitMessage, labels]) =>
        p.then(() =>
          api("/api/public/v2/prompts", {
            type: "chat",
            name,
            tags,
            labels,
            commitMessage,
            config: { temperature: 0.2 },
            prompt: [
              { role: "system", content: text },
              { role: "user", content: "{{guest_message}}" },
            ],
          }),
        ),
      Promise.resolve() as Promise<unknown>,
    );
  await make(
    "concierge-answer",
    [
      ["You answer guest questions for {{property}}.", "First draft", []],
      [
        "You answer guest questions for {{property}}. Use only the house notes.",
        "Ground answers in the notes",
        [],
      ],
      [
        "You answer guest questions for {{property}}. Use only the house notes. Two sentences at most.",
        "Shorter replies",
        [],
      ],
      [
        "You are the concierge for {{property}}. Use only the house notes. Two sentences at most. If unsure, say who to ask.",
        "Hand off when unsure",
        ["production"],
      ],
      [
        "You are the concierge for {{property}}. Use the house notes and today's tide table. If unsure, say who to ask.",
        "Try the tide table",
        ["staging"],
      ],
    ],
    ["concierge"],
  );
  await make(
    "intent-router",
    [
      ["Pick one intent: question, trip, feedback, reply.", "First draft", []],
      [
        "Pick exactly one intent from: question, trip, feedback, reply. Answer as JSON.",
        "JSON output",
        ["production"],
      ],
    ],
    ["routing"],
  );
  await make(
    "feedback-summary",
    [["Summarise the comments in five lines.", "First draft", ["production"]]],
    ["ops"],
  );
  await make(
    "day-trip-planner",
    [
      ["Plan a day near the harbour for {{weather}} weather.", "First draft", []],
      [
        "Plan a day near the harbour for {{weather}} weather, with opening times.",
        "Add opening times",
        ["production"],
      ],
    ],
    ["concierge"],
  );
  await make(
    "policy-check",
    [["Reply PASS or FAIL against the house policy.", "First draft", ["production"]]],
    ["safety"],
  );
}

async function datasets() {
  for (const [name, description] of [
    ["guest-questions", "Real shapes of guest questions, with the answer staff expect"],
    ["trip-requests", "Day-trip asks across weather and group size"],
  ]) {
    await api("/api/public/v2/datasets", { name, description });
    for (let i = 0; i < 12; i++) {
      const f = FLOWS[(i + (name === "trip-requests" ? 1 : 0)) % FLOWS.length]!;
      await api("/api/public/dataset-items", {
        datasetName: name,
        id: `${name}-${i}`,
        input: { question: f.q, property: pick(["Quay House", "Lamp Row"]) },
        expectedOutput: { answer: f.a },
        metadata: { reviewed: i % 3 !== 0 },
      });
    }
  }
}

export async function seed() {
  sql(
    `insert into projects (id, name, org_id, created_at, updated_at) values ('kesai-bookings', 'Booking Desk', 'kesai-harbourlight', now(), now()) on conflict (id) do nothing`,
  );
  console.log("events:", await ingest());
  await prompts().catch((e) => console.log(String(e).slice(0, 300)));
  await datasets();
}

if (import.meta.main) await seed();

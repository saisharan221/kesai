// Fictional seed for the local Novu: an imaginary company "Larkspur Freight". Idempotent: does
// nothing if the admin can already sign in. Events are triggered BEFORE any email, SMS, push or
// chat provider exists, so nothing can leave the machine; the provider cards are added afterwards
// with obviously fake credentials.
const API = `http://127.0.0.1:${process.env.NOVU_API_PORT ?? 13170}`;
export const ADMIN = {
  email: "ines.varga@larkspur.example",
  password: "Local-only-Kesai-1!",
};

let token = "";
let env = "";
async function call<T = any>(method: string, path: string, body?: unknown, auth?: string) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(auth ? { authorization: auth } : token ? { authorization: `Bearer ${token}` } : {}),
      ...(env && !auth ? { "novu-environment-id": env } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${text.slice(0, 400)}`);
  return (text ? (JSON.parse(text).data ?? JSON.parse(text)) : undefined) as T;
}

const email = (subject: string, body: string) => ({
  type: "email",
  name: "Email",
  controlValues: { subject, body, editorType: "html" },
});
const inApp = (subject: string, body: string) => ({
  type: "in_app",
  name: "In-App",
  controlValues: { subject, body },
});
const sms = (body: string) => ({ type: "sms", name: "SMS", controlValues: { body } });
const push = (subject: string, body: string) => ({
  type: "push",
  name: "Push",
  controlValues: { subject, body },
});
const digest = (amount: number, unit: string) => ({
  type: "digest",
  name: "Digest",
  controlValues: { amount, unit, type: "regular" },
});
const delay = (amount: number, unit: string) => ({
  type: "delay",
  name: "Delay",
  controlValues: { amount, unit, type: "regular" },
});

const WORKFLOWS = [
  {
    workflowId: "shipment-delayed",
    name: "Shipment delayed",
    tags: ["shipping", "urgent"],
    steps: [
      inApp("Your shipment is running late", "Container LK-4417 now arrives on Friday."),
      delay(2, "hours"),
      email("Shipment LK-4417 is delayed", "<p>The new arrival window is Friday 9–12.</p>"),
      sms("Larkspur: LK-4417 is delayed to Friday."),
    ],
  },
  {
    workflowId: "invoice-ready",
    name: "Invoice ready",
    tags: ["billing"],
    steps: [
      email("Invoice 2041 is ready", "<p>Your invoice for November is ready.</p>"),
      inApp("Invoice 2041 is ready", "November freight charges are ready to review."),
    ],
  },
  {
    workflowId: "driver-comment",
    name: "New driver comment",
    tags: ["shipping"],
    steps: [
      digest(30, "seconds"),
      inApp("New comments from drivers", "Open the run to read them."),
    ],
  },
  {
    workflowId: "weekly-summary",
    name: "Weekly route summary",
    tags: ["reports"],
    steps: [digest(1, "days"), email("Your week on the road", "<p>12 runs completed.</p>")],
  },
  {
    workflowId: "dock-appointment",
    name: "Dock appointment reminder",
    tags: ["warehouse"],
    steps: [push("Dock 4 at 07:30", "Bring the signed manifest."), sms("Dock 4 at 07:30.")],
  },
  {
    workflowId: "welcome-carrier",
    name: "Welcome new carrier",
    tags: ["onboarding"],
    steps: [
      inApp("Welcome to Larkspur", "Add your first truck to start receiving loads."),
      delay(1, "days"),
      email("Add your fleet", "<p>It takes about five minutes.</p>"),
    ],
  },
  {
    workflowId: "proof-of-delivery",
    name: "Proof of delivery signed",
    tags: ["shipping"],
    steps: [inApp("Delivery signed", "Hollis signed for LK-4390 at 14:02.")],
  },
  {
    workflowId: "password-reset",
    name: "Password reset",
    tags: ["security"],
    steps: [email("Reset your password", "<p>This link works for one hour.</p>")],
  },
];

const PEOPLE = [
  ["Marisol", "Quintero"],
  ["Tobias", "Renfield"],
  ["Anouk", "Deverell"],
  ["Kwabena", "Ostrander"],
  ["Priyanka", "Hollis"],
  ["Lucien", "Barrowby"],
  ["Hedda", "Vollmer"],
  ["Rasmus", "Quillan"],
  ["Noor", "Ellingsworth"],
  ["Bastian", "Moravec"],
  ["Yara", "Penrose"],
  ["Caspian", "Thorne"],
] as const;

export async function seed() {
  try {
    await call("POST", "/v1/auth/login", { email: ADMIN.email, password: ADMIN.password });
    console.log("seed: already seeded");
    return;
  } catch {}
  const reg = await call<{ token: string }>("POST", "/v1/auth/register", {
    ...ADMIN,
    firstName: "Ines",
    lastName: "Varga",
    organizationName: "Larkspur Freight",
  });
  token = reg.token;
  const envs = await call<any[]>("GET", "/v1/environments");
  const dev = envs.find((e) => e.name === "Development");
  env = dev._id;
  // Production keys must be read with a token for this organization.
  const keys = await call<any[]>("GET", "/v1/environments/api-keys");
  const apiKey = `ApiKey ${keys[0].key}`;

  for (const w of [...WORKFLOWS].reverse()) {
    await call("POST", "/v2/workflows", { ...w, source: "editor", active: true });
  }
  const ids: string[] = [];
  for (const [i, [firstName, lastName]] of PEOPLE.entries()) {
    const subscriberId = `usr_${(4100 + i * 37).toString(36)}`;
    ids.push(subscriberId);
    await call("POST", "/v2/subscribers", {
      subscriberId,
      firstName,
      lastName,
      email: `${firstName}.${lastName}@example.com`.toLowerCase(),
      phone: i % 3 === 0 ? undefined : `+1555010${String(i).padStart(4, "0")}`,
      locale: ["en_US", "es_ES", "de_DE"][i % 3],
    });
  }
  for (const [key, name, members] of [
    ["dispatchers", "Dispatchers", ids.slice(0, 4)],
    ["drivers-north", "Drivers, north region", ids.slice(4, 9)],
    ["finance", "Finance team", ids.slice(9, 11)],
    ["warehouse-leads", "Warehouse leads", ids.slice(2, 6)],
    ["carriers", "Partner carriers", ids.slice(6, 12)],
  ] as const) {
    await call("POST", "/v2/topics", { key, name });
    await call("POST", `/v2/topics/${key}/subscriptions`, { subscriberIds: members });
  }

  const runs: [string, number][] = [
    ["proof-of-delivery", 0],
    ["proof-of-delivery", 1],
    ["password-reset", 2],
    ["invoice-ready", 9],
    ["invoice-ready", 10],
    ["shipment-delayed", 3],
    ["shipment-delayed", 4],
    ["driver-comment", 5],
    ["driver-comment", 5],
    ["driver-comment", 5],
    ["weekly-summary", 6],
    ["dock-appointment", 7],
    ["welcome-carrier", 11],
    ["proof-of-delivery", 8],
  ];
  for (const [name, i] of runs) {
    await call("POST", "/v1/events/trigger", { name, to: ids[i], payload: {} }, apiKey);
    await Bun.sleep(700);
  }
  await Bun.sleep(40_000);

  const fake = { apiKey: "fake_key_not_real_0000", from: "ops@larkspur.example" };
  for (const e of envs) {
    for (const [providerId, channel, name, credentials] of [
      ["sendgrid", "email", "SendGrid (demo)", { ...fake, senderName: "Larkspur Freight" }],
      [
        "twilio",
        "sms",
        "Twilio (demo)",
        { accountSid: "ACfake0000", token: "fake0000", from: "+15550100000" },
      ],
      ["fcm", "push", "Firebase push (demo)", { serviceAccount: '{"fake":true}' }],
      [
        "slack",
        "chat",
        "Slack (demo)",
        { applicationId: "fake", clientId: "fake", secretKey: "fake0000" },
      ],
    ] as const) {
      env = e._id;
      await call("POST", "/v1/integrations", {
        providerId,
        channel,
        name,
        credentials,
        active: true,
        check: false,
        _environmentId: e._id,
      }).catch((err) => console.warn(String(err)));
    }
  }
  console.log("seed: done");
}

if (import.meta.main) await seed();

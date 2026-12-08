// Fictional workspace for the local Rocket.Chat: "Harbourline", a made-up ferry and freight
// operator. Every person, channel, message and file is invented; email domains are `.example`.
// Idempotent: does nothing once the #dispatch channel exists.
import sharp from "sharp";

const BASE = `http://127.0.0.1:${process.env.ROCKETCHAT_PORT ?? 3130}/api/v1`;
export const ADMIN = { username: "kesai.admin", password: "kesai-local-1" };
const PASSWORD = "kesai-local-1";

const PEOPLE = [
  ["mateo.silva", "Mateo Silva", "online", "On the morning tide"],
  ["ingrid.solheim", "Ingrid Solheim", "busy", "Timetable review until 3"],
  ["tomas.okafor", "Tomas Okafor", "online", ""],
  ["hana.kimura", "Hana Kimura", "away", "Back after lunch"],
  ["yusuf.demir", "Yusuf Demir", "online", "Dock 4"],
  ["clara.voss", "Clara Voss", "offline", ""],
] as const;

type Auth = Record<string, string>;
async function call(path: string, auth: Auth, body?: unknown) {
  const res = await fetch(`${BASE}/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { ...auth, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = (await res.json()) as any;
  if (!res.ok || json.success === false) throw new Error(`${path}: ${JSON.stringify(json)}`);
  return json;
}
async function login(username: string, password = PASSWORD): Promise<Auth> {
  const res = await fetch(`${BASE}/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ user: username, password }),
  });
  const { data } = (await res.json()) as any;
  return { "X-Auth-Token": data.authToken, "X-User-Id": data.userId };
}

async function seed() {
  const admin = await login(ADMIN.username, ADMIN.password);
  // A restart on the same database raises a blocking "Unique ID change detected" dialog.
  await call("fingerprint", admin, { setDeploymentAs: "updated-configuration" }).catch(() => {});
  const found = await fetch(`${BASE}/channels.info?roomName=dispatch`, { headers: admin });
  if (found.ok) return console.log("seed: already seeded");

  for (const [id, value] of [
    ["Site_Name", "Harbourline"],
    ["Organization_Name", "Harbourline"],
    ["Accounts_AllowAnonymousRead", false],
    ["UI_Use_Real_Name", true],
    [
      "Hide_System_Messages",
      [
        "uj",
        "ul",
        "au",
        "ru",
        "subscription-role-added",
        "message_pinned",
        "room_changed_topic",
        "room_changed_description",
      ],
    ],
    ["Layout_Home_Title", "Harbourline"],
  ] as const) {
    await call(`settings/${id}`, admin, { value });
  }

  await call("users.update", admin, { userId: admin["X-User-Id"], data: { name: "Priya Raman" } });
  const as: Record<string, Auth> = { admin };
  for (const [username, name, status, message] of PEOPLE) {
    await call("users.create", admin, {
      username,
      name,
      email: `${username}@harbourline.example`,
      password: PASSWORD,
      verified: true,
    });
    as[username.split(".")[0]!] = await login(username);
    await call("users.setStatus", as[username.split(".")[0]!]!, { status, message });
  }
  await call("users.setStatus", admin, {
    status: "online",
    message: "Planning the spring timetable",
  });

  const everyone = PEOPLE.map(([u]) => u);
  const channel = async (name: string, topic: string, members: readonly string[]) => {
    const { channel } = await call("channels.create", admin, { name, members });
    await call("channels.setTopic", admin, { roomId: channel._id, topic });
    await call("channels.setDescription", admin, { roomId: channel._id, description: topic });
    return channel._id as string;
  };
  const dispatch = await channel("dispatch", "Sailings, delays and crew swaps", everyone);
  await channel("harbour-ops", "Berths, tides and dock maintenance", everyone);
  await channel("timetable-review", "Spring timetable drafts", everyone.slice(0, 4));
  await channel("booking-site", "The new booking pages", everyone.slice(1, 5));
  await channel("safety-drills", "Monthly drill rota and notes", everyone);
  await channel("lost-and-found", "Gloves, mostly", everyone.slice(2));
  const { group } = await call("groups.create", admin, {
    name: "season-budget",
    members: ["ingrid.solheim", "clara.voss"],
  });
  await call("groups.setTopic", admin, {
    roomId: group._id,
    topic: "Fares and fuel for next season",
  });

  const say = async (who: string, roomId: string, text: string, tmid?: string) =>
    (await call("chat.postMessage", as[who]!, { roomId, text, tmid })).message._id as string;
  const react = (who: string, messageId: string, emoji: string) =>
    call("chat.react", as[who]!, { messageId, emoji, shouldReact: true });

  const tide = await say(
    "mateo",
    dispatch,
    "Morning. The 06:40 to Kelpie Point left on time with 38 aboard.",
  );
  await react("admin", tide, "sunrise");
  await react("yusuf", tide, "sunrise");
  const rules = await say(
    "admin",
    dispatch,
    "*Fog rule for this week:* under 400 m visibility we hold at the berth and post the new time here first.",
  );
  await call("chat.pinMessage", admin, { messageId: rules });
  await react("mateo", rules, "+1");
  await react("tomas", rules, "+1");
  await react("hana", rules, "eyes");
  const delay = await say(
    "yusuf",
    dispatch,
    "Ramp motor on berth 2 is slow again. Moving the 09:15 to berth 3, about 10 minutes late.",
  );
  await say("tomas", dispatch, "I can tell foot passengers at the gate.", delay);
  await say("yusuf", dispatch, "Thanks. Vehicles are already queued on the right side.", delay);
  await say("admin", dispatch, "Please log it for Friday's maintenance round.", delay);
  await react("tomas", delay, "wrench");
  await say(
    "hana",
    dispatch,
    "Crew swap for Saturday:\n- Clara takes the early run\n- I take the 17:30 and the last boat",
  );
  await say(
    "ingrid",
    dispatch,
    "Draft of the spring timetable is in #timetable-review. Comments by Thursday, please.",
  );

  const png = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="360"><rect width="720" height="360" fill="#e8f1f8"/><path d="M60 270 C220 90 420 330 660 100" fill="none" stroke="#1b5e8c" stroke-width="6" stroke-dasharray="2 14" stroke-linecap="round"/><circle cx="60" cy="270" r="14" fill="#1b5e8c"/><circle cx="660" cy="100" r="14" fill="#c2543c"/><g font-family="sans-serif" font-size="22" fill="#12293d"><text x="40" y="318">Harbour Quay</text><text x="540" y="64">Kelpie Point</text></g></svg>`,
    ),
  )
    .png()
    .toBuffer();
  const form = new FormData();
  form.set("file", new Blob([new Uint8Array(png)], { type: "image/png" }), "fog-route.png");
  const up = (await (
    await fetch(`${BASE}/rooms.media/${dispatch}`, {
      method: "POST",
      headers: as.mateo,
      body: form,
    })
  ).json()) as any;
  await call(`rooms.mediaConfirm/${dispatch}/${up.file._id}`, as.mateo!, {
    msg: "Today's fog route, for the bridge.",
  });

  for (const peer of ["mateo.silva", "ingrid.solheim", "yusuf.demir"]) {
    const { room } = await call("im.create", admin, { username: peer });
    const who = peer.split(".")[0]!;
    await say(who, room.rid ?? room._id, "Got a minute to look at the Saturday rota?");
  }
  for (const [action, username] of [
    ["channels.addModerator", "mateo.silva"],
    ["channels.addOwner", "ingrid.solheim"],
  ] as const) {
    const { user } = await call(`users.info?username=${username}`, admin);
    await call(action, admin, { roomId: dispatch, userId: user._id });
  }
  await call("chat.starMessage", admin, { messageId: rules });
  await call("subscriptions.read", admin, { rid: dispatch });
  console.log("seed: Harbourline created");
}

if (import.meta.main) await seed();

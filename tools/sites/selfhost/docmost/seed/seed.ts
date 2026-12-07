/**
 * Fictional Docmost data, through its own REST API: one workspace (Harbourline), three spaces,
 * nested pages with rich content, four made-up members and one comment thread. Invitation tokens
 * are read from the local database (mail points at a closed local port, so nothing is sent). Idempotent: skips when set up.
 */
import { execFileSync } from "node:child_process";
import { OWNER, origin } from "../session.ts";

let cookie = "";
async function api<T = unknown>(path: string, body: unknown = {}): Promise<T> {
  const res = await fetch(`${origin}/api/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify(body),
  });
  const set = res.headers.getSetCookie().find((c) => c.startsWith("authToken="));
  if (set) cookie = set.split(";")[0] ?? "";
  const text = await res.text();
  if (!res.ok) throw new Error(`${path}: ${res.status} ${text.slice(0, 300)}`);
  const json = text ? JSON.parse(text) : {};
  return (json.data ?? json) as T;
}

const sql = (q: string) =>
  execFileSync("docker", ["exec", "kesai-pg", "psql", "-U", "postgres", "-d", "docmost", "-tAc", q])
    .toString()
    .trim();

const MEMBERS = [
  ["Teodor Vask", "teodor@harbourline.example", "admin"],
  ["Wren Hallowell", "wren@harbourline.example", "member"],
  ["Ines Calloway", "ines@harbourline.example", "member"],
  ["Rafe Ondrich", "rafe@harbourline.example", "member"],
] as const;

const doc = (title: string) => `
<p>${title} for the Harbourline crew. Update this page when the routine changes.</p>
<div data-type="callout" data-callout-type="info"><p>Tide tables are checked every Monday before the rota is posted.</p></div>
<h2>Before opening</h2>
<ul><li><p>Walk the pontoon and check the cleats</p></li><li><p>Charge both handheld radios</p></li><li><p>Post the forecast on the board</p></li></ul>
<h2>Berth fees</h2>
<table><tbody><tr><th><p>Boat length</p></th><th><p>Per night</p></th><th><p>Per week</p></th></tr><tr><td><p>Under 8 m</p></td><td><p>18</p></td><td><p>96</p></td></tr><tr><td><p>8 to 11 m</p></td><td><p>26</p></td><td><p>140</p></td></tr><tr><td><p>Over 11 m</p></td><td><p>34</p></td><td><p>188</p></td></tr></tbody></table>
<h3>Radio check</h3>
<pre><code class="language-bash">channel=12
echo "Harbourline, radio check on $channel"</code></pre>
<ol><li><p>Call the office</p></li><li><p>Log the reply in the day book</p></li></ol>`;

type Node = [icon: string, title: string, children?: Node[]];
const SPACES: { name: string; slug: string; description: string; pages: Node[] }[] = [
  {
    name: "Operations",
    slug: "ops",
    description: "Daily running of the marina",
    pages: [
      [
        "⚓",
        "Harbour handbook",
        [
          ["🌅", "Opening checklist"],
          ["🌙", "Closing checklist"],
          ["📻", "Radio procedure", [["🆘", "Distress calls"]]],
        ],
      ],
      ["🛠️", "Maintenance log", [["🪝", "Crane inspection"]]],
      ["📅", "Season calendar"],
      ["📝", "Duty notes"],
      ["🧾", "Supplier notes"],
    ],
  },
  {
    name: "Members",
    slug: "members",
    description: "Berth holders and visitors",
    pages: [
      ["👋", "Welcome pack"],
      ["🛟", "Safety briefing"],
    ],
  },
  {
    name: "Committee",
    slug: "committee",
    description: "Minutes and decisions",
    pages: [["🗳️", "Spring meeting minutes"]],
  },
];

async function main() {
  try {
    await api("auth/setup", { ...OWNER, workspaceName: "Harbourline" });
  } catch {
    console.log("seed: already set up");
    return;
  }
  const roles = new Map<string, string>(MEMBERS.map(([, email, role]) => [email, role]));
  for (const [email, role] of roles)
    await api("workspace/invites/create", { emails: [email], role });
  const owner = cookie;
  for (const [name, email] of MEMBERS) {
    const [id, token] = sql(
      `select id, token from workspace_invitations where email='${email}'`,
    ).split("|");
    cookie = "";
    await api("workspace/invites/accept", {
      invitationId: id,
      token,
      name,
      password: OWNER.password,
    });
  }
  cookie = owner;
  let handbook = "";
  for (const space of SPACES) {
    const { id: spaceId } = await api<{ id: string }>("spaces/create", {
      name: space.name,
      slug: space.slug,
      description: space.description,
    });
    // Everyone in the crew reads and writes every space.
    const userIds = sql("select id from users where role <> 'owner'").split("\n");
    await api("spaces/members/add", { spaceId, userIds, groupIds: [], role: "writer" });
    const make = async ([icon, title, children]: Node, parentPageId?: string) => {
      const page = await api<{ id: string }>("pages/create", {
        spaceId,
        parentPageId,
        title,
        icon,
        content: title === "Duty notes" ? "<p>Notes for the duty officer.</p>" : doc(title),
        format: "html",
      });
      handbook ||= page.id;
      for (const child of children ?? []) await make(child, page.id);
    };
    for (const node of space.pages) await make(node);
  }
  const say = (text: string) =>
    JSON.stringify({
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text }] }],
    });
  const first = await api<{ id: string }>("comments/create", {
    pageId: handbook,
    type: "page",
    content: say("Should the radio check move before the pontoon walk?"),
  });
  const reply = async (email: string, text: string) => {
    cookie = "";
    await api("auth/login", { email, password: OWNER.password });
    await api("comments/create", {
      pageId: handbook,
      parentCommentId: first.id,
      content: say(text),
    });
  };
  await reply("teodor@harbourline.example", "Yes, the office is staffed from seven.");
  await reply("wren@harbourline.example", "I will update the order after Friday.");
  console.log("seed: done");
}

await main();

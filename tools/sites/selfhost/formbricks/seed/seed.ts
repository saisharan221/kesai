/**
 * Fictional seed for the local Formbricks (database `formbricks` in kesai-pg, never `kesai`).
 *
 * up.sh copies this file into the checkout (packages/database/src/kesai-seed.ts) and runs it with
 * the checkout's own Prisma client, so every JSON column is written in the shape the pinned
 * release expects. Upstream's `db:seed` is not used: it names the product's own domain in its
 * users' emails and adds demo workflows.
 *
 * One made-up company, Quillfern Labs (a note-taking app), on an `.example` email domain: an
 * owner and two teammates, two workspaces, six surveys (an NPS survey with branching, product
 * feedback, an onboarding check-in, an exit survey, a completed pricing poll and a draft), 36
 * made-up contacts on `.example` domains, about 150 responses with made-up answers spread over
 * the last 60 days, and four tags. Idempotent: the seed deletes its organisation (everything
 * cascades from it) and its users, then writes them again.
 */
import { createId } from "@paralleldrive/cuid2";
import bcryptjs from "bcryptjs";
import { HOST, IDS } from "./kesai-host";
import { PrismaClient } from "./prisma";
import { createPrismaPgAdapter } from "./prisma-adapter";

const prisma = new PrismaClient({ adapter: createPrismaPgAdapter().adapter });

// A fixed clock so a re-seed draws the same pictures: responses fall in the 60 days before it.
const NOW = new Date("2026-12-01T10:00:00.000Z").getTime();
const DAY = 86_400_000;

// Deterministic pseudo-random numbers (mulberry32), so every re-seed writes the same answers.
let state = 0x5eed1234;
function rand(): number {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)] as T;
const i18n = (text: string) => ({ default: text });

// ---------------------------------------------------------------------------------------------
// People

const TEAMMATES = [
  {
    id: IDS.teammates[0],
    name: "Tobiah Renwick",
    email: "tobiah@quillfern.example",
    role: "manager",
  },
  {
    id: IDS.teammates[1],
    name: "Sunniva Achterberg",
    email: "sunniva@quillfern.example",
    role: "member",
  },
] as const;

const FIRST = [
  "Alder",
  "Brisa",
  "Calloway",
  "Dagny",
  "Elio",
  "Fenna",
  "Gaspard",
  "Hesper",
  "Ivo",
  "Jorun",
  "Kestrel",
  "Liesel",
  "Marek",
  "Noor",
  "Orla",
  "Pim",
  "Quintus",
  "Rosalind",
  "Soren",
  "Tamsin",
  "Ulla",
  "Vito",
  "Wren",
  "Xanthe",
  "Yorick",
  "Zelda",
  "Anouk",
  "Bastien",
  "Cosima",
  "Dorian",
  "Elske",
  "Florin",
  "Greta",
  "Hollis",
  "Isaura",
  "Jesper",
] as const;
const LAST = [
  "Ambrell",
  "Brookhart",
  "Castellan",
  "Dunmore",
  "Elsworth",
  "Fairbrass",
  "Gildersleeve",
  "Hawthorne-Vey",
  "Ingleby",
  "Jarrow",
  "Kettering",
  "Lindqvist",
  "Marchetti",
  "Northcote",
  "Oakhurst",
  "Pellow",
  "Quarrington",
  "Rasmussen-Tay",
  "Silverthorn",
  "Thistlewood",
  "Underhill",
  "Valcourt",
  "Whitlock",
  "Yardley",
] as const;
const DOMAINS = [
  "lanternfold.example",
  "mossbridge.example",
  "copperwren.example",
  "tallowmere.example",
  "ninefathom.example",
  "brackenhill.example",
] as const;
const PLANS = ["Free", "Free", "Plus", "Plus", "Team"] as const;

// ---------------------------------------------------------------------------------------------
// Surveys. Each question sits in its own block, as the editor writes them.

type El = Record<string, unknown> & { id: string; type: string };
const block = (name: string, element: El, extra: Record<string, unknown> = {}) => ({
  id: createId(),
  name,
  elements: [element],
  ...extra,
});
const choices = (...labels: string[]) => labels.map((l) => ({ id: createId(), label: i18n(l) }));
const ending = (headline: string, subheader: string) => ({
  id: createId(),
  type: "endScreen",
  headline: i18n(headline),
  subheader: i18n(subheader),
});

function npsSurvey() {
  const score: El = {
    id: "score",
    type: "nps",
    headline: i18n("How likely are you to recommend Quillfern to a colleague?"),
    required: true,
    lowerLabel: i18n("Not at all likely"),
    upperLabel: i18n("Extremely likely"),
    isColorCodingEnabled: true,
  };
  const improve: El = {
    id: "improve",
    type: "openText",
    headline: i18n("What is the one thing we should improve first?"),
    required: false,
    inputType: "text",
    longAnswer: true,
    placeholder: i18n("Type your answer here…"),
    charLimit: { enabled: false },
  };
  const love: El = {
    id: "love",
    type: "openText",
    headline: i18n("What do you value most about Quillfern?"),
    required: false,
    inputType: "text",
    longAnswer: true,
    placeholder: i18n("Type your answer here…"),
    charLimit: { enabled: false },
  };
  const usage: El = {
    id: "usage",
    type: "multipleChoiceSingle",
    headline: i18n("How often do you open Quillfern?"),
    required: true,
    shuffleOption: "none",
    choices: choices("Every day", "A few times a week", "About once a week", "Less often"),
  };
  const bImprove = block("Improve", improve);
  const bLove = block("Love", love);
  const bUsage = block("Usage", usage);
  const bScore = block("Score", score, {
    logic: [
      {
        id: createId(),
        conditions: {
          id: createId(),
          connector: "and",
          conditions: [
            {
              id: createId(),
              leftOperand: { type: "element", value: "score" },
              operator: "isLessThan",
              rightOperand: { type: "static", value: 7 },
            },
          ],
        },
        actions: [{ id: createId(), objective: "jumpToBlock", target: bImprove.id }],
      },
      {
        id: createId(),
        conditions: {
          id: createId(),
          connector: "and",
          conditions: [
            {
              id: createId(),
              leftOperand: { type: "element", value: "score" },
              operator: "isGreaterThanOrEqual",
              rightOperand: { type: "static", value: 9 },
            },
          ],
        },
        actions: [{ id: createId(), objective: "jumpToBlock", target: bLove.id }],
      },
    ],
  });
  return {
    blocks: [bScore, bImprove, bLove, bUsage],
    elements: { score, improve, love, usage },
    endings: [ending("Thank you!", "Your answers go straight to the Quillfern product team.")],
  };
}

function feedbackSurvey() {
  const rating: El = {
    id: "boards-rating",
    type: "rating",
    headline: i18n("How would you rate the new Shared Boards?"),
    required: true,
    scale: "star",
    range: 5,
    lowerLabel: i18n("Not useful"),
    upperLabel: i18n("Very useful"),
    isColorCodingEnabled: false,
  };
  const features: El = {
    id: "boards-features",
    type: "multipleChoiceMulti",
    headline: i18n("Which parts of Shared Boards have you used?"),
    required: false,
    shuffleOption: "none",
    choices: choices(
      "Live cursors",
      "Sticky notes",
      "Board templates",
      "Comments",
      "Export to PDF",
    ),
  };
  const missing: El = {
    id: "boards-missing",
    type: "openText",
    headline: i18n("What is missing from Shared Boards?"),
    required: false,
    inputType: "text",
    longAnswer: true,
    placeholder: i18n("Type your answer here…"),
    charLimit: { enabled: false },
  };
  const consent: El = {
    id: "boards-interview",
    type: "consent",
    headline: i18n("Can we follow up with you about your answers?"),
    required: false,
    label: i18n("Yes, a researcher may email me"),
  };
  return {
    blocks: [
      block("Rating", rating),
      block("Features", features),
      block("Missing", missing),
      block("Follow-up", consent),
    ],
    elements: { rating, features, missing, consent },
    endings: [
      ending("Thanks for the feedback", "We read every answer before planning the next release."),
    ],
  };
}

function onboardingSurvey() {
  const source: El = {
    id: "heard",
    type: "multipleChoiceSingle",
    headline: i18n("How did you first hear about Quillfern?"),
    required: true,
    shuffleOption: "none",
    choices: choices("A friend or colleague", "Search", "A podcast", "Social media", "Other"),
  };
  const ease: El = {
    id: "setup-ease",
    type: "rating",
    headline: i18n("How easy was it to set up your first notebook?"),
    required: true,
    scale: "smiley",
    range: 5,
    lowerLabel: i18n("Very hard"),
    upperLabel: i18n("Very easy"),
    isColorCodingEnabled: false,
  };
  const goal: El = {
    id: "goal",
    type: "multipleChoiceSingle",
    headline: i18n("What will you mostly use Quillfern for?"),
    required: false,
    shuffleOption: "none",
    choices: choices("Meeting notes", "Research", "Personal journal", "Team wiki"),
  };
  const stuck: El = {
    id: "stuck",
    type: "openText",
    headline: i18n("Was anything confusing in your first week?"),
    required: false,
    inputType: "text",
    longAnswer: true,
    placeholder: i18n("Type your answer here…"),
    charLimit: { enabled: false },
  };
  return {
    blocks: [
      block("Source", source),
      block("Ease", ease),
      block("Goal", goal),
      block("Stuck", stuck),
    ],
    elements: { source, ease, goal, stuck },
    endings: [ending("Welcome aboard", "Tips for your second week arrive in the app tomorrow.")],
  };
}

function exitSurvey() {
  const why: El = {
    id: "leave-why",
    type: "multipleChoiceSingle",
    headline: i18n("What is the main reason you are cancelling?"),
    required: true,
    shuffleOption: "none",
    choices: choices(
      "Too expensive",
      "Missing a feature I need",
      "Switched to another tool",
      "Not using it enough",
    ),
  };
  const more: El = {
    id: "leave-more",
    type: "openText",
    headline: i18n("Anything else we should know?"),
    required: false,
    inputType: "text",
    longAnswer: true,
    placeholder: i18n("Type your answer here…"),
    charLimit: { enabled: false },
  };
  return {
    blocks: [block("Reason", why), block("More", more)],
    elements: { why, more },
    endings: [
      ending("Sorry to see you go", "Your notebooks stay available to export for 90 days."),
    ],
  };
}

function pricingSurvey() {
  const fair: El = {
    id: "price-fair",
    type: "multipleChoiceSingle",
    headline: i18n("How do you feel about the Plus plan price?"),
    required: true,
    shuffleOption: "none",
    choices: choices("Too low", "About right", "A bit high", "Far too high"),
  };
  return {
    blocks: [block("Price", fair)],
    elements: { fair },
    endings: [ending("Thanks!", "This poll is now closed.")],
  };
}

function waitlistSurvey() {
  const email: El = {
    id: "waitlist-use",
    type: "openText",
    headline: i18n("What would you build with the Quillfern API?"),
    required: true,
    inputType: "text",
    longAnswer: true,
    placeholder: i18n("Type your answer here…"),
    charLimit: { enabled: false },
  };
  return {
    blocks: [block("Use case", email)],
    elements: { email },
    endings: [ending("You're on the list", "")],
  };
}

// Made-up answers.
const IMPROVE = [
  "Search across notebooks is slow once I have a few hundred pages.",
  "Offline mode on the phone app loses my last edit sometimes.",
  "Let me pin a notebook to the sidebar.",
  "Exporting to PDF breaks tables across pages.",
  "The sync indicator is hard to read in dark mode.",
  "Keyboard shortcuts for headings would save me a lot of clicks.",
  "Sharing a single page instead of the whole notebook.",
  "Price for small teams feels steep compared to what we use.",
];
const LOVE = [
  "Linking pages with double brackets, it changed how I take notes.",
  "The daily note template. I open it every morning.",
  "Fast on an old laptop, which most tools are not.",
  "Shared Boards for planning our sprint retros.",
  "The calm writing view with nothing else on screen.",
  "Version history saved me twice this month.",
];
const MISSING = [
  "A way to group sticky notes into columns.",
  "Undo for deleted boards.",
  "Connector lines between notes.",
  "Embedding a board inside a page.",
  "Read-only links for clients.",
];
const STUCK = [
  "I didn't find where templates live at first.",
  "Inviting my team took two tries, the email went to spam.",
  "The difference between a notebook and a space.",
  "Nothing, it was straightforward.",
];
const LEAVE_MORE = [
  "Our company moved everything to one suite.",
  "I'll be back if the mobile app gets offline editing.",
  "Great product, just not enough budget this year.",
];

const BROWSERS = [
  { browser: "Chrome", os: "macOS", device: "desktop" },
  { browser: "Firefox", os: "Windows", device: "desktop" },
  { browser: "Safari", os: "iOS", device: "phone" },
  { browser: "Edge", os: "Windows", device: "desktop" },
  { browser: "Chrome", os: "Android", device: "phone" },
] as const;
const COUNTRIES = ["DE", "NL", "SE", "PT", "CA", "NZ", "FR", "AT"] as const;

async function main(): Promise<void> {
  // Start clean: the organisation cascades to workspaces, surveys, responses, contacts and tags.
  await prisma.organization.deleteMany({ where: { id: IDS.organization } });
  await prisma.user.deleteMany({
    where: { id: { in: [IDS.host, ...IDS.teammates] } },
  });

  const organization = await prisma.organization.create({
    data: { id: IDS.organization, name: "Quillfern Labs" },
  });
  await prisma.organizationBilling.create({
    data: {
      organizationId: organization.id,
      limits: { workspaces: 3, monthly: { responses: 1500 } },
      stripeCustomerId: null,
      usageCycleAnchor: new Date(NOW - 20 * DAY),
    },
  });

  const passwordHash = await bcryptjs.hash(HOST.password, 10);
  const people = [
    { id: IDS.host, name: HOST.name, email: HOST.email, role: "owner" as const },
    ...TEAMMATES,
  ];
  for (const p of people) {
    await prisma.user.create({
      data: {
        id: p.id,
        name: p.name,
        email: p.email,
        password: passwordHash,
        emailVerified: true,
        lastLoginAt: new Date(NOW - DAY),
        memberships: { create: { organizationId: organization.id, role: p.role, accepted: true } },
      },
    });
    await prisma.account.create({
      data: {
        userId: p.id,
        type: "credential",
        provider: "credential",
        providerAccountId: p.id,
        password: passwordHash,
      },
    });
  }

  for (const [id, name] of [
    [IDS.workspace, "Quillfern App"],
    [IDS.workspaceWeb, "Quillfern Website"],
  ] as const) {
    await prisma.workspace.create({
      data: { id, name, organizationId: organization.id, appSetupCompleted: false },
    });
  }
  const workspaceId = IDS.workspace;

  // Contacts and their attributes.
  const keys = new Map<string, string>();
  for (const attr of [
    { name: "Email", key: "email", isUnique: true, type: "default" as const },
    { name: "First Name", key: "firstName", isUnique: false, type: "default" as const },
    { name: "Last Name", key: "lastName", isUnique: false, type: "default" as const },
    { name: "userId", key: "userId", isUnique: true, type: "default" as const },
    { name: "Language", key: "language", isUnique: false, type: "default" as const },
    { name: "Plan", key: "plan", isUnique: false, type: "custom" as const },
  ]) {
    const row = await prisma.contactAttributeKey.create({ data: { ...attr, workspaceId } });
    keys.set(attr.key, row.id);
  }
  const contactIds: string[] = [];
  for (let i = 0; i < FIRST.length; i++) {
    const first = FIRST[i] as string;
    const last = LAST[i % LAST.length] as string;
    const createdAt = new Date(NOW - (70 - i * 1.7) * DAY);
    const contact = await prisma.contact.create({ data: { workspaceId, createdAt } });
    contactIds.push(contact.id);
    const values: Record<string, string> = {
      email: `${first.toLowerCase()}.${last.toLowerCase().replace(/[^a-z]/g, "")}@${DOMAINS[i % DOMAINS.length]}`,
      firstName: first,
      lastName: last,
      userId: `qf-${String(1040 + i * 7)}`,
      language: i % 5 === 0 ? "de" : "en",
      plan: PLANS[i % PLANS.length] as string,
    };
    for (const [key, value] of Object.entries(values)) {
      await prisma.contactAttribute.create({
        data: { contactId: contact.id, attributeKeyId: keys.get(key) as string, value },
      });
    }
  }

  // Tags.
  const tags = new Map<string, string>();
  for (const name of ["bug", "feature-request", "pricing", "follow-up"]) {
    const t = await prisma.tag.create({ data: { name, workspaceId } });
    tags.set(name, t.id);
  }

  const nps = npsSurvey();
  const feedback = feedbackSurvey();
  const onboarding = onboardingSurvey();
  const exit = exitSurvey();
  const pricing = pricingSurvey();
  const waitlist = waitlistSurvey();

  const surveys = [
    {
      id: IDS.surveys.nps,
      name: "Quarterly NPS",
      status: "inProgress",
      type: "link",
      s: nps,
      ageDays: 62,
    },
    {
      id: IDS.surveys.feedback,
      name: "Shared Boards feedback",
      status: "inProgress",
      type: "link",
      s: feedback,
      ageDays: 34,
    },
    {
      id: IDS.surveys.onboarding,
      name: "Onboarding check-in",
      status: "inProgress",
      type: "app",
      s: onboarding,
      ageDays: 48,
    },
    {
      id: IDS.surveys.exit,
      name: "Cancellation exit survey",
      status: "paused",
      type: "link",
      s: exit,
      ageDays: 80,
    },
    {
      id: IDS.surveys.pricing,
      name: "Plus plan pricing poll",
      status: "completed",
      type: "link",
      s: pricing,
      ageDays: 120,
    },
    {
      id: IDS.surveys.waitlist,
      name: "API beta waitlist",
      status: "draft",
      type: "link",
      s: waitlist,
      ageDays: 3,
    },
  ] as const;
  for (const sv of surveys) {
    await prisma.survey.create({
      data: {
        id: sv.id,
        name: sv.name,
        workspaceId,
        status: sv.status,
        type: sv.type,
        createdBy: IDS.host,
        createdAt: new Date(NOW - sv.ageDays * DAY),
        updatedAt: new Date(NOW - Math.min(sv.ageDays, 5) * DAY),
        blocks: sv.s.blocks as never,
        endings: sv.s.endings as never,
      },
    });
  }

  type Answer = Record<string, string | number | string[]>;
  async function respond(
    surveyId: string,
    count: number,
    days: number,
    make: (i: number) => { data: Answer; finished?: boolean; tags?: string[] },
  ) {
    for (let i = 0; i < count; i++) {
      const createdAt = new Date(NOW - rand() * days * DAY);
      const { data, finished = true, tags: tagNames = [] } = make(i);
      const contactId = rand() < 0.55 ? pick(contactIds) : null;
      const display = await prisma.display.create({
        data: { surveyId, createdAt, ...(contactId ? { contactId } : {}) },
      });
      const ua = pick(BROWSERS);
      const response = await prisma.response.create({
        data: {
          surveyId,
          createdAt,
          updatedAt: createdAt,
          finished,
          data,
          contactId,
          displayId: display.id,
          meta: {
            source: "link",
            url: `http://localhost:3090/s/${surveyId}`,
            userAgent: ua,
            country: pick(COUNTRIES),
          },
          ttc: Object.fromEntries(
            Object.keys(data).map((k) => [k, Math.round(2000 + rand() * 9000)]),
          ),
        },
      });
      for (const name of tagNames) {
        await prisma.tagsOnResponses.create({
          data: { responseId: response.id, tagId: tags.get(name) as string },
        });
      }
    }
    // Some people saw the survey and didn't answer.
    for (let i = 0; i < Math.round(count * 0.4); i++) {
      await prisma.display.create({
        data: { surveyId, createdAt: new Date(NOW - rand() * days * DAY) },
      });
    }
  }

  const npsLabels = (nps.elements.usage.choices as { label: { default: string } }[]).map(
    (c) => c.label.default,
  );
  await respond(IDS.surveys.nps, 64, 60, () => {
    const r = rand();
    const score =
      r < 0.18
        ? Math.floor(rand() * 7)
        : r < 0.42
          ? 7 + Math.floor(rand() * 2)
          : 9 + Math.floor(rand() * 2);
    const data: Answer = { score };
    const tagsFor: string[] = [];
    if (score < 7) {
      const text = pick(IMPROVE);
      data.improve = text;
      if (/slow|loses|breaks|hard to read/.test(text)) tagsFor.push("bug");
      else if (/Price/.test(text)) tagsFor.push("pricing");
      else tagsFor.push("feature-request");
    } else if (score >= 9) {
      if (rand() < 0.7) data.love = pick(LOVE);
    }
    const finished = rand() > 0.12;
    if (finished) data.usage = pick(npsLabels);
    if (score <= 3) tagsFor.push("follow-up");
    return { data, finished, tags: tagsFor };
  });

  const featureLabels = (
    feedback.elements.features.choices as { label: { default: string } }[]
  ).map((c) => c.label.default);
  await respond(IDS.surveys.feedback, 42, 32, () => {
    const data: Answer = { "boards-rating": 2 + Math.floor(rand() * 4) };
    data["boards-features"] = featureLabels.filter(() => rand() < 0.45);
    if ((data["boards-features"] as string[]).length === 0) delete data["boards-features"];
    const tagsFor: string[] = [];
    if (rand() < 0.6) {
      data["boards-missing"] = pick(MISSING);
      tagsFor.push("feature-request");
    }
    if (rand() < 0.35) {
      data["boards-interview"] = "accepted";
      tagsFor.push("follow-up");
    }
    return { data, tags: tagsFor };
  });

  const sourceLabels = (onboarding.elements.source.choices as { label: { default: string } }[]).map(
    (c) => c.label.default,
  );
  const goalLabels = (onboarding.elements.goal.choices as { label: { default: string } }[]).map(
    (c) => c.label.default,
  );
  await respond(IDS.surveys.onboarding, 30, 45, () => {
    const data: Answer = { heard: pick(sourceLabels), "setup-ease": 3 + Math.floor(rand() * 3) };
    if (rand() < 0.8) data.goal = pick(goalLabels);
    if (rand() < 0.5) data.stuck = pick(STUCK);
    return { data };
  });

  const whyLabels = (exit.elements.why.choices as { label: { default: string } }[]).map(
    (c) => c.label.default,
  );
  await respond(IDS.surveys.exit, 14, 75, () => {
    const data: Answer = { "leave-why": pick(whyLabels) };
    if (rand() < 0.5) data["leave-more"] = pick(LEAVE_MORE);
    return { data, tags: data["leave-why"] === "Too expensive" ? ["pricing"] : [] };
  });

  const fairLabels = (pricing.elements.fair.choices as { label: { default: string } }[]).map(
    (c) => c.label.default,
  );
  await respond(IDS.surveys.pricing, 22, 110, () => ({ data: { "price-fair": pick(fairLabels) } }));

  console.log(
    "Quillfern Labs seeded: 3 users, 2 workspaces, 6 surveys, 36 contacts, 172 responses",
  );
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    prisma.$disconnect().catch(() => {});
  });

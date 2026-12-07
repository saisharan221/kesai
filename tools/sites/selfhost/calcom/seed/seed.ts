/**
 * Fictional seed for the local Cal.com (database `calcom` in kesai-pg, never `kesai`).
 *
 *   cd tools/sites && bun run selfhost/calcom/seed/seed.ts
 *
 * One made-up host, Mara Quillon of the fictional Quillon Studio, on an `.example` email domain,
 * with five event types, two availability schedules (one with a date override), ten bookings
 * with made-up guests on `.example` domains, and no connected apps. Upstream's `db-seed` is not used: it creates demo users for every plan and
 * installs app-store credentials. Idempotent: the seed deletes its own user (and everything that
 * cascades from it) and writes it again.
 */
import { SQL } from "bun";

export const CALCOM_DB =
  process.env.CALCOM_DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:5439/calcom";

/** The local host's sign-in: loopback only, never a real account. */
export const HOST = {
  username: "mara",
  name: "Mara Quillon",
  email: "mara@quillon.example",
  password: "kesai-local-only",
  timeZone: "Europe/London",
} as const;

export const EVENT_TYPES = [
  {
    slug: "intro-call",
    title: "Intro call",
    length: 15,
    description: "A short first conversation about your project and timeline.",
    hidden: false,
  },
  {
    slug: "design-review",
    title: "Design review",
    length: 30,
    description: "Walk through a draft together and leave with a list of changes.",
    hidden: false,
  },
  {
    slug: "studio-walkthrough",
    title: "Studio walkthrough",
    length: 45,
    description: "A guided tour of the Quillon Studio workshop and its print room.",
    hidden: false,
  },
  {
    slug: "office-hours",
    title: "Office hours",
    length: 30,
    description: "Open slots for quick questions from current clients.",
    hidden: false,
  },
  {
    slug: "quarterly-planning",
    title: "Quarterly planning",
    length: 60,
    description: "Plan the next quarter's releases and print runs.",
    hidden: true,
  },
] as const;

/** Fixed ids, so capture routes (`/availability/9001`, `/event-types/9101`) survive a re-seed. */
export const IDS = { user: 9000, schedules: [9001, 9002], eventTypes: 9101 } as const;

/** Made-up guests on `.example` domains, one per booking. */
const GUESTS = [
  { name: "Odile Brannock", email: "odile@fernmoss.example" },
  { name: "Teodor Vask", email: "teodor@pinwheel-press.example" },
  { name: "Ines Calloway", email: "ines@saltmarsh.example" },
  { name: "Rafe Ondrich", email: "rafe@lanternfold.example" },
  { name: "Wren Hallowell", email: "wren@tidewater-goods.example" },
  { name: "Juniper Achebe-Lund", email: "juniper@northcairn.example" },
  { name: "Milo Strand", email: "milo@copperleaf.example" },
  { name: "Saskia Vey", email: "saskia@harrowgate-books.example" },
  { name: "Bram Okonedo", email: "bram@stillwater-ink.example" },
  { name: "Fen Aldous", email: "fen@kestrel-mills.example" },
] as const;

/**
 * Bookings relative to today (so upcoming stays upcoming): [event slug, days from today, hour
 * (UTC), status]. Upcoming, unconfirmed (pending), past and one cancelled.
 */
const BOOKINGS: [string, number, number, "accepted" | "pending" | "cancelled"][] = [
  ["intro-call", 1, 10, "accepted"],
  ["design-review", 2, 14, "accepted"],
  ["studio-walkthrough", 4, 11, "accepted"],
  ["office-hours", 6, 15, "accepted"],
  ["design-review", 3, 9, "pending"],
  ["intro-call", 8, 13, "pending"],
  ["intro-call", -2, 10, "accepted"],
  ["design-review", -5, 15, "accepted"],
  ["office-hours", -9, 11, "accepted"],
  ["studio-walkthrough", 5, 16, "cancelled"],
];

/** Monday–Friday 09:00–17:00 (the default schedule), and a Saturday-only studio schedule. */
const SCHEDULES = [
  {
    name: "Working hours",
    rows: [{ days: [1, 2, 3, 4, 5], start: "09:00", end: "17:00" }],
    overrides: [] as { inDays: number; start: string; end: string }[],
  },
  {
    name: "Weekend studio",
    rows: [{ days: [6], start: "10:00", end: "14:00" }],
    overrides: [{ inDays: 12, start: "11:00", end: "13:00" }],
  },
];

async function main() {
  const sql = new SQL(CALCOM_DB);
  const hash = await Bun.password.hash(HOST.password, { algorithm: "bcrypt", cost: 10 });

  await sql.begin(async (tx) => {
    await tx`delete from "Booking" where "userId" in (select id from users where email = ${HOST.email})`;
    // Cascades to the user's schedules, availability, event types and password.
    await tx`delete from "EventType" where "userId" in (select id from users where email = ${HOST.email})`;
    await tx`delete from users where email = ${HOST.email}`;

    const [user] = await tx`
      insert into users (id, uuid, username, name, email, "emailVerified", "completedOnboarding",
        locale, "timeZone", "timeFormat", "weekStart", bio, metadata)
      values (${IDS.user}, gen_random_uuid(), ${HOST.username}, ${HOST.name}, ${HOST.email}, now(), true,
        'en', ${HOST.timeZone}, 24, 'Monday',
        'Letterpress and identity work from a small studio on the coast.', '{}'::jsonb)
      returning id`;
    const userId = user.id as number;
    await tx`insert into "UserPassword" ("userId", hash) values (${userId}, ${hash})`;

    let defaultScheduleId = 0;
    for (const [i, s] of SCHEDULES.entries()) {
      const [row] = await tx`
        insert into "Schedule" (id, "userId", name, "timeZone")
        values (${IDS.schedules[i]}, ${userId}, ${s.name}, ${HOST.timeZone}) returning id`;
      if (!defaultScheduleId) defaultScheduleId = row.id;
      for (const r of s.rows) {
        await tx`
          insert into "Availability" ("userId", "scheduleId", days, "startTime", "endTime")
          values (${userId}, ${row.id}, ${sql.array(r.days, "INT")}, ${r.start}::time, ${r.end}::time)`;
      }
      for (const o of s.overrides) {
        await tx`
          insert into "Availability" ("userId", "scheduleId", date, "startTime", "endTime")
          values (${userId}, ${row.id}, (current_date + ${o.inDays}::int), ${o.start}::time, ${o.end}::time)`;
      }
    }
    await tx`update users set "defaultScheduleId" = ${defaultScheduleId} where id = ${userId}`;

    const eventIds = new Map<string, { id: number; length: number; title: string }>();
    for (const [position, e] of EVENT_TYPES.entries()) {
      const [et] = await tx`
        insert into "EventType" (id, title, slug, description, length, hidden, "userId", position,
          locations, metadata)
        values (${IDS.eventTypes + position}, ${e.title}, ${e.slug}, ${e.description}, ${e.length}, ${e.hidden}, ${userId},
          ${EVENT_TYPES.length - position}, '[{"type":"inPerson","address":"Quillon Studio, 4 Harbour Row"}]'::jsonb,
          '{}'::jsonb)
        returning id`;
      await tx`insert into "_user_eventtype" ("A", "B") values (${et.id}, ${userId})`;
      eventIds.set(e.slug, { id: et.id, length: e.length, title: e.title });
    }

    for (const [i, [slug, inDays, hour, status]] of BOOKINGS.entries()) {
      const et = eventIds.get(slug);
      if (!et) throw new Error(`unknown event type ${slug}`);
      const guest = GUESTS[i % GUESTS.length];
      if (!guest) throw new Error("no guests");
      const start = new Date();
      start.setUTCHours(hour, 0, 0, 0);
      start.setUTCDate(start.getUTCDate() + inDays);
      const end = new Date(start.getTime() + et.length * 60_000);
      const [bk] = await tx`
        insert into "Booking" (uid, "userId", "eventTypeId", title, description, "startTime",
          "endTime", status, location, responses, metadata, "userPrimaryEmail")
        values (${`kesai-${i}-${slug}`}, ${userId}, ${et.id},
          ${`${et.title} between ${HOST.name} and ${guest.name}`}, null, ${start}, ${end},
          ${status}::"BookingStatus", 'Quillon Studio, 4 Harbour Row',
          ${JSON.stringify({ name: guest.name, email: guest.email })}::jsonb, '{}'::jsonb, ${HOST.email})
        returning id`;
      await tx`
        insert into "Attendee" (email, name, "timeZone", "bookingId", locale)
        values (${guest.email}, ${guest.name}, 'Europe/London', ${bk.id}, 'en')`;
    }
  });
  await sql.close();
  console.log(`seeded ${HOST.name} (${HOST.email}) with ${EVENT_TYPES.length} event types`);
}

if (import.meta.main) await main();

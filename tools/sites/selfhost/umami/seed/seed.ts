/**
 * Fictional seed for the local Umami (database `umami` in kesai-pg, never `kesai`).
 *
 *   cd tools/sites && bun run selfhost/umami/seed/seed.ts
 *
 * Three made-up websites on `.example` domains, 30 days of visits ending now, a handful of
 * visitors in the last few minutes (so the realtime view has someone), and two custom events.
 * Referrers are `.example` hosts too. Deterministic (fixed ids, seeded random), and it replaces
 * its own rows on every run so "last 24 hours" is never empty. Upstream's `db:seed` is not used:
 * its referrers are real brands.
 *
 * Browser and OS are left empty (Umami shows "Unknown"): its values are product names with
 * brand icons, and the seed holds no real brands.
 */
import { SQL } from "bun";

export const UMAMI_DB =
  process.env.UMAMI_DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:5439/umami";

/** The local admin's password: loopback only, never a real account. */
export const ADMIN = { username: "admin", password: "kesai-local-only" } as const;

export const SITES = [
  {
    id: "00000000-0000-4000-8000-00000000a001",
    name: "Fernway Journal",
    domain: "fernway.example",
    daily: 70,
  },
  {
    id: "00000000-0000-4000-8000-00000000a002",
    name: "Tidepool Docs",
    domain: "docs.tidepool.example",
    daily: 140,
  },
  {
    id: "00000000-0000-4000-8000-00000000a003",
    name: "Brightmoor Shop",
    domain: "shop.brightmoor.example",
    daily: 45,
  },
] as const;

const PAGES: Record<string, [string, string][]> = {
  "fernway.example": [
    ["/", "Fernway Journal"],
    ["/notes/slow-mornings", "Slow mornings"],
    ["/notes/field-guide-to-moss", "A field guide to moss"],
    ["/notes/rain-on-tin", "Rain on tin"],
    ["/about", "About"],
    ["/newsletter", "Newsletter"],
  ],
  "docs.tidepool.example": [
    ["/", "Tidepool Docs"],
    ["/getting-started", "Getting started"],
    ["/guides/sync", "Sync guide"],
    ["/guides/offline", "Working offline"],
    ["/reference/cli", "CLI reference"],
    ["/reference/config", "Config reference"],
    ["/changelog", "Changelog"],
  ],
  "shop.brightmoor.example": [
    ["/", "Brightmoor"],
    ["/candles", "Candles"],
    ["/candles/cedar", "Cedar candle"],
    ["/mugs", "Mugs"],
    ["/cart", "Cart"],
    ["/checkout", "Checkout"],
  ],
};
const REFERRERS = [
  null,
  null,
  null,
  "search.example",
  "news.example",
  "forum.example",
  "mail.example",
  "links.example",
];
const DEVICES = ["desktop", "desktop", "laptop", "mobile", "mobile", "tablet"];
const SCREENS = ["1440x900", "1920x1080", "390x844", "1280x800", "820x1180"];
const COUNTRIES = ["DE", "US", "GB", "FR", "NL", "JP", "BR", "CA", "SE", "IN"];
const LANGS = ["en-US", "de-DE", "en-GB", "fr-FR", "nl-NL", "ja-JP", "pt-BR", "sv-SE"];
const EVENTS: Record<string, string[]> = {
  "fernway.example": ["newsletter_signup", "share_click"],
  "docs.tidepool.example": ["copy_code", "search"],
  "shop.brightmoor.example": ["add_to_cart", "checkout_start"],
};

/** mulberry32: small, seeded, good enough for traffic shapes. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A v4-shaped uuid from the seeded random (stable across runs). */
const uuid = (r: () => number) => {
  const h = Array.from({ length: 32 }, () => Math.floor(r() * 16).toString(16));
  h[12] = "4";
  h[16] = "89ab"[Math.floor(r() * 4)] ?? "8";
  const s = h.join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
};

export async function seedUmami(): Promise<{ sessions: number; events: number }> {
  const sql = new SQL(UMAMI_DB);
  try {
    const [admin] =
      await sql`select user_id from "user" where role = 'admin' order by created_at limit 1`;
    if (!admin) throw new Error("no admin user: run up.sh (the build's migrations create it)");
    // Off the default password, or the app blocks every screen behind "Change password".
    const hash = await Bun.password.hash(ADMIN.password, { algorithm: "bcrypt", cost: 10 });
    await sql`update "user" set password = ${hash} where user_id = ${admin.user_id}`;
    const ids = SITES.map((s) => s.id);
    await sql`delete from event_data where website_id in ${sql(ids)}`;
    await sql`delete from website_event where website_id in ${sql(ids)}`;
    await sql`delete from session where website_id in ${sql(ids)}`;
    for (const s of SITES) {
      await sql`
        insert into website (website_id, name, domain, user_id, created_by, created_at)
        values (${s.id}, ${s.name}, ${s.domain}, ${admin.user_id}, ${admin.user_id}, now() - interval '40 days')
        on conflict (website_id) do update set name = excluded.name, domain = excluded.domain, deleted_at = null`;
    }

    const now = Date.now();
    const hour = 3_600_000;
    const sessions: Record<string, unknown>[] = [];
    const events: Record<string, unknown>[] = [];
    const pick = <T>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)] as T;

    for (const [si, site] of SITES.entries()) {
      const r = rng(1000 + si);
      const pages = PAGES[site.domain] ?? [];
      // 30 days back to now; weekdays busier, afternoons busier, a slow upward trend.
      for (let h = 30 * 24; h >= 0; h--) {
        const t = now - h * hour;
        const d = new Date(t);
        const weekday = d.getUTCDay() % 6 === 0 ? 0.6 : 1;
        const daytime = 0.35 + Math.sin(((d.getUTCHours() - 6) / 24) * Math.PI * 2) * 0.3 + 0.35;
        const trend = 0.8 + (1 - h / (30 * 24)) * 0.4;
        const expected = (site.daily / 24) * weekday * Math.max(0.1, daytime) * trend;
        const count = Math.floor(expected + r());
        for (let i = 0; i < count; i++) {
          const sessionId = uuid(r);
          const visitId = uuid(r);
          const start = t - Math.floor(r() * hour);
          sessions.push({
            session_id: sessionId,
            website_id: site.id,
            browser: null,
            os: null,
            device: pick(r, DEVICES),
            screen: pick(r, SCREENS),
            language: pick(r, LANGS),
            country: pick(r, COUNTRIES),
            created_at: new Date(start),
          });
          const views = 1 + Math.floor(r() * r() * 5);
          const referrer = pick(r, REFERRERS);
          for (let v = 0; v < views; v++) {
            const [path, title] = v === 0 && r() < 0.5 ? (pages[0] ?? ["/", ""]) : pick(r, pages);
            events.push({
              event_id: uuid(r),
              website_id: site.id,
              session_id: sessionId,
              visit_id: visitId,
              created_at: new Date(start + v * Math.floor(20_000 + r() * 90_000)),
              url_path: path,
              page_title: title,
              referrer_domain: v === 0 ? referrer : null,
              hostname: site.domain,
              event_type: 1,
            });
          }
          if (r() < 0.12) {
            events.push({
              event_id: uuid(r),
              website_id: site.id,
              session_id: sessionId,
              visit_id: visitId,
              created_at: new Date(start + views * 60_000),
              url_path: pick(r, pages)[0],
              hostname: site.domain,
              event_type: 2,
              event_name: pick(r, EVENTS[site.domain] ?? ["click"]),
            });
          }
        }
      }
    }
    // Drop anything that landed in the future (the last hour's visits spread forwards).
    const keepSessions = sessions.filter((s) => (s.created_at as Date).getTime() <= now);
    const keepIds = new Set(keepSessions.map((s) => s.session_id));
    const keepEvents = events.filter(
      (e) => keepIds.has(e.session_id) && (e.created_at as Date).getTime() <= now,
    );
    for (let i = 0; i < keepSessions.length; i += 1000)
      await sql`insert into session ${sql(keepSessions.slice(i, i + 1000))}`;
    for (let i = 0; i < keepEvents.length; i += 1000) {
      const batch = keepEvents.slice(i, i + 1000).map((e) => ({
        referrer_domain: null,
        page_title: null,
        event_name: null,
        ...e,
      }));
      await sql`insert into website_event ${sql(batch)}`;
    }
    return { sessions: keepSessions.length, events: keepEvents.length };
  } finally {
    await sql.close();
  }
}

if (import.meta.main) {
  const { sessions, events } = await seedUmami();
  console.log(`[umami seed] ${SITES.length} websites, ${sessions} sessions, ${events} events`);
}

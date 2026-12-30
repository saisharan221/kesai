# Kesai runbook

One page for the things that have to happen by hand. Nothing here belongs in git: passwords, API tokens, or connection strings.

## Roll back a Worker

From a checkout with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` set:

```bash
cd apps/web && bunx wrangler rollback          # kesai.dev
cd apps/mcp && bunx wrangler rollback          # mcp.kesai.dev
cd apps/previews && bunx wrangler rollback     # only after kesai-previews is deployed
```

`wrangler deployments list` shows the version ids. Pass one to `wrangler rollback <version>` to pin it. Rollback does not revert the database or R2.

## Database migrations

Schema lives in `packages/db/src/schema.ts` (Postgres schema `app`) and SQL migrations live in `packages/db/drizzle/`. Merging a PR with new files in `packages/db/drizzle/` automatically runs `.github/workflows/migrate-db.yml` (`bun run db:migrate`) against Supabase via `DIRECT_DATABASE_URL`. **Deploy web** also calls that workflow first and only deploys once it succeeds, so the Worker never runs against an older schema. Applied migrations are recorded in `drizzle.__drizzle_migrations`, so each runs once. To run them by hand (same thing the workflow does):

```bash
DIRECT_DATABASE_URL='postgres://…:5432/postgres' bun run db:migrate
```

- **From a schema edit:** edit `packages/db/src/schema.ts`, then run `bun run db:generate -- --name=<short_description>`. Review the generated `.sql` file in `packages/db/drizzle/` and commit it along with `packages/db/drizzle/meta/`.
- **Hand-written raw SQL:** run `bun run db:new -- --name=<short_description>` to create an empty tracked `.sql` file in `packages/db/drizzle/`, write your SQL inside, and commit it. (Never drop an untracked `.sql` file into `packages/db/drizzle/` — `bun run test` and `bun run db:check` fail if `_journal.json` is out of sync.)
- **New tables:** Workers connect as least-privilege roles (`kesai_web_rw` / `kesai_mcp_ro`, see `packages/db/sql/001_least_privilege.sql`), so include explicit `GRANT` statements in the migration SQL whenever you add a table that `kesai-web` or `kesai-mcp` needs to read or write. Guard them on the role existing (see `0002_sites_grants.sql`) so the migration also runs on a fresh or local database without those roles.
- **Keep migrations re-runnable:** `CREATE … IF NOT EXISTS`, constraints in `DO $$ … EXCEPTION WHEN duplicate_object` blocks, `ADD COLUMN IF NOT EXISTS`, no `DROP` (`packages/db/src/migrations.test.ts` enforces all of this; a deliberate drop changes that test in the same PR). Production was built with `db:push` before migrations existed; don't `db:push` to it any more.
- **Known drift, left alone:** `db:push` always wants to re-set the `'{}'` array defaults on `app.compare_sets` (a drizzle-kit quirk); the migrations don't touch existing tables, so this stays as it is.
- **Brand-new database:** run `bun run db:migrate`, then `packages/db/sql/001_least_privilege.sql` (it creates the roles and grants on the base tables), then apply the grant migrations by hand, since they already ran (as no-ops) before the roles existed: `psql "$DIRECT_DATABASE_URL" -f packages/db/drizzle/0002_sites_grants.sql`. Production already has the roles, so this is only for new environments.

## Pause preview builds

In the GitHub repo settings, set the Actions variable `PREVIEWS_ENABLED` to `false`. The Build previews workflow skips ingest, build, and publish until it is `true` again. Pages keep serving the last R2 objects and the last catalog rows.

## Sites (/sites)

Teardowns of real product UI live in `tools/sites/content/` (reviewed JSON + webp screenshots).
The **Publish sites** workflow uploads screenshots to R2 under `sites/` and upserts
`app.sites`, `app.site_screens` and `app.site_parts`.

**Nothing to run by hand.** Publish sites runs after every successful **Deploy web** on `main`
(which applies the migrations first, so the tables are always there before publishing), on Mondays
after Build previews (re-matching against new previews), and on demand. It publishes the exact
commit Deploy web deployed, and it's idempotent, so extra runs are harmless. Content-only commits
(`tools/sites/**`) also trigger Deploy web, so they flow through the same path. Until the first
publish, `/sites` shows its empty state and nothing else changes.

**Approve parts.** Only parts with `"status": "approved"` are public. A person signs each one:
`bun --filter @cc/sites-tool review` opens a page that shows the evidence next to every check
([how](../tools/sites/README.md#approve-parts)). Commit `tools/sites/content` and merge.

**Running parts and their install files.** The web build writes them into the Worker's static assets
(`apps/web/scripts/parts.ts`): `/demo` runs the parts in a sandbox, `/r` is the shadcn registry that
`npx shadcn add https://kesai.dev/r/…` reads. Both hold approved parts only, so nothing has to be
uploaded and rolling back the Worker rolls them back too. The homepage is the one exception: it runs
two parts itself, approved or not (`tools/kits-demo/src/home`: Plane's board and Cal.com's booker).

**Republish now.** Actions → Publish sites → Run workflow (or
`gh workflow run "Publish sites" --repo saisharan221/kesai`).

**Pause / stop.** Set the Actions variable `SITES_ENABLED` to `false`
(`gh variable set SITES_ENABLED --body false --repo saisharan221/kesai`). Unset or any
other value means enabled. Pages keep serving the last published rows.

**Takedown.** A product asks to be removed (or a screenshot shows something it shouldn't):

1. Hide its pages now, without a deploy: `update app.sites set archived = true where slug = '<slug>';`
   Archived sites disappear from `/sites`, search, the sitemap, the "Seen in" strips and MCP.
   Publishing never un-archives a site, so this holds until someone clears it by hand.
2. Take the running parts and their code down too. They are static files in the web Worker, so the
   database can't hide them: they stay up until a deploy without them. In one commit, set
   `"archived": true` in `tools/sites/content/<slug>/site.json` (or delete the folder; the next publish
   then deletes its rows), which removes them from `/demo` and `/r`. Take it off the homepage and
   `/design` as well, if it is there: the screens in the homepage's landscape
   (`src/components/home/world/places.ts` and `studies.ts` in `apps/web`, then
   `scripts/world-pictures.ts`), the two parts it runs (`tools/kits-demo/src/home`), the papers it
   prints (`src/components/home/papers/papers.ts`) and `RUN_PARTS` in `src/content/run.ts`. Merge.
3. Delete the R2 prefix `sites/<slug>/`.

To take one screen out of MCP `find_references` without removing it from `/sites`, set its
`"reference"` to `"hidden"` with a `"referenceReview"` note and publish, or
`update app.site_screens set reference_status = 'hidden' where id = '<site>/<screen>';`.

To hide a single part instead, set its `"status"` to `"hidden"` with a `"review"` note and
publish, or `update app.site_parts set status = 'hidden' where id = '<site>/<screen>/<part>';`.

## Admin (/admin)

`kesai.dev/admin` is the internal ops area. It returns 404 to everyone except signed-in Clerk users
whose verified email is on `ADMIN_EMAILS`, or whose `publicMetadata.role` is `"admin"` (set in the
Clerk dashboard). With neither, nobody gets in. The account must also be safe from a stolen password:
either Clerk two-step login is on, or the account has no password and the admin email is its linked
Google account (Google's own two-step login then guards every way in). Otherwise the admin gets the
same 404 and the Worker logs `[admin] denied: <reason>`. Every admin server function re-checks all of this.

```bash
cd apps/web
bunx wrangler secret put ADMIN_EMAILS              # e.g. you@kesai.dev,ops@kesai.dev
bunx wrangler secret put POSTHOG_PERSONAL_API_KEY  # personal key, query:read on project 387102 (EU)
```

The MCP ops report runs HogQL against PostHog (`POSTHOG_API_HOST`, default `https://eu.posthog.com`;
`POSTHOG_PROJECT_ID`, default `387102`) and caches each window for five minutes per isolate
(**Refresh** skips the cache). Agent feedback comes from `app.mcp_feedback`, or from PostHog
`$mcp_feedback` events when the database is unreachable. Without the PostHog key the page says so and
still shows feedback.

Local development without Clerk: put `ADMIN_DEV_BYPASS=1` in `apps/web/.dev.vars` and run
`bun run dev`. The bypass only exists in `vite dev` builds (`import.meta.env.DEV`), never in a deploy.

### Broadcast emails (/admin/emails)

Compose in Markdown, preview the exact email, pick an audience (everyone, active or joined in the
last 30 days, admins only) and send. Recipients are Clerk users with a verified primary email;
anyone with `privateMetadata.emailOptOut = true` is skipped. Every email carries an unsubscribe link
and RFC 8058 one-click `List-Unsubscribe` headers that set that flag. Each send, test and dry run
is logged in `app.email_broadcasts`. **Changelog → Draft email** prefills the composer from an entry.

Without `RESEND_API_KEY` every send is a dry run: logged, nothing delivered. To go live:

1. Verify the sending domain in Resend (SPF, DKIM) and pick the from address.
2. `cd apps/web && bunx wrangler secret put RESEND_API_KEY`, then `EMAIL_FROM` (e.g.
   `Kesai <hello@kesai.dev>`) and `EMAIL_UNSUBSCRIBE_SECRET` (any long random string; without it the
   links are signed with a key derived from `CLERK_SECRET_KEY`, and rotating that key breaks links in
   emails already sent).
3. Send a test to yourself, check it in Gmail and Outlook, then send to **Admins only** before
   everyone. A send confirms the exact head count, and the server refuses it if the audience changed.

## Rotate credentials

Do these one at a time. Confirm `https://kesai.dev/api/health` and `https://mcp.kesai.dev/health` both return `"dbConfigured": true` before rotating the next secret.

**Database.** Run `packages/db/sql/001_least_privilege.sql` in the Supabase SQL editor, (it leaves
the sites grants from migration `0002_sites_grants` in place). Set passwords there (`ALTER ROLE ... PASSWORD`), never in the repo. Create two Hyperdrive configs on the Supavisor **session pooler, port 5432** with explicit connection limits summing under Supabase's 15-slot session cap (`8 + 5 = 13 < 15`) and query caching enabled:

```bash
bunx wrangler hyperdrive create kesai-web-rw \
  --connection-string 'postgres://kesai_web_rw.<project-ref>:<password>@<pooler-host>:5432/postgres' \
  --origin-connection-limit 8 --caching-disabled false --max-age 60 --swr 300
bunx wrangler hyperdrive create kesai-mcp-ro \
  --connection-string 'postgres://kesai_mcp_ro.<project-ref>:<password>@<pooler-host>:5432/postgres' \
  --origin-connection-limit 5 --caching-disabled false --max-age 60 --swr 300
```

Put the new ids in `apps/web/wrangler.jsonc` and `apps/mcp/wrangler.jsonc`, deploy both Workers, then delete the old Hyperdrive configs. Do **not** point Hyperdrive at port 6543 (Supavisor transaction mode hangs Hyperdrive's session handshake); instead keep Hyperdrive on port 5432 with bounded `origin-connection-limit` (`8 + 5 = 13 < 15`), while CI batch jobs (`ingest`, `logos`, `compare`, `sync-db`) use port 6543 (`DATABASE_URL`) so they never compete for session slots. Migrations stay on port 5432 (`DIRECT_DATABASE_URL`).

**R2.** Create a new access key on the `kesai-previews` bucket, update the GitHub Actions secrets `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`, then delete the old key.

**Cloudflare.** Roll `CLOUDFLARE_API_TOKEN` (Workers deploy). Update the GitHub secret, deploy once, then revoke the old token.

## Preview response headers

`previews.kesai.dev` is a public R2 custom domain, which cannot attach `X-Content-Type-Options` or `Content-Security-Policy`. `apps/previews` is the Worker that does. Before the first deploy, remove the custom domain from the R2 bucket (the bucket itself stays). Then set the Actions variable `DEPLOY_PREVIEWS_ENABLED` to `true` and run the Deploy previews workflow. HTML responses send `Content-Security-Policy: frame-ancestors https://kesai.dev https://www.kesai.dev` and every object sends `X-Content-Type-Options: nosniff`.

## www to apex

`https://www.kesai.dev/*` 301s to `https://kesai.dev/*` inside the kesai-web Worker. No Cloudflare Redirect Rule is required once that deploy is live.

## Takedown and opt-out

A library opt-out is a row in `app.submissions` with `kind = 'opt_out'`. To take a library down immediately:

1. Set `archived = true` on `app.libraries` for that slug (the sitemap and directory skip archived libraries).
2. Delete its preview rows (`app.previews`) and remove its id from `app.compare_sets.entry_ids`.
3. Delete the R2 prefix `<slug>/` and `logos/128/<slug>.png`.
4. Set `PREVIEWS_ENABLED` as above if a rebuild would otherwise put it back, and add the slug to the registry skip list before the next ingest.

Confirm the library URL 404s and the compare page no longer shows it.

## WordPress.com marketing blog (`CMS_ORIGIN`)

`kesai.dev/blog`, `/blog/<slug>`, `/blog/rss.xml` and the blog entries in `/sitemap.xml` are rendered natively by the `kesai-web` Worker from a WordPress.com site. Content is read from WordPress.com's public REST API (`public-api.wordpress.com/wp/v2/sites/<host>`), which serves published posts on every plan (Free included) with no plugin and no token. Drafts and private posts are never fetched.

1. Point the Worker at the site. Either set the GitHub Actions variable `CMS_ORIGIN=https://<your-site>.wordpress.com` (Settings → Secrets and variables → Actions → Variables) and run **Deploy web**, which passes `--var CMS_ORIGIN:…` to `wrangler deploy`; or set it directly on the Worker with `cd apps/web && bunx wrangler secret put CMS_ORIGIN`. A secret survives later deploys; a plain variable added in the dashboard is replaced by the next `wrangler deploy`. Use one of the two, not both (the binding names would collide).
2. Publish posts on WordPress.com. They appear on `kesai.dev/blog` within about two minutes (60s in-Worker cache plus 60s edge cache), and links between posts are rewritten to `kesai.dev/blog/<slug>`.

Check it with `curl -s https://kesai.dev/api/health` (`"cmsConfigured": true`) and `curl -sI https://kesai.dev/blog/rss.xml`. A custom domain (`https://blog.kesai.dev`) works too: the Worker tries WordPress.com's API for that host first and falls back to `<origin>/wp-json/wp/v2` (self-hosted or Business sites). If WordPress is unreachable, `/blog` shows a short retry message and the sitemap keeps only `/blog`; nothing else on the site is affected. Unset `CMS_ORIGIN` to hide the blog links again.

## Repository settings

The cloud agent token cannot change branch protection, Dependabot security updates, or secret scanning (`Resource not accessible by integration`). Run these as the repo owner. The check name is `ci` (the job in `.github/workflows/ci.yml`).

```bash
gh api -X PUT repos/saisharan221/kesai/branches/main/protection \
  --input - <<'JSON'
{
  "required_status_checks": { "strict": true, "contexts": ["ci"] },
  "enforce_admins": true,
  "required_pull_request_reviews": null,
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON

gh api -X PUT repos/saisharan221/kesai/vulnerability-alerts
gh api -X PUT repos/saisharan221/kesai/automated-security-fixes
gh api -X PATCH repos/saisharan221/kesai --input - <<'JSON'
{
  "security_and_analysis": {
    "secret_scanning": { "status": "enabled" },
    "secret_scanning_push_protection": { "status": "enabled" }
  }
}
JSON
```

Secret scanning on a private repository needs GitHub Advanced Security. If the last call returns a plan error, that is the blocker. Do not make the repository public to turn it on.

`.github/dependabot.yml` already opens weekly version PRs for bun and GitHub Actions. The two `gh api` calls above turn on vulnerability alerts and Dependabot security updates.

## Uptime

`.github/workflows/uptime.yml` requests both health URLs every 15 minutes and fails unless each body contains `"dbConfigured": true`. A failure emails repository watchers who have Actions notifications on. That is the alert.

## MCP Analytics (PostHog)

`apps/mcp` is instrumented with PostHog's official `@posthog/mcp` + `posthog-node` SDK (`instrument(server, posthog, ...)`), flushing via `executionCtx.waitUntil(...)` so instrumentation adds zero latency to MCP tool responses and fails silently if PostHog is unconfigured or unreachable.

- **Native MCP events:** `$mcp_initialize`, `$mcp_tools_list`, `$mcp_tool_call` (with `$mcp_intent`, `$mcp_llm_model`, `$mcp_duration_ms`, `$mcp_parameters`, `$mcp_response`, and stateless session correlation), `$mcp_resources_list`, `$mcp_resource_read`, `$mcp_prompt_get`, `$mcp_feedback` (via the `send_feedback` virtual tool), `$mcp_unknown_tool`, and `$exception` on tool failures, plus HTTP-edge `mcp_auth_failed` (401) and `mcp_rate_limited` (429).
- **Configuration:** Set GitHub Actions secret `POSTHOG_API_KEY` (PostHog project API key `phc_...`) and optional variable `POSTHOG_HOST` (defaults to `https://eu.i.posthog.com`; use `https://us.i.posthog.com` for US Cloud). `SERVER_BUILD` is automatically set from `${{ github.sha }}` on deploy (`$mcp_server_build`).
- **Verify:** Run **Deploy MCP** (`.github/workflows/deploy-mcp.yml`), then confirm `curl -s https://mcp.kesai.dev/health` returns `"analyticsConfigured": true`.
- **Privacy:** `@posthog/mcp` automatically scrubs credentials and structured PII from `$mcp_intent` and feedback; Kesai's `beforeSend` additionally redacts `get_shortlist` slugs, `check_design` DOM/self-report payloads, bulky `get_component_source` responses, and `kdu_` ephemeral upload tokens (never emitted in `get_design_playbook` or HTTP telemetry). Unauthenticated sessions are personless (`process_person_profile: false`).

## Design audits & sessions (ephemeral MCP state)

Waves 2–3 provide zero-token audit uploads, multi-round `check_design` session tracking, and zero-401 scoped upload tokens on `mcp.kesai.dev`, backed by two ephemeral Postgres tables in schema `app`.

- **Ephemeral tables:**
  - `app.mcp_design_audits`: stores compact DOM metrics JSON (`kesai-audit/8`) uploaded via `POST /design/audits` under an opaque `auditId`, expiring automatically after **24 hours** (`expires_at`).
  - `app.mcp_design_sessions`: stores multi-round `check_design` progression under a `sessionId` (score history, resolved vs. remaining findings across rounds; **24-hour TTL**), as well as hashed scoped upload tokens (`utok_<32hex>`, **2-hour TTL**, principal-bound).
  - Expired rows are filtered out on every read (`expires_at > now()`) and pruned opportunistically on writes so ephemeral state stays bounded without a separate cron.
- **Scoped ephemeral upload tokens (`kdu_...`, 2h TTL):**
  - `get_design_playbook` (Playbook v3.8) automatically mints and returns a scoped ephemeral upload token (`kdu_...`) so OAuth MCP clients (Claude Code, Cursor, etc.) can run `curl -fsSL https://mcp.kesai.dev/design/run.mjs | node - <url> --theme both --upload --token <kdu_...>` with zero 401 friction. Existing `KESAI_TOKEN` / `ksm_...` bearer auth remains supported for headless agents.
  - **Security & privacy invariants:** `kdu_...` tokens are stored **only** as SHA-256 hashes (`utok_<32hex>`) inside `app.mcp_design_sessions` with a **2-hour TTL** (`expires_at`) and bound to the minting principal — plaintext tokens are never persisted. They are accepted **only** on `POST /design/audits`, strictly rejected on `POST /mcp`, excluded from PostHog MCP telemetry, and omitted from Worker logs.
- **Least-privilege grants (`kesai_mcp_ro`):** `kesai_mcp_ro` stays read-only on the catalog tables (`app.libraries`, `app.previews`, `app.compare_sets`, `app.shortlists`, `app.shortlist_items`, `app.sites`, `app.site_screens`, `app.site_parts`) and `INSERT`-only on `app.mcp_feedback`, while receiving scoped `SELECT, INSERT, UPDATE, DELETE` strictly on `app.mcp_design_audits` and `app.mcp_design_sessions` (zero grants for `PUBLIC`, `anon`, or `authenticated`). On a brand-new database bootstrapped with `001_least_privilege.sql`, re-apply the Wave 2 design-audits/sessions grant migration alongside the other `*_grants.sql` migrations.
- **HTTP endpoints on `mcp.kesai.dev`:**
  - `GET /design/run.mjs`: serves the zero-install Node audit runner (`kesai-audit/8`) supporting `--theme both --upload --token <kdu_...>` (or `KESAI_TOKEN` / `ksm_...`). Both `run.mjs` and `@kesai/audit` automatically fall back to cached Playwright Chromium builds or installed system Chrome/Chromium/Edge channels (`--browser-path` / `--channel` optional) when the pinned Chromium revision isn't installed.
  - `POST /design/audits`: validates and stores compact DOM metrics JSON (size-bounded and rate-limited) in `app.mcp_design_audits` with a 24h TTL, accepting scoped `kdu_...` upload tokens (verified via `utok_<32hex>` SHA-256 lookup) as well as `ksm_...` / OAuth bearer tokens, returning an `auditId` for `check_design`.
- **Playbook v3.8 / `kesai-audit/8` & catalog DX:**
  - `check_design` supports multi-language `primaryAction` arrays (e.g. `["Rent a GPU", "Hyr en GPU"]`), the `visual-appeal` website visual-richness & canvas/motion check, and brand-kit `specs.shape` (`controlRadii` / `containerRadii` / `radii`).
  - `search_components`, `compare_components`, `get_shortlist`, and `find_components_like` return static `imageLight` / `imageDark` preview image URLs on `previews.kesai.dev` alongside live HTML `previewUrl`.
  - `search_components` handles multi-word natural-language queries (filler stripping, UI synonyms, ranked OR fallback); `get_component_source` auto-caps large multi-file bundles (default 24 KB) with a full file manifest (`file` / `files` / `summaryOnly` / `maxChars`) and surfaces React 19 `react-hooks` v7 static lint facts (`lintClean`, `lintNotes`).
- **Hyperdrive volatile `now()` cache-bypass rule:** The `kesai-mcp-ro` Hyperdrive config has query caching enabled (`--caching-disabled false --max-age 60 --swr 300`) for catalog reads. Cloudflare Hyperdrive automatically bypasses its query cache for statements containing volatile Postgres functions such as `now()`. Every `SELECT` against `app.mcp_design_audits` and `app.mcp_design_sessions` (including `utok_<32hex>` upload-token lookups) **must** keep an inline `now()` predicate (e.g. `expires_at > now()`) — never replace it with a JS-bound timestamp parameter, or Hyperdrive may serve stale/missing audit uploads, upload tokens, or session progress for up to 60–300 seconds.
- **Privacy guarantee:** Source code, screenshots, assets, and full local DOM/HTML stay on the user's machine. What reaches `mcp.kesai.dev` via `check_design` or `POST /design/audits` is the compact `audit.js` JSON (layout/style metrics, sanitized origin + pathname with URL query/fragment stripped, document title, visible headings, button labels, and short flagged text excerpts), plus any console errors or brief/specs/decisions submitted to `check_design` (24-hour automatic expiry) and optional `send_feedback` text. PostHog `beforeSend` strictly allowlists only non-sensitive metadata (`pattern`, `mode`, `aggressiveness`, counts) on `check_design`, strips `kdu_` upload tokens, and drops response bodies; Worker error logs record only sanitized error codes (never Drizzle bound parameters or tokens).

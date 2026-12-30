# Proof build, 2026-12-04 (playbook v3.5)

One With Kesai build, used to test playbook v3.5. It isn't part of any blind vote.

- **Brief:** the dashboard brief from `../../briefs.json`, plus the direction "soft, very rounded, calm".
- **Agent:** one Claude Sonnet agent with only the user's prompt, the MCP's connect-time
  instructions and the real tools through `bun run mcp`.
- **Result:** it looped until `check_design` reported no failure (0 fail, 3 warn, 52 pass). Nobody
  edited it. The agent chose periwinkle (#4a5fd0) as its accent.

`kesai/dashboard-soft.html` is the agent's file as written.

## On /design: the With Kesai side of the first screen

`bun run publish-builds` copies this file to `apps/web/public/media/design/builds/2026-12-04-v8/` with
its fonts inlined and nothing else changed. `bun run proof` scores it with the current checker, beside
the prompt-only dashboard from `../2026-12-04`, and takes the screenshots. The page says that this
build got the extra line of direction above.

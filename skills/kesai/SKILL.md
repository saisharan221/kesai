---
name: kesai
description: Build product UI from real product UI instead of defaults. Use when designing, building, redesigning or reviewing a screen, dashboard, settings page, table, form, landing page or component; when choosing a UI component library or comparing components (date picker, dialog, command menu, table, chart…); or when asked to remove "AI slop", make a UI look less AI-generated, or audit a design. With the Kesai MCP server (https://mcp.kesai.dev/mcp) you study screens of shipped products, install working parts of them where they are open, compare components from open-source libraries and check the rendered page. Without it, the bundled 30-tell checklist still applies.
license: MIT
metadata:
  homepage: https://kesai.dev
  mcp: https://mcp.kesai.dev/mcp
  source: https://github.com/saisharan221/kesai
---

# Kesai: build with real product UI

Generated UI looks the same everywhere because agents design from memory: the same card row, eyebrow labels, accent stripes, glow and hand-rolled components. This skill has you study screens people already use every day, build with real parts instead of guesses, and check the rendered result.

## 1. Connect the Kesai MCP server (once)

Check whether tools such as `get_design_playbook`, `find_references` and `check_design` are available. If not, ask the user to add the server (no account or API key needed):

- Claude Code: `claude mcp add --transport http kesai https://mcp.kesai.dev/mcp`
- Codex: `codex mcp add kesai --url https://mcp.kesai.dev/mcp`
- Cursor, in `.cursor/mcp.json`: `{"mcpServers":{"kesai":{"url":"https://mcp.kesai.dev/mcp"}}}`
- VS Code, in `.vscode/mcp.json`: `{"servers":{"kesai":{"type":"http","url":"https://mcp.kesai.dev/mcp"}}}`
- Antigravity: `agy mcp add kesai https://mcp.kesai.dev/mcp`
- Claude Desktop: Settings, Connectors, Add custom connector, then `https://mcp.kesai.dev/mcp`
- Anything else: https://kesai.dev/docs

If the user doesn't want it, skip to "Without the MCP" below.

## 2. The loop (with the MCP)

Follow these in order. Don't write UI code before step 4.

1. **Brief.** Write 4–6 lines: who uses it, the one job, how often, `platform` (product UI) or `website` (pages that explain and convince), and the one thing this product does that a generic version would not.
2. **Playbook.** Call `get_design_playbook({ pattern, mode })`. It returns the steps, the dials and the query for references. Follow it over your own defaults.
3. **References.** Call `find_references` with that query. Open each `imageUrl`, pick 2–3 that differ from each other, and write one mechanism to carry over and one thing to leave out for each. Study them; never copy screenshots, logos, copy or brand colours.
4. **Commit to specs.** Before code, write type sizes, spacing steps, radius, accent count, fonts and density, starting from the main reference's measured `specs`. Every value needs a reason tied to the brief or a reference. "Library default" is not a reason.
5. **Build with real parts.** When a reference lists `parts`, they are working pieces of that product (table, filters, chart, menu, calendar). Install the ones the brief needs with their `installCmd` instead of writing them, then give them the project's tokens and data; `get_build_kit` has the wiring, the licence and the credit to keep. `find_teardown({ query })` searches the rest. For everything else use strong project primitives, then `compare_components` (measured gzip size, primitive, licence, install command) and `search_components`; fetch with `get_component_source` and keep its credit header.
6. **Compose, then every state.** Get the layout right with realistic content (long names, many rows) before borders, shadows or motion. Render empty, loading, error and long-content states.
7. **Audit the rendered page.** Screenshot desktop 1440×900 and phone 390×844 (plus dark mode if shipped). Run the audit script from `get_design_playbook({ section: "audit" })` in the page and pass the results, your specs and references to `check_design`. No browser? Pass `selfReport` instead (scored at lower confidence).
8. **Fix and re-check** until `check_design` passes. A warning you deliberately keep needs an exception with a reason.
9. **Report** the references used, your three most visible decisions as "decision → mechanism → what the user gets", the check results, and what you could not verify.

The full step text is in [references/workflow.md](references/workflow.md).

## 3. Without the MCP

You can still apply the method:

- Do steps 1, 4 and 6 above. Use the user's existing design system or a library they already depend on for components; when choosing between libraries, compare them live at `https://kesai.dev/compare/<type>` (e.g. `date-picker`, `dialog`, `command-menu`).
- Before calling it done, go through [references/tells.md](references/tells.md) against a screenshot at real size. Fix every tell that applies unless its "Fine when" line covers your case, and say which ones you kept and why.

## Quick checklist (the most common tells)

- No eyebrow label over every heading; no heading + subtitle + description stacks.
- No dot separators, thin accent stripes, icons in tinted squares or sparkle emoji.
- Not everything in cards; no row of three identical cards by reflex.
- No glow, gradient text or glass unless the product's brand already uses it.
- One accent colour plus status colours; red only for errors.
- Buttons are short verbs, not sentences. No hype words ("seamless", "supercharge", "effortless").
- Empty states keep the layout's height and offer one clear action.
- Motion only where it explains a change.

All 30 tells, drawn live next to their fixes: https://kesai.dev/design/tells

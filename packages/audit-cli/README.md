# `@kesai/audit`

Run Kesai's DOM design audit across desktop (`1440×900`), tablet (`820×1180`), and phone (`390×844`) viewports in light and dark themes, capture console errors and optional screenshots, and upload compact `auditIds` for `check_design` or CI.

Zero required npm dependencies — installs in <1s and uses your project's or global `playwright` / `playwright-core`.

## Quick Start

### Coding Agents (compact `auditIds`, <300 bytes)

Upload audits directly to Kesai MCP so your agent passes tiny `auditIds` instead of 14–17 KB of raw JSON:

```bash
export KESAI_TOKEN=ksm_...
npx @kesai/audit http://localhost:5173 --viewports desktop,tablet,phone --theme both --upload --json
```

Output:

```json
{ "auditIds": ["aud_01...", "aud_02..."], "console": [] }
```

Then call `check_design({ auditIds, console })` in MCP.

### Zero-Install Hosted Runner

No package install required — pipe straight from your Kesai MCP server:

```bash
curl -fsSL https://mcp.kesai.dev/design/run.mjs | node - http://localhost:5173 \
  --viewports desktop,tablet,phone --theme both --upload
```

### Local Dev (save JSON + screenshots)

```bash
npx @kesai/audit http://localhost:5173 \
  --viewports desktop,phone \
  --theme both \
  --root "#main-content" \
  --screenshots ./audit-shots \
  --out ./audit-report.json
```

Against a local unauthenticated Kesai MCP server:

```bash
npx @kesai/audit http://localhost:5173 --mcp-url http://localhost:8787 --upload
```

### GitHub Actions CI

```yaml
- name: Run Kesai design audit
  env:
    KESAI_TOKEN: ${{ secrets.KESAI_TOKEN }}
  run: |
    npx @kesai/audit http://localhost:5173 \
      --viewports desktop,tablet,phone \
      --theme both \
      --upload \
      --check \
      --screenshots ./artifacts/design-audit
```

`--check` invokes `check_design` over Streamable HTTP MCP and exits with code `1` on verdict `fix`, console errors, or network/audit errors.

## Options

| Flag                    | Default                     | Description                                                                  |
| ----------------------- | --------------------------- | ---------------------------------------------------------------------------- |
| `--viewports <list>`    | `desktop,tablet,phone`      | Comma-separated presets (`desktop`, `tablet`, `phone`) or `WxH` (`1280x800`) |
| `--theme <mode>`        | `light`                     | `light`, `dark`, or `both`                                                   |
| `--root <selector>`     | —                           | Scope audit to a CSS selector (`window.__kesaiAuditRoot`)                    |
| `--max-examples <n>`    | —                           | Max example elements per check, `1–20` (`window.__kesaiAuditMaxExamples`)    |
| `--wait <ms>`           | `300`                       | Settle delay after scrolling back to top                                     |
| `--wait-for <selector>` | —                           | Wait for a CSS selector before scrolling and auditing                        |
| `--screenshots <dir>`   | —                           | Save full-page PNGs (`desktop-light.png`, `phone-dark.png`, …)               |
| `--out <file>`          | —                           | Write full JSON bundle locally                                               |
| `--upload`              | `false`                     | POST audits to `<mcp-url>/design/audits` and return compact `auditIds`       |
| `--check`               | `false`                     | Call `check_design` over MCP and fail CI on `fix` or console errors          |
| `--pattern <name>`      | —                           | Optional pattern passed to `check_design` with `--check`                     |
| `--mode <mode>`         | —                           | Optional `platform` or `website` mode for `--check`                          |
| `--mcp-url <url>`       | `https://mcp.kesai.dev`     | Kesai MCP origin                                                             |
| `--audit-url <url>`     | `<mcp-url>/design/audit.js` | Override `audit.js` URL                                                      |
| `--token <bearer>`      | `$KESAI_TOKEN`              | Bearer token for `--upload` / `--check`                                      |
| `--json`                | `false`                     | Emit compact JSON to stdout                                                  |

## Requirements

- Node.js 20+ or Bun
- `playwright` or `playwright-core` installed in your project (`npm i -D playwright && npx playwright install chromium`) or globally.

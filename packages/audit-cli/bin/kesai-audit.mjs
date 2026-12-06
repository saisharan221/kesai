#!/usr/bin/env node
import { runAuditCli } from "../src/runner.mjs";

runAuditCli(process.argv.slice(2))
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`kesai-audit: ${message}\n`);
    process.exitCode = 1;
  });

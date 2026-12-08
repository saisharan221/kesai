import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SERVER_VERSION } from "./server.ts";

const root = resolve(import.meta.dir, "../../..");
const readJson = (path: string) => JSON.parse(readFileSync(resolve(root, path), "utf8"));

describe("distribution manifests", () => {
  it("keep the MCP Registry server.json in sync with the running server", () => {
    const server = readJson("server.json");
    expect(server.version).toBe(SERVER_VERSION);
    expect(server.description.length).toBeLessThanOrEqual(100);
    expect(server.remotes).toEqual([{ type: "streamable-http", url: "https://mcp.kesai.dev/mcp" }]);
  });

  it("keep the Claude Code plugin pointing at the same server and version", () => {
    const plugin = readJson(".claude-plugin/plugin.json");
    expect(plugin.version).toBe(SERVER_VERSION);
    expect(plugin.mcpServers.kesai).toEqual({ type: "http", url: "https://mcp.kesai.dev/mcp" });
  });
});

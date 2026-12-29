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

  it("name every tool in the README, and no tool that is gone", () => {
    const tools = readJson("apps/web/src/content/mcp-tools.json") as { name: string }[];
    const readme = readFileSync(resolve(root, "README.md"), "utf8");
    const table = readme.slice(
      readme.indexOf("## MCP tools"),
      readme.indexOf("## How it is built"),
    );
    const named = [...table.matchAll(/^\| `([a-z_]+)`/gm)].map((match) => match[1] as string);
    expect(named.toSorted()).toEqual(tools.map((tool) => tool.name).toSorted());
  });
});

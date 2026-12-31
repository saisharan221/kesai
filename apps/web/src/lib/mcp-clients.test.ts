import { describe, expect, it } from "bun:test";
import { cursorInstallUrl, mcpClients, vscodeInstallUrl } from "./mcp-clients.ts";

const URL = "https://mcp.kesai.dev/mcp";

describe("mcp clients", () => {
  const clients = mcpClients(URL);

  it("builds a Cursor deep link whose config decodes to the endpoint", () => {
    const link = new globalThis.URL(cursorInstallUrl(URL));
    expect(link.protocol).toBe("cursor:");
    expect(link.searchParams.get("name")).toBe("kesai");
    const config = JSON.parse(atob(link.searchParams.get("config") ?? ""));
    expect(config).toEqual({ url: URL });
  });

  it("builds a VS Code deep link carrying a named HTTP server", () => {
    const link = vscodeInstallUrl(URL);
    expect(link.startsWith("vscode:mcp/install?")).toBe(true);
    const entry = JSON.parse(decodeURIComponent(link.slice("vscode:mcp/install?".length)));
    expect(entry).toEqual({ name: "kesai", type: "http", url: URL });
  });

  it("points every client at the same endpoint, never at an API key", () => {
    for (const client of Object.values(clients)) {
      if (client.id !== "agents" && client.id !== "skill") expect(client.code).toContain(URL);
      expect(client.code.toLowerCase()).not.toMatch(/api[_-]?key|bearer|authorization/);
    }
  });

  it("uses the documented commands for the CLI clients", () => {
    expect(clients["claude-code"].code).toBe(`claude mcp add --transport http kesai ${URL}`);
    expect(clients.codex.code).toBe(`codex mcp add kesai --url ${URL}`);
    expect(JSON.parse(clients.cursor.code)).toEqual({ mcpServers: { kesai: { url: URL } } });
    expect(JSON.parse(clients.antigravity.code)).toEqual({
      mcpServers: { kesai: { serverUrl: URL } },
    });
  });

  it("has a prompt any agent can follow, and one click where the client takes a link", () => {
    expect(clients.prompt.code).toContain("/llms.txt");
    expect(clients.prompt.code).toContain(URL);
    expect(clients.prompt.code).toContain("npx skills add");
    expect(clients.prompt.code).toContain("find_references");
    expect(clients.cursor.install?.href).toBe(cursorInstallUrl(URL));
    expect(clients.vscode.install?.href).toBe(vscodeInstallUrl(URL));
  });
});

// The MCP tool reference shown on kesai.dev/docs/tools, built from the server's own `tools/list`
// (real zod schemas, real descriptions). `tool-docs.test.ts` fails when the committed snapshot in
// apps/web drifts; `bun run tools:docs` in apps/mcp rewrites it.
import { createApp } from "./app.ts";
import { fakeFetch, fixtureCatalog, TEST_ENV } from "./testing.ts";

export interface ToolParamDoc {
  name: string;
  type: string;
  required: boolean;
  description: string;
  default?: unknown;
  values?: string[];
}

export interface ToolDoc {
  name: string;
  title: string;
  description: string;
  readOnly: boolean;
  params: ToolParamDoc[];
}

interface JsonSchema {
  type?: string | string[];
  description?: string;
  default?: unknown;
  enum?: unknown[];
  items?: JsonSchema;
  anyOf?: JsonSchema[];
  properties?: Record<string, JsonSchema>;
  required?: string[];
}

function typeOf(schema: JsonSchema): string {
  if (schema.enum) return "enum";
  if (schema.anyOf) return [...new Set(schema.anyOf.map(typeOf))].join(" | ");
  if (schema.type === "array") return `${schema.items ? typeOf(schema.items) : "any"}[]`;
  if (Array.isArray(schema.type)) return schema.type.join(" | ");
  return schema.type ?? "any";
}

export async function buildToolDocs(): Promise<ToolDoc[]> {
  const app = createApp({ catalog: () => fixtureCatalog(), fetch: fakeFetch().fetch });
  const res = await app.request(
    "/mcp",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    },
    TEST_ENV,
  );
  const body = (await res.json()) as {
    result: {
      tools: {
        name: string;
        title?: string;
        description?: string;
        annotations?: { title?: string; readOnlyHint?: boolean };
        inputSchema: JsonSchema;
      }[];
    };
  };
  return body.result.tools.map((tool) => {
    const required = new Set(tool.inputSchema.required ?? []);
    return {
      name: tool.name,
      title: tool.title ?? tool.annotations?.title ?? tool.name,
      description: tool.description ?? "",
      readOnly: tool.annotations?.readOnlyHint === true,
      params: Object.entries(tool.inputSchema.properties ?? {}).map(([name, schema]) => ({
        name,
        type: typeOf(schema),
        required: required.has(name),
        description: schema.description ?? "",
        ...(schema.default !== undefined ? { default: schema.default } : {}),
        ...(schema.enum ? { values: schema.enum.map(String) } : {}),
      })),
    };
  });
}

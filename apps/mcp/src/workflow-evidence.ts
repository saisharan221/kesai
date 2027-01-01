// Evidence collector, not a component installer. Never executes returned code or commands.
import { z } from "zod";

export const CLIENT_INFO = { name: "kesai-workflow-evidence", version: "1.0.0" };
export const SEARCH_ARGS = {
  query: "dialog",
  type: "dialog",
  licenceClass: "osi",
  maxSizeKb: 5,
  limit: 25,
} as const;
export const COMPARE_ARGS = { type: "dialog", limit: 25 } as const;

const component = z
  .object({
    id: z.string(),
    componentType: z.string(),
    licence: z.string(),
    licenceClass: z.string(),
    sizeKB: z.number().nullable(),
    kesaiUrl: z.string().url(),
  })
  .passthrough();
const resultSchema = z.object({
  isError: z.boolean().optional(),
  structuredContent: z.record(z.string(), z.unknown()).optional(),
});

type Component = z.infer<typeof component>;
export type ToolCaller = (name: string, args: Record<string, unknown>) => Promise<unknown>;

export function meetsConstraints(row: Component): boolean {
  return (
    row.componentType === "dialog" &&
    row.licenceClass === "osi" &&
    row.licence === "MIT" &&
    row.sizeKB !== null &&
    Number.isFinite(row.sizeKB) &&
    row.sizeKB >= 0 &&
    row.sizeKB <= SEARCH_ARGS.maxSizeKb
  );
}

export async function collectWorkflowEvidence(call: ToolCaller, selectedId: string) {
  const steps: {
    request: { name: string; arguments: Record<string, unknown> };
    response: Record<string, unknown>;
  }[] = [];
  const invoke = async (name: string, args: Record<string, unknown>) => {
    const result = resultSchema.parse(await call(name, args));
    // Do not forward raw error text or headers to logs/artifacts.
    if (result.isError || !result.structuredContent) throw new Error(`${name} failed`);
    const data = result.structuredContent;
    if (data.dbConfigured === false) throw new Error("Catalog is not configured");
    steps.push({ request: { name, arguments: args }, response: data });
    return data;
  };

  const search = await invoke("search_components", SEARCH_ARGS);
  const found = z.array(component).parse(search.components).filter(meetsConstraints);
  if (!found.length) throw new Error("No measured MIT dialog satisfies the size limit");
  const comparison = await invoke("compare_components", COMPARE_ARGS);
  // compare_components does not accept licenceClass or maxSizeKb. Reapply constraints.
  const compared = z
    .array(z.object({ id: z.string() }).passthrough())
    .parse(comparison.components);
  const selected = found.find(
    (row) => row.id === selectedId && compared.some((entry) => entry.id === row.id),
  );
  if (!selected) throw new Error("No constrained search result appears in the comparison");
  const source = await invoke("get_component_source", {
    id: selected.id,
    includeCredit: true,
    format: "both",
    maxChars: 100_000,
  });
  const detail = component.parse(source);
  if (detail.id !== selected.id || !meetsConstraints(detail)) {
    throw new Error("Selected component metadata changed or no longer meets constraints");
  }
  const payload = z
    .object({
      creditIncluded: z.literal(true),
      truncated: z.literal(false),
      bundled: z.string().min(1),
      files: z.array(z.object({ path: z.string().min(1), content: z.string().min(1) })).min(1),
    })
    .parse(source.source);
  // Preserve upstream attribution verbatim in the artifact. Do not infer legal suitability.
  if (!payload.bundled.includes(detail.licence)) throw new Error("Licence credit missing");
  return {
    constraints: { type: "dialog", licence: "MIT", licenceClass: "osi", maxSizeKb: 5 },
    selection: {
      id: detail.id,
      kesaiUrl: detail.kesaiUrl,
      licence: detail.licence,
      measuredGzipKb: detail.sizeKB,
      rationale:
        "Explicitly chosen component, revalidated against search constraints and comparison; not a quality ranking.",
    },
    steps,
    verification: {
      sourceRetrieved: true,
      creditIncluded: true,
      sourceComplete: true,
      installedInApp: false,
      appBuildPassed: null,
      browserBehaviorPassed: null,
      accessibilityPassed: null,
    },
  };
}

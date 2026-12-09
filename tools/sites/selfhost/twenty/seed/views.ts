// Two custom views, created through the same metadata API the app uses (idempotent by name):
// - Companies › "Key accounts": annual revenue ≥ €1M, highest first.
// - Opportunities › "Big deals": amount ≥ €100k, a kanban board grouped by stage.
import type { APIRequestContext } from "playwright";
import { type Account, gql } from "./seed.ts";

interface ObjectMeta {
  id: string;
  nameSingular: string;
  fields: { id: string; name: string }[];
}

interface ViewMeta {
  id: string;
  name: string;
  key: string | null;
  type: string;
  viewFields: { fieldMetadataId: string; position: number; isVisible: boolean; size: number }[];
}

async function objects(api: APIRequestContext): Promise<Map<string, ObjectMeta>> {
  const r = await gql<{
    objects: {
      edges: {
        node: { id: string; nameSingular: string; fieldsList: { id: string; name: string }[] };
      }[];
    };
  }>(
    api,
    "/metadata",
    `{ objects(paging: { first: 200 }) { edges { node { id nameSingular fieldsList { id name } } } } }`,
  );
  return new Map(
    r.objects.edges.map(({ node }) => [
      node.nameSingular,
      { id: node.id, nameSingular: node.nameSingular, fields: node.fieldsList },
    ]),
  );
}

async function views(api: APIRequestContext, objectMetadataId: string): Promise<ViewMeta[]> {
  const r = await gql<{ getViews: ViewMeta[] }>(
    api,
    "/metadata",
    `query($id: String) { getViews(objectMetadataId: $id) { id name key type viewFields { fieldMetadataId position isVisible size } } }`,
    { id: objectMetadataId },
  );
  return r.getViews;
}

function field(o: ObjectMeta, name: string): string {
  const f = o.fields.find((x) => x.name === name);
  if (!f) throw new Error(`${o.nameSingular}.${name} not found`);
  return f.id;
}

async function ensureView(
  api: APIRequestContext,
  o: ObjectMeta,
  spec: {
    name: string;
    icon: string;
    type: "TABLE" | "KANBAN";
    groupBy?: string;
    filter: { field: string; operand: string; value: unknown; subFieldName?: string };
    sort: { field: string; direction: "ASC" | "DESC"; subFieldName?: string };
  },
): Promise<void> {
  const existing = await views(api, o.id);
  if (existing.some((v) => v.name === spec.name)) {
    console.log(`[seed] view "${spec.name}" already there`);
    return;
  }
  const index = existing.find((v) => v.key === "INDEX") ?? existing[0];
  if (!index) throw new Error(`${o.nameSingular} has no index view to copy fields from`);
  const { createView } = await gql<{ createView: { id: string } }>(
    api,
    "/metadata",
    `mutation($input: CreateViewInput!) { createView(input: $input) { id } }`,
    {
      input: {
        name: spec.name,
        icon: spec.icon,
        objectMetadataId: o.id,
        type: spec.type,
        position: existing.length,
        ...(spec.groupBy ? { mainGroupByFieldMetadataId: field(o, spec.groupBy) } : {}),
      },
    },
  );
  const viewId = createView.id;
  // Some versions create view fields with the view; only add what is missing.
  const after = (await views(api, o.id)).find((v) => v.id === viewId);
  const have = new Set(after?.viewFields.map((f) => f.fieldMetadataId));
  const missing = index.viewFields.filter((f) => !have.has(f.fieldMetadataId));
  if (missing.length) {
    await gql(
      api,
      "/metadata",
      `mutation($inputs: [CreateViewFieldInput!]!) { createManyViewFields(inputs: $inputs) { id } }`,
      {
        inputs: missing.map((f) => ({
          viewId,
          fieldMetadataId: f.fieldMetadataId,
          position: f.position,
          isVisible: f.isVisible,
          size: f.size,
        })),
      },
    );
  }
  await gql(
    api,
    "/metadata",
    `mutation($input: CreateViewFilterInput!) { createViewFilter(input: $input) { id } }`,
    {
      input: {
        viewId,
        fieldMetadataId: field(o, spec.filter.field),
        operand: spec.filter.operand,
        value: spec.filter.value,
        ...(spec.filter.subFieldName ? { subFieldName: spec.filter.subFieldName } : {}),
      },
    },
  );
  await gql(
    api,
    "/metadata",
    `mutation($input: CreateViewSortInput!) { createViewSort(input: $input) { id } }`,
    {
      input: {
        viewId,
        fieldMetadataId: field(o, spec.sort.field),
        direction: spec.sort.direction,
        ...(spec.sort.subFieldName ? { subFieldName: spec.sort.subFieldName } : {}),
      },
    },
  );
  console.log(`[seed] view "${spec.name}" created`);
}

export async function seedViews(api: APIRequestContext, _a: Account): Promise<void> {
  const all = await objects(api);
  const company = all.get("company");
  const opportunity = all.get("opportunity");
  if (!company || !opportunity) throw new Error("company/opportunity objects missing");
  await ensureView(api, company, {
    name: "Key accounts",
    icon: "IconTargetArrow",
    type: "TABLE",
    filter: {
      field: "annualRevenue",
      operand: "GREATER_THAN_OR_EQUAL",
      value: "1000000",
      subFieldName: "amountMicros",
    },
    sort: { field: "annualRevenue", direction: "DESC", subFieldName: "amountMicros" },
  });
  await ensureView(api, opportunity, {
    name: "Big deals",
    icon: "IconCoins",
    type: "KANBAN",
    groupBy: "stage",
    filter: {
      field: "amount",
      operand: "GREATER_THAN_OR_EQUAL",
      value: "100000",
      subFieldName: "amountMicros",
    },
    sort: { field: "closeDate", direction: "ASC" },
  });
}

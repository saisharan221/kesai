// Fictional seed for the local Appsmith: Quillmark Bindery, a made-up bookbinding supplier.
// Idempotent: does nothing once the workspace exists. Loopback only.
import { type APIRequestContext, request } from "playwright";

export const origin = "http://localhost:3120";
export const ADMIN = {
  email: "mara@quillmark.example.com",
  password: "kesai-local-only-1",
  name: "Mara Quill",
};
export const WORKSPACE = "Quillmark Bindery";
const HEADERS = { "X-Requested-By": "Appsmith", Origin: origin };

// biome-ignore lint/suspicious/noExplicitAny: loose API payloads
type Json = any;

export async function api(
  ctx: APIRequestContext,
  method: string,
  url: string,
  data?: unknown,
): Promise<Json> {
  const res = await ctx.fetch(`/api/v1${url}`, {
    method,
    data,
    headers: HEADERS,
  });
  const body = (await res.json().catch(() => ({}))) as Json;
  if (!res.ok())
    throw new Error(`${method} ${url} ${res.status()} ${JSON.stringify(body).slice(0, 400)}`);
  return body.data;
}

export async function signIn(ctx: APIRequestContext) {
  await ctx.post("/api/v1/login", {
    form: { username: ADMIN.email, password: ADMIN.password },
    headers: HEADERS,
    maxRedirects: 0,
  });
}

async function main() {
  const ctx = await request.newContext({ baseURL: origin });
  if ((await api(ctx, "GET", "/users/me")).isEmptyInstance) {
    await ctx.post("/api/v1/users/super", {
      form: {
        ...ADMIN,
        signupForNewsletter: "false",
        allowCollectingAnonymousData: "false",
        useCase: "just exploring",
      },
      headers: HEADERS,
      maxRedirects: 0,
    });
  }
  await signIn(ctx);
  const home: Json = await api(ctx, "GET", "/workspaces/home");
  const found = home.find((w: Json) => w.name === WORKSPACE);
  if (found) {
    const apps = await api(ctx, "GET", `/applications/home?workspaceId=${found.id}`);
    if (JSON.stringify(apps).includes("Wholesale accounts") && process.env.RESEED !== "1") return;
  }

  const ws = home[0]
    ? await api(ctx, "PUT", `/workspaces/${home[0].id}`, { name: WORKSPACE })
    : await api(ctx, "POST", "/workspaces", { name: WORKSPACE });
  const env = "unused_env";
  const plugins = await api(ctx, "GET", `/plugins?workspaceId=${ws.id}`);
  const pg = plugins.find((p: Json) => p.packageName === "postgres-plugin");
  const existing = await api(ctx, "GET", `/datasources?workspaceId=${ws.id}`);
  const datasource =
    existing.find((d: Json) => d.name === "bindery_db") ??
    (await api(ctx, "POST", "/datasources", {
      name: "bindery_db",
      pluginId: pg.id,
      workspaceId: ws.id,
      datasourceStorages: {
        [env]: {
          environmentId: env,
          datasourceConfiguration: {
            connection: { mode: "READ_WRITE", ssl: { authType: "DISABLE" } },
            endpoints: [{ host: "host.docker.internal", port: "5439" }],
            authentication: {
              authenticationType: "dbAuth",
              databaseName: "appsmith_data",
              username: "postgres",
              password: "postgres",
            },
          },
        },
      },
    }));

  const have: Json[] = await api(ctx, "GET", `/applications/home?workspaceId=${ws.id}`);
  const app = async (name: string, color: string, icon: string) =>
    have.find((a) => a.name === name) ??
    api(ctx, "POST", `/applications?workspaceId=${ws.id}`, {
      name,
      color,
      icon,
      workspaceId: ws.id,
      positioningType: "FIXED",
      showNavbar: true,
    });
  const admin = await app("Order desk", "#D9E7FF", "bag");
  await app("Stock intake", "#E8F7E1", "flower");
  await app("Wholesale accounts", "#FFEFDB", "ball");

  const crud = await api(ctx, "POST", "/pages/crud-page", {
    tableName: "public.customers",
    datasourceId: datasource.id,
    applicationId: admin.id,
    searchColumn: "name",
    columns: ["id", "name", "contact", "email", "region", "plan", "status"],
    mode: "NEW",
    pluginSpecificParams: {},
  });
  await extras(ctx, admin.id, crud.page?.id ?? crud.id, datasource.id, ws.id);
  await api(ctx, "POST", `/applications/publish/${admin.id}`);
}

/** Queries, two JS objects and two charts on the generated page. */
export async function extras(
  ctx: APIRequestContext,
  applicationId: string,
  pageId: string,
  datasourceId: string,
  workspaceId: string,
) {
  await api(ctx, "PUT", `/pages/${pageId}`, { name: "Customers" });
  const plugins = await api(ctx, "GET", `/plugins?workspaceId=${workspaceId}`);
  const pg = plugins.find((p: Json) => p.packageName === "postgres-plugin");
  const js = plugins.find((p: Json) => p.packageName === "js-plugin");
  const query = (name: string, body: string) =>
    api(ctx, "POST", "/actions", {
      name,
      pageId,
      pluginId: pg.id,
      datasource: { id: datasourceId },
      actionConfiguration: { body, pluginSpecifiedTemplates: [{ value: true }] },
    });
  await query(
    "RevenueByRegion",
    "SELECT c.region AS x, SUM(o.total)::int AS y\nFROM orders o JOIN customers c ON c.id = o.customer_id\nGROUP BY c.region\nORDER BY y DESC;",
  );
  await query(
    "OrdersByStatus",
    "SELECT status AS x, COUNT(*)::int AS y\nFROM orders\nGROUP BY status\nORDER BY y DESC;",
  );
  const collection = (name: string, body: string) =>
    api(ctx, "POST", "/collections/actions", {
      name,
      pageId,
      applicationId,
      workspaceId,
      pluginId: js.id,
      pluginType: "JS",
      body,
      variables: [],
      actions: [],
    });
  await collection(
    "Format",
    "export default {\n  money: (n) => n.toFixed(2),\n\n  regionLabel(region) {\n    return region + ' district';\n  },\n};\n",
  );
  await collection(
    "Desk",
    'export default {\n  statuses: ["Active", "Trial", "Paused"],\n\n  refresh: async () => {\n    await SelectQuery.run();\n    showAlert("Customers refreshed", "success");\n  },\n};\n',
  );
  const page = await api(ctx, "GET", `/pages/${pageId}`);
  const layout = page.layouts[0];
  const chart = (n: number, name: string, title: string, type: string, q: string) => ({
    widgetId: `kesaichart${n}`,
    widgetName: name,
    type: "CHART_WIDGET",
    version: 1,
    parentId: "0",
    renderMode: "CANVAS",
    isLoading: false,
    isVisible: true,
    chartName: title,
    chartType: type,
    chartData: { s1: { seriesName: title, data: `{{ ${q}.data }}`, color: "#553de9" } },
    customEChartConfig: {},
    customFusionChartConfig: { type: "column2d", dataSource: {} },
    xAxisName: "",
    yAxisName: "",
    allowScroll: false,
    showDataPointLabel: false,
    labelOrientation: "auto",
    dynamicBindingPathList: [{ key: "chartData.s1.data" }],
    dynamicTriggerPathList: [],
    parentColumnSpace: 1,
    parentRowSpace: 10,
    leftColumn: (n - 1) * 32,
    rightColumn: n * 32,
    topRow: 87,
    bottomRow: 121,
  });
  layout.dsl.children.push(
    chart(1, "Revenue_chart", "Revenue by region", "COLUMN_CHART", "RevenueByRegion"),
    chart(2, "Status_chart", "Orders by status", "BAR_CHART", "OrdersByStatus"),
  );
  layout.dsl.bottomRow = Math.max(layout.dsl.bottomRow, 1300);
  await api(ctx, "PUT", `/layouts/${layout.id}/pages/${pageId}?applicationId=${applicationId}`, {
    dsl: layout.dsl,
  });
}

if (import.meta.main) {
  await main();
  console.log("seeded");
  process.exit(0);
}

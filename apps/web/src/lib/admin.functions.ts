// Client-importable server functions for `/admin`. Each one re-checks the admin allowlist: a
// server function is a public endpoint, so the route guard alone is not enough.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getAdmin, requireAdmin } from "./admin.server.ts";
import { getOpsReport } from "./ops.server.ts";
import { OPS_WINDOWS } from "./ops.ts";

export const fetchAdminSession = createServerFn({ method: "GET" }).handler(() => getAdmin());

export const fetchOpsReport = createServerFn({ method: "GET" })
  .validator(z.object({ window: z.enum(OPS_WINDOWS), fresh: z.boolean().optional() }))
  .handler(async ({ data }) => {
    await requireAdmin();
    return getOpsReport(data.window, data.fresh);
  });

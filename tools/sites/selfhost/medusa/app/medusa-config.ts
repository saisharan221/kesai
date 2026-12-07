// Kesai local Medusa instance (copied by selfhost/medusa/up.sh). Loopback only, no hosted
// services: in-memory event bus, cache and locking (no Redis), local file storage, the built-in
// admin disabled (the dashboard is served from the pinned checkout's source by Vite instead).
import { defineConfig, loadEnv } from "@medusajs/framework/utils";

loadEnv(process.env.NODE_ENV || "development", process.cwd());

const origin = `http://localhost:${process.env.MEDUSA_ADMIN_PORT ?? 3060}`;

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: origin,
      adminCors: origin,
      authCors: origin,
      jwtSecret: "kesai-local-only-not-a-secret",
      cookieSecret: "kesai-local-only-not-a-secret",
    },
  },
  admin: { disable: true },
});

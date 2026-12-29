import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Served from the web app's own origin at /demo/ (apps/web copies dist/ there).
export default defineConfig({
  base: "/demo/",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 700,
    // The packages in the bundle; scripts/notices.ts adds the parts' own notices.
    license: { fileName: "licences.md" },
  },
});

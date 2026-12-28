import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (name: string) => fileURLToPath(new URL(name, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // Only means something inside Next.js
      "server-only": path("./node_modules/server-only/empty.js"),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    env: {
      DATABASE_URL: "postgresql://unused",
      ERP_URL: "http://localhost:1",
      ROOT_DOMAIN: "localhost:4000",
      APP_KEY: Buffer.alloc(32, 1).toString("base64"),
    },
  },
});

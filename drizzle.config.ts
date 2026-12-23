import { defineConfig } from "drizzle-kit";

/**
 * `drizzle-kit generate` writes SQL migrations to ./drizzle.
 * They are applied automatically on first boot (see src/db/index.ts).
 */
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // Only used by `drizzle-kit push/migrate`; `generate` never connects.
    url: process.env.DATABASE_URL ?? "postgres://local/olyss",
  },
  verbose: true,
  strict: false,
});

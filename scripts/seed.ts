/**
 * Standalone seeder — targets Neon when DATABASE_URL is set (from .env.local),
 * otherwise the local PGlite database. Boot also auto-seeds an empty database.
 *
 *   npm run db:seed
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "@neondatabase/serverless";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { migrate as migrateNeon } from "drizzle-orm/neon-serverless/migrator";
import * as schema from "../src/db/schema";
import { ensureSeeded } from "../src/db/seed";
import type { Database } from "../src/db/index";

const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    const p = path.join(process.cwd(), file);
    if (existsSync(p)) {
      try {
        process.loadEnvFile(p);
      } catch {
        /* unreadable env file — ignore */
      }
    }
  }
}

async function seedNeon(url: string) {
  console.log("[seed] using Neon at", url.replace(/:[^:@/]*@/, ":***@"));
  const pool = new Pool({ connectionString: url });
  const db = drizzleNeon(pool, { schema });
  await migrateNeon(db as unknown as Parameters<typeof migrateNeon>[0], {
    migrationsFolder: MIGRATIONS_FOLDER,
  });
  const seeded = await ensureSeeded(db as unknown as Database);
  if (!seeded) console.log("[seed] database already has products — nothing to do");
  await pool.end();
}

async function seedPglite() {
  const dataDir = path.join(process.cwd(), ".data", "olyss");
  mkdirSync(dataDir, { recursive: true });

  const client = new PGlite({ dataDir });
  const db = drizzlePglite(client, { schema });
  await migratePglite(db, { migrationsFolder: MIGRATIONS_FOLDER });

  const seeded = await ensureSeeded(db);
  if (!seeded) console.log("[seed] database already has products — nothing to do");
  await client.close();
}

async function main() {
  loadEnv();
  const url = process.env.DATABASE_URL;
  if (url && !url.startsWith("postgres://local")) {
    await seedNeon(url);
  } else {
    await seedPglite();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

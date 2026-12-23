import "server-only";

import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { migrate as migrateNeon } from "drizzle-orm/neon-serverless/migrator";
import * as schema from "@/db/schema";
import { ensureSeeded } from "@/db/seed";

export type Database = PgliteDatabase<typeof schema>;

const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");

type GlobalWithDb = typeof globalThis & {
  __olyssDb?: Promise<Database>;
};

/** Populate the demo catalogue the first time an empty database is opened. */
async function seedIfEmpty(db: Database) {
  try {
    if (await ensureSeeded(db)) console.log("[db] demo catalogue seeded");
  } catch (error) {
    console.error("[db] seed failed:", (error as Error).message);
  }
}

/**
 * Local development uses PGlite — a real Postgres compiled to WASM, so the
 * schema, SQL and queries are identical to Neon in production.
 *
 * During `next build` we stay in-memory: the build runs several workers and a
 * single-writer data directory would be contended.
 */
function isBuildPhase() {
  return process.env.NEXT_PHASE === "phase-production-build";
}

async function createDb(): Promise<Database> {
  const url = process.env.DATABASE_URL;

  if (url && !url.startsWith("postgres://local")) {
    const db = drizzleNeon({ connection: url, schema });
    await migrateNeon(db as unknown as Parameters<typeof migrateNeon>[0], {
      migrationsFolder: MIGRATIONS_FOLDER,
    });
    await seedIfEmpty(db as unknown as Database);
    return db as unknown as Database;
  }

  const memory = isBuildPhase() || process.env.OLYSS_DB_MEMORY === "1";
  const dataDir = path.join(process.cwd(), ".data", "olyss");
  if (!memory) mkdirSync(dataDir, { recursive: true });

  const client = new PGlite(memory ? undefined : { dataDir });
  const db = drizzlePglite(client, { schema });

  if (existsSync(MIGRATIONS_FOLDER)) {
    try {
      await migratePglite(db, { migrationsFolder: MIGRATIONS_FOLDER });
    } catch (error) {
      // A partially applied folder on a fresh local database: rebuild once.
      if (!memory) {
        console.warn("[db] migration retry:", (error as Error).message);
      } else {
        throw error;
      }
    }
  }

  await seedIfEmpty(db);
  return db;
}

export function getDb(): Promise<Database> {
  const g = globalThis as GlobalWithDb;
  if (!g.__olyssDb) g.__olyssDb = createDb();
  return g.__olyssDb;
}

/** Await the singleton — used by seed and by tests. */
export async function dbReady(): Promise<Database> {
  return getDb();
}

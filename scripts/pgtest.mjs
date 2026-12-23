import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { sql } from "drizzle-orm";

const pg = new PGlite();
const db = drizzle(pg);
await db.execute(sql`select version()`);
const r = await db.execute(sql`select to_tsvector('english', 'genuine phones fair prices') as t, websearch_to_tsquery('english', 'iph 15 pro') as q`);
console.log("OK", JSON.stringify(r.rows));
const f = await db.execute(sql`select * from pg_proc where proname = 'similarity'`);
console.log("trigram:", f.rows.length);
await pg.close();

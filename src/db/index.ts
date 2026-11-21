import { mkdirSync } from "node:fs";
import path from "node:path";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * One database handle per server process.
 *  - DATABASE_URL set   → real PostgreSQL (production, staging)
 *  - DATABASE_URL empty → embedded Postgres (PGlite) in ./.data/pglite (local development)
 * Both speak the same SQL, so the schema and queries are identical.
 */
function createDb(): Db {
  const url = process.env.DATABASE_URL;
  if (url) {
    // prepare:false keeps this compatible with transaction-mode poolers (PgBouncer, Supabase, Neon).
    const max = Number(process.env.PG_POOL_MAX) || 10; // use a small value (1–3) on serverless platforms
    const client = postgres(url, { max, idle_timeout: 20, prepare: false });
    return drizzlePostgres(client, { schema }) as unknown as Db;
  }
  // Loaded lazily so production builds never pull the WASM engine in.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require("@electric-sql/pglite");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { drizzle } = require("drizzle-orm/pglite");
  const dir = process.env.PGLITE_DIR || path.join(process.cwd(), ".data", "pglite");
  mkdirSync(dir, { recursive: true });
  return drizzle(new PGlite(dir), { schema }) as unknown as Db;
}

const globalForDb = globalThis as unknown as { __azkhanaDb?: Db };
const real = (): Db => (globalForDb.__azkhanaDb ??= createDb());

/**
 * Lazy handle: the connection is only opened on first use. This keeps `next build` workers (which import
 * this module but never query) from opening the database, and survives hot reloads in development.
 */
export const db: Db = new Proxy({} as Db, {
  get(_target, prop) {
    const instance = real();
    const value = Reflect.get(instance as object, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export { schema };

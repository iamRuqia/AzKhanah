import "./env";
import { rmSync } from "node:fs";
import path from "node:path";

/**
 * Wipes the LOCAL development database and uploads (./.data). Use when the embedded database is
 * corrupted (e.g. the dev server was killed mid-write) or you just want a clean slate.
 * Refuses to run when DATABASE_URL is set, so it can never touch a real PostgreSQL server.
 */
if (process.env.DATABASE_URL) {
  console.error("✘ DATABASE_URL is set — refusing to reset. This command only wipes the local embedded database.");
  process.exit(1);
}
rmSync(path.join(process.cwd(), ".data"), { recursive: true, force: true });
console.log("✔ Removed ./.data (local database + uploads)");

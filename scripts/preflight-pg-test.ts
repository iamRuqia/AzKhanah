/**
 * Run before TEST_DATABASE_URL=… npm test.
 * Refuses a database that already has app tables (protects dev/prod from test pollution).
 */
import postgres from "postgres";
import { applyTestDatabaseUrlFromFile } from "./env-local";

async function main() {
  applyTestDatabaseUrlFromFile();
  const url = process.env.TEST_DATABASE_URL?.trim();
  if (!url) {
    console.error("✘ Set TEST_DATABASE_URL to an empty scratch Postgres database (Neon branch, local DB, etc.).");
    console.error("  Example (PowerShell): $env:TEST_DATABASE_URL='postgres://…'; npm run test:pg");
    process.exit(1);
  }

  const sql = postgres(url, { max: 1, prepare: false });
  try {
    const rows = await sql<{ exists: boolean }[]>`
      select exists (
        select 1 from information_schema.tables
        where table_schema = 'public' and table_name = 'users'
      ) as exists`;
    if (rows[0]?.exists) {
      console.error("✘ This database already has AZ KHANA tables. Use a new empty database or Neon branch.");
      process.exit(1);
    }
    console.log("✔ Scratch database is empty — safe to run the test suite.");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((e) => {
  console.error("✘ Could not reach Postgres:", (e as Error).message.replace(/\s+/g, " ").slice(0, 200));
  process.exit(1);
});
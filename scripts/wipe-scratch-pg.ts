/**
 * Wipes public schema on TEST_DATABASE_URL only.
 * Set TEST_ALLOW_WIPE=1 — never use on DATABASE_URL / dev / production.
 */
import postgres from "postgres";
import { readEnvLocalKey } from "./env-local";

async function main() {
  if (process.env.TEST_ALLOW_WIPE !== "1") {
    console.error("✘ Set TEST_ALLOW_WIPE=1 to confirm this wipes only the scratch test database.");
    process.exit(1);
  }

  const url = readEnvLocalKey("TEST_DATABASE_URL");
  if (!url) {
    console.error("✘ TEST_DATABASE_URL is not set in .env.local.");
    process.exit(1);
  }
  const dev = readEnvLocalKey("DATABASE_URL") || readEnvLocalKey("DATABASE_URL_UNPOOLED");
  if (dev && dev === url) {
    console.error("✘ TEST_DATABASE_URL must not be the same as DATABASE_URL.");
    process.exit(1);
  }

  const sql = postgres(url, { max: 1, prepare: false });
  try {
    await sql.unsafe(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;`);
    console.log("✔ Scratch database wiped (public schema recreated).");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((e) => {
  console.error("✘ Wipe failed:", (e as Error).message.replace(/\s+/g, " ").slice(0, 200));
  process.exit(1);
});
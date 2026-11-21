// Loads .env.local / .env for scripts run outside Next.js (migrate, seed, reset).
import { existsSync } from "node:fs";

for (const f of [".env.local", ".env"]) {
  if (existsSync(f)) {
    try {
      process.loadEnvFile(f);
    } catch {
      /* ignore */
    }
  }
}

// Neon (and similar hosts) give two URLs: a pooled one for the running app and a direct one for admin tasks.
// Migrations and seeding should use the direct connection, so prefer it automatically when present.
if (process.env.DATABASE_URL_UNPOOLED) process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED;

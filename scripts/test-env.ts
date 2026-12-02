// Must be imported FIRST: points the app at a throwaway database.
//  - default: a temp embedded Postgres (PGlite)
//  - TEST_DATABASE_URL set: that Postgres server (used by `npm run test:pg` to exercise the production driver)
import { existsSync, mkdtempSync } from "node:fs";
import path from "node:path";

for (const f of [".env.local", ".env"]) {
  if (existsSync(f)) {
    try {
      process.loadEnvFile(f);
    } catch {
      /* ignore */
    }
  }
}
import { tmpdir } from "node:os";
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
} else {
  delete process.env.DATABASE_URL;
  process.env.PGLITE_DIR = mkdtempSync(path.join(tmpdir(), "azkhana-test-"));
}

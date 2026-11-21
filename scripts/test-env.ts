// Must be imported FIRST: points the app at a throwaway database.
//  - default: a temp embedded Postgres (PGlite)
//  - TEST_DATABASE_URL set: that Postgres server (used by `npm run test:pg` to exercise the production driver)
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
} else {
  delete process.env.DATABASE_URL;
  process.env.PGLITE_DIR = mkdtempSync(path.join(tmpdir(), "azkhana-test-"));
}

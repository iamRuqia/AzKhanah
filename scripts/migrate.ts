import "./env";
import path from "node:path";

async function main() {
  const folder = path.join(process.cwd(), "drizzle");
  if (process.env.DATABASE_URL) {
    const postgres = (await import("postgres")).default;
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const client = postgres(process.env.DATABASE_URL, { max: 1 });
    await migrate(drizzle(client), { migrationsFolder: folder });
    await client.end();
    console.log("✔ PostgreSQL migrations applied");
  } else {
    const { db } = await import("../src/db");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await migrate(db as any, { migrationsFolder: folder });
    console.log(`✔ Local (PGlite) migrations applied → ${process.env.PGLITE_DIR || ".data/pglite"}`);
    // close the embedded engine cleanly so the data directory is never left mid-write
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (db as any).$client?.close?.();
    process.exit(0);
  }
}

main().catch((e) => {
  console.error("Migration failed:", e);
  process.exit(1);
});

import "./env";
import { db } from "../src/db";
import { releaseStaleOrders } from "../src/lib/orders-service";

/**
 * VPS / cPanel cron entry. Does not install a crontab.
 * Example, once the host is ready (not enabled by this repo):
 *   cd /home/USER/az-khana && /usr/bin/npx tsx scripts/release-stale-orders.ts
 */
async function main() {
  const released = await releaseStaleOrders({ force: true });
  console.log(`✔ released ${released} stale pending ${released === 1 ? "order" : "orders"}`);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (db as any).$client?.close?.();
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("release-stale-orders failed:", e);
    process.exit(1);
  });

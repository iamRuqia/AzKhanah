import { timingSafeEqual } from "node:crypto";
import { err, ok } from "@/lib/api";
import { releaseStaleOrders } from "@/lib/orders-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Scheduled stock release for unanswered pending orders.
 * Call with `Authorization: Bearer $CRON_SECRET`. Nothing in this repo turns the schedule on:
 * there is no vercel.json, and wiring a host cron is a deployment decision.
 */
function cronAuthorized(req: Request): "ok" | "unset" | "denied" {
  const secret = process.env.CRON_SECRET;
  if (!secret) return "unset";
  const header = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const got = Buffer.from(header);
  const want = Buffer.from(expected);
  if (got.length !== want.length) {
    timingSafeEqual(got, got);
    return "denied";
  }
  return timingSafeEqual(got, want) ? "ok" : "denied";
}

async function handle(req: Request) {
  const auth = cronAuthorized(req);
  if (auth === "unset") return err("Cron is not configured", 503);
  if (auth === "denied") return err("Unauthorized", 401);
  try {
    const released = await releaseStaleOrders({ force: true });
    return ok({ released });
  } catch (e) {
    console.error("releaseStaleOrders failed", e);
    return err("Sweep failed", 500);
  }
}

export function GET(req: Request) {
  return handle(req);
}

export function POST(req: Request) {
  return handle(req);
}

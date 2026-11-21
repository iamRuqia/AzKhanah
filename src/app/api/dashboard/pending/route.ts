import { NextResponse } from "next/server";
import { getCurrentUser, getMyShop } from "@/lib/auth";
import { getPendingCount } from "@/data/seller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Number of pending orders for the signed-in seller's own shop (polled by the dashboard for new-order alerts). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "seller") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const shop = await getMyShop(user.id);
  if (!shop) return NextResponse.json({ pending: 0 });
  return NextResponse.json({ pending: await getPendingCount(shop.id) }, { headers: { "Cache-Control": "no-store" } });
}

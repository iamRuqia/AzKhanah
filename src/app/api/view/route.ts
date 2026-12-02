import { NextResponse } from "next/server";
import { recordProductView } from "@/lib/product-views";
import { clientIp } from "@/lib/rate-limit";
import { isUuid } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Browser beacon from a product page. Bots and repeat hits are ignored. */
export async function POST(req: Request) {
  let id = "";
  try {
    const body = (await req.json()) as { id?: unknown };
    id = typeof body?.id === "string" ? body.id : "";
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!isUuid(id)) return NextResponse.json({ ok: false }, { status: 400 });
  const counted = await recordProductView(id, req.headers.get("user-agent"), await clientIp());
  return NextResponse.json({ ok: true, counted }, { headers: { "Cache-Control": "no-store" } });
}

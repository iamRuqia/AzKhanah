import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { ImageRejectedError, MAX_UPLOAD_BYTES, saveImage, sniffImage } from "@/lib/storage";
import { t } from "@/i18n";

export const runtime = "nodejs";

/** Authenticated image upload. STORAGE_DRIVER=s3 → R2/S3; otherwise writes to LOCAL_STORAGE_PATH (see storage.ts). */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: t.v.notAllowed }, { status: 401 });

  const rl = await rateLimit(`upload:${user.id}`, 60, 10 * 60_000);
  if (!rl.ok) return NextResponse.json({ error: t.v.tooMany }, { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } });

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 64 * 1024) return NextResponse.json({ error: t.v.image }, { status: 413 });

  let file: FormDataEntryValue | null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    return NextResponse.json({ error: t.v.image }, { status: 400 });
  }
  if (!(file instanceof Blob) || file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: t.v.image }, { status: 400 });
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const kind = sniffImage(buf);
  if (!kind) return NextResponse.json({ error: t.v.image }, { status: 400 });

  try {
    return NextResponse.json({ url: await saveImage(buf, kind) });
  } catch (e) {
    if (e instanceof ImageRejectedError) return NextResponse.json({ error: t.v.image }, { status: 400 });
    console.error("upload failed", e);
    return NextResponse.json({ error: t.uploader.failed }, { status: 500 });
  }
}

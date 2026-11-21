import { readLocalUpload, sniffImage } from "@/lib/storage";

export const runtime = "nodejs";

/** Serves locally stored uploads (STORAGE_DRIVER=local). Content type comes from the file's real bytes. */
export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  const buf = await readLocalUpload(name);
  const kind = buf && sniffImage(buf);
  if (!buf || !kind) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": kind.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}

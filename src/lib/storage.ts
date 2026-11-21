import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Image storage with two drivers behind one interface:
 *  - local → files in ./.data/uploads, served by /uploads/[name]   (development, single server)
 *  - s3    → any S3-compatible bucket (AWS S3, Cloudflare R2, MinIO) (production / Vercel)
 */
export const UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type ImageKind = { ext: "jpg" | "png" | "webp"; mime: string };

/** Detect the real image type from magic bytes — never trust the filename or client MIME type. */
export function sniffImage(buf: Buffer): ImageKind | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { ext: "png", mime: "image/png" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP")
    return { ext: "webp", mime: "image/webp" };
  return null;
}

const s3Config = () => {
  const { S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_URL } = process.env;
  if (!S3_ENDPOINT || !S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY || !S3_PUBLIC_URL) {
    throw new Error("STORAGE_DRIVER=s3 requires S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_URL");
  }
  return {
    endpoint: S3_ENDPOINT.replace(/\/$/, ""),
    bucket: S3_BUCKET,
    publicUrl: S3_PUBLIC_URL.replace(/\/$/, ""),
    key: S3_ACCESS_KEY_ID,
    secret: S3_SECRET_ACCESS_KEY,
    region: process.env.S3_REGION || "auto",
  };
};

const useS3 = () => process.env.STORAGE_DRIVER === "s3";

async function s3Client() {
  const c = s3Config();
  const { AwsClient } = await import("aws4fetch");
  return { c, client: new AwsClient({ accessKeyId: c.key, secretAccessKey: c.secret, region: c.region, service: "s3" }) };
}

/** Store an already-validated image and return its public URL. */
export async function saveImage(buf: Buffer, kind: ImageKind): Promise<string> {
  const name = `${randomUUID()}.${kind.ext}`;
  if (useS3()) {
    const { c, client } = await s3Client();
    const res = await client.fetch(`${c.endpoint}/${c.bucket}/${name}`, {
      method: "PUT",
      headers: { "Content-Type": kind.mime, "Cache-Control": "public, max-age=31536000, immutable" },
      body: new Uint8Array(buf),
    });
    if (!res.ok) throw new Error(`S3 upload failed: ${res.status}`);
    return `${c.publicUrl}/${name}`;
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), buf);
  return `/uploads/${name}`;
}

/** Best-effort removal of a file we stored (ignored if it is a demo/external URL). */
export async function deleteImage(url: string): Promise<void> {
  try {
    if (useS3()) {
      const { c, client } = await s3Client();
      if (!url.startsWith(c.publicUrl + "/")) return;
      await client.fetch(`${c.endpoint}/${c.bucket}/${url.slice(c.publicUrl.length + 1)}`, { method: "DELETE" });
      return;
    }
    const m = /^\/uploads\/([a-f0-9-]{36}\.(?:jpg|png|webp))$/.exec(url);
    if (m) await unlink(path.join(UPLOAD_DIR, m[1]));
  } catch {
    /* orphaned files are harmless */
  }
}

export async function readLocalUpload(name: string): Promise<Buffer | null> {
  if (!/^[a-f0-9-]{36}\.(?:jpg|png|webp)$/.test(name)) return null;
  try {
    return await readFile(path.join(UPLOAD_DIR, name));
  } catch {
    return null;
  }
}

/** Only URLs we produced ourselves may be stored in the database (blocks javascript:, data:, hotlinks). */
export function isTrustedImageUrl(url: string): boolean {
  if (/^\/uploads\/[a-f0-9-]{36}\.(?:jpg|png|webp)$/.test(url)) return true;
  if (/^\/demo\/[a-z0-9-]+\.svg$/.test(url)) return true;
  const pub = process.env.S3_PUBLIC_URL?.replace(/\/$/, "");
  return !!pub && url.startsWith(pub + "/") && !/[\s"'<>]/.test(url);
}

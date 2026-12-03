import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { stripImageMetadata } from "./image-metadata";

/**
 * Image storage with two drivers behind one interface:
 *  - local → disk (LOCAL_STORAGE_PATH or ./.data/uploads), served by GET /uploads/[name]
 *  - s3    → any S3-compatible bucket (AWS S3, Cloudflare R2, MinIO) (production / Vercel)
 *
 * Set STORAGE_DRIVER=s3 to use R2/S3; any other value (including unset) uses local disk.
 */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const defaultUploadDir = () => path.join(process.cwd(), ".data", "uploads");

/** Where local uploads are written. Override on cPanel/VPS with LOCAL_STORAGE_PATH (absolute path recommended). */
export function getUploadDir(): string {
  const raw = process.env.LOCAL_STORAGE_PATH?.trim() || process.env.UPLOAD_DIR?.trim();
  return raw ? path.resolve(raw) : defaultUploadDir();
}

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

/** The bytes were not a JPEG, PNG, or WebP we could store without their metadata. */
export class ImageRejectedError extends Error {
  constructor() {
    super("IMAGE_REJECTED");
    this.name = "ImageRejectedError";
  }
}

/**
 * Store an already-validated image and return its public URL.
 * Metadata (EXIF, XMP, GPS, IPTC, comments) is removed first. Orientation is kept.
 */
export async function saveImage(buf: Buffer, kind: ImageKind): Promise<string> {
  const stripped = stripImageMetadata(buf);
  const stored = stripped ? sniffImage(stripped) : null;
  if (!stripped || !stored || stored.ext !== kind.ext) throw new ImageRejectedError();
  const name = `${randomUUID()}.${stored.ext}`;
  if (useS3()) {
    const { c, client } = await s3Client();
    const res = await client.fetch(`${c.endpoint}/${c.bucket}/${name}`, {
      method: "PUT",
      headers: { "Content-Type": stored.mime, "Cache-Control": "public, max-age=31536000, immutable" },
      body: new Uint8Array(stripped),
    });
    if (!res.ok) throw new Error(`S3 upload failed: ${res.status}`);
    return `${c.publicUrl}/${name}`;
  }
  const dir = getUploadDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), stripped);
  return `/uploads/${name}`;
}

/**
 * True when any row still points at this URL. Call this after the writer's own row is gone:
 * a file is removed only when nothing else (another product, a shop logo, an avatar, or an
 * order snapshot) still needs it.
 */
export async function isImageReferenced(url: string): Promise<boolean> {
  const { productImages, shops, users, orderItems } = schema;
  const [images, shopRows, userRows, items] = await Promise.all([
    db.select({ id: productImages.id }).from(productImages).where(eq(productImages.url, url)).limit(1),
    db.select({ id: shops.id }).from(shops).where(or(eq(shops.logoUrl, url), eq(shops.coverUrl, url))).limit(1),
    db.select({ id: users.id }).from(users).where(eq(users.avatarUrl, url)).limit(1),
    db.select({ id: orderItems.id }).from(orderItems).where(eq(orderItems.imageUrl, url)).limit(1),
  ]);
  return images.length + shopRows.length + userRows.length + items.length > 0;
}

/** Best-effort removal of a file we stored. Skips demo/external URLs and any file another row still uses. */
export async function deleteImage(url: string): Promise<void> {
  try {
    if (useS3()) {
      const { c, client } = await s3Client();
      const name = s3ObjectName(url, c.publicUrl);
      if (!name) return;
      if (await isImageReferenced(url)) {
        console.info("deleteImage skipped; still referenced", url);
        return;
      }
      const res = await client.fetch(`${c.endpoint}/${c.bucket}/${name}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) console.error("deleteImage S3 failed", res.status, url);
      return;
    }
    const name = localUploadName(url);
    if (!name) return;
    if (await isImageReferenced(url)) {
      console.info("deleteImage skipped; still referenced", url);
      return;
    }
    await unlink(path.join(getUploadDir(), name));
  } catch (e) {
    console.error("deleteImage failed", url, e);
  }
}

export async function readLocalUpload(name: string): Promise<Buffer | null> {
  if (!/^[a-f0-9-]{36}\.(?:jpg|png|webp)$/.test(name)) return null;
  try {
    return await readFile(path.join(getUploadDir(), name));
  } catch {
    return null;
  }
}

/** Filename `saveImage` writes: one uuid and a sniffed image extension, nothing else. */
const STORED_NAME = /^[a-f0-9-]{36}\.(?:jpg|png|webp)$/;

function localUploadName(url: string): string | null {
  if (!url.startsWith("/uploads/")) return null;
  const name = url.slice("/uploads/".length);
  return STORED_NAME.test(name) ? name : null;
}

/** Object key under our public bucket URL, or null when the URL is any other path. */
function s3ObjectName(url: string, publicUrl: string): string | null {
  const prefix = `${publicUrl.replace(/\/$/, "")}/`;
  if (!url.startsWith(prefix)) return null;
  const name = url.slice(prefix.length);
  return STORED_NAME.test(name) ? name : null;
}

/** Only URLs we produced ourselves may be stored in the database (blocks javascript:, data:, hotlinks, and other files in the bucket). */
export function isTrustedImageUrl(url: string): boolean {
  if (localUploadName(url)) return true;
  if (/^\/demo\/[a-z0-9-]+\.svg$/.test(url)) return true;
  const pub = process.env.S3_PUBLIC_URL;
  return !!pub && s3ObjectName(url, pub) !== null;
}

"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import { ImagePlus, Loader2, Star, X } from "lucide-react";
import { t } from "@/i18n";

/**
 * Images are resized and re-encoded in the browser BEFORE upload (≤1280px WebP, usually 60–150 KB),
 * which saves mobile data on slow connections. The server re-validates type and size.
 */
async function compressImage(file: File, maxDim: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  const toBlob = (type: string, q: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, q));
  let blob = await toBlob("image/webp", 0.82);
  if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg", 0.85);
  if (!blob) throw new Error("encode");
  return blob;
}

async function uploadOne(file: File, maxDim: number): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error(t.uploader.notImage);
  let blob: Blob;
  try {
    blob = await compressImage(file, maxDim);
  } catch {
    blob = file; // browser cannot decode (e.g. HEIC): send as-is, server will reject if unsupported
  }
  if (blob.size > 5 * 1024 * 1024) throw new Error(t.uploader.tooBig);
  const fd = new FormData();
  fd.append("file", blob, "upload");
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) throw new Error(data.error || t.uploader.failed);
  return data.url as string;
}

type Shape = "square" | "wide" | "round";

export function ImageUploader({
  name,
  label,
  initial,
  shape = "square",
  maxDim = 1280,
  multiple,
  max = 6,
  hint,
}: {
  name: string;
  label?: string;
  initial?: string | string[] | null;
  shape?: Shape;
  maxDim?: number;
  multiple?: boolean;
  max?: number;
  hint?: string;
}) {
  const [urls, setUrls] = useState<string[]>(() => (Array.isArray(initial) ? initial : initial ? [initial] : []));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const room = multiple ? max - urls.length : 1;
    const picked = Array.from(files).slice(0, room);
    const added: string[] = [];
    try {
      for (const f of picked) {
        setBusy(t.uploader.compressing);
        added.push(await uploadOne(f, maxDim));
      }
      setUrls((prev) => (multiple ? [...prev, ...added] : added));
    } catch (e) {
      setError(e instanceof Error ? e.message : t.uploader.failed);
      if (added.length) setUrls((prev) => (multiple ? [...prev, ...added] : added));
    } finally {
      setBusy(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const box = {
    square: "aspect-square w-28",
    wide: "aspect-[16/7] w-full max-w-md",
    round: "aspect-square w-24 rounded-full",
  }[shape];

  const value = multiple ? JSON.stringify(urls) : (urls[0] ?? "");
  const canAdd = multiple ? urls.length < max : true;

  return (
    <div>
      {label && <p className="mb-1.5 text-sm font-semibold">{label}</p>}
      <input type="hidden" name={name} value={value} />
      <div className="flex flex-wrap gap-3">
        {urls.map((u, i) => (
          <div key={u} className={clsx("group relative overflow-hidden rounded-xl border border-line bg-sand", box)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="size-full object-cover" />
            {multiple && i === 0 && (
              <span className="absolute start-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-saffron-400 px-2 py-0.5 text-[10px] font-bold text-ink">
                <Star className="size-3 fill-current" />
              </span>
            )}
            {multiple && i > 0 && (
              <button
                type="button"
                onClick={() => setUrls((p) => [p[i], ...p.filter((_, j) => j !== i)])}
                className="absolute start-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-white/90 text-ink opacity-90 shadow"
                aria-label="عکس اصلی"
                title="عکس اصلی"
              >
                <Star className="size-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setUrls((p) => p.filter((x) => x !== u))}
              className="absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/60 text-white"
              aria-label={t.uploader.remove}
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}

        {canAdd && (
          <button
            type="button"
            disabled={!!busy}
            onClick={() => inputRef.current?.click()}
            className={clsx(
              "flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brand-200 bg-brand-50/50 px-2 text-center text-xs font-semibold text-brand-700 transition hover:bg-brand-50 disabled:opacity-60",
              box,
            )}
          >
            {busy ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
            <span>{busy ? t.uploader.uploading : urls.length && !multiple ? t.uploader.change : multiple && urls.length ? t.uploader.addMore : t.uploader.choose}</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        multiple={multiple}
        className="sr-only"
        onChange={(e) => onFiles(e.target.files)}
        tabIndex={-1}
      />
      {busy && <p className="mt-2 text-xs text-muted">{busy}</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      )}
      {hint && !error && <p className="mt-2 text-xs text-muted">{hint}</p>}
    </div>
  );
}

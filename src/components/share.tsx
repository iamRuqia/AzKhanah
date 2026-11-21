"use client";

import { useEffect, useState } from "react";
import { Check, Copy, MessageCircle, Send, Share2 } from "lucide-react";
import { t } from "@/i18n";
import { btn } from "./ui";

/**
 * Share a shop or product. `url` must be absolute. `imageUrl` (optional) lets supported
 * mobile browsers share the picture itself together with the text via the native share sheet.
 */
export function ShareButtons({
  url,
  message,
  imageUrl,
  compact,
}: {
  url: string;
  message: string;
  imageUrl?: string | null;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  // Detected after mount so server and client render the same HTML (no hydration mismatch)
  const [canNative, setCanNative] = useState(false);
  useEffect(() => setCanNative(typeof navigator.share === "function"), []);
  const full = `${message}\n${url}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function nativeShare() {
    try {
      if (imageUrl) {
        const res = await fetch(imageUrl);
        const blob = await res.blob();
        const file = new File([blob], "product." + (blob.type.split("/")[1] || "jpg"), { type: blob.type });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text: full });
          return;
        }
      }
      await navigator.share({ text: message, url });
    } catch {
      /* user cancelled */
    }
  }

  const size = compact ? "sm" : "md";

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(full)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={btn("primary", size)}
      >
        <MessageCircle className="size-4" />
        {t.share.whatsapp}
      </a>
      <button type="button" onClick={copy} className={btn("outline", size)}>
        {copied ? <Check className="size-4 text-brand-600" /> : <Copy className="size-4" />}
        {copied ? t.common.copied : t.share.copyLink}
      </button>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(message)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={btn("outline", size)}
      >
        <span aria-hidden className="grid size-4 place-items-center rounded-sm bg-[#1877f2] text-[11px] font-black leading-none text-white">f</span>
        {t.share.facebook}
      </a>
      <a
        href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(message)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={btn("outline", size)}
      >
        <Send className="size-4" />
        {t.share.telegram}
      </a>
      {canNative && (
        <button type="button" onClick={nativeShare} className={btn("outline", size)}>
          <Share2 className="size-4" />
          {imageUrl ? `${t.share.nativeShare} (${t.share.shareImage})` : t.share.nativeShare}
        </button>
      )}
    </div>
  );
}

/** Read-only link box with a copy button. */
export function CopyLink({ url, label }: { url: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      {label && <p className="mb-1.5 text-sm font-semibold">{label}</p>}
      <div className="flex items-center gap-2 rounded-xl border border-line bg-surface p-1.5">
        <input
          readOnly
          dir="ltr"
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 flex-1 bg-transparent px-2.5 text-sm text-ink outline-none"
          aria-label={label ?? url}
        />
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {}
          }}
          className={btn(copied ? "secondary" : "primary", "sm")}
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? t.common.copied : t.common.copy}
        </button>
      </div>
    </div>
  );
}

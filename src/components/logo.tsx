import Link from "next/link";
import clsx from "clsx";

/** نشان و نوشتهٔ بریده‌شده از فایل اصلی لوگو (سبز تیره + قلب زعفرانی). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <img
      src="/brand/az-khana-mark.png"
      alt=""
      width={1281}
      height={1378}
      className={clsx("h-12 w-auto shrink-0", className)}
    />
  );
}

export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="از خانه — AZ KHANA"
      className={clsx("inline-flex items-center gap-2", light && "rounded-2xl bg-white px-2 py-1", className)}
    >
      <LogoMark className="h-11" />
      <img
        src="/brand/az-khana-wordmark.png"
        alt=""
        width={617}
        height={331}
        className="h-9 w-auto"
      />
    </Link>
  );
}

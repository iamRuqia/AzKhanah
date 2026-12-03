import { useId } from "react";
import Link from "next/link";
import clsx from "clsx";

/** House + sun mark: "from home" with a bright product leaving it. */
export function LogoMark({ className }: { className?: string }) {
  // Two logos on one page (the hidden sidebar and the mobile header) must not share a gradient id.
  const gid = `azk${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 40 40" className={clsx("size-9", className)} aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2c9a60" />
          <stop offset="1" stopColor="#165036" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill={`url(#${gid})`} />
      <path d="M8 19.6 20 9.2l12 10.4V30a2.2 2.2 0 0 1-2.2 2.2H10.2A2.2 2.2 0 0 1 8 30z" fill="#fffefb" />
      <path d="M15.6 32.2v-6.6a4.4 4.4 0 0 1 8.8 0v6.6z" fill="#1e7f4d" />
      <circle cx="29.6" cy="10.4" r="3.3" fill="#f6b73c" />
    </svg>
  );
}

export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" className={clsx("inline-flex items-center gap-2.5", className)} aria-label="از خانه — AZ KHANA">
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className={clsx("text-[1.35rem] font-black", light ? "text-white" : "text-brand-800")}>از خانه</span>
        <span
          dir="ltr"
          className={clsx("mt-1 text-[0.62rem] font-bold tracking-[0.28em]", light ? "text-brand-200" : "text-saffron-600")}
        >
          AZ KHANA
        </span>
      </span>
    </Link>
  );
}

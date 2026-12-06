import Link from "next/link";
import clsx from "clsx";
import { LogoMarkGraphic } from "./logo-mark";

export function LogoMark({ className }: { className?: string }) {
  return <LogoMarkGraphic className={className} />;
}

export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" className={clsx("inline-flex items-center gap-2.5", className)} aria-label="از خانه — AZ KHANA">
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className={clsx("text-[1.35rem] font-black", light ? "text-white" : "text-brand-800")}>از خانه</span>
        <span
          dir="ltr"
          className={clsx("mt-1 text-[0.62rem] font-bold tracking-[0.28em]", light ? "text-saffron-200" : "text-saffron-600")}
        >
          AZ KHANA
        </span>
      </span>
    </Link>
  );
}
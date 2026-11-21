import Link from "next/link";
import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";
import { PackageOpen } from "lucide-react";

/* ───── Buttons ───── */
type Variant = "primary" | "secondary" | "accent" | "ghost" | "danger" | "outline";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none select-none";
const variants: Record<Variant, string> = {
  primary: "bg-brand-600 text-white shadow-sm hover:bg-brand-700",
  secondary: "bg-brand-50 text-brand-800 hover:bg-brand-100",
  accent: "bg-saffron-400 text-ink hover:bg-saffron-500",
  ghost: "text-ink hover:bg-sand",
  outline: "border border-line bg-surface text-ink hover:bg-sand",
  danger: "bg-red-600 text-white hover:bg-red-700",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-5 text-[15px]",
  lg: "h-13 px-7 text-base",
};

export const btn = (variant: Variant = "primary", size: Size = "md", extra?: string) =>
  clsx(base, variants[variant], sizes[size], extra);

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={btn(variant, size, className)} {...props} />;
}

export function LinkButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={btn(variant, size, className)} {...props} />;
}

/* ───── Surfaces ───── */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={clsx("rounded-2xl border border-line bg-surface shadow-card", className)} {...props} />;
}

type Tone = "amber" | "blue" | "green" | "red" | "gray" | "violet";
const tones: Record<Tone, string> = {
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  blue: "bg-sky-50 text-sky-800 ring-sky-200",
  green: "bg-brand-50 text-brand-800 ring-brand-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  gray: "bg-sand text-muted ring-line",
  violet: "bg-violet-50 text-violet-800 ring-violet-200",
};
export function Badge({ tone = "gray", className, ...props }: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx("skeleton rounded-lg", className)} />;
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-14 text-center",
        className,
      )}
    >
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        {icon ?? <PackageOpen className="size-7" />}
      </div>
      <h3 className="text-lg font-bold">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted sm:text-base">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionHeader({
  title,
  sub,
  href,
  hrefLabel,
}: {
  title: string;
  sub?: string;
  href?: string;
  hrefLabel?: string;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl font-extrabold sm:text-3xl">{title}</h2>
        {sub && <p className="mt-1 text-muted">{sub}</p>}
      </div>
      {href && (
        <Link href={href} className="shrink-0 text-sm font-semibold text-brand-700 hover:underline">
          {hrefLabel} ←
        </Link>
      )}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "green",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  tone?: "green" | "saffron" | "ink";
}) {
  const iconTone = {
    green: "bg-brand-50 text-brand-600",
    saffron: "bg-saffron-50 text-saffron-600",
    ink: "bg-sand text-ink",
  }[tone];
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-1 text-xl font-extrabold leading-snug tabular-nums sm:text-2xl">{value}</p>
        </div>
        {icon && <div className={clsx("grid size-10 shrink-0 place-items-center rounded-xl", iconTone)}>{icon}</div>}
      </div>
      {hint && <p className="mt-2 text-xs leading-5 text-faint">{hint}</p>}
    </Card>
  );
}

export function Alert({
  tone = "red",
  children,
  className,
}: {
  tone?: "red" | "green" | "amber";
  children: ReactNode;
  className?: string;
}) {
  const c = {
    red: "border-red-200 bg-red-50 text-red-800",
    green: "border-brand-200 bg-brand-50 text-brand-800",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
  }[tone];
  return (
    <div role={tone === "red" ? "alert" : "status"} className={clsx("rounded-xl border px-4 py-3 text-sm", c, className)}>
      {children}
    </div>
  );
}

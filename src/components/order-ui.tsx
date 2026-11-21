import clsx from "clsx";
import { Check, X } from "lucide-react";
import type { OrderStatus } from "@/db/schema";
import { t } from "@/i18n";
import { ORDER_STEPS, STATUS_TONE } from "@/lib/order-flow";
import { Badge } from "./ui";

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{t.status[status]}</Badge>;
}

/** Visual progress: pending → accepted → processing → completed (or a terminal rejected/cancelled state). */
export function OrderTimeline({ status }: { status: OrderStatus }) {
  if (status === "rejected" || status === "cancelled") {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-red-50 px-4 py-3 text-red-800">
        <span className="grid size-8 place-items-center rounded-full bg-red-100">
          <X className="size-4" />
        </span>
        <div>
          <p className="font-bold">{t.status[status]}</p>
          <p className="text-sm opacity-80">{t.statusHelp[status]}</p>
        </div>
      </div>
    );
  }
  const current = ORDER_STEPS.indexOf(status);
  return (
    <ol className="flex items-start" aria-label={t.order.timeline}>
      {ORDER_STEPS.map((step, i) => {
        const done = i < current || status === "completed";
        const now = i === current && status !== "completed";
        return (
          <li key={step} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && (
              <span
                aria-hidden
                className={clsx("absolute end-1/2 top-4 h-0.5 w-full -translate-y-1/2", i <= current ? "bg-brand-500" : "bg-line")}
              />
            )}
            <span
              className={clsx(
                "relative z-10 grid size-8 place-items-center rounded-full border-2 text-xs font-extrabold transition",
                done ? "border-brand-600 bg-brand-600 text-white" : now ? "border-brand-600 bg-brand-50 text-brand-700 ring-4 ring-brand-100" : "border-line bg-surface text-faint",
              )}
            >
              {done ? <Check className="size-4" /> : i + 1}
            </span>
            <span className={clsx("mt-2 text-[11px] font-semibold leading-4 sm:text-xs", done || now ? "text-ink" : "text-faint")}>
              {t.order.stepsShort[step as keyof typeof t.order.stepsShort]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

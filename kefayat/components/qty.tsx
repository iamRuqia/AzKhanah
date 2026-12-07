"use client";

import { formatNumber } from "@/lib/format";

export function Qty({
  qty,
  label,
  onChange,
}: {
  qty: number;
  label: string;
  onChange: (qty: number) => void;
}) {
  return (
    <div className="qty" role="group" aria-label={`تعداد ${label}`}>
      <button type="button" onClick={() => onChange(qty - 1)} aria-label={qty <= 1 ? `برداشتن ${label} از سبد` : `کم کردن ${label}`}>
        −
      </button>
      <span>{formatNumber(qty)}</span>
      <button type="button" onClick={() => onChange(qty + 1)} aria-label={`زیاد کردن ${label}`} disabled={qty >= 24}>
        +
      </button>
    </div>
  );
}

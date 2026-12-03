"use client";

import { useState } from "react";
import { t } from "@/i18n";
import { addDays } from "@/lib/dates";
import { toFaDigits } from "@/lib/format";
import { JALALI_MONTHS, isoToJalaliParts, jalaliMonthLength, jalaliPartsToIso } from "@/lib/jalali";
import { btn } from "./ui";

/**
 * Solar Hijri day, month and year. The form still submits a Gregorian ISO date (`YYYY-MM-DD`),
 * which is what expenses and manual sales store.
 */
export function JalaliDateField({ name, defaultIso }: { name: string; defaultIso: string }) {
  const initial = isoToJalaliParts(defaultIso) ?? [1400, 1, 1];
  const [jy, setJy] = useState(initial[0]);
  const [jm, setJm] = useState(initial[1]);
  const [jd, setJd] = useState(initial[2]);
  const maxDay = jalaliMonthLength(jy, jm);
  const day = Math.min(jd, maxDay);
  const iso = jalaliPartsToIso(jy, jm, day) ?? defaultIso;
  const thisYear = initial[0];
  const years: number[] = [];
  for (let y = thisYear - 5; y <= thisYear + 1; y++) years.push(y);
  if (!years.includes(jy)) years.push(jy);

  function applyIso(next: string) {
    const parts = isoToJalaliParts(next);
    if (!parts) return;
    setJy(parts[0]);
    setJm(parts[1]);
    setJd(parts[2]);
  }

  const selectClass = "h-12 w-full rounded-xl border border-line bg-surface px-2 text-[15px] focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100";

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={iso} />
      <div className="grid grid-cols-3 gap-2">
        <select aria-label="روز" id={name} className={selectClass} value={day} onChange={(e) => setJd(Number(e.target.value))}>
          {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {toFaDigits(String(d))}
            </option>
          ))}
        </select>
        <select aria-label="ماه" className={selectClass} value={jm} onChange={(e) => setJm(Number(e.target.value))}>
          {JALALI_MONTHS.map((label, i) => (
            <option key={label} value={i + 1}>
              {label}
            </option>
          ))}
        </select>
        <select aria-label="سال" className={selectClass} value={jy} onChange={(e) => setJy(Number(e.target.value))}>
          {years.map((y) => (
            <option key={y} value={y}>
              {toFaDigits(String(y))}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn("outline", "sm")} onClick={() => applyIso(defaultIso)}>
          {t.accounting.today}
        </button>
        <button type="button" className={btn("outline", "sm")} onClick={() => applyIso(addDays(defaultIso, -1))}>
          {t.accounting.yesterday}
        </button>
      </div>
    </div>
  );
}

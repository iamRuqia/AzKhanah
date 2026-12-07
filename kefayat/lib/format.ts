const afn = new Intl.NumberFormat("fa-AF", {
  style: "currency",
  currency: "AFN",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const grouped = new Intl.NumberFormat("fa-AF", { maximumFractionDigits: 0 });

const kabul = new Intl.DateTimeFormat("fa-AF", {
  timeZone: "Asia/Kabul",
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const PERSIAN = "۰۱۲۳۴۵۶۷۸۹";

/** Sample prices in Afghan Afghani, with fa-AF grouping. */
export function formatAfn(amount: number): string {
  return afn.format(Math.round(amount));
}

export function formatNumber(amount: number): string {
  return grouped.format(Math.round(amount));
}

export function formatPlain(amount: number): string {
  return String(Math.round(Math.abs(amount))).replace(/\d/g, (digit) => PERSIAN[Number(digit)] ?? digit);
}

export function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${kabul.format(date)} · وقت کابل`;
}

export function normalizeText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\u200c/g, " ")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/\s+/g, " ");
}

import { fa } from "./fa";

export type Locale = "fa" | "ps" | "en";
export const DEFAULT_LOCALE: Locale = "fa";

/** Text direction per locale. Pashto and Dari are RTL; English is LTR. */
export const DIR: Record<Locale, "rtl" | "ltr"> = { fa: "rtl", ps: "rtl", en: "ltr" };

/** The dictionary in use. Only Dari exists in the MVP; add `ps`/`en` here when translated. */
export const t = fa;

/** Replace {placeholders}: fill("تنها {n} عدد", { n: "۳" }) */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

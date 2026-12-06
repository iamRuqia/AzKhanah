/**
 * Every province of Afghanistan is open for selling and delivery.
 * Neighborhoods are hints only; sellers and buyers can type any area name.
 */
export type City = { slug: string; nameFa: string; enabled: boolean; areas: string[] };

export const CITIES: City[] = [
  {
    slug: "kabul",
    nameFa: "کابل",
    enabled: true,
    areas: [
      "شهرنو", "کارته‌پروان", "کارته‌سه", "کارته‌چهار", "کارته‌نو", "خیرخانه", "تایمنی",
      "وزیراکبرخان", "ده‌افغانان", "قلعه‌فتح‌الله", "مکروریان", "پغمان", "چهل‌ستون",
      "ده‌برچی", "کوتهٔ سنگی", "ارزان‌قیمت", "بگرامی", "قلعه‌وزیر",
    ],
  },
  { slug: "badakhshan", nameFa: "بدخشان", enabled: true, areas: [] },
  { slug: "badghis", nameFa: "بادغیس", enabled: true, areas: [] },
  { slug: "baghlan", nameFa: "بغلان", enabled: true, areas: [] },
  { slug: "balkh", nameFa: "مزار شریف", enabled: true, areas: [] },
  { slug: "bamyan", nameFa: "بامیان", enabled: true, areas: [] },
  { slug: "daykundi", nameFa: "دایکندی", enabled: true, areas: [] },
  { slug: "farah", nameFa: "فراه", enabled: true, areas: [] },
  { slug: "faryab", nameFa: "فاریاب", enabled: true, areas: [] },
  { slug: "ghazni", nameFa: "غزنی", enabled: true, areas: [] },
  { slug: "ghor", nameFa: "غور", enabled: true, areas: [] },
  { slug: "helmand", nameFa: "هلمند", enabled: true, areas: [] },
  { slug: "herat", nameFa: "هرات", enabled: true, areas: [] },
  { slug: "jowzjan", nameFa: "جوزجان", enabled: true, areas: [] },
  { slug: "kandahar", nameFa: "قندهار", enabled: true, areas: [] },
  { slug: "kapisa", nameFa: "کپیسا", enabled: true, areas: [] },
  { slug: "khost", nameFa: "خوست", enabled: true, areas: [] },
  { slug: "kunar", nameFa: "کنر", enabled: true, areas: [] },
  { slug: "kunduz", nameFa: "کندز", enabled: true, areas: [] },
  { slug: "laghman", nameFa: "لغمان", enabled: true, areas: [] },
  { slug: "logar", nameFa: "لوگر", enabled: true, areas: [] },
  { slug: "nangarhar", nameFa: "جلال‌آباد", enabled: true, areas: [] },
  { slug: "nimroz", nameFa: "نیمروز", enabled: true, areas: [] },
  { slug: "nuristan", nameFa: "نورستان", enabled: true, areas: [] },
  { slug: "paktia", nameFa: "پکتیا", enabled: true, areas: [] },
  { slug: "paktika", nameFa: "پکتیکا", enabled: true, areas: [] },
  { slug: "panjshir", nameFa: "پنجشیر", enabled: true, areas: [] },
  { slug: "parwan", nameFa: "پروان", enabled: true, areas: [] },
  { slug: "samangan", nameFa: "سمنگان", enabled: true, areas: [] },
  { slug: "sar-e-pol", nameFa: "سرپل", enabled: true, areas: [] },
  { slug: "takhar", nameFa: "تخار", enabled: true, areas: [] },
  { slug: "uruzgan", nameFa: "ارزگان", enabled: true, areas: [] },
  { slug: "wardak", nameFa: "میدان وردک", enabled: true, areas: [] },
  { slug: "zabul", nameFa: "زابل", enabled: true, areas: [] },
];

export const enabledCities = () => CITIES.filter((c) => c.enabled);
export const DEFAULT_CITY = "کابل";
export const isEnabledCity = (name: string) => enabledCities().some((c) => c.nameFa === name);

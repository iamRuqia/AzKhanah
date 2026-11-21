/**
 * Launch cities. Add a city by flipping `enabled` — no other code changes needed.
 * Neighborhood suggestions are only hints; sellers can type any area name.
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
  { slug: "herat", nameFa: "هرات", enabled: false, areas: [] },
  { slug: "mazar", nameFa: "مزار شریف", enabled: false, areas: [] },
  { slug: "kandahar", nameFa: "قندهار", enabled: false, areas: [] },
  { slug: "jalalabad", nameFa: "جلال‌آباد", enabled: false, areas: [] },
  { slug: "kunduz", nameFa: "کندز", enabled: false, areas: [] },
];

export const enabledCities = () => CITIES.filter((c) => c.enabled);
export const DEFAULT_CITY = "کابل";
export const isEnabledCity = (name: string) => enabledCities().some((c) => c.nameFa === name);

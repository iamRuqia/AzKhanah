export const FACEBOOK_URL = "https://www.facebook.com/kefayat.supermarket";

export const verifiedBranch = {
  city: "کابل",
  area: "شهرنو",
  place: "چهارراهی حاجی یعقوب",
  line: "کابل، شهرنو، چهارراهی حاجی یعقوب",
};

export const origins = [
  { id: "turkey", name: "ترکیه" },
  { id: "dubai", name: "دبی" },
  { id: "china", name: "چین" },
  { id: "russia", name: "روسیه" },
  { id: "other", name: "بازارهای دیگر" },
] as const;

export type NewsItem = {
  slug: string;
  title: string;
  summary: string;
  paragraphs: string[];
};

export const news: NewsItem[] = [
  {
    slug: "start-2012",
    title: "آغاز کار در سال ۲۰۱۲",
    summary: "کفایت سوپرمارکت در سال ۲۰۱۲ با کفایت گروپ و نبی‌زاده گروپ آغاز شد.",
    paragraphs: [
      "کفایت سوپرمارکت در سال ۲۰۱۲ آغاز به کار کرد. بنیان‌گذاری آن با کفایت گروپ و نبی‌زاده گروپ بوده است.",
      "این نوشته خبر تازه‌ای نیست و فقط همان معرفی عمومی سوپرمارکت را بازگو می‌کند.",
    ],
  },
  {
    slug: "imports-and-bakery",
    title: "کالا از چند بازار، و پخت کلچه و کیک",
    summary: "واردات از ترکیه، دبی، چین، روسیه و بازارهای دیگر، با بیش از ۱۵٬۰۰۰ قلم کالا، و پخت کلچه افغانی و کیک ترکی.",
    paragraphs: [
      "کفایت کالا را از ترکیه، دبی، چین، روسیه و بازارهای دیگر وارد می‌کند و بیش از ۱۵٬۰۰۰ قلم کالا دارد.",
      "کلچه افغانی و کیک ترکی را هم خودش می‌سازد.",
      "جزئیات تازه‌تری در منبع این صفحه نبود و چیزی به این متن اضافه نشده است.",
    ],
  },
];

export function getNews(slug: string): NewsItem | undefined {
  return news.find((item) => item.slug === slug);
}

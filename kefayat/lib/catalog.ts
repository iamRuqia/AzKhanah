import { normalizeText } from "./format";

export type Category = {
  slug: string;
  name: string;
  blurb: string;
};

export type Product = {
  slug: string;
  name: string;
  category: string;
  unit: string;
  /** Sample price in Afghan Afghani. Not a live shelf price. */
  price: number;
  /** Sample offer price, when lower than price. */
  offer?: number;
  bestseller?: boolean;
  madeByKefayat?: boolean;
  art: string;
  summary: string;
  detail: string;
  keywords?: string[];
};

export const categories: Category[] = [
  { slug: "food", name: "مواد غذایی", blurb: "برنج، روغن، آرد و خوراک روزانه" },
  { slug: "produce", name: "میوه و سبزیجات", blurb: "میوه و سبزی تازه، به کیلو" },
  { slug: "dairy", name: "لبنیات", blurb: "شیر، ماست و پنیر" },
  { slug: "drinks", name: "نوشیدنی‌ها", blurb: "آب و چای" },
  { slug: "meat", name: "گوشت و مرغ", blurb: "گوشت و مرغ تازه، به کیلو" },
  { slug: "bakery", name: "نان و شیرینی", blurb: "نان، کلچه افغانی و کیک ترکی" },
  { slug: "cleaning", name: "مواد شوینده", blurb: "شستشوی لباس و ظرف" },
  { slug: "home", name: "لوازم خانه", blurb: "ظرف و وسایل آشپزخانه" },
  { slug: "hygiene", name: "محصولات بهداشتی", blurb: "صابون و بهداشت روزانه" },
  { slug: "snacks", name: "تنقلات و شکلات", blurb: "شکلات و تنقل" },
];

export const products: Product[] = [
  {
    slug: "rice",
    name: "برنج صدری",
    category: "food",
    unit: "۵ کیلو",
    price: 1450,
    bestseller: true,
    art: "rice",
    summary: "برنج دانه‌بلند برای پلو و قابلی.",
    detail: "بسته نمونه پنج کیلو است. این جنس برای نمایش ویترین گذاشته شده و قیمت آن از فهرست فروش برداشته نشده.",
    keywords: ["پلو", "قابلی", "برنج"],
  },
  {
    slug: "oil",
    name: "روغن آفتابگردان",
    category: "food",
    unit: "۱ لیتر",
    price: 190,
    offer: 165,
    art: "oil",
    summary: "روغن مایع برای پخت روزانه.",
    detail: "بوتل نمونه یک لیتر است. قیمت روی کارت، قیمت نمونه به افغانی است.",
    keywords: ["روغن", "پخت"],
  },
  {
    slug: "flour",
    name: "آرد گندم",
    category: "food",
    unit: "۲ کیلو",
    price: 120,
    art: "flour",
    summary: "آرد برای نان و شیرینی خانه.",
    detail: "بسته نمونه دو کیلو است. برای پخت خانه در نظر گرفته شده، نه به‌عنوان جنس رسمی موجود در قفسه.",
    keywords: ["آرد", "نان"],
  },
  {
    slug: "apple",
    name: "سیب سرخ",
    category: "produce",
    unit: "۱ کیلو",
    price: 95,
    offer: 80,
    art: "apple",
    summary: "سیب تازه، فروش به کیلو.",
    detail: "قیمت کیلو نمونه است. تصویر، نقش ساده است و عکس باغ نیست.",
    keywords: ["سیب", "میوه"],
  },
  {
    slug: "potato",
    name: "کچالو",
    category: "produce",
    unit: "۱ کیلو",
    price: 45,
    art: "potato",
    summary: "کچالو برای پخت هر روز.",
    detail: "فروش نمونه به کیلو است. نام روی کارت همان کچالو است.",
    keywords: ["کچالو", "سیب زمینی", "سیبزمینی"],
  },
  {
    slug: "onion",
    name: "پیاز",
    category: "produce",
    unit: "۱ کیلو",
    price: 35,
    art: "onion",
    summary: "پیاز خشک، به کیلو.",
    detail: "برای دیگ و سالاد. قیمت نمونه است.",
    keywords: ["پیاز"],
  },
  {
    slug: "milk",
    name: "شیر پاستوریزه",
    category: "dairy",
    unit: "۱ لیتر",
    price: 75,
    art: "milk",
    summary: "شیر یک لیتری برای چای و صبحانه.",
    detail: "پاکت نمونه یک لیتر است. تاریخ و نام کارخانه در این نمایش نیامده.",
    keywords: ["شیر", "لبنیات"],
  },
  {
    slug: "yogurt",
    name: "ماست چکیده",
    category: "dairy",
    unit: "۷۰۰ گرام",
    price: 130,
    bestseller: true,
    art: "yogurt",
    summary: "ماست غلیظ برای سفره.",
    detail: "ظرف نمونه هفتصد گرام است. قیمت نمونه به افغانی نوشته شده.",
    keywords: ["ماست"],
  },
  {
    slug: "cheese",
    name: "پنیر سفید",
    category: "dairy",
    unit: "۴۰۰ گرام",
    price: 180,
    art: "cheese",
    summary: "پنیر برای نان و صبحانه.",
    detail: "بسته نمونه چهارصد گرام است.",
    keywords: ["پنیر"],
  },
  {
    slug: "water",
    name: "آب نوشیدنی",
    category: "drinks",
    unit: "۱.۵ لیتر",
    price: 30,
    art: "water",
    summary: "بوتل آب برای همراه داشتن.",
    detail: "بوتل نمونه یک و نیم لیتر است.",
    keywords: ["آب", "بوتل"],
  },
  {
    slug: "tea",
    name: "چای سیاه",
    category: "drinks",
    unit: "۴۵۰ گرام",
    price: 250,
    offer: 220,
    bestseller: true,
    art: "tea",
    summary: "چای سیاه برای دم کردن روزانه.",
    detail: "بسته نمونه چهارصد و پنجاه گرام است. استکان چای در تصویر فقط نقش است.",
    keywords: ["چای", "چاینک"],
  },
  {
    slug: "beef",
    name: "گوشت گوساله",
    category: "meat",
    unit: "۱ کیلو",
    price: 720,
    art: "beef",
    summary: "گوشت به کیلو، برای قابلی و خورش.",
    detail: "قیمت کیلو نمونه است. تصویر شکل ساده گوشت است، نه عکس قصابی.",
    keywords: ["گوشت", "گوساله", "قابلی"],
  },
  {
    slug: "chicken",
    name: "مرغ تازه",
    category: "meat",
    unit: "۱ کیلو",
    price: 290,
    bestseller: true,
    art: "chicken",
    summary: "مرغ به کیلو.",
    detail: "وزن نمونه یک کیلو است. قیمت از نرخ روز بازار گرفته نشده.",
    keywords: ["مرغ", "گوشت"],
  },
  {
    slug: "kolche",
    name: "کلچه افغانی",
    category: "bakery",
    unit: "۵۰۰ گرام",
    price: 180,
    offer: 150,
    bestseller: true,
    madeByKefayat: true,
    art: "kolche",
    summary: "کلچه افغانی که کفایت خودش می‌پزد.",
    detail: "کفایت کلچه افغانی را در خود سوپرمارکت می‌سازد. بسته و قیمت این صفحه نمونه است.",
    keywords: ["کلچه", "شیرینی", "کلوچه"],
  },
  {
    slug: "cake",
    name: "کیک ترکی",
    category: "bakery",
    unit: "یک دانه",
    price: 260,
    madeByKefayat: true,
    art: "cake",
    summary: "کیک به سبک ترکی، پخت کفایت.",
    detail: "کفایت کیک ترکی را هم خودش می‌سازد. این کارت یک دانه نمونه را نشان می‌دهد.",
    keywords: ["کیک", "ترکی", "شیرینی"],
  },
  {
    slug: "bread",
    name: "نان تازه",
    category: "bakery",
    unit: "یک دانه",
    price: 25,
    art: "bread",
    summary: "نان برای سفره روزانه.",
    detail: "یک دانه نمونه. پخت نان به نام تولید کفایت ثبت نشده است.",
    keywords: ["نان"],
  },
  {
    slug: "detergent",
    name: "پودر لباسشویی",
    category: "cleaning",
    unit: "۱ کیلو",
    price: 210,
    offer: 180,
    art: "detergent",
    summary: "پودر برای شستن لباس.",
    detail: "بسته نمونه یک کیلو است.",
    keywords: ["پودر", "لباس", "شوینده"],
  },
  {
    slug: "dishsoap",
    name: "مایع ظرفشویی",
    category: "cleaning",
    unit: "۷۵۰ میلی‌لیتر",
    price: 95,
    art: "dishsoap",
    summary: "مایع برای شستن ظرف.",
    detail: "بوتل نمونه هفتصد و پنجاه میلی‌لیتر است.",
    keywords: ["ظرف", "مایع", "شوینده"],
  },
  {
    slug: "pot",
    name: "قابلمه متوسط",
    category: "home",
    unit: "یک دانه",
    price: 890,
    art: "pot",
    summary: "قابلمه برای آشپزخانه.",
    detail: "اندازه متوسط، یک دانه نمونه. جنس فلز در این نمایش مشخص نشده.",
    keywords: ["قابلمه", "دیگ", "ظرف"],
  },
  {
    slug: "towel",
    name: "دستمال آشپزخانه",
    category: "home",
    unit: "یک بسته",
    price: 70,
    art: "towel",
    summary: "دستمال پارچه‌ای آشپزخانه.",
    detail: "یک بسته نمونه برای خشک کردن دست و ظرف.",
    keywords: ["دستمال", "حوله", "آشپزخانه"],
  },
  {
    slug: "soap",
    name: "صابون",
    category: "hygiene",
    unit: "یک دانه",
    price: 40,
    art: "soap",
    summary: "صابون دست.",
    detail: "یک دانه نمونه برای شستشوی دست.",
    keywords: ["صابون", "بهداشت"],
  },
  {
    slug: "toothpaste",
    name: "خمیر دندان",
    category: "hygiene",
    unit: "یک تیوب",
    price: 85,
    art: "toothpaste",
    summary: "خمیر دندان روزانه.",
    detail: "یک تیوب نمونه. نام کارخانه روی این کارت نیست.",
    keywords: ["خمیر", "دندان"],
  },
  {
    slug: "chocolate",
    name: "شکلات شیری",
    category: "snacks",
    unit: "یک تخته",
    price: 110,
    bestseller: true,
    art: "chocolate",
    summary: "تخته شکلات برای تنقل.",
    detail: "یک تخته نمونه. قیمت به افغانی و فقط برای نمایش است.",
    keywords: ["شکلات", "تنقل"],
  },
  {
    slug: "raisins",
    name: "کشمش",
    category: "snacks",
    unit: "۲۰۰ گرام",
    price: 140,
    art: "raisins",
    summary: "کشمش برای تنقل و آشپزی.",
    detail: "بسته نمونه دوصد گرام است.",
    keywords: ["کشمش", "تنقل"],
  },
];

export function salePrice(product: Product): number {
  if (product.offer != null && product.offer < product.price) return product.offer;
  return product.price;
}

export function getCategory(slug: string): Category | undefined {
  return categories.find((category) => category.slug === slug);
}

export function getProduct(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug);
}

export function productsIn(category: string): Product[] {
  return products.filter((product) => product.category === category);
}

export function offerProducts(): Product[] {
  return products.filter((product) => product.offer != null && product.offer < product.price);
}

export function bestsellers(): Product[] {
  return products.filter((product) => product.bestseller);
}

export function countIn(category: string): number {
  return productsIn(category).length;
}

export function searchProducts(raw: string): Product[] {
  const query = normalizeText(raw);
  if (!query) return [];
  const tokens = query.split(" ").filter(Boolean);
  return products.filter((product) => {
    const category = getCategory(product.category);
    const hay = normalizeText(
      [product.name, product.summary, product.detail, product.unit, category?.name ?? "", ...(product.keywords ?? [])].join(" "),
    );
    return tokens.every((token) => hay.includes(token));
  });
}

export type SortKey = "featured" | "cheap" | "dear" | "name";
export type BandKey = "all" | "low" | "mid" | "high";

export function filterProducts(
  list: Product[],
  options: { sort: SortKey; band: BandKey; offersOnly: boolean },
): Product[] {
  let next = list.slice();
  if (options.offersOnly) {
    next = next.filter((product) => product.offer != null && product.offer < product.price);
  }
  next = next.filter((product) => {
    const price = salePrice(product);
    if (options.band === "low") return price <= 100;
    if (options.band === "mid") return price > 100 && price <= 400;
    if (options.band === "high") return price > 400;
    return true;
  });
  next.sort((a, b) => {
    if (options.sort === "cheap") return salePrice(a) - salePrice(b) || a.name.localeCompare(b.name, "fa");
    if (options.sort === "dear") return salePrice(b) - salePrice(a) || a.name.localeCompare(b.name, "fa");
    if (options.sort === "name") return a.name.localeCompare(b.name, "fa");
    const rank = (product: Product) => (product.bestseller ? 0 : product.offer != null ? 1 : 2);
    return rank(a) - rank(b) || a.name.localeCompare(b.name, "fa");
  });
  return next;
}

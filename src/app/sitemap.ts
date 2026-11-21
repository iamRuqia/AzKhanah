import type { MetadataRoute } from "next";
import { listProducts, listShops } from "@/data/catalog";
import { siteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [shops, products] = await Promise.all([listShops({ limit: 60 }), listProducts({ pageSize: 48 })]);
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/products`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/shops`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    ...shops.map((s) => ({ url: `${base}/shop/${s.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products.items.map((p) => ({ url: `${base}/product/${p.id}`, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/listing";
import { categories, getCategory, productsIn } from "@/lib/catalog";

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) return { title: "دسته" };
  return { title: category.name, description: category.blurb };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();
  return (
    <Listing
      title={category.name}
      lead={category.blurb}
      crumbs={[
        { href: "/", label: "خانه" },
        { href: "/categories", label: "دسته‌ها" },
        { label: category.name },
      ]}
      products={productsIn(category.slug)}
    />
  );
}

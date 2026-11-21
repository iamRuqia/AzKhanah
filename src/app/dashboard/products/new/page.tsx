import type { Metadata } from "next";
import { createProductAction } from "@/actions/products";
import { ProductForm } from "@/components/product-form";
import { PageHeader } from "@/components/ui";
import { getCategories } from "@/data/catalog";
import { t } from "@/i18n";
import { requireSeller } from "@/lib/auth";

export const metadata: Metadata = { title: t.products.addTitle };

export default async function NewProductPage() {
  await requireSeller();
  const categories = await getCategories();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t.products.addTitle} />
      <ProductForm action={createProductAction} categories={categories} />
    </div>
  );
}

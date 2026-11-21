import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { updateProductAction } from "@/actions/products";
import { ProductForm } from "@/components/product-form";
import { PageHeader } from "@/components/ui";
import { getCategories } from "@/data/catalog";
import { getMyProduct } from "@/data/seller";
import { t } from "@/i18n";
import { requireSeller } from "@/lib/auth";
import { isUuid } from "@/lib/validation";

export const metadata: Metadata = { title: t.products.editTitle };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { shop } = await requireSeller();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  // Scoped by shop.id: another seller's product id simply returns null → 404
  const data = await getMyProduct(shop.id, id);
  if (!data) notFound();
  const categories = await getCategories({ includeInactive: true });
  const { product, images } = data;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t.products.editTitle} />
      <ProductForm
        action={updateProductAction.bind(null, id)}
        categories={categories}
        initial={{
          title: product.title,
          description: product.description,
          price: product.price,
          costPrice: product.costPrice,
          stock: product.stock,
          categoryId: product.categoryId,
          available: product.available,
          images,
        }}
      />
    </div>
  );
}

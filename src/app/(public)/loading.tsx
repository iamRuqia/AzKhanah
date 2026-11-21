import { ProductGridSkeleton } from "@/components/product-card";
import { Skeleton } from "@/components/ui";

export default function PublicLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8" aria-busy aria-label="loading">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-14 w-full rounded-2xl" />
      <ProductGridSkeleton n={8} />
    </div>
  );
}

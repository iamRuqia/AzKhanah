import Image from "next/image";
import clsx from "clsx";
import {
  Baby,
  CakeSlice,
  Flower2,
  Gem,
  Gift,
  House,
  Package,
  Palette,
  Scissors,
  Shirt,
  Sparkles,
  Store,
  type LucideIcon,
} from "lucide-react";

/** next/image wrapper: serves resized WebP (big data saving on slow links). SVG demo art is served as-is. */
export function Photo({
  src,
  alt,
  sizes,
  className,
  priority,
}: {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  if (!src) return null;
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={src.endsWith(".svg")}
      className={clsx("object-cover", className)}
    />
  );
}

const ICONS: Record<string, LucideIcon> = {
  shirt: Shirt,
  palette: Palette,
  gem: Gem,
  "cake-slice": CakeSlice,
  house: House,
  baby: Baby,
  scissors: Scissors,
  sparkles: Sparkles,
  flower: Flower2,
  gift: Gift,
  package: Package,
  store: Store,
};
export const ICON_NAMES = Object.keys(ICONS);

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Package;
  return <Icon className={className} />;
}

/** Soft gradient placeholder so cards without photos still look intentional. */
export function ImagePlaceholder({ icon = "package", className }: { icon?: string; className?: string }) {
  return (
    <div
      className={clsx(
        "grid size-full place-items-center bg-gradient-to-br from-brand-50 via-sand to-saffron-50 text-brand-300",
        className,
      )}
    >
      <CategoryIcon name={icon} className="size-1/4 max-w-14" />
    </div>
  );
}

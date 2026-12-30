import type { Product } from "@prisma/client";
import Image from "next/image";

type Props = { product: Product; sizes: string; className?: string; priority?: boolean };

/**
 * Address of a product's picture, or null when it has none. Pictures in the ERP need an access
 * token and come through our own server.
 */
export function productImageUrl(product: Product): string | null {
  if (!product.image?.startsWith("/")) return product.image;
  return `/product-image/${product.id}?v=${product.erpUpdatedAt.getTime()}`;
}

/** Shows the product's picture, or its first letter in the shop's colour when it has none. */
export function ProductImage({ product, sizes, className = "", priority }: Props) {
  const src = productImageUrl(product);
  if (!src) {
    // A Bangla letter can consist of several characters
    const [letter] = new Intl.Segmenter("bn").segment(product.name);
    return (
      <div
        aria-hidden
        className={`flex items-center justify-center bg-tint text-6xl font-bold text-primary/50 ${className}`}
      >
        {letter?.segment.toUpperCase()}
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden bg-neutral-100 ${className}`}>
      <Image
        src={src}
        alt={product.name}
        fill
        sizes={sizes}
        // Other hosts cannot be listed in advance, so those pictures are shown as they are
        unoptimized={!src.startsWith("/")}
        priority={priority}
        className="object-cover"
      />
    </div>
  );
}

import type { Product } from "@prisma/client";
import Image from "next/image";

type Props = { product: Product; sizes: string; className?: string; priority?: boolean };

/** Shows the product's picture, or its first letter in the shop's colour when it has none. */
export function ProductImage({ product, sizes, className = "", priority }: Props) {
  if (!product.image) {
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
  // Pictures in the ERP need an access token and come through our own server
  const isErpImage = product.image.startsWith("/");
  return (
    <div className={`relative overflow-hidden bg-neutral-100 ${className}`}>
      <Image
        src={
          isErpImage
            ? `/product-image/${product.id}?v=${product.erpUpdatedAt.getTime()}`
            : product.image
        }
        alt={product.name}
        fill
        sizes={sizes}
        // Other hosts cannot be listed in advance, so those pictures are shown as they are
        unoptimized={!isErpImage}
        priority={priority}
        className="object-cover"
      />
    </div>
  );
}

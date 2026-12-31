import type { Product } from "@prisma/client";
import { ProductPhoto } from "./product-photo";

type Props = { product: Product; sizes: string; className?: string; priority?: boolean };

/**
 * Address of a product's picture, or null when it has none. Pictures in the ERP need an access
 * token and come through our own server.
 */
export function productImageUrl(product: Product): string | null {
  if (!product.image?.startsWith("/")) return product.image;
  return `/product-image/${product.id}?v=${product.erpUpdatedAt.getTime()}`;
}

/** Shows the product's picture, or a demo picture when it has none or it cannot be loaded. */
export function ProductImage({ product, sizes, className = "", priority }: Props) {
  return (
    <div className={`relative overflow-hidden bg-neutral-100 ${className}`}>
      <ProductPhoto
        src={productImageUrl(product)}
        alt={product.name}
        sizes={sizes}
        priority={priority}
      />
    </div>
  );
}

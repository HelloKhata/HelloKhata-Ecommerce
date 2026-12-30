import type { Product } from "@prisma/client";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { productImageUrl } from "@/components/shop/product-image";
import { formatMoney } from "@/i18n/format";
import { findHighlights, findProduct } from "@/lib/catalog";
import { requireShop, type Shop } from "@/lib/shop";
import { THEMES } from "@/themes";

type Props = PageProps<"/shop/products/[sku]">;

const load = cache(async (sku: string) => {
  const shop = await requireShop();
  const product = await findProduct(shop.id, decodeURIComponent(sku));
  return { shop, product: product ?? notFound() };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { shop, product } = await load((await params).sku);
  const image = productImageUrl(product);
  const path = `/products/${encodeURIComponent(product.sku)}`;
  return {
    title: product.name,
    // Also the text below the picture when someone shares the link
    description:
      product.description?.slice(0, 160) ||
      `${product.name} · ${formatMoney(product.price, shop.currency, shop.lang)} · ${shop.name}`,
    alternates: { canonical: path },
    ...(image && {
      openGraph: { type: "website", siteName: shop.name, url: path, images: image },
      twitter: { card: "summary_large_image" },
    }),
  };
}

/** Describes the product to Google, which can then show price and stock in its results. */
function getStructuredData(shop: Shop, product: Product) {
  const image = productImageUrl(product);
  const price = { price: product.price, priceCurrency: shop.currency };
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.description || undefined,
    image: image ? new URL(image, shop.url).href : undefined,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    offers: {
      "@type": "Offer",
      url: `${shop.url}/products/${encodeURIComponent(product.sku)}`,
      ...price,
      // The ERP's prices are without VAT
      ...(product.taxRate > 0 && {
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          ...price,
          valueAddedTaxIncluded: false,
        },
      }),
      availability: `https://schema.org/${product.stock > 0 ? "InStock" : "OutOfStock"}`,
      seller: { "@type": "Organization", name: shop.name },
    },
  };
}

export default async function ProductRoute({ params }: Props) {
  const { shop, product } = await load((await params).sku);
  const related = await findHighlights(shop.id, 4, product);
  const { ProductPage } = THEMES[shop.design.theme];
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          // Without "<", a product's text cannot end the script and add its own
          __html: JSON.stringify(getStructuredData(shop, product)).replace(/</g, "\\u003c"),
        }}
      />
      {/* The key resets the quantity when moving on to another product */}
      <ProductPage key={product.id} shop={shop} product={product} related={related} />
    </>
  );
}

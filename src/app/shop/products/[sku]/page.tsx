import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { findHighlights, findProduct } from "@/lib/catalog";
import { requireShop } from "@/lib/shop";
import { THEMES } from "@/themes";

type Props = PageProps<"/shop/products/[sku]">;

const load = cache(async (sku: string) => {
  const shop = await requireShop();
  const product = await findProduct(shop.id, decodeURIComponent(sku));
  return { shop, product: product ?? notFound() };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { product } = await load((await params).sku);
  return { title: product.name, description: product.description?.slice(0, 160) };
}

export default async function ProductRoute({ params }: Props) {
  const { shop, product } = await load((await params).sku);
  const related = await findHighlights(shop.id, 4, product);
  const { ProductPage } = THEMES[shop.design.theme];
  // The key resets the quantity when moving on to another product
  return <ProductPage key={product.id} shop={shop} product={product} related={related} />;
}

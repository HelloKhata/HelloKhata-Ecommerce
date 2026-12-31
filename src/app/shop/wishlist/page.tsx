import type { Metadata } from "next";
import Link from "next/link";
import { AddToCart } from "@/components/shop/add-to-cart";
import { ProductImage } from "@/components/shop/product-image";
import { WishButton } from "@/components/shop/wishlist";
import { formatMoney } from "@/i18n/format";
import { getSite, requireShop } from "@/lib/shop";
import { loadWishlist } from "@/lib/wishlist";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await requireShop()).t.wishlist, robots: { index: false } };
}

export default async function WishlistPage() {
  const { t, lang, currency } = await requireShop();
  const lines = await loadWishlist(await getSite());

  if (lines.length === 0)
    return (
      <div className="px-4 py-20 text-center">
        <h1 className="mb-2 text-2xl font-bold">{t.emptyWishlist}</h1>
        <p className="mb-6 text-neutral-600">{t.emptyWishlistHint}</p>
        <Link href="/products" className="shop-button">
          {t.startShopping}
        </Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8">
      <h1 className="text-3xl font-bold">{t.wishlist}</h1>
      <p className="mt-1 mb-6 text-sm text-neutral-600">{t.wishlistHint}</p>
      <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
        {lines.map(({ product, price, stock }) => (
          <li key={product.id} className="flex gap-4 py-4">
            <ProductImage product={product} sizes="96px" className="size-20 shrink-0 sm:size-24" />
            <div className="min-w-0 flex-1">
              <div className="mb-3 flex justify-between gap-4">
                <Link
                  href={`/products/${encodeURIComponent(product.sku)}`}
                  className="font-medium hover:underline"
                >
                  {product.name}
                </Link>
                <span className="font-semibold">{formatMoney(price, currency, lang)}</span>
              </div>
              <AddToCart
                sku={product.sku}
                lang={lang}
                stock={stock}
                allowDecimal={product.allowDecimal}
              />
              <WishButton sku={product.sku} isWished withLabel className="text-sm" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

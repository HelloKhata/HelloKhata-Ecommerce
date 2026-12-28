import type { Metadata } from "next";
import Link from "next/link";
import { ProductImage } from "@/components/shop/product-image";
import { formatMoney, formatNumber } from "@/i18n/format";
import { fill } from "@/i18n/shop";
import { loadCart } from "@/lib/cart";
import { getSite, requireShop } from "@/lib/shop";
import { setQuantity } from "../actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await requireShop()).t.cart, robots: { index: false } };
}

export default async function CartPage() {
  const shop = await requireShop();
  const { t, lang, currency } = shop;
  const lines = await loadCart(await getSite());
  const money = (amount: number) => formatMoney(amount, currency, lang);
  const hasProblem = lines.some(({ isAvailable }) => !isAvailable);

  if (lines.length === 0)
    return (
      <div className="px-4 py-20 text-center">
        <h1 className="mb-6 text-2xl font-bold">{t.emptyCart}</h1>
        <Link href="/products" className="shop-button">
          {t.startShopping}
        </Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8">
      <h1 className="mb-6 text-3xl font-bold">{t.cart}</h1>
      <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
        {lines.map(({ product, quantity, price, stock, isAvailable }) => (
          <li key={product.id} className="flex gap-4 py-4">
            <ProductImage product={product} sizes="96px" className="size-20 shrink-0 sm:size-24" />
            <div className="min-w-0 flex-1">
              <div className="flex justify-between gap-4">
                <Link
                  href={`/products/${encodeURIComponent(product.sku)}`}
                  className="font-medium hover:underline"
                >
                  {product.name}
                </Link>
                <span className="font-semibold">{money(price * quantity)}</span>
              </div>
              <p className="text-sm text-neutral-600">{money(price)}</p>
              {!isAvailable && (
                <p className="mt-1 text-sm font-medium text-red-700">
                  {stock > 0
                    ? fill(t.onlyLeft, { count: formatNumber(stock, lang) })
                    : t.outOfStock}
                </p>
              )}
              <div className="mt-2 flex items-center gap-1">
                <QuantityButton
                  label={t.decrease}
                  sku={product.sku}
                  // From too many, go straight to what is left
                  quantity={isAvailable || stock <= 0 ? quantity - 1 : stock}
                >
                  −
                </QuantityButton>
                <span className="min-w-8 text-center" aria-label={t.quantity}>
                  {formatNumber(quantity, lang)}
                </span>
                <QuantityButton
                  label={t.increase}
                  sku={product.sku}
                  quantity={quantity + 1}
                  disabled={quantity + 1 > stock}
                >
                  +
                </QuantityButton>
                <form action={setQuantity.bind(null, product.sku, 0)} className="ml-auto">
                  <button className="min-h-10 text-sm underline underline-offset-4">
                    {t.remove}
                  </button>
                </form>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 sm:ml-auto sm:max-w-xs">
        <p className="flex justify-between text-xl font-bold">
          <span>{t.subtotal}</span>
          <span>
            {money(lines.reduce((sum, { price, quantity }) => sum + price * quantity, 0))}
          </span>
        </p>
        <p className="mt-1 mb-4 text-sm text-neutral-600">{t.atCheckout}</p>
        {hasProblem ? (
          <p role="alert" className="font-medium text-red-700">
            {t.cartProblem}
          </p>
        ) : (
          <Link href="/checkout" className="shop-button w-full">
            {t.checkout}
          </Link>
        )}
      </div>
    </div>
  );
}

type ButtonProps = {
  label: string;
  sku: string;
  quantity: number;
  disabled?: boolean;
  children: string;
};

function QuantityButton({ label, sku, quantity, disabled, children }: ButtonProps) {
  return (
    <form action={setQuantity.bind(null, sku, quantity)}>
      <button
        aria-label={label}
        disabled={disabled}
        className="size-10 rounded-shop border border-neutral-400 text-lg disabled:opacity-30"
      >
        {children}
      </button>
    </form>
  );
}

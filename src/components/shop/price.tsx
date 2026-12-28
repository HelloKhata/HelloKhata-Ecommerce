import type { Product } from "@prisma/client";
import { formatMoney, formatNumber } from "@/i18n/format";
import { fill } from "@/i18n/shop";
import type { Shop } from "@/lib/shop";

type Props = { shop: Shop; product: Product };

export function Price({ shop, product }: Props) {
  return <>{formatMoney(product.price, shop.currency, shop.lang)}</>;
}

/** The ERP's prices are without VAT, so the page has to say when it is added. */
export function PriceNote({ shop: { t, lang }, product }: Props) {
  const parts = [
    product.unit && fill(t.per, { unit: product.unit }),
    product.taxRate > 0 && fill(t.taxAdded, { rate: formatNumber(product.taxRate, lang) }),
  ].filter(Boolean);
  return parts.length ? <span>{parts.join(" · ")}</span> : null;
}

const LOW_STOCK = 5;

export function StockNote({ shop: { t, lang }, product }: Props) {
  if (product.stock <= 0) return <span className="text-red-700">{t.outOfStock}</span>;
  if (product.stock > LOW_STOCK) return <span className="text-green-800">{t.inStock}</span>;
  return (
    <span className="text-amber-800">
      {fill(t.onlyLeft, { count: formatNumber(product.stock, lang) })}
    </span>
  );
}

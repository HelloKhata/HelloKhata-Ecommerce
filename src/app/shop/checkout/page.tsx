import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { loadCart } from "@/lib/cart";
import { getQuote } from "@/lib/checkout";
import { getSite, readZones, requireShop } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await requireShop()).t.checkout, robots: { index: false } };
}

export default async function CheckoutPage() {
  const shop = await requireShop();
  const site = await getSite();
  const lines = await loadCart(site);
  if (lines.length === 0 || lines.some(({ isAvailable }) => !isAvailable)) redirect("/cart");
  const zones = readZones(site);
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8">
      <h1 className="mb-6 text-3xl font-bold">{shop.t.checkout}</h1>
      <CheckoutForm
        checkoutKey={randomUUID()}
        lang={shop.lang}
        currency={shop.currency}
        zones={zones}
        items={lines.map(({ product, quantity, price }) => ({
          sku: product.sku,
          name: product.name,
          quantity,
          total: price * quantity,
        }))}
        firstQuote={await getQuote(site, lines, { zoneId: zones[0].id, coupon: "" })}
        isPreview={shop.isPreview}
      />
    </div>
  );
}

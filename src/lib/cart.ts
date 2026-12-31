import "server-only";
import type { Product, Site } from "@prisma/client";
import { readCart, type CartEntry } from "./cart-cookie";
import { db } from "./db";
import { callAsSite, type ErpStock } from "./erp";

export type CartLine = {
  product: Product;
  quantity: number;
  price: number;
  stock: number;
  isAvailable: boolean;
};

/** Reads the cart with live prices and stock from the ERP. */
export async function loadCart(site: Site): Promise<CartLine[]> {
  return loadLines(site, await readCart());
}

/** Adds live prices and stock from the ERP to SKUs that the browser remembers. */
export async function loadLines(site: Site, entries: CartEntry[]): Promise<CartLine[]> {
  if (entries.length === 0) return [];
  // A comma separates SKUs in the request, so one inside a SKU cannot be sent
  const skus = entries.map(({ sku }) => sku).filter((sku) => !sku.includes(","));
  const [products, { data: live }] = await Promise.all([
    db().product.findMany({ where: { siteId: site.id, isShown: true, sku: { in: skus } } }),
    skus.length
      ? callAsSite<ErpStock[]>(site, "GET", `/stock?skus=${encodeURIComponent(skus.join(","))}`)
      : { data: [] },
  ]);
  return buildLines(entries, products, live);
}

/** Products that no longer exist or are hidden are left out; ones with too little stock are marked. */
export function buildLines(
  entries: CartEntry[],
  products: Product[],
  live: ErpStock[],
): CartLine[] {
  return entries.flatMap(({ sku, quantity }) => {
    const product = products.find((entry) => entry.sku === sku);
    const current = live.find((entry) => entry.sku === sku);
    if (!product || !current?.found) return [];
    const { price, stock } = current;
    return [{ product, quantity, price, stock, isAvailable: quantity <= stock }];
  });
}

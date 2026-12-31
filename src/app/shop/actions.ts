"use server";

import type { Language } from "@prisma/client";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { loadCart } from "@/lib/cart";
import { readCart, writeCart } from "@/lib/cart-cookie";
import { findProduct } from "@/lib/catalog";
import {
  createOrderNumber,
  getQuote,
  placeOrder,
  type OrderResult,
  type Quote,
} from "@/lib/checkout";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { ErpError } from "@/lib/erp";
import { normalizePhone } from "@/lib/phone";
import { getSite, isPreview, LANGUAGE_COOKIE } from "@/lib/shop";
import { readWishlist, writeWishlist } from "@/lib/wishlist";

/** Order numbers have no 0, 1, I, L or O; whoever types one means nothing else. */
const NUMBER_LENGTH = createOrderNumber().length;

export async function setLanguage(language: Language) {
  if (language !== "bn" && language !== "en") return;
  (await cookies()).set(LANGUAGE_COOKIE, language, {
    sameSite: "lax",
    maxAge: 365 * 24 * 60 * 60,
  });
}

const quantitySchema = z.coerce.number().positive().max(100_000);

export async function addToCart(_: unknown, form: FormData): Promise<"added" | "full" | null> {
  const site = await getSite();
  const product = await findProduct(site.id, String(form.get("sku")));
  const quantity = quantitySchema.safeParse(form.get("quantity"));
  if (!product || !quantity.success) return null;
  const amount = product.allowDecimal ? quantity.data : Math.ceil(quantity.data);
  const cart = await readCart();
  const line = cart.find(({ sku }) => sku === product.sku);
  if (line) line.quantity = Math.min(line.quantity + amount, Math.max(product.stock, 1));
  else cart.push({ sku: product.sku, quantity: amount });
  return (await writeCart(cart)) ? "added" : "full";
}

/** Changes a cart line. A quantity of 0 removes it. */
export async function setQuantity(sku: string, quantity: number) {
  const cart = await readCart();
  await writeCart(
    cart.flatMap((line) => (line.sku !== sku ? line : quantity > 0 ? { sku, quantity } : [])),
  );
}

/** Saves a product in the wishlist or removes it. */
export async function setWished(_: unknown, form: FormData): Promise<"full" | null> {
  const site = await getSite();
  const sku = String(form.get("sku"));
  const others = (await readWishlist(site.id)).filter((saved) => saved !== sku);
  if (!form.get("wished")) {
    await writeWishlist(others);
    return null;
  }
  const product = await findProduct(site.id, sku);
  if (!product) return null;
  return (await writeWishlist([product.sku, ...others])) ? null : "full";
}

export async function updateQuote(input: {
  zoneId: string;
  coupon: string;
  phone: string;
}): Promise<Quote | null> {
  const parsed = z
    .object({ zoneId: z.string().max(36), coupon: z.string().max(40), phone: z.string().max(30) })
    .safeParse(input);
  if (!parsed.success) return null;
  const site = await getSite();
  try {
    const lines = await loadCart(site);
    if (lines.length === 0) return null;
    return await getQuote(site, lines, {
      ...parsed.data,
      phone: normalizePhone(parsed.data.phone) ?? undefined,
    });
  } catch (error) {
    if (error instanceof ErpError) return null;
    throw error;
  }
}

export type CheckoutState = Exclude<OrderResult, { orderId: string }> | null;

export async function submitOrder(_: CheckoutState, form: FormData): Promise<CheckoutState> {
  const site = await getSite();
  if (!site.live || (await isPreview())) return { error: "unavailable" };
  const ipHeader = env().CLIENT_IP_HEADER;
  const clientIp = ipHeader ? (await headers()).get(ipHeader) : null;
  let result: OrderResult;
  try {
    result = await placeOrder(site, Object.fromEntries(form), clientIp);
  } catch (error) {
    // Reading the cart failed, so no order was sent
    if (!(error instanceof ErpError)) throw error;
    return { error: "unavailable" };
  }
  if (!("orderId" in result)) return result;
  await writeCart([]);
  redirect(`/order/${result.orderId}?new=1`);
}

export async function trackOrder(_: unknown, form: FormData): Promise<"notFound" | null> {
  const site = await getSite();
  const number = String(form.get("number"))
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");
  const phone = normalizePhone(String(form.get("phone")));
  const order =
    phone &&
    number.length === NUMBER_LENGTH &&
    (await db().order.findFirst({
      where: { siteId: site.id, number, customerPhone: phone, state: "PLACED" },
    }));
  if (!order) return "notFound";
  redirect(`/order/${order.id}`);
}

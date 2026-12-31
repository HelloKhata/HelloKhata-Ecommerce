import "server-only";
import type { Site } from "@prisma/client";
import { cookies } from "next/headers";
import { z } from "zod";
import { loadLines, type CartLine } from "./cart";
import { db } from "./db";

const COOKIE = "wishlist";
/** The ERP reads up to 100 SKUs at once. */
const MAX_PRODUCTS = 50;
/** Sent along with the cart on every request, and servers refuse headers above about 8 KB. */
const MAX_LENGTH = 2000;

const wishlistSchema = z.array(z.string().min(1).max(200)).max(MAX_PRODUCTS);

async function readCookie(): Promise<string[]> {
  try {
    return wishlistSchema.parse(JSON.parse((await cookies()).get(COOKIE)?.value ?? "[]"));
  } catch {
    return [];
  }
}

/** Saved SKUs, newest first. Leaves out products the shop no longer shows, so counts are right. */
export async function readWishlist(siteId: string): Promise<string[]> {
  const saved = await readCookie();
  if (saved.length === 0) return [];
  const shown = await db().product.findMany({
    where: { siteId, isShown: true, sku: { in: saved } },
    select: { sku: true },
  });
  const skus = new Set(shown.map(({ sku }) => sku));
  return saved.filter((sku) => skus.has(sku));
}

/** Saves the wishlist. Returns false, changing nothing, when it does not fit. */
export async function writeWishlist(skus: string[]): Promise<boolean> {
  const store = await cookies();
  if (skus.length === 0) {
    store.delete(COOKIE);
    return true;
  }
  const value = JSON.stringify(skus);
  if (!wishlistSchema.safeParse(skus).success || encodeURIComponent(value).length > MAX_LENGTH)
    return false;
  store.set(COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 365 * 24 * 60 * 60,
  });
  return true;
}

/** Reads the saved products with live prices and stock from the ERP. */
export async function loadWishlist(site: Site): Promise<CartLine[]> {
  const skus = await readWishlist(site.id);
  return loadLines(
    site,
    skus.map((sku) => ({ sku, quantity: 1 })),
  );
}

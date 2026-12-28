import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";

const COOKIE = "cart";
const MAX_LINES = 30;
/** Browsers drop cookies above 4 KB. */
const MAX_LENGTH = 3500;

const cartSchema = z
  .array(z.tuple([z.string().min(1).max(200), z.number().positive().max(100_000)]))
  .max(MAX_LINES);

export type CartEntry = { sku: string; quantity: number };

export async function readCart(): Promise<CartEntry[]> {
  try {
    const saved = cartSchema.parse(JSON.parse((await cookies()).get(COOKIE)?.value ?? "[]"));
    return saved.map(([sku, quantity]) => ({ sku, quantity }));
  } catch {
    return [];
  }
}

/** Saves the cart. Returns false, changing nothing, when it does not fit. */
export async function writeCart(entries: CartEntry[]): Promise<boolean> {
  const store = await cookies();
  if (entries.length === 0) {
    store.delete(COOKIE);
    return true;
  }
  const saved = cartSchema.safeParse(entries.map(({ sku, quantity }) => [sku, quantity]));
  const value = JSON.stringify(saved.data);
  if (!saved.success || encodeURIComponent(value).length > MAX_LENGTH) return false;
  store.set(COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 24 * 60 * 60,
  });
  return true;
}

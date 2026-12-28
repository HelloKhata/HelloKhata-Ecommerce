import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import { Prisma, type Order, type Site } from "@prisma/client";
import { z } from "zod";
import type { ShopText } from "@/i18n/shop";
import { loadCart, type CartLine } from "./cart";
import { readCart } from "./cart-cookie";
import { db } from "./db";
import { callAsSite, ErpError, type ErpOrder, type ErpQuote } from "./erp";
import { normalizePhone } from "./phone";
import { readZones } from "./shop";

export type CouponProblem = { error: keyof ShopText["couponErrors"]; minimum?: number };
export type Quote = { totals: ErpQuote; couponProblem: CouponProblem | null };

const COUPON_ERRORS: CouponProblem["error"][] = [
  "not_found",
  "not_started",
  "expired",
  "minimum_not_reached",
  "used_up",
  "customer_limit_reached",
];

function toCouponProblem(error: unknown): CouponProblem | null {
  if (!(error instanceof ErpError)) return null;
  const { coupon_error: code, min_subtotal: minimum } = error.details;
  const known = COUPON_ERRORS.find((entry) => entry === code);
  return known ? { error: known, minimum: Number(minimum) || undefined } : null;
}

const toItems = (lines: CartLine[]) =>
  lines.map(({ product, quantity }) => ({ sku: product.sku, quantity }));

/** An unknown zone falls back to the first, so an old page still gets a valid price. */
export function getZone(site: Site, zoneId: string) {
  const zones = readZones(site);
  return zones.find(({ id }) => id === zoneId) ?? zones[0];
}

/** Asks the ERP for the exact total. An unusable coupon is reported and left out. */
export async function getQuote(
  site: Site,
  lines: CartLine[],
  input: { zoneId: string; coupon: string; phone?: string },
): Promise<Quote> {
  const quote = async (coupon: string) => {
    const { data } = await callAsSite<ErpQuote>(site, "POST", "/orders/quote", {
      store_id: site.storeId,
      items: toItems(lines),
      shipping_fee: getZone(site, input.zoneId).fee,
      ...(coupon && { coupon_code: coupon }),
      ...(input.phone && { customer_phone: input.phone }),
    });
    return data;
  };
  try {
    return { totals: await quote(input.coupon), couponProblem: null };
  } catch (error) {
    const couponProblem = toCouponProblem(error);
    if (!couponProblem) throw error;
    return { totals: await quote(""), couponProblem };
  }
}

const formSchema = z.object({
  checkoutKey: z.uuid(),
  name: z.string().trim().max(100),
  phone: z.string().max(30),
  address: z.string().trim().max(300),
  zoneId: z.string().max(36),
  coupon: z.string().trim().max(40),
  notes: z.string().trim().max(300),
  /** Total on the customer's screen */
  total: z.coerce.number().min(0),
});

export type OrderResult =
  | { orderId: string }
  | { field: "name" | "phone" | "address"; error: keyof ShopText["errors"] }
  | { error: keyof ShopText["errors"] }
  | { couponProblem: CouponProblem };

const HOUR_MS = 60 * 60 * 1000;
/** Longest time between the clicks of one order. */
const REPEAT_MS = 60 * 1000;
const MAX_PER_PHONE = 5;
const MAX_PER_IP = 20;

/** Orders without payment are free to place and take stock, so their number is limited. */
async function isTooMany(siteId: string, phone: string, clientIp: string | null) {
  const count = (where: Prisma.OrderWhereInput) =>
    db().order.count({
      where: { siteId, createdAt: { gt: new Date(Date.now() - HOUR_MS) }, ...where },
    });
  if ((await count({ customerPhone: phone })) >= MAX_PER_PHONE) return true;
  return clientIp !== null && (await count({ clientIp })) >= MAX_PER_IP;
}

// Without 0, O, 1, I and L, which are easily confused on the phone
const NUMBER_CHARACTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export const createOrderNumber = () =>
  Array.from({ length: 8 }, () => NUMBER_CHARACTERS[randomInt(NUMBER_CHARACTERS.length)]).join("");

type OrderRequest = {
  store_id: string;
  external_order_id: string;
  customer: { name: string; phone: string; address: string };
  items: { sku: string; quantity: number }[];
  shipping_fee: number;
  coupon_code?: string;
  expected_total: number;
  notes: string;
};

/**
 * Places a cash-on-delivery order.
 *
 * The order is saved here before the ERP is called. If the answer gets lost, the next attempt
 * repeats the saved request under the same number, and the ERP returns the first order.
 */
export async function placeOrder(
  site: Site,
  form: Record<string, unknown>,
  clientIp: string | null,
): Promise<OrderResult> {
  // Step 1: Check what the customer entered
  const parsed = formSchema.safeParse(form);
  if (!parsed.success) return { error: "refused" };
  const input = parsed.data;
  const phone = normalizePhone(input.phone);
  if (input.name.length < 2) return { field: "name", error: "name" };
  if (!phone) return { field: "phone", error: "phone" };
  if (input.address.length < 8) return { field: "address", error: "address" };

  // Step 2: Finish an earlier attempt of this checkout first
  const key = { siteId_checkoutKey: { siteId: site.id, checkoutKey: input.checkoutKey } };
  const earlier = await db().order.findUnique({ where: key });
  let checkoutKey = input.checkoutKey;
  if (earlier?.state === "PLACED") {
    // The cart is emptied after an order. If it is filled again a while later, the customer
    // went back to an old checkout page with a new cart, and wants a second order
    const isRepeat = Date.now() - earlier.createdAt.getTime() < REPEAT_MS;
    if (isRepeat || (await readCart()).length === 0) return { orderId: earlier.id };
    checkoutKey = randomUUID();
  } else if (earlier) {
    const result = await sendOrder(site, earlier);
    // Refused for good: nothing was created, so the corrected order can be sent below
    if ("orderId" in result || ("error" in result && result.error === "temporary")) return result;
  }

  // Step 3: Build the order from the cart, with prices and stock from the ERP
  const lines = await loadCart(site);
  if (lines.length === 0) return { error: "empty" };
  if (lines.some(({ isAvailable }) => !isAvailable)) return { error: "stock" };
  if (await isTooMany(site.id, phone, clientIp)) return { error: "tooMany" };
  const zone = getZone(site, input.zoneId);
  const number = createOrderNumber();
  const request: OrderRequest = {
    store_id: site.storeId,
    external_order_id: number,
    customer: { name: input.name, phone, address: input.address },
    items: toItems(lines),
    shipping_fee: zone.fee,
    ...(input.coupon && { coupon_code: input.coupon }),
    expected_total: input.total,
    // The ERP adds the order number and the shop's name itself
    notes: [`Delivery: ${zone.name}`, input.notes].filter(Boolean).join(" | "),
  };

  // Step 4: Save it, then send it. A double click finds the row of the first click
  try {
    const order = await db().order.create({
      data: {
        siteId: site.id,
        number,
        checkoutKey,
        request,
        customerPhone: phone,
        clientIp,
      },
    });
    return await sendOrder(site, order);
  } catch (error) {
    const isDoubleClick =
      error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
    if (!isDoubleClick) throw error;
    return placeOrder(site, form, clientIp);
  }
}

/** Sends a saved order. If the ERP refuses it for good, the saved row is removed. */
async function sendOrder(site: Site, order: Order): Promise<OrderResult> {
  try {
    const { data } = await callAsSite<ErpOrder>(site, "POST", "/orders", order.request);
    await db().order.update({
      where: { id: order.id },
      data: { state: "PLACED", erpOrderId: data.order_id, erpSaleId: data.sale_id },
    });
    return { orderId: order.id };
  } catch (error) {
    if (!(error instanceof ErpError)) throw error;
    console.error(`Order ${order.number} of ${site.slug}:`, error.message);
    // 401 says nothing about an earlier attempt, so that order may exist
    if (error.isTemporary || error.status === 401) return { error: "temporary" };
    await db().order.deleteMany({ where: { id: order.id, state: "PENDING" } });
    const couponProblem = toCouponProblem(error);
    if (couponProblem) return { couponProblem };
    if (error.details.erp_total !== undefined) return { error: "price" };
    return { error: error.status === 400 ? "stock" : "refused" };
  }
}

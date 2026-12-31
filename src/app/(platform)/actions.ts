"use server";

import { randomUUID } from "node:crypto";
import type { Language } from "@prisma/client";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { PlatformError } from "@/i18n/platform";
import { setShown, syncCatalog, VISIBILITIES } from "@/lib/catalog";
import { customCodeSchema, type CustomCode } from "@/lib/custom-code";
import { db } from "@/lib/db";
import { deliveryZonesSchema, designSchema, type Design } from "@/lib/design";
import { callAsMerchant, callAsSite, ErpError, type ErpOrder } from "@/lib/erp";
import { policiesSchema, type Policies } from "@/lib/policies";
import { REFUND_METHODS } from "@/lib/refunds";
import { isAllowedSlug } from "@/lib/hosts";
import { detectImage } from "@/lib/image";
import {
  endSession,
  getEditableSite,
  getMySites,
  PLATFORM_LANGUAGE_COOKIE,
  requireMerchant,
  startSession,
  toPlatformError,
} from "@/lib/merchant";
import { createSite } from "@/lib/sites";

type Failure = { error: PlatformError };

export async function setPlatformLanguage(language: Language) {
  if (language !== "bn" && language !== "en") return;
  (await cookies()).set(PLATFORM_LANGUAGE_COOKIE, language, {
    sameSite: "lax",
    maxAge: 365 * 24 * 60 * 60,
  });
}

/** The browser signs in to the ERP itself, so passwords never pass through this server. */
export async function signIn(accessToken: string): Promise<Failure> {
  try {
    await startSession(z.string().min(1).max(4000).parse(accessToken));
  } catch (error) {
    if (error instanceof ErpError && error.status === 401) return { error: "login" };
    return { error: toPlatformError(error) };
  }
  redirect("/dashboard");
}

export async function signOut() {
  await endSession();
  redirect("/");
}

const newSiteSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().toLowerCase(),
  language: z.enum(["bn", "en"]),
});

export async function createSiteAction(_: unknown, form: FormData): Promise<Failure> {
  const merchant = await requireMerchant();
  const input = newSiteSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "invalid" };
  if (!isAllowedSlug(input.data.slug)) return { error: "slug" };
  const result = await createSite(merchant, input.data);
  if ("error" in result) return result;
  redirect(`/dashboard/${result.id}`);
}

export async function syncNow(siteId: string): Promise<Failure | { ok: true }> {
  try {
    // Every change since the beginning repairs a copy that went wrong. Asking for changes
    // instead of for all products matters: only then does the ERP name the removed ones
    await syncCatalog({ ...(await getEditableSite(siteId)), catalogSyncedAt: new Date(0) });
  } catch (error) {
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

/**
 * Changes the branch that serves online orders. It applies to every shop of the business, so
 * the products of all of them are updated before the merchant sees the result.
 */
export async function saveOnlineBranch(branchId: string): Promise<Failure | { ok: true }> {
  const input = z.string().min(1).max(60).safeParse(branchId);
  if (!input.success) return { error: "invalid" };
  try {
    // The ERP checks that this user may change it and has access to the branch
    const { token } = await requireMerchant();
    await callAsMerchant(token, "PATCH", "/v1/settings", { online_branch_id: input.data });
    await Promise.all(
      (await getMySites()).map((site) =>
        syncCatalog(site).catch((error) => {
          if (!(error instanceof ErpError)) throw error;
          // The branch is changed already; the next visit to the shop tries again
          console.error(`Catalogue of ${site.slug} was not updated:`, error.message);
        }),
      ),
    );
  } catch (error) {
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

const shownTargetSchema = z.union([
  z.object({ productId: z.uuid() }),
  z.object({
    search: z.string().max(80),
    categoryId: z.string().max(60),
    visibility: z.enum(VISIBILITIES),
  }),
]);

/** Shows products in the shop or hides them: one, or all that match a filter. */
export async function showProducts(
  siteId: string,
  input: z.infer<typeof shownTargetSchema>,
  isShown: boolean,
): Promise<Failure | { ok: true }> {
  const target = shownTargetSchema.safeParse(input);
  if (!target.success || typeof isShown !== "boolean") return { error: "invalid" };
  try {
    await setShown((await getEditableSite(siteId)).id, target.data, isShown);
  } catch (error) {
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_IMAGES = 40;
const DAY_MS = 24 * 60 * 60 * 1000;

const getImageIds = (design: unknown): string[] => {
  const { logoId, banner } = (design ?? {}) as Partial<Design>;
  return [logoId, banner?.imageId].filter((id) => typeof id === "string");
};

export async function uploadImage(
  siteId: string,
  form: FormData,
): Promise<Failure | { id: string }> {
  try {
    const site = await getEditableSite(siteId);
    const file = form.get("file");
    if (!(file instanceof File) || file.size > MAX_IMAGE_BYTES) return { error: "image" };
    const data = Buffer.from(await file.arrayBuffer());
    const mime = detectImage(data);
    if (!mime) return { error: "image" };
    // Remove pictures that were tried out but never used
    await db().media.deleteMany({
      where: {
        siteId: site.id,
        createdAt: { lt: new Date(Date.now() - DAY_MS) },
        id: { notIn: [...getImageIds(site.draft), ...getImageIds(site.live)] },
      },
    });
    if ((await db().media.count({ where: { siteId: site.id } })) >= MAX_IMAGES)
      return { error: "tooManyImages" };
    const { id } = await db().media.create({ data: { siteId: site.id, mime, data } });
    return { id };
  } catch (error) {
    return { error: toPlatformError(error) };
  }
}

/** Saves the draft, and with `publish` also shows it to customers. */
export async function saveDesign(
  siteId: string,
  input: Design,
  publish: boolean,
): Promise<Failure | { ok: true }> {
  const design = designSchema.safeParse(input);
  if (!design.success)
    return {
      error: design.error.issues.some(({ path }) => path[0] === "whatsapp") ? "phone" : "invalid",
    };
  try {
    const site = await getEditableSite(siteId);
    const imageIds = getImageIds(design.data);
    const owned = await db().media.count({ where: { siteId: site.id, id: { in: imageIds } } });
    if (owned !== new Set(imageIds).size) return { error: "invalid" };
    await db().site.update({
      where: { id: site.id },
      data: { draft: design.data, ...(publish && { live: design.data }) },
    });
  } catch (error) {
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

export async function takeOffline(siteId: string): Promise<Failure | { ok: true }> {
  try {
    const site = await getEditableSite(siteId);
    // Sets the column to SQL NULL
    await db().$executeRaw`UPDATE "Site" SET "live" = NULL WHERE "id" = ${site.id}`;
  } catch (error) {
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

const settingsSchema = z.object({
  name: z.string().trim().min(2).max(100),
  language: z.enum(["bn", "en"]),
  zones: z.array(z.object({ id: z.string().nullable(), name: z.string(), fee: z.number() })),
});

export async function saveSettings(
  siteId: string,
  input: z.input<typeof settingsSchema>,
): Promise<Failure | { ok: true }> {
  const settings = settingsSchema.safeParse(input);
  const zones = deliveryZonesSchema.safeParse(
    settings.data?.zones.map((zone) => ({ ...zone, id: zone.id ?? randomUUID() })),
  );
  if (!settings.success || !zones.success) return { error: "invalid" };
  const { name, language } = settings.data;
  try {
    const site = await getEditableSite(siteId, name);
    // The store's name is shown on orders in the ERP
    await callAsSite(site, "PATCH", `/stores/${site.storeId}`, { name });
    await db().site.update({
      where: { id: site.id },
      data: { name, language, deliveryZones: zones.data },
    });
  } catch (error) {
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

/** Saves the policy pages. Customers see them at once; an empty one disappears. */
export async function savePolicies(
  siteId: string,
  input: Policies,
): Promise<Failure | { ok: true }> {
  const policies = policiesSchema.safeParse(input);
  if (!policies.success) return { error: "invalid" };
  try {
    const site = await getEditableSite(siteId);
    await db().site.update({ where: { id: site.id }, data: { policies: policies.data } });
  } catch (error) {
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

/** Saves the merchant's own code. It runs in the shop at once. */
export async function saveCustomCode(
  siteId: string,
  input: CustomCode,
): Promise<Failure | { ok: true }> {
  const code = customCodeSchema.safeParse(input);
  if (!code.success)
    return {
      error: code.error.issues.some(({ path }) => path[0] === "head") ? "headCode" : "pageCode",
    };
  try {
    const site = await getEditableSite(siteId);
    await db().site.update({ where: { id: site.id }, data: { customCode: code.data } });
  } catch (error) {
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

const findOrder = async (siteId: string, orderId: string) => {
  const site = await getEditableSite(siteId);
  const order = await db().order.findFirstOrThrow({
    where: { id: orderId, siteId: site.id, state: "PLACED" },
  });
  return { site, order };
};

const deliverySchema = z.object({
  status: z.enum(["pending", "processing", "shipped", "delivered"]),
  trackingNumber: z.string().trim().max(100),
});

export async function updateDelivery(
  siteId: string,
  orderId: string,
  _: unknown,
  form: FormData,
): Promise<Failure | { ok: true }> {
  const input = deliverySchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "invalid" };
  try {
    const { order } = await findOrder(siteId, orderId);
    const { token } = await requireMerchant();
    await callAsMerchant(token, "PATCH", `/v1/deliveries/${order.erpSaleId}`, {
      delivery_status: input.data.status.toUpperCase(),
      tracking_number: input.data.trackingNumber,
    });
  } catch (error) {
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

/** Records the money collected on delivery as a payment in the ERP. */
export async function receiveCash(
  siteId: string,
  orderId: string,
): Promise<Failure | { ok: true }> {
  try {
    const { site, order } = await findOrder(siteId, orderId);
    const { data } = await callAsSite<ErpOrder>(site, "GET", `/orders/${order.erpOrderId}`);
    if (data.invoice.due_amount > 0)
      await callAsSite(site, "POST", "/payments", {
        order_id: order.erpOrderId,
        // The same ID for every click, so the ERP records the money once
        external_payment_id: `COD-${order.number}`,
        method: "cash",
        amount: data.invoice.due_amount,
      });
  } catch (error) {
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

const refundSchema = z.object({
  key: z.uuid(),
  amount: z.number().min(0).multipleOf(0.01),
  method: z.enum(REFUND_METHODS),
  items: z
    .array(z.object({ sku: z.string().min(1).max(100), quantity: z.number().positive() }))
    .max(100),
});

/**
 * Records returned products and money given back. The ERP checks both against the order, and
 * names the most that can be refunded when the amount is too high.
 */
export async function refundOrder(
  siteId: string,
  orderId: string,
  input: z.infer<typeof refundSchema>,
): Promise<Failure | { maxRefund: number } | { ok: true }> {
  const refund = refundSchema.safeParse(input);
  if (!refund.success) return { error: "invalid" };
  const { key, amount, method, items } = refund.data;
  try {
    const { site, order } = await findOrder(siteId, orderId);
    await callAsSite(site, "POST", "/refunds", {
      order_id: order.erpOrderId,
      external_refund_id: `REFUND-${order.number}-${key}`,
      method,
      amount,
      ...(items.length > 0 && { items }),
    });
  } catch (error) {
    if (error instanceof ErpError && typeof error.details.max_refund === "number")
      return { maxRefund: error.details.max_refund };
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

const couponMoney = z.number().positive().max(10_000_000);
const couponCount = z.number().int().positive().max(1_000_000);
const couponRulesSchema = z.object({
  type: z.enum(["PERCENT", "FIXED"]),
  value: couponMoney,
  max_discount: couponMoney.nullable(),
  min_subtotal: z.number().min(0).max(10_000_000),
  starts_at: z.iso.date().nullable().optional(),
  ends_at: z.iso.date().nullable().optional(),
  usage_limit: couponCount.nullable(),
  usage_limit_per_customer: couponCount.nullable(),
});
export type CouponInput = z.infer<typeof couponRulesSchema>;

const couponIdSchema = z.string().regex(/^[a-z0-9]{1,60}$/);
const couponTargetSchema = z.union([
  z.object({ id: couponIdSchema }),
  z.object({
    code: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{1,40}$/),
  }),
]);

/**
 * Creates a coupon, or changes the rules of one. Coupons belong to the business, so the ERP
 * decides with the merchant's own token which ones this user may touch.
 */
export async function saveCoupon(
  target: z.infer<typeof couponTargetSchema>,
  input: CouponInput,
): Promise<Failure | { ok: true }> {
  const coupon = couponTargetSchema.safeParse(target);
  const rules = couponRulesSchema.safeParse(input);
  if (!coupon.success || !rules.success) return { error: "invalid" };
  const { token } = await requireMerchant();
  try {
    if ("id" in coupon.data)
      await callAsMerchant(token, "PATCH", `/v1/coupons/${coupon.data.id}`, rules.data);
    else await callAsMerchant(token, "POST", "/v1/coupons", { ...coupon.data, ...rules.data });
  } catch (error) {
    // For example a last day before the first one
    if (error instanceof ErpError && error.status === 400) return { error: "invalid" };
    if (error instanceof ErpError && error.status === 409) return { error: "couponTaken" };
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

export async function setCouponActive(
  couponId: string,
  isActive: boolean,
): Promise<Failure | { ok: true }> {
  const id = couponIdSchema.safeParse(couponId);
  if (!id.success || typeof isActive !== "boolean") return { error: "invalid" };
  const { token } = await requireMerchant();
  try {
    await callAsMerchant(token, "PATCH", `/v1/coupons/${id.data}`, { is_active: isActive });
  } catch (error) {
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

export async function cancelOrder(
  siteId: string,
  orderId: string,
): Promise<Failure | { ok: true }> {
  try {
    const { site, order } = await findOrder(siteId, orderId);
    await callAsSite(site, "POST", `/orders/${order.erpOrderId}/cancel`);
  } catch (error) {
    return { error: toPlatformError(error) };
  }
  refresh();
  return { ok: true };
}

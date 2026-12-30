import type { ErpCoupon } from "./erp";

/** The ERP stores a coupon's first and last day as moments in Bangladesh time. */
const TIME_ZONE = "Asia/Dhaka";

/**
 * Turns a coupon's start or end into the day the merchant entered. The ERP saves the last day
 * as the midnight after it, so an end belongs to the day before that moment.
 */
export function toCouponDay(moment: string | null, isEnd = false): string {
  if (!moment) return "";
  const date = new Date(new Date(moment).getTime() - (isEnd ? 1 : 0));
  // en-CA writes dates as 2026-12-31, the form that date inputs and the ERP use
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
}

export type CouponState = "active" | "off" | "scheduled" | "expired" | "usedUp";

/** What the merchant should know first about a coupon: whether customers can use it now. */
export function getCouponState(coupon: ErpCoupon): CouponState {
  if (!coupon.is_active) return "off";
  if (coupon.ends_at && new Date(coupon.ends_at) <= new Date()) return "expired";
  if (coupon.usage_limit !== null && coupon.times_used >= coupon.usage_limit) return "usedUp";
  if (coupon.starts_at && new Date(coupon.starts_at) > new Date()) return "scheduled";
  return "active";
}

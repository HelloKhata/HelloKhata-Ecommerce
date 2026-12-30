import type { ErpOrder } from "./erp";

export const REFUND_METHODS = ["cash", "mobile_banking", "card", "bank_transfer"] as const;
export type RefundMethod = (typeof REFUND_METHODS)[number];

export type Refundable = {
  /** Paid and not given back yet. The ERP may allow less, and has the last word */
  money: number;
  /** Products the customer still has */
  items: { sku: string; name: string; left: number }[];
};

/**
 * Finds out what a merchant may take back or pay back, or null when there is nothing. An order
 * that is neither paid nor delivered is cancelled instead, which needs no refund.
 */
export function getRefundable(order: ErpOrder): Refundable | null {
  const { paid_amount, refunded_amount } = order.invoice;
  const money = Math.max(0, Math.round((paid_amount - refunded_amount) * 100) / 100);
  // The products of a cancelled or returned order are back in stock already
  const items =
    order.status === "confirmed"
      ? order.items.flatMap(({ sku, name, quantity, returned_quantity }) => {
          const left = Math.round((quantity - returned_quantity) * 1000) / 1000;
          // Without a SKU the ERP cannot tell which product is meant
          return sku && left > 0 ? [{ sku, name, left }] : [];
        })
      : [];
  const isDelivered = order.delivery_status === "delivered" && items.length > 0;
  return money > 0 || isDelivered ? { money, items } : null;
}

import "server-only";
import type { Order, Site } from "@prisma/client";
import { db } from "./db";
import { callAsSite, ErpError, type ErpOrder, type ErpSummary } from "./erp";

export type LiveOrder = Pick<Order, "id" | "number" | "createdAt"> & {
  /** Null when the ERP could not give this order */
  erp: ErpOrder | null;
};

const orNull = (error: unknown) => {
  if (error instanceof ErpError) return null;
  throw error;
};

/**
 * Newest orders of a site, each read live from the ERP. That is one request per order, from
 * the same limit that checkout uses, so `take` must stay small.
 */
export async function findLiveOrders(
  site: Site,
  { skip = 0, take }: { skip?: number; take: number },
): Promise<{ orders: LiveOrder[]; hasMore: boolean }> {
  const saved = await db().order.findMany({
    where: { siteId: site.id, state: "PLACED" },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip,
    take: take + 1,
  });
  const orders = await Promise.all(
    saved.slice(0, take).map(async ({ id, number, erpOrderId, createdAt }) => ({
      id,
      number,
      createdAt,
      erp: await callAsSite<ErpOrder>(site, "GET", `/orders/${erpOrderId}`).then(
        ({ data }) => data,
        orNull,
      ),
    })),
  );
  return { orders, hasMore: saved.length > take };
}

export type OrderStage = ErpOrder["delivery_status"] | "cancelled" | "returned";

/**
 * Counts orders by stage and by payment. A cancelled or returned order keeps its last delivery
 * and payment status in the ERP, but nobody has to deliver it or collect its money any more.
 */
export function countStatuses(orders: Pick<LiveOrder, "erp">[]) {
  const stages: Record<OrderStage, number> = {
    pending: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    returned: 0,
  };
  const payments: Record<ErpOrder["payment_status"], number> = {
    unpaid: 0,
    partially_paid: 0,
    paid: 0,
    partially_refunded: 0,
    refunded: 0,
  };
  let unknown = 0;
  for (const { erp } of orders) {
    if (!erp) unknown++;
    else if (erp.status !== "confirmed") stages[erp.status]++;
    else {
      stages[erp.delivery_status]++;
      payments[erp.payment_status]++;
    }
  }
  return { stages, payments, unknown };
}

/** Sales today and this month as the ERP counts them, or null when it cannot be reached. */
export async function getSales(site: Site) {
  // en-CA writes dates as 2026-12-31, the form the ERP expects
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());
  const since = async (from: string) => {
    const query = new URLSearchParams({ from, to: today });
    const path = `/stores/${site.storeId}/summary?${query}`;
    const { data } = await callAsSite<ErpSummary>(site, "GET", path);
    return { orders: data.orders, total: data.gross_sales };
  };
  return Promise.all([since(today), since(`${today.slice(0, 7)}-01`)]).then(
    ([day, month]) => ({ day, month }),
    orNull,
  );
}

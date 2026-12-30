import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { CancelButton, CashButton } from "@/components/platform/action-button";
import { DeliveryForm } from "@/components/platform/delivery-form";
import { RefundForm } from "@/components/platform/refund-form";
import { formatDate, formatMoney, formatNumber } from "@/i18n/format";
import { getPlatformText } from "@/i18n/platform";
import { fill } from "@/i18n/shop";
import { getMySite, getPlatformLanguage } from "@/lib/merchant";
import { findLiveOrders } from "@/lib/orders";
import { getRefundable } from "@/lib/refunds";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).orders };
}

/** Each order is read live from the ERP, so a page stays small. */
const PAGE_SIZE = 10;

export default async function OrdersPage({
  params,
  searchParams,
}: PageProps<"/dashboard/[id]/orders">) {
  const [site, lang, query] = await Promise.all([
    getMySite((await params).id),
    getPlatformLanguage(),
    searchParams,
  ]);
  const t = getPlatformText(lang);
  const page = Math.min(10_000, Math.max(1, Math.trunc(Number(query.page)) || 1));
  const { orders, hasMore } = await findLiveOrders(site, {
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  const money = (amount: number) => formatMoney(amount, site.currency, lang);
  const link = "min-h-11 font-semibold underline underline-offset-4";

  if (orders.length === 0) return <p className="rounded-lg bg-white p-6">{t.noOrders}</p>;
  return (
    <>
      <ul className="space-y-4">
        {orders.map(({ id, number, createdAt, erp }) => {
          const refundable = erp && getRefundable(erp);
          return (
            <li key={id} className="rounded-lg bg-white p-5">
              <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-rule pb-3">
                <h2 className="text-lg font-bold">
                  {number}{" "}
                  <span className="font-normal text-ink/70">{formatDate(createdAt, lang)}</span>
                </h2>
                {erp && (
                  <p>
                    <strong>{money(erp.invoice.total)}</strong> ·{" "}
                    {erp.status === "confirmed"
                      ? t.paymentStatus[erp.payment_status]
                      : t.orderStatus[erp.status]}
                  </p>
                )}
              </div>
              {!erp ? (
                <p className="pt-3">{t.errors.unavailable}</p>
              ) : (
                <div className="grid gap-6 pt-4 md:grid-cols-3">
                  <div>
                    <p className="font-semibold">{erp.customer.name}</p>
                    <p>
                      <a
                        href={`tel:${erp.customer.phone}`}
                        className="underline underline-offset-4"
                      >
                        {erp.customer.phone}
                      </a>
                    </p>
                    <p>{erp.customer.address}</p>
                  </div>
                  <div>
                    <ul>
                      {erp.items.map((item) => (
                        <li key={item.sku}>
                          {item.name} × {formatNumber(item.quantity, lang)}
                          {item.returned_quantity > 0 && (
                            <span className="text-ink/70">
                              {" "}
                              {fill(t.returnedCount, {
                                count: formatNumber(item.returned_quantity, lang),
                              })}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-1 text-sm text-ink/70">{erp.invoice.invoice_no}</p>
                    {erp.invoice.refunded_amount > 0 && (
                      <p className="mt-1">
                        {fill(t.refundedAmount, { amount: money(erp.invoice.refunded_amount) })}
                      </p>
                    )}
                  </div>
                  {erp.status === "confirmed" && (
                    <div className="space-y-3">
                      <DeliveryForm
                        // Shows the saved values again after a change
                        key={`${erp.delivery_status} ${erp.tracking_number}`}
                        siteId={site.id}
                        orderId={id}
                        lang={lang}
                        status={erp.delivery_status}
                        trackingNumber={erp.tracking_number ?? ""}
                      />
                      <div className="flex flex-wrap gap-2">
                        {erp.invoice.due_amount > 0 && (
                          <CashButton siteId={site.id} orderId={id} lang={lang} />
                        )}
                        {erp.payment_status === "unpaid" && erp.delivery_status !== "delivered" && (
                          <CancelButton siteId={site.id} orderId={id} lang={lang} />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {erp && refundable && (
                <div className="pt-4">
                  <RefundForm
                    // Closes the form and starts a new refund once this one is recorded
                    key={`${erp.invoice.refunded_amount} ${refundable.items.map(({ left }) => left)}`}
                    siteId={site.id}
                    orderId={id}
                    lang={lang}
                    currency={site.currency}
                    refundable={refundable}
                    refundKey={randomUUID()}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <nav className="mt-6 flex justify-between">
        {page > 1 ? (
          <Link href={`?page=${page - 1}`} className={link}>
            {t.newer}
          </Link>
        ) : (
          <span />
        )}
        {hasMore && (
          <Link href={`?page=${page + 1}`} className={link}>
            {t.older}
          </Link>
        )}
      </nav>
    </>
  );
}

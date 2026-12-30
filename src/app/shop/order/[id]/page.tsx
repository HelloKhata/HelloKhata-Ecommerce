import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Totals } from "@/components/shop/totals";
import { formatDate, formatMoney, formatNumber } from "@/i18n/format";
import { db } from "@/lib/db";
import { callAsSite, ErpError, type ErpOrder } from "@/lib/erp";
import { getSite, requireShop } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> {
  // The address of this page is what protects it, so it must not reach other sites or Google
  return {
    title: (await requireShop()).t.order,
    robots: { index: false },
    referrer: "same-origin",
  };
}

const STEPS = ["pending", "processing", "shipped", "delivered"] as const;

export default async function OrderPage({ params, searchParams }: PageProps<"/shop/order/[id]">) {
  const [shop, site, { id }, query] = await Promise.all([
    requireShop(),
    getSite(),
    params,
    searchParams,
  ]);
  const { t, lang } = shop;
  const saved =
    z.uuid().safeParse(id).success &&
    (await db().order.findFirst({ where: { id, siteId: site.id, state: "PLACED" } }));
  if (!saved) notFound();
  const order = await callAsSite<ErpOrder>(site, "GET", `/orders/${saved.erpOrderId}`).then(
    ({ data }) => data,
    (error) => {
      if (error instanceof ErpError) return null;
      throw error;
    },
  );
  const money = (amount: number) => formatMoney(amount, shop.currency, lang);
  const current = order ? STEPS.indexOf(order.delivery_status) : -1;

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8">
      {query.new && (
        <div role="status" className="mb-8 rounded-shop bg-tint p-5">
          <p className="text-xl font-bold">{t.thanks}</p>
          <p>{t.keepNumber}</p>
        </div>
      )}
      <h1 className="text-3xl font-bold">
        {t.order} <span className="whitespace-nowrap">{saved.number}</span>
      </h1>
      {!order ? (
        <p className="mt-6">{t.orderUnavailable}</p>
      ) : (
        <>
          <p className="mt-1 text-neutral-600">
            {formatDate(order.created_at, lang)} · {t.invoice} {order.invoice.invoice_no}
          </p>
          {order.status === "confirmed" ? (
            <ol className="my-8 grid gap-1 sm:grid-cols-4">
              {STEPS.map((step, index) => (
                <li
                  key={step}
                  aria-current={index === current ? "step" : undefined}
                  className={`border-l-4 py-2 pl-3 sm:border-t-4 sm:border-l-0 sm:pl-0 ${
                    index <= current ? "border-primary" : "border-neutral-300 text-neutral-600"
                  } ${index === current ? "font-bold" : ""}`}
                >
                  {t.steps[step]}
                </li>
              ))}
            </ol>
          ) : (
            <p className="my-8 text-lg font-bold">{t.status[order.status]}</p>
          )}
          {order.tracking_number && (
            <p className="mb-6">
              {t.trackingNumber}: <strong>{order.tracking_number}</strong>
            </p>
          )}
          <div className="grid gap-8 sm:grid-cols-2">
            <section>
              <h2 className="mb-2 text-lg font-bold">{t.orderSummary}</h2>
              <ul className="mb-3 space-y-1">
                {order.items.map((item) => (
                  <li key={item.sku} className="flex justify-between gap-4">
                    <span>
                      {item.name} × {formatNumber(item.quantity, lang)}
                    </span>
                    <span>{money(item.unit_price * item.quantity)}</span>
                  </li>
                ))}
              </ul>
              <Totals totals={order.invoice} t={t} money={money} />
              {order.status === "confirmed" && (
                <p className="mt-3 font-medium">
                  {order.invoice.due_amount > 0
                    ? `${t.toPay}: ${money(order.invoice.due_amount)}`
                    : t.paid}
                </p>
              )}
              {order.invoice.refunded_amount > 0 && (
                <p className="mt-1 font-medium">
                  {t.givenBack}: {money(order.invoice.refunded_amount)}
                </p>
              )}
            </section>
            <section>
              <h2 className="mb-2 text-lg font-bold">{t.deliverTo}</h2>
              <p>{order.customer.name}</p>
              <p>{order.customer.phone}</p>
              <p className="whitespace-pre-line">{order.customer.address}</p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

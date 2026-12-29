import type { Language, Site } from "@prisma/client";
import Link from "next/link";
import type { ReactNode } from "react";
import { formatMoney, formatNumber } from "@/i18n/format";
import { getPlatformText } from "@/i18n/platform";
import { fill } from "@/i18n/shop";
import { countStatuses, findLiveOrders, getSales, type OrderStage } from "@/lib/orders";

/** Enough for a day of a small shop, without using up the ERP's request limit. */
const RECENT = 20;

const STAGES: OrderStage[] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];
const PAYMENTS = ["unpaid", "partially_paid", "paid", "partially_refunded", "refunded"] as const;

type SectionProps = {
  title: string;
  hint?: string;
  link?: { href: string; label: string };
  children: ReactNode;
};

export function StatusSection({ title, hint, link, children }: SectionProps) {
  return (
    <section className="rounded-lg bg-white p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-xl font-bold">{title}</h2>
        {link && (
          <Link href={link.href} className="font-semibold underline underline-offset-4">
            {link.label}
          </Link>
        )}
        {hint && <p className="w-full text-sm text-ink/70">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

type Tile = { label: string; value: string; note?: string; isQuiet?: boolean; isLong?: boolean };

export function Tiles({ tiles }: { tiles: Tile[] }) {
  return (
    <div className="@container">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 @lg:grid-cols-3 @4xl:grid-cols-6">
        {tiles.map(({ label, value, note, isQuiet, isLong }) => (
          <div key={label} className="border-l-4 border-rule pl-3">
            <dt className="text-sm">{label}</dt>
            <dd
              className={`font-bold break-words ${isLong ? "text-lg" : "text-2xl"} ${isQuiet ? "text-ink/60" : ""}`}
            >
              {value}
              {note && <span className="block text-sm font-normal text-ink/70">{note}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

type Props = { site: Site; lang: Language };

export async function OrderStatuses({ site, lang }: Props) {
  const t = getPlatformText(lang);
  const { orders, hasMore } = await findLiveOrders(site, { take: RECENT });
  if (orders.length === 0) return <p>{t.noOrders}</p>;
  const { stages, payments, unknown } = countStatuses(orders);
  if (unknown === orders.length) return <p>{t.errors.unavailable}</p>;
  const tile = (label: string, count: number): Tile => ({
    label,
    value: formatNumber(count, lang),
    isQuiet: count === 0,
  });
  return (
    <>
      {hasMore && (
        <p className="mb-4 text-sm text-ink/70">
          {fill(t.recentOnly, { count: formatNumber(RECENT, lang) })}
        </p>
      )}
      <h3 className="mb-3 font-semibold">{t.delivery}</h3>
      <Tiles
        tiles={STAGES.map((stage) =>
          tile(
            stage === "cancelled" || stage === "returned"
              ? t.orderStatus[stage]
              : t.deliveryStatus[stage],
            stages[stage],
          ),
        )}
      />
      <h3 className="mt-6 mb-3 font-semibold">{t.payment}</h3>
      <Tiles tiles={PAYMENTS.map((status) => tile(t.paymentStatus[status], payments[status]))} />
      {unknown > 0 && (
        <p className="mt-4 font-medium text-khata">
          {fill(t.ordersNotLoaded, { count: formatNumber(unknown, lang) })}
        </p>
      )}
    </>
  );
}

export async function SalesStatus({ site, lang }: Props) {
  const t = getPlatformText(lang);
  const sales = await getSales(site);
  if (!sales) return <p>{t.errors.unavailable}</p>;
  const tile = (label: string, { orders, total }: { orders: number; total: number }): Tile => ({
    label,
    value: formatMoney(total, site.currency, lang),
    note: fill(t.ordersOf, { count: formatNumber(orders, lang) }),
    isQuiet: orders === 0,
  });
  return <Tiles tiles={[tile(t.today, sales.day), tile(t.thisMonth, sales.month)]} />;
}

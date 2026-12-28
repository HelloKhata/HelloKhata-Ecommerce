import type { ShopText } from "@/i18n/shop";

type Props = {
  totals: { subtotal: number; discount: number; tax: number; shipping_fee: number; total: number };
  t: ShopText;
  money: (amount: number) => string;
};

export function Totals({ totals, t, money }: Props) {
  const rows = [
    [t.subtotal, money(totals.subtotal)],
    totals.discount > 0 && [t.discount, `− ${money(totals.discount)}`],
    totals.tax > 0 && [t.tax, money(totals.tax)],
    [t.delivery, money(totals.shipping_fee)],
  ].filter((row) => row !== false);
  return (
    <dl className="space-y-1">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-4 border-t border-neutral-300 pt-2 text-xl font-bold">
        <dt>{t.total}</dt>
        <dd>{money(totals.total)}</dd>
      </div>
    </dl>
  );
}

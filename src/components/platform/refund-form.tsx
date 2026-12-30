"use client";

import type { Language } from "@prisma/client";
import { useState, useTransition } from "react";
import { refundOrder } from "@/app/(platform)/actions";
import { formatMoney, formatNumber } from "@/i18n/format";
import { getPlatformText } from "@/i18n/platform";
import { fill } from "@/i18n/shop";
import { REFUND_METHODS, type Refundable, type RefundMethod } from "@/lib/refunds";

type Props = {
  siteId: string;
  orderId: string;
  lang: Language;
  currency: string;
  refundable: Refundable;
  /** Identifies this refund: sent again after a lost reply, the ERP records it once */
  refundKey: string;
};

/** Button that opens the form for returned products, money given back, or both. */
export function RefundForm({ siteId, orderId, lang, currency, refundable, refundKey }: Props) {
  const t = getPlatformText(lang);
  const [isOpen, setIsOpen] = useState(false);
  // The page makes a new key each time it is drawn, but a retry must use the first one
  const [key] = useState(refundKey);
  const [problem, setProblem] = useState<string | null>(null);
  const [isPending, start] = useTransition();
  const money = (amount: number) => formatMoney(amount, currency, lang);

  const submit = (form: FormData) => {
    const items = refundable.items
      .map(({ sku }, index) => ({ sku, quantity: Number(form.get(`item-${index}`)) }))
      .filter(({ quantity }) => quantity > 0);
    const amount = Number(form.get("amount"));
    if (items.length === 0 && amount === 0) return setProblem(t.refundEmpty);
    if (!confirm(fill(t.refundConfirm, { amount: money(amount) }))) return;
    start(async () => {
      const result = await refundOrder(siteId, orderId, {
        key,
        amount,
        method: REFUND_METHODS.find((method) => method === form.get("method")) ?? "cash",
        items,
      });
      if ("maxRefund" in result)
        setProblem(fill(t.refundTooMuch, { amount: money(result.maxRefund) }));
      else setProblem("error" in result ? t.errors[result.error] : null);
    });
  };

  if (!isOpen)
    return (
      <button type="button" onClick={() => setIsOpen(true)} className="khata-button-plain">
        {t.refund}
      </button>
    );
  return (
    <form
      onChange={() => setProblem(null)}
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget));
      }}
      className="w-full space-y-4 border-t border-rule pt-4"
    >
      <p className="max-w-prose">{t.refundHint}</p>
      {refundable.items.length > 0 && (
        <fieldset>
          <legend className="font-medium">{t.returnedProducts}</legend>
          <ul className="mt-1 space-y-2">
            {refundable.items.map((item, index) => (
              <li key={item.sku}>
                <label className="flex items-center gap-3">
                  <input
                    type="number"
                    name={`item-${index}`}
                    min={0}
                    max={item.left}
                    step={Number.isInteger(item.left) ? 1 : 0.001}
                    defaultValue={0}
                    className="khata-input w-24 shrink-0"
                  />
                  <span className="min-w-0 break-words">
                    {item.name}{" "}
                    <span className="text-ink/70">
                      {fill(t.returnedOf, { count: formatNumber(item.left, lang) })}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
      <div className="grid max-w-lg gap-4 sm:grid-cols-2">
        <label className="block font-medium">
          {t.refundAmount} ({currency})
          <input
            type="number"
            name="amount"
            required
            min={0}
            max={refundable.money}
            step={0.01}
            defaultValue={0}
            inputMode="decimal"
            className="khata-input mt-1"
          />
          <span className="mt-1 block text-sm font-normal text-ink/70">
            {fill(t.refundPaid, { amount: money(refundable.money) })}
          </span>
        </label>
        <label className="block font-medium">
          {t.refundMethod}
          <select name="method" defaultValue="cash" className="khata-input mt-1">
            {REFUND_METHODS.map((method: RefundMethod) => (
              <option key={method} value={method}>
                {t.paymentMethods[method]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={isPending} className="khata-button">
          {isPending ? t.wait : t.saveRefund}
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => setIsOpen(false)}
          className="khata-button-plain"
        >
          {t.close}
        </button>
        {problem && !isPending && (
          <p role="alert" className="font-medium text-khata">
            {problem}
          </p>
        )}
      </div>
    </form>
  );
}

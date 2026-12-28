"use client";

import type { Language } from "@prisma/client";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { submitOrder, updateQuote } from "@/app/shop/actions";
import { submitTo } from "@/components/submit";
import { formatMoney, formatNumber } from "@/i18n/format";
import { fill, getShopText } from "@/i18n/shop";
import type { CouponProblem, Quote } from "@/lib/checkout";
import type { DeliveryZone } from "@/lib/design";
import { Totals } from "./totals";

type Props = {
  /** Identifies this order, so that sending the form twice cannot create two */
  checkoutKey: string;
  lang: Language;
  currency: string;
  zones: DeliveryZone[];
  items: { sku: string; name: string; quantity: number; total: number }[];
  firstQuote: Quote;
  isPreview: boolean;
};

export function CheckoutForm(props: Props) {
  const { lang, currency, zones, items, isPreview } = props;
  const t = getShopText(lang);
  const money = (amount: number) => formatMoney(amount, currency, lang);

  // Controlled fields keep what was typed when the shop answers with an error
  const [fields, setFields] = useState({ name: "", phone: "", address: "", notes: "" });
  const [zoneId, setZoneId] = useState(zones[0].id);
  const [couponInput, setCouponInput] = useState("");
  const [quote, setQuote] = useState(props.firstQuote);
  const [quoteFailed, setQuoteFailed] = useState(false);
  const [isQuoting, startQuote] = useTransition();
  const [state, submit, isPlacing] = useActionState(submitOrder, null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const coupon = quote.totals.coupon_code ?? "";

  function refreshQuote(change: { zoneId?: string; coupon?: string }) {
    startQuote(async () => {
      const next = await updateQuote({ zoneId, coupon, phone: fields.phone, ...change });
      startQuote(() => {
        setQuoteFailed(!next);
        if (next) setQuote(next);
      });
    });
  }

  // After "a price has changed" or a refused coupon, show the total that is valid now
  useEffect(() => {
    if (!state) return;
    errorRef.current?.focus();
    if ("couponProblem" in state || ("error" in state && state.error === "price")) refreshQuote({});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new answer matters
  }, [state]);

  const describeCoupon = ({ error, minimum }: CouponProblem) =>
    fill(t.couponErrors[error], { amount: money(minimum ?? 0) });
  const fieldError = state && "field" in state ? state : null;

  const field = (name: keyof typeof fields) => ({
    name,
    id: name,
    value: fields[name],
    onChange: (event: { target: { value: string } }) =>
      setFields({ ...fields, [name]: event.target.value }),
    "aria-invalid": fieldError?.field === name || undefined,
    className: "shop-input mt-1 aria-invalid:border-red-700",
  });

  return (
    <form onSubmit={submitTo(submit)} className="grid gap-10 md:grid-cols-[3fr_2fr]">
      <input type="hidden" name="checkoutKey" value={props.checkoutKey} />
      <input type="hidden" name="coupon" value={coupon} />
      <input type="hidden" name="total" value={quote.totals.total} />

      <div className="space-y-8">
        <fieldset className="space-y-4">
          <legend className="mb-3 text-xl font-bold">{t.yourDetails}</legend>
          <div>
            <label htmlFor="name" className="font-medium">
              {t.name}
            </label>
            <input {...field("name")} required minLength={2} maxLength={100} autoComplete="name" />
          </div>
          <div>
            <label htmlFor="phone" className="font-medium">
              {t.phone}
            </label>
            <input
              {...field("phone")}
              type="tel"
              required
              maxLength={20}
              autoComplete="tel"
              placeholder="01XXXXXXXXX"
              aria-describedby="phone-hint"
            />
            <p id="phone-hint" className="mt-1 text-sm text-neutral-600">
              {t.phoneHint}
            </p>
          </div>
          <div>
            <label htmlFor="address" className="font-medium">
              {t.address}
            </label>
            <textarea
              {...field("address")}
              required
              minLength={8}
              maxLength={300}
              rows={3}
              autoComplete="street-address"
              placeholder={t.addressHint}
            />
          </div>
          <div>
            <label htmlFor="notes" className="font-medium">
              {t.notes} <span className="font-normal text-neutral-600">({t.optional})</span>
            </label>
            <input {...field("notes")} maxLength={300} />
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-xl font-bold">{t.deliveryArea}</legend>
          <div className="divide-y divide-neutral-200 rounded-shop border border-neutral-400">
            {zones.map((zone) => (
              <label key={zone.id} className="flex min-h-12 cursor-pointer items-center gap-3 px-4">
                <input
                  type="radio"
                  name="zoneId"
                  value={zone.id}
                  checked={zone.id === zoneId}
                  onChange={() => {
                    setZoneId(zone.id);
                    refreshQuote({ zoneId: zone.id });
                  }}
                  className="size-4 accent-primary"
                />
                <span className="flex-1">{zone.name}</span>
                <span>{money(zone.fee)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <section>
          <h2 className="mb-2 text-xl font-bold">{t.payment}</h2>
          <p className="font-medium">{t.cod}</p>
          <p className="text-neutral-600">{t.codHint}</p>
        </section>
      </div>

      <section className="h-fit rounded-shop bg-tint p-5">
        <h2 className="mb-4 text-xl font-bold">{t.orderSummary}</h2>
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.sku} className="flex justify-between gap-4">
              <span>
                {item.name} × {formatNumber(item.quantity, lang)}
              </span>
              <span>{money(item.total)}</span>
            </li>
          ))}
        </ul>

        <div className="my-5 border-y border-neutral-300 py-4">
          <label htmlFor="coupon-input" className="font-medium">
            {t.coupon} <span className="font-normal text-neutral-600">({t.optional})</span>
          </label>
          {coupon ? (
            <p className="mt-1 flex items-center justify-between gap-4">
              <strong>{coupon}</strong>
              <button
                type="button"
                onClick={() => refreshQuote({ coupon: "" })}
                className="min-h-11 underline underline-offset-4"
              >
                {t.removeCoupon}
              </button>
            </p>
          ) : (
            <div className="mt-1 flex">
              <input
                id="coupon-input"
                value={couponInput}
                maxLength={40}
                onChange={(event) => setCouponInput(event.target.value)}
                onKeyDown={(event) => {
                  // Enter should apply the coupon, not place the order
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  if (couponInput.trim()) refreshQuote({ coupon: couponInput.trim() });
                }}
                className="shop-input min-w-0 flex-1 rounded-r-none uppercase"
              />
              <button
                type="button"
                disabled={!couponInput.trim() || isQuoting}
                onClick={() => refreshQuote({ coupon: couponInput.trim() })}
                className="shop-button rounded-l-none px-4"
              >
                {t.apply}
              </button>
            </div>
          )}
          {quote.couponProblem && !isQuoting && (
            <p role="alert" className="mt-2 text-sm font-medium text-red-700">
              {describeCoupon(quote.couponProblem)}
            </p>
          )}
        </div>

        <div aria-live="polite" className={isQuoting ? "opacity-50" : ""}>
          <Totals totals={quote.totals} t={t} money={money} />
        </div>

        <p ref={errorRef} tabIndex={-1} role="alert" className="my-3 font-medium text-red-700">
          {state && "error" in state && !isPlacing && t.errors[state.error]}
          {quoteFailed && !isQuoting && t.errors.unavailable}
          {isPreview && t.previewNoOrders}
        </p>
        <button
          disabled={isPlacing || isQuoting || quoteFailed || isPreview}
          className="shop-button w-full text-lg"
        >
          {isPlacing ? t.placing : isQuoting ? t.updating : t.placeOrder}
        </button>
      </section>
    </form>
  );
}

"use client";

import type { Language } from "@prisma/client";
import { useState, useTransition } from "react";
import { saveCoupon, type CouponInput } from "@/app/(platform)/actions";
import { getPlatformText, type PlatformError } from "@/i18n/platform";
import { fill } from "@/i18n/shop";
import { toCouponDay } from "@/lib/coupons";
import type { ErpCoupon } from "@/lib/erp";

type Props = {
  lang: Language;
  currency: string;
  /** Coupon to change; without it the form creates one */
  saved?: ErpCoupon;
};

/** Button that opens the form for a new coupon, or for the rules of an existing one. */
export function CouponForm({ lang, currency, saved }: Props) {
  const t = getPlatformText(lang);
  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState<ErpCoupon["type"]>(saved?.type ?? "PERCENT");
  const [error, setError] = useState<PlatformError | null>(null);
  const [isPending, start] = useTransition();
  const days = {
    starts_at: toCouponDay(saved?.starts_at ?? null),
    ends_at: toCouponDay(saved?.ends_at ?? null, true),
  };

  const submit = (form: FormData) => {
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const number = (name: string) => (text(name) === "" ? null : Number(text(name)));
    // An exact time set through the API would become a whole day, so a day is sent only
    // when the merchant changed it
    const day = (name: keyof typeof days) =>
      text(name) !== days[name] && { [name]: text(name) || null };
    const input: CouponInput = {
      type,
      value: number("value") ?? 0,
      max_discount: type === "PERCENT" ? number("max_discount") : null,
      min_subtotal: number("min_subtotal") ?? 0,
      usage_limit: number("usage_limit"),
      usage_limit_per_customer: number("usage_limit_per_customer"),
      ...day("starts_at"),
      ...day("ends_at"),
    };
    start(async () => {
      const result = await saveCoupon(
        saved ? { id: saved.coupon_id } : { code: text("code") },
        input,
      );
      setError("error" in result ? result.error : null);
      if ("ok" in result) {
        setIsOpen(false);
        setType(saved?.type ?? "PERCENT");
      }
    });
  };

  if (!isOpen)
    return (
      <button
        type="button"
        onClick={() => {
          setError(null);
          setIsOpen(true);
        }}
        className={saved ? "khata-button-plain" : "khata-button"}
      >
        {saved ? t.change : t.newCoupon}
      </button>
    );

  const hint = "mt-1 block text-sm font-normal text-ink/70";
  const money = { type: "number", step: 0.01, max: 10_000_000, inputMode: "decimal" } as const;
  const count = { type: "number", step: 1, min: 1, max: 1_000_000, inputMode: "numeric" } as const;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget));
      }}
      className={`w-full space-y-4 ${saved ? "" : "rounded-lg bg-white p-6"}`}
    >
      {!saved && (
        <label className="block font-medium">
          {t.couponCode}
          <input
            name="code"
            required
            maxLength={40}
            pattern="[A-Za-z0-9_\-]+"
            title={t.couponCodeHint}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className="khata-input mt-1 uppercase"
          />
          <span className={hint}>{t.couponCodeHint}</span>
        </label>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block font-medium">
          {t.couponType}
          <select
            value={type}
            onChange={(event) => setType(event.target.value === "FIXED" ? "FIXED" : "PERCENT")}
            className="khata-input mt-1"
          >
            <option value="PERCENT">{t.couponTypes.PERCENT}</option>
            <option value="FIXED">{fill(t.couponTypes.FIXED, { currency })}</option>
          </select>
        </label>
        <label className="block font-medium">
          {t.couponValue} ({type === "PERCENT" ? "%" : currency})
          <input
            name="value"
            required
            {...money}
            min={0.01}
            max={type === "PERCENT" ? 100 : money.max}
            defaultValue={saved?.value}
            className="khata-input mt-1"
          />
        </label>
        {type === "PERCENT" && (
          <label className="block font-medium">
            {t.couponMaxDiscount} ({currency})
            <input
              name="max_discount"
              {...money}
              min={0.01}
              defaultValue={saved?.max_discount ?? ""}
              className="khata-input mt-1"
            />
          </label>
        )}
        <label className="block font-medium">
          {t.couponMinimum} ({currency})
          <input
            name="min_subtotal"
            {...money}
            min={0}
            defaultValue={saved?.min_subtotal || ""}
            className="khata-input mt-1"
          />
        </label>
        <label className="block font-medium">
          {t.couponFirstDay}
          <input
            type="date"
            name="starts_at"
            defaultValue={days.starts_at}
            className="khata-input mt-1"
          />
        </label>
        <label className="block font-medium">
          {t.couponLastDay}
          <input
            type="date"
            name="ends_at"
            defaultValue={days.ends_at}
            className="khata-input mt-1"
          />
        </label>
        <label className="block font-medium">
          {t.couponUsageLimit}
          <input
            name="usage_limit"
            {...count}
            defaultValue={saved?.usage_limit ?? ""}
            className="khata-input mt-1"
          />
        </label>
        <label className="block font-medium">
          {t.couponCustomerLimit}
          <input
            name="usage_limit_per_customer"
            {...count}
            defaultValue={saved?.usage_limit_per_customer ?? ""}
            className="khata-input mt-1"
          />
        </label>
      </div>
      <p className="text-sm text-ink/70">{t.couponEmptyHint}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={isPending} className="khata-button">
          {isPending ? t.wait : saved ? t.save : t.createCoupon}
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            setIsOpen(false);
            setType(saved?.type ?? "PERCENT");
          }}
          className="khata-button-plain"
        >
          {t.close}
        </button>
        {error && !isPending && (
          <p role="alert" className="font-medium text-khata">
            {t.errors[error]}
          </p>
        )}
      </div>
    </form>
  );
}

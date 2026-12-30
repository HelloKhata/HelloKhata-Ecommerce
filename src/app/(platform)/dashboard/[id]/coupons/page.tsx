import type { Metadata } from "next";
import Link from "next/link";
import { CouponSwitch } from "@/components/platform/action-button";
import { CouponForm } from "@/components/platform/coupon-form";
import { formatDay, formatMoney, formatNumber } from "@/i18n/format";
import { getPlatformText } from "@/i18n/platform";
import { fill } from "@/i18n/shop";
import { getCouponState, toCouponDay } from "@/lib/coupons";
import { listAsMerchant, type ErpCoupon } from "@/lib/erp";
import { getMySite, getPlatformLanguage, requireMerchant, toPlatformError } from "@/lib/merchant";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).coupons };
}

const PAGE_SIZE = 20;

export default async function CouponsPage({
  params,
  searchParams,
}: PageProps<"/dashboard/[id]/coupons">) {
  const [site, { token }, lang, query] = await Promise.all([
    getMySite((await params).id),
    requireMerchant(),
    getPlatformLanguage(),
    searchParams,
  ]);
  const t = getPlatformText(lang);
  const page = Math.min(10_000, Math.max(1, Math.trunc(Number(query.page)) || 1));
  const reply = await listAsMerchant<ErpCoupon>(
    token,
    `/v1/coupons?page=${page}&limit=${PAGE_SIZE}`,
  ).catch((error) => ({ error: toPlatformError(error) }));
  if ("error" in reply)
    return (
      <p role="alert" className="rounded-lg bg-white p-6">
        {t.errors[reply.error]}
      </p>
    );

  const money = (amount: number) => formatMoney(amount, site.currency, lang);
  const number = (value: number) => formatNumber(value, lang);
  /** Every rule in words, so that a merchant sees what a coupon does without opening it. */
  const describe = (coupon: ErpCoupon) =>
    [
      coupon.type === "PERCENT"
        ? fill(t.couponPercentOff, { value: number(coupon.value) })
        : fill(t.couponMoneyOff, { value: money(coupon.value) }),
      coupon.max_discount !== null && fill(t.couponAtMost, { value: money(coupon.max_discount) }),
      coupon.min_subtotal > 0 && fill(t.couponFrom, { value: money(coupon.min_subtotal) }),
      coupon.usage_limit_per_customer !== null &&
        fill(t.couponPerCustomer, { count: number(coupon.usage_limit_per_customer) }),
      coupon.starts_at &&
        fill(t.couponStarts, { date: formatDay(toCouponDay(coupon.starts_at), lang) }),
      coupon.ends_at &&
        fill(t.couponEnds, { date: formatDay(toCouponDay(coupon.ends_at, true), lang) }),
    ].filter(Boolean);
  const link = "min-h-11 font-semibold underline underline-offset-4";

  return (
    <div className="max-w-3xl">
      <p className="mb-6 max-w-prose">{t.couponsHint}</p>
      <div className="mb-6">
        <CouponForm lang={lang} currency={site.currency} />
      </div>
      {reply.data.length === 0 ? (
        <p className="rounded-lg bg-white p-6">{t.noCoupons}</p>
      ) : (
        <ul className="space-y-4">
          {reply.data.map((coupon) => (
            <li key={coupon.coupon_id} className="rounded-lg bg-white p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h2 className="min-w-0 text-lg font-bold break-all">{coupon.code}</h2>
                <p className="font-semibold">{t.couponState[getCouponState(coupon)]}</p>
              </div>
              <p className="mt-1">{describe(coupon).join(" · ")}</p>
              <p className="mt-1 text-ink/70">
                {coupon.usage_limit === null
                  ? fill(t.couponUsed, { count: number(coupon.times_used) })
                  : fill(t.couponUsedOf, {
                      count: number(coupon.times_used),
                      limit: number(coupon.usage_limit),
                    })}
              </p>
              <div className="mt-4 flex flex-wrap items-start gap-2">
                <CouponForm
                  // Closes the form and shows the saved values again after a change
                  key={coupon.updated_at}
                  lang={lang}
                  currency={site.currency}
                  saved={coupon}
                />
                <CouponSwitch lang={lang} couponId={coupon.coupon_id} isActive={coupon.is_active} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <nav className="mt-6 flex justify-between">
        {page > 1 ? (
          <Link href={`?page=${page - 1}`} className={link}>
            {t.newer}
          </Link>
        ) : (
          <span />
        )}
        {page < reply.meta.total_pages && (
          <Link href={`?page=${page + 1}`} className={link}>
            {t.older}
          </Link>
        )}
      </nav>
    </div>
  );
}

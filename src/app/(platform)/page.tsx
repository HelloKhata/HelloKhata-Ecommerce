import Link from "next/link";
import { Header } from "@/components/platform/header";
import { formatMoney, formatNumber } from "@/i18n/format";
import { getPlatformText } from "@/i18n/platform";
import { findMerchant, getPlatformLanguage } from "@/lib/merchant";

export default async function LandingPage() {
  const [lang, merchant] = await Promise.all([getPlatformLanguage(), findMerchant()]);
  const t = getPlatformText(lang);
  const startUrl = merchant ? "/dashboard/new" : "/register";
  return (
    <>
      <Header />
      <main>
        <section className="bg-khata pt-12 pb-32 text-white md:pt-16 md:pb-44">
          <div className="mx-auto max-w-5xl px-4">
            <h1 className="max-w-3xl text-4xl leading-tight font-bold text-balance md:text-6xl md:leading-[1.15]">
              {t.heroTitle}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed">{t.heroText}</p>
            <Link
              href={startUrl}
              className="mt-7 inline-flex min-h-12 items-center rounded-md bg-white px-7 text-lg font-semibold text-khata"
            >
              {t.start}
            </Link>
          </div>
        </section>

        {/* An open khata: the page the merchant writes, and the page customers see */}
        <section className="px-4">
          <div className="mx-auto -mt-20 grid max-w-5xl overflow-hidden rounded-lg bg-white shadow-xl shadow-ink/15 md:-mt-28 md:grid-cols-2">
            <div className="relative py-6 pr-5 pl-12 md:border-r md:border-ink/20 md:pr-8 md:pl-16">
              <span aria-hidden className="absolute inset-y-0 left-8 w-px bg-khata/50 md:left-11" />
              <h2 className="mb-2 font-semibold text-khata">{t.inKhata}</h2>
              <ul>
                {t.sampleProducts.map(([name, price, stock]) => (
                  <li
                    key={name}
                    className="grid grid-cols-[1fr_auto_auto] items-end gap-5 border-b border-rule py-4"
                  >
                    <span>{name}</span>
                    <span className="text-sm text-ink/70">
                      {t.stock} {formatNumber(stock, lang)}
                    </span>
                    <span className="font-semibold">{formatMoney(price, "BDT", lang)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-ink/20 p-5 md:border-t-0 md:p-8">
              <h2 className="mb-4 font-semibold text-khata">{t.onWebsite}</h2>
              <ul className="grid grid-cols-3 gap-3">
                {t.sampleProducts.map(([name, price], index) => (
                  <li key={name}>
                    <div
                      aria-hidden
                      className={`flex aspect-[3/4] items-center justify-center rounded text-4xl font-bold ${
                        [
                          "bg-teal-100 text-teal-800",
                          "bg-amber-100 text-amber-800",
                          "bg-sky-100 text-sky-800",
                        ][index]
                      }`}
                    >
                      {[...new Intl.Segmenter("bn").segment(name)][0].segment}
                    </div>
                    <p className="mt-2 text-sm leading-snug">{name}</p>
                    <p className="font-semibold">{formatMoney(price, "BDT", lang)}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-20">
          <dl>
            {t.points.map(([title, text]) => (
              <div
                key={title}
                className="grid gap-x-10 gap-y-2 border-b border-rule py-6 md:grid-cols-[2fr_3fr]"
              >
                <dt className="text-xl font-bold">{title}</dt>
                <dd className="max-w-xl text-lg leading-relaxed">{text}</dd>
              </div>
            ))}
          </dl>
          <Link href={startUrl} className="khata-button mt-10">
            {t.start}
          </Link>
        </section>
      </main>
    </>
  );
}

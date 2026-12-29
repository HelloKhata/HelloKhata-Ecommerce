import Link from "next/link";
import { Suspense } from "react";
import { SyncButton } from "@/components/platform/action-button";
import {
  OrderStatuses,
  SalesStatus,
  StatusSection,
  Tiles,
} from "@/components/platform/status-board";
import { formatDate, formatNumber } from "@/i18n/format";
import { getPlatformText } from "@/i18n/platform";
import { fill } from "@/i18n/shop";
import { db } from "@/lib/db";
import { getMySite, getPlatformLanguage } from "@/lib/merchant";

export default async function OverviewPage({ params }: PageProps<"/dashboard/[id]">) {
  const [site, lang] = await Promise.all([getMySite((await params).id), getPlatformLanguage()]);
  const t = getPlatformText(lang);
  const [products, shown, soldOut, orders] = await Promise.all([
    db().product.count({ where: { siteId: site.id } }),
    db().product.count({ where: { siteId: site.id, isShown: true } }),
    db().product.count({ where: { siteId: site.id, isShown: true, stock: { lte: 0 } } }),
    db().order.count({ where: { siteId: site.id, state: "PLACED" } }),
  ]);
  const loading = <p className="text-ink/70">{t.wait}</p>;
  return (
    <>
      {products > 0 && shown === 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-white p-6">
          <p className="text-lg">{t.chooseFirst}</p>
          <Link href={`/dashboard/${site.id}/products`} className="khata-button">
            {t.chooseProducts}
          </Link>
        </div>
      )}
      {!site.live && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-white p-6">
          <p className="text-lg">{t.publishFirst}</p>
          <Link href={`/dashboard/${site.id}/design`} className="khata-button">
            {t.chooseDesign}
          </Link>
        </div>
      )}
      <div className="space-y-6">
        <StatusSection
          title={t.orders}
          link={{ href: `/dashboard/${site.id}/orders`, label: t.seeOrders }}
        >
          <Suspense fallback={loading}>
            <OrderStatuses site={site} lang={lang} />
          </Suspense>
        </StatusSection>
        <div className="grid gap-6 xl:grid-cols-2">
          <StatusSection title={t.sales} hint={t.salesHint}>
            <Suspense fallback={loading}>
              <SalesStatus site={site} lang={lang} />
            </Suspense>
          </StatusSection>
          <StatusSection title={t.shopStatus}>
            <Tiles
              tiles={[
                { label: t.website, value: site.live ? t.online : t.offline },
                {
                  label: t.productCount,
                  value: fill(t.productsOf, {
                    shown: formatNumber(shown, lang),
                    total: formatNumber(products, lang),
                  }),
                },
                { label: t.soldOut, value: formatNumber(soldOut, lang), isQuiet: soldOut === 0 },
                { label: t.allOrders, value: formatNumber(orders, lang) },
                {
                  label: t.lastSync,
                  value: site.catalogSyncedAt ? formatDate(site.catalogSyncedAt, lang) : t.never,
                  isLong: true,
                },
              ]}
            />
          </StatusSection>
        </div>
      </div>
      {products === 0 && <p className="mt-4 max-w-prose">{t.noProductsHint}</p>}
      <div className="mt-6">
        <SyncButton siteId={site.id} lang={lang} />
      </div>
    </>
  );
}

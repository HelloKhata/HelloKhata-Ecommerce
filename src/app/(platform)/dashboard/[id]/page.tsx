import Link from "next/link";
import { SyncButton } from "@/components/platform/action-button";
import { formatDate, formatNumber } from "@/i18n/format";
import { getPlatformText } from "@/i18n/platform";
import { db } from "@/lib/db";
import { getMySite, getPlatformLanguage } from "@/lib/merchant";

export default async function OverviewPage({ params }: PageProps<"/dashboard/[id]">) {
  const [site, lang] = await Promise.all([getMySite((await params).id), getPlatformLanguage()]);
  const t = getPlatformText(lang);
  const [products, orders] = await Promise.all([
    db().product.count({ where: { siteId: site.id } }),
    db().order.count({ where: { siteId: site.id, state: "PLACED" } }),
  ]);
  const rows = [
    [t.productCount, formatNumber(products, lang)],
    [t.orderCount, formatNumber(orders, lang)],
    [t.lastSync, site.catalogSyncedAt ? formatDate(site.catalogSyncedAt, lang) : t.never],
  ];
  return (
    <>
      {!site.live && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-white p-6">
          <p className="text-lg">{t.publishFirst}</p>
          <Link href={`/dashboard/${site.id}/design`} className="khata-button">
            {t.chooseDesign}
          </Link>
        </div>
      )}
      <dl className="rounded-lg bg-white px-6">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-wrap justify-between gap-x-6 border-b border-rule py-4 last:border-0"
          >
            <dt>{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {products === 0 && <p className="mt-4 max-w-prose">{t.noProductsHint}</p>}
      <div className="mt-6">
        <SyncButton siteId={site.id} lang={lang} />
      </div>
    </>
  );
}

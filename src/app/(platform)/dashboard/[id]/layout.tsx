import type { ReactNode } from "react";
import { Header } from "@/components/platform/header";
import { SiteNav } from "@/components/platform/site-nav";
import { getPlatformText } from "@/i18n/platform";
import { env } from "@/lib/env";
import { shopUrl } from "@/lib/hosts";
import { getMySite, getPlatformLanguage } from "@/lib/merchant";

type Props = { params: Promise<{ id: string }>; children: ReactNode };

export default async function SiteLayout({ params, children }: Props) {
  const [site, lang] = await Promise.all([getMySite((await params).id), getPlatformLanguage()]);
  const t = getPlatformText(lang);
  const url = shopUrl(site.slug, env().ROOT_DOMAIN);
  return (
    <>
      <Header isWide visitUrl={site.live ? url : undefined} />
      <main className="md:flex">
        <SiteNav
          links={[
            { href: `/dashboard/${site.id}`, label: t.overview },
            { href: `/dashboard/${site.id}/products`, label: t.products },
            { href: `/dashboard/${site.id}/orders`, label: t.orders },
            { href: `/dashboard/${site.id}/coupons`, label: t.coupons },
            { href: `/dashboard/${site.id}/design`, label: t.design },
            { href: `/dashboard/${site.id}/policies`, label: t.policies },
            { href: `/dashboard/${site.id}/code`, label: t.customCode },
            { href: `/dashboard/${site.id}/settings`, label: t.settings },
          ]}
        >
          <h1 className="min-w-0 text-xl font-bold break-words">{site.name}</h1>
          {!site.live && <span className="text-ink/70">{t.offline}</span>}
        </SiteNav>
        <div className="min-w-0 px-4 py-6 md:flex-1 md:px-8 md:py-8">{children}</div>
      </main>
    </>
  );
}

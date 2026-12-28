import type { ReactNode } from "react";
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
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="text-3xl font-bold">{site.name}</h1>
        {site.live ? (
          <a href={url} target="_blank" className="font-semibold underline underline-offset-4">
            {t.visit}
          </a>
        ) : (
          <span className="text-ink/70">{t.offline}</span>
        )}
      </div>
      <SiteNav
        links={[
          { href: `/dashboard/${site.id}`, label: t.overview },
          { href: `/dashboard/${site.id}/orders`, label: t.orders },
          { href: `/dashboard/${site.id}/design`, label: t.design },
          { href: `/dashboard/${site.id}/settings`, label: t.settings },
        ]}
      />
      {children}
    </>
  );
}

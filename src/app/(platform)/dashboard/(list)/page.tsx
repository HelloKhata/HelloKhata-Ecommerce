import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getPlatformText } from "@/i18n/platform";
import { env } from "@/lib/env";
import { shopUrl } from "@/lib/hosts";
import { getMySites, getPlatformLanguage } from "@/lib/merchant";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).mySites };
}

export default async function DashboardPage() {
  const [sites, lang] = await Promise.all([getMySites(), getPlatformLanguage()]);
  if (sites.length === 1) redirect(`/dashboard/${sites[0].id}`);
  const t = getPlatformText(lang);
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">{t.mySites}</h1>
      {sites.length === 0 ? (
        <div className="rounded-lg bg-white px-6 py-16 text-center">
          <p className="mb-6 text-lg">{t.noSites}</p>
          <Link href="/dashboard/new" className="khata-button">
            {t.start}
          </Link>
        </div>
      ) : (
        // Only businesses that created several before the limit of one get here
        <ul className="divide-y divide-rule rounded-lg bg-white">
          {sites.map((site) => (
            <li key={site.id}>
              <Link
                href={`/dashboard/${site.id}`}
                className="group flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-5"
              >
                <span>
                  <span className="block text-xl font-bold group-hover:underline">{site.name}</span>
                  <span className="text-ink/70">
                    {shopUrl(site.slug, env().ROOT_DOMAIN).replace(/^https?:\/\//, "")}
                  </span>
                </span>
                <span className={site.live ? "font-semibold text-green-800" : "text-ink/70"}>
                  {site.live ? t.online : t.offline}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

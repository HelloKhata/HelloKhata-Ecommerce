import type { Metadata } from "next";
import { OfflineButton } from "@/components/platform/action-button";
import { SettingsForm } from "@/components/platform/settings-form";
import { getPlatformText } from "@/i18n/platform";
import { getMySite, getPlatformLanguage } from "@/lib/merchant";
import { readZones } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).settings };
}

export default async function SettingsPage({ params }: PageProps<"/dashboard/[id]/settings">) {
  const [site, lang] = await Promise.all([getMySite((await params).id), getPlatformLanguage()]);
  const t = getPlatformText(lang);
  return (
    <div className="max-w-2xl space-y-6">
      <SettingsForm
        siteId={site.id}
        lang={lang}
        currency={site.currency}
        saved={{ name: site.name, language: site.language, zones: readZones(site) }}
      />
      {site.live && (
        <section className="rounded-lg bg-white p-6">
          <p className="mb-4">{t.takeOfflineHint}</p>
          <OfflineButton siteId={site.id} lang={lang} />
        </section>
      )}
    </div>
  );
}

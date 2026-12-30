import type { Metadata } from "next";
import { OfflineButton } from "@/components/platform/action-button";
import { OnlineBranchForm } from "@/components/platform/online-branch-form";
import { SettingsForm } from "@/components/platform/settings-form";
import { getPlatformText } from "@/i18n/platform";
import { callAsMerchant, type ErpSettings } from "@/lib/erp";
import { getMySite, getPlatformLanguage, requireMerchant, toPlatformError } from "@/lib/merchant";
import { readZones } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).settings };
}

type Branch = { id: string; name: string };

/** The other settings stay usable when the ERP cannot answer or this user may not see branches. */
async function OnlineBranch() {
  const [{ token }, lang] = await Promise.all([requireMerchant(), getPlatformLanguage()]);
  const t = getPlatformText(lang);
  let settings: ErpSettings;
  let branches: Branch[];
  try {
    [settings, branches] = await Promise.all([
      callAsMerchant<ErpSettings>(token, "GET", "/v1/settings"),
      callAsMerchant<Branch[]>(token, "GET", "/branches?isActive=true"),
    ]);
  } catch (error) {
    return (
      <section className="rounded-lg bg-white p-6">
        <h2 className="font-medium">{t.onlineBranch}</h2>
        <p role="alert">{t.errors[toPlatformError(error)]}</p>
      </section>
    );
  }
  return (
    <OnlineBranchForm
      lang={lang}
      current={settings.online_branch_id}
      branches={branches.map(({ id, name }) => ({ id, name }))}
    />
  );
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
      <OnlineBranch />
      {site.live && (
        <section className="rounded-lg bg-white p-6">
          <p className="mb-4">{t.takeOfflineHint}</p>
          <OfflineButton siteId={site.id} lang={lang} />
        </section>
      )}
    </div>
  );
}

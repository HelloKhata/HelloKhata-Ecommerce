import type { Metadata } from "next";
import { NewSiteForm } from "@/components/platform/new-site-form";
import { getPlatformText } from "@/i18n/platform";
import { env } from "@/lib/env";
import { callAsMerchant } from "@/lib/erp";
import { getPlatformLanguage, requireMerchant, toPlatformError } from "@/lib/merchant";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).newSite };
}

type Branch = { id: string; name: string };

export default async function NewSitePage() {
  const [{ token }, lang] = await Promise.all([requireMerchant(), getPlatformLanguage()]);
  const t = getPlatformText(lang);
  let branches: Branch[];
  try {
    branches = await callAsMerchant<Branch[]>(token, "GET", "/branches?isActive=true");
  } catch (error) {
    return (
      <p role="alert" className="px-4 py-8 text-center">
        {t.errors[toPlatformError(error)]}
      </p>
    );
  }
  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">{t.newSite}</h1>
      <NewSiteForm
        lang={lang}
        rootDomain={env().ROOT_DOMAIN}
        branches={branches.map(({ id, name }) => ({ id, name }))}
      />
    </div>
  );
}

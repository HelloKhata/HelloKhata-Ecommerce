import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NewSiteForm } from "@/components/platform/new-site-form";
import { getPlatformText } from "@/i18n/platform";
import { env } from "@/lib/env";
import { getMySites, getPlatformLanguage } from "@/lib/merchant";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).newSite };
}

export default async function NewSitePage() {
  const [lang, sites] = await Promise.all([getPlatformLanguage(), getMySites()]);
  if (sites.length > 0) redirect("/dashboard");
  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <h1 className="mb-6 text-3xl font-bold">{getPlatformText(lang).newSite}</h1>
      <NewSiteForm lang={lang} rootDomain={env().ROOT_DOMAIN} />
    </div>
  );
}

import type { Metadata } from "next";
import { PoliciesForm } from "@/components/platform/policies-form";
import { getStartingPolicies } from "@/i18n/policies";
import { getPlatformText } from "@/i18n/platform";
import { getMySite, getPlatformLanguage } from "@/lib/merchant";
import { readPolicies } from "@/lib/policies";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).policies };
}

export default async function PoliciesPage({ params }: PageProps<"/dashboard/[id]/policies">) {
  const [site, lang] = await Promise.all([getMySite((await params).id), getPlatformLanguage()]);
  const saved = readPolicies(site.policies);
  return (
    <PoliciesForm
      siteId={site.id}
      lang={lang}
      isSaved={saved !== null}
      policies={saved ?? getStartingPolicies(site.language, site.name)}
    />
  );
}

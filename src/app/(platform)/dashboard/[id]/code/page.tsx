import type { Metadata } from "next";
import { CustomCodeForm } from "@/components/platform/custom-code-form";
import { getPlatformText } from "@/i18n/platform";
import { readCustomCode } from "@/lib/custom-code";
import { getMySite, getPlatformLanguage } from "@/lib/merchant";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).customCode };
}

export default async function CustomCodePage({ params }: PageProps<"/dashboard/[id]/code">) {
  const [site, lang] = await Promise.all([getMySite((await params).id), getPlatformLanguage()]);
  return <CustomCodeForm siteId={site.id} lang={lang} saved={readCustomCode(site.customCode)} />;
}

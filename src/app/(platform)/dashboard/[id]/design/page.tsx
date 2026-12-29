import type { Metadata } from "next";
import { DesignForm } from "@/components/platform/design-form";
import { getPlatformText } from "@/i18n/platform";
import { FONT_CLASS } from "@/lib/fonts";
import { getMySite, getPlatformLanguage } from "@/lib/merchant";
import { readDesign } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).design };
}

export default async function DesignPage({ params }: PageProps<"/dashboard/[id]/design">) {
  const [site, lang] = await Promise.all([getMySite((await params).id), getPlatformLanguage()]);
  return (
    // Wider than this, the theme drawings would fill the screen
    <div className="max-w-5xl">
      <DesignForm
        siteId={site.id}
        siteName={site.name}
        lang={lang}
        saved={readDesign(site.draft)}
        fontClasses={FONT_CLASS}
      />
    </div>
  );
}

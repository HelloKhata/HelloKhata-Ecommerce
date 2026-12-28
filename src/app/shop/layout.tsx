import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { LanguageProvider } from "@/components/language";
import { getShopText } from "@/i18n/shop";
import { DEFAULT_DESIGN, getTextColor } from "@/lib/design";
import { FONT_CLASS } from "@/lib/fonts";
import { findSite, getLanguage, getShop } from "@/lib/shop";
import { THEMES } from "@/themes";
import "../globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const site = await findSite();
  const shop = site && (await getShop());
  if (!shop) return { title: site?.name ?? "404", robots: { index: false } };
  const { logoId, tagline, about } = shop.design;
  return {
    title: { default: shop.name, template: `%s | ${shop.name}` },
    description: tagline || about.slice(0, 160) || undefined,
    robots: shop.isPreview ? { index: false } : undefined,
    icons: logoId ? { icon: `/media/${logoId}` } : undefined,
  };
}

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const site = await findSite();
  if (!site)
    return (
      <Page lang="en">
        <Message title="There is no shop at this address" text="এই ঠিকানায় কোনো দোকান নেই" />
        {/* Shows nothing, but its notFound() gives the answer the status 404 */}
        {children}
      </Page>
    );
  const shop = await getShop();
  if (!shop) {
    const lang = await getLanguage();
    const t = getShopText(lang);
    return (
      <Page lang={lang}>
        <Message title={site.name} text={`${t.comingSoon}. ${t.comingSoonHint}`} />
      </Page>
    );
  }
  const { design, lang, t } = shop;
  const theme = THEMES[design.theme];
  const style = {
    "--shop-primary": design.primaryColor,
    "--shop-on-primary": getTextColor(design.primaryColor),
    "--shop-radius": theme.radius,
  } as CSSProperties;
  return (
    <html lang={lang} style={style}>
      <body className={FONT_CLASS[design.font]}>
        {shop.isPreview && (
          <p className="flex flex-wrap items-center justify-center gap-x-4 bg-neutral-900 px-4 py-2 text-center text-sm text-white">
            {t.previewBar}
            {/* A plain link, because /preview is a route handler that changes a cookie */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/preview" className="font-semibold underline underline-offset-4">
              {t.exitPreview}
            </a>
          </p>
        )}
        <LanguageProvider lang={lang}>
          <theme.Layout shop={shop}>{children}</theme.Layout>
        </LanguageProvider>
      </body>
    </html>
  );
}

function Page({ lang, children }: { lang: string; children: ReactNode }) {
  return (
    <html lang={lang}>
      <body className={FONT_CLASS[DEFAULT_DESIGN.font]}>{children}</body>
    </html>
  );
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-4xl font-bold">{title}</h1>
      <p className="text-lg text-neutral-600">{text}</p>
    </main>
  );
}

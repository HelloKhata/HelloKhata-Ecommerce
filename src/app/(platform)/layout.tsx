import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LanguageProvider } from "@/components/language";
import { getPlatformText } from "@/i18n/platform";
import { FONT_CLASS } from "@/lib/fonts";
import { getPlatformLanguage } from "@/lib/merchant";
import "../globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = getPlatformText(await getPlatformLanguage());
  return {
    title: { default: `${t.brand}: ${t.tagline}`, template: `%s | ${t.brand}` },
    description: t.heroText,
  };
}

export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const lang = await getPlatformLanguage();
  return (
    <html lang={lang}>
      <body className={`${FONT_CLASS.anek} bg-page text-ink`}>
        <LanguageProvider lang={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}

import Link from "next/link";
import { setPlatformLanguage, signOut } from "@/app/(platform)/actions";
import { getPlatformText } from "@/i18n/platform";
import { findMerchant, getPlatformLanguage } from "@/lib/merchant";

export async function Header() {
  const [lang, merchant] = await Promise.all([getPlatformLanguage(), findMerchant()]);
  const t = getPlatformText(lang);
  const other = lang === "bn" ? "en" : "bn";
  const link = "min-h-11 underline-offset-4 hover:underline";
  return (
    <header className="bg-khata text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 px-4 py-2">
        <Link href={merchant ? "/dashboard" : "/"} className="mr-auto py-2 text-xl font-bold">
          {t.brand}
        </Link>
        <form action={setPlatformLanguage.bind(null, other)}>
          <button lang={other} className={link}>
            {other === "bn" ? "বাংলা" : "English"}
          </button>
        </form>
        {merchant ? (
          <form action={signOut}>
            <button className={link}>{t.logout}</button>
          </form>
        ) : (
          <Link href="/login" className={`${link} inline-flex items-center`}>
            {t.login}
          </Link>
        )}
      </div>
    </header>
  );
}

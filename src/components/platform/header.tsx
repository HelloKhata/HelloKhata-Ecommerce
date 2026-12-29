import Link from "next/link";
import { setPlatformLanguage, signOut } from "@/app/(platform)/actions";
import { getPlatformText } from "@/i18n/platform";
import { findMerchant, getPlatformLanguage } from "@/lib/merchant";

type Props = {
  /** Lines it up with pages that use the full width of the screen. */
  isWide?: boolean;
  /** Address of the published shop that is being managed. */
  visitUrl?: string;
};

export async function Header({ isWide = false, visitUrl }: Props) {
  const [lang, merchant] = await Promise.all([getPlatformLanguage(), findMerchant()]);
  const t = getPlatformText(lang);
  const other = lang === "bn" ? "en" : "bn";
  const link = "min-h-11 underline-offset-4 hover:underline";
  return (
    <header className="bg-khata text-white">
      <div
        className={`flex flex-wrap items-center gap-x-6 px-4 py-2 ${isWide ? "md:px-6" : "mx-auto max-w-5xl"}`}
      >
        <Link
          href={merchant ? "/dashboard" : "/"}
          // With three links beside it, one would drop to a second line on a phone
          className={`mr-auto py-2 text-xl font-bold ${visitUrl ? "w-full sm:w-auto" : ""}`}
        >
          {t.brand}
        </Link>
        {visitUrl && (
          <a
            href={visitUrl}
            target="_blank"
            className={`${link} inline-flex items-center font-semibold`}
          >
            {t.visit}
          </a>
        )}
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

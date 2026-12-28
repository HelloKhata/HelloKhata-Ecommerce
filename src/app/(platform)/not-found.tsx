import Link from "next/link";
import { getPlatformText } from "@/i18n/platform";
import { getPlatformLanguage } from "@/lib/merchant";

export default async function PlatformNotFound() {
  const t = getPlatformText(await getPlatformLanguage());
  return (
    <main className="px-4 py-20 text-center">
      <h1 className="mb-6 text-2xl font-bold">{t.notFound}</h1>
      <Link href="/dashboard" className="khata-button">
        {t.back}
      </Link>
    </main>
  );
}

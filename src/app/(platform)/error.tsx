"use client";

import { useLanguage } from "@/components/language";
import { getPlatformText } from "@/i18n/platform";
import { getShopText } from "@/i18n/shop";

export default function PlatformErrorPage({ reset }: { reset: () => void }) {
  const lang = useLanguage();
  return (
    <main className="px-4 py-20 text-center">
      <h1 className="mb-6 text-2xl font-bold">{getPlatformText(lang).errors.unavailable}</h1>
      <button type="button" onClick={reset} className="khata-button">
        {getShopText(lang).tryAgain}
      </button>
    </main>
  );
}

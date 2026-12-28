"use client";

import { useLanguage } from "@/components/language";
import { getShopText } from "@/i18n/shop";

export default function ShopError({ reset }: { reset: () => void }) {
  const lang = useLanguage();
  const t = getShopText(lang);
  return (
    <div className="px-4 py-20 text-center">
      <h1 className="mb-6 text-2xl font-bold">{t.errorTitle}</h1>
      <button type="button" onClick={reset} className="shop-button">
        {t.tryAgain}
      </button>
    </div>
  );
}

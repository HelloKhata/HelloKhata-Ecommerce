"use client";

import type { Language } from "@prisma/client";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";
import { showProducts } from "@/app/(platform)/actions";
import { getPlatformText, type PlatformError } from "@/i18n/platform";

type Props = {
  siteId: string;
  productId: string;
  lang: Language;
  isShown: boolean;
  children: ReactNode;
};

/** One product with a tick that decides whether the website sells it. Saved at once. */
export function ProductChoice({ siteId, productId, lang, isShown, children }: Props) {
  const [checked, setChecked] = useOptimistic(isShown);
  const [error, setError] = useState<PlatformError | null>(null);
  const [isPending, start] = useTransition();

  const change = (value: boolean) =>
    start(async () => {
      setChecked(value);
      const result = await showProducts(siteId, { productId }, value);
      setError("error" in result ? result.error : null);
    });

  return (
    <label className="flex min-h-16 cursor-pointer items-center gap-4 px-5 py-2 hover:bg-page">
      <input
        type="checkbox"
        checked={checked}
        disabled={isPending}
        onChange={(event) => change(event.target.checked)}
        className="size-5 shrink-0 accent-khata"
      />
      {children}
      {error && (
        <span role="alert" className="font-medium text-khata">
          {getPlatformText(lang).errors[error]}
        </span>
      )}
    </label>
  );
}

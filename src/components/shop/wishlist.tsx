"use client";

import Link from "next/link";
import { useActionState } from "react";
import { setWished } from "@/app/shop/actions";
import { useLanguage } from "@/components/language";
import { formatNumber } from "@/i18n/format";
import { getShopText } from "@/i18n/shop";

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      className="size-5 shrink-0"
    >
      <path d="M12 20.5 4.2 12.9a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1Z" />
    </svg>
  );
}

type Props = {
  sku: string;
  isWished: boolean;
  /** Shows the text next to the heart. Without it the button is only the heart. */
  withLabel?: boolean;
  className?: string;
};

/** Saves a product or removes it again. Must not be placed inside a link. */
export function WishButton({ sku, isWished, withLabel, className = "" }: Props) {
  const t = getShopText(useLanguage());
  const [result, action, isPending] = useActionState(setWished, null);
  // The heart changes at once instead of after the server's reply
  const isShownWished = isPending ? !isWished : isWished;
  const label = isShownWished ? t.removeFromWishlist : t.addToWishlist;
  return (
    <form action={action} className={className}>
      <input type="hidden" name="sku" value={sku} />
      <input type="hidden" name="wished" value={isWished ? "" : "1"} />
      <button
        aria-label={withLabel ? undefined : label}
        title={withLabel ? undefined : label}
        className={
          withLabel
            ? "inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline"
            : "flex size-11 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-sm hover:bg-white"
        }
      >
        <Heart filled={isShownWished} />
        {withLabel && label}
      </button>
      {!isPending && result === "full" && (
        <p
          role="alert"
          className={`text-sm font-medium text-red-700 ${
            withLabel ? "" : "absolute top-full right-0 mt-1 w-36 rounded-shop bg-white p-2 shadow"
          }`}
        >
          {t.wishlistFull}
        </p>
      )}
    </form>
  );
}

export function WishlistLink({ count, className = "" }: { count: number; className?: string }) {
  const lang = useLanguage();
  const t = getShopText(lang);
  return (
    <Link
      href="/wishlist"
      title={t.wishlist}
      className={`inline-flex min-h-11 min-w-6 items-center gap-1 ${className}`}
    >
      <Heart filled={count > 0} />
      <span className="sr-only">{t.wishlist}</span>
      {count > 0 && <span className="text-sm font-bold">{formatNumber(count, lang)}</span>}
    </Link>
  );
}

"use client";

import type { Language } from "@prisma/client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { addToCart } from "@/app/shop/actions";
import { getShopText } from "@/i18n/shop";

type Props = { sku: string; lang: Language; stock: number; allowDecimal: boolean };

export function AddToCart({ sku, lang, stock, allowDecimal }: Props) {
  const t = getShopText(lang);
  const [quantity, setQuantity] = useState("1");
  const [result, action, isPending] = useActionState(addToCart, null);
  const step = (change: number) =>
    setQuantity(String(Math.min(stock, Math.max(1, (Number(quantity) || 1) + change))));

  if (stock <= 0)
    return (
      <button type="button" disabled className="shop-button w-full sm:w-auto">
        {t.outOfStock}
      </button>
    );
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="sku" value={sku} />
      <div className="flex flex-wrap gap-3">
        <div className="flex rounded-shop border border-neutral-400 bg-white">
          <button
            type="button"
            aria-label={t.decrease}
            onClick={() => step(-1)}
            className="size-11 text-xl"
          >
            −
          </button>
          <input
            name="quantity"
            type="number"
            inputMode="decimal"
            aria-label={t.quantity}
            required
            min={allowDecimal ? 0.001 : 1}
            max={stock}
            step={allowDecimal ? "any" : 1}
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            className="w-14 [appearance:textfield] text-center [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            aria-label={t.increase}
            onClick={() => step(1)}
            className="size-11 text-xl"
          >
            +
          </button>
        </div>
        <button disabled={isPending} className="shop-button flex-1 sm:flex-none sm:px-10">
          {t.addToCart}
        </button>
      </div>
      <p role="status" className="min-h-6 font-medium">
        {!isPending && result === "added" && (
          <>
            {t.added}.{" "}
            <Link href="/cart" className="underline underline-offset-4">
              {t.viewCart}
            </Link>
          </>
        )}
        {!isPending && result === "full" && <span className="text-red-700">{t.cartFull}</span>}
      </p>
    </form>
  );
}

"use client";

import type { Language } from "@prisma/client";
import { useActionState, useState } from "react";
import { trackOrder } from "@/app/shop/actions";
import { getShopText } from "@/i18n/shop";

export function TrackForm({ lang }: { lang: Language }) {
  const t = getShopText(lang);
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [result, action, isPending] = useActionState(trackOrder, null);
  return (
    <form action={action} className="space-y-4">
      <label className="block font-medium">
        {t.orderNumber}
        <input
          name="number"
          required
          maxLength={20}
          autoComplete="off"
          value={number}
          onChange={(event) => setNumber(event.target.value)}
          className="shop-input mt-1 uppercase"
        />
      </label>
      <label className="block font-medium">
        {t.phone}
        <input
          name="phone"
          type="tel"
          required
          maxLength={20}
          autoComplete="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className="shop-input mt-1"
        />
      </label>
      <p role="alert" className="font-medium text-red-700">
        {!isPending && result === "notFound" && t.trackNotFound}
      </p>
      <button disabled={isPending} className="shop-button w-full">
        {t.track}
      </button>
    </form>
  );
}

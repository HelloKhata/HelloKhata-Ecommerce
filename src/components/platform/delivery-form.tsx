"use client";

import type { Language } from "@prisma/client";
import { useActionState, useState } from "react";
import { updateDelivery } from "@/app/(platform)/actions";
import { submitTo } from "@/components/submit";
import { getPlatformText } from "@/i18n/platform";
import type { ErpOrder } from "@/lib/erp";

type Status = ErpOrder["delivery_status"];
type Props = {
  siteId: string;
  orderId: string;
  lang: Language;
  status: Status;
  trackingNumber: string;
};

const STATUSES: Status[] = ["pending", "processing", "shipped", "delivered"];

export function DeliveryForm({ siteId, orderId, lang, ...saved }: Props) {
  const t = getPlatformText(lang);
  const [status, setStatus] = useState(saved.status);
  const [trackingNumber, setTrackingNumber] = useState(saved.trackingNumber);
  const [result, action, isPending] = useActionState(
    updateDelivery.bind(null, siteId, orderId),
    null,
  );
  const hasChanges = status !== saved.status || trackingNumber !== saved.trackingNumber;
  return (
    <form onSubmit={submitTo(action)} className="space-y-2">
      <label className="block text-sm font-medium">
        {t.delivery}
        <select
          name="status"
          value={status}
          onChange={(event) => setStatus(STATUSES.find((s) => s === event.target.value)!)}
          className="khata-input mt-1 text-base"
        >
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {t.deliveryStatus[value]}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        {t.trackingNumber}
        <input
          name="trackingNumber"
          maxLength={100}
          value={trackingNumber}
          onChange={(event) => setTrackingNumber(event.target.value)}
          className="khata-input mt-1 text-base"
        />
      </label>
      {hasChanges && (
        <button disabled={isPending} className="khata-button">
          {isPending ? t.wait : t.save}
        </button>
      )}
      {result && "error" in result && !isPending && (
        <p role="alert" className="font-medium text-khata">
          {t.errors[result.error]}
        </p>
      )}
    </form>
  );
}

"use client";

import type { Language } from "@prisma/client";
import { useState, useTransition } from "react";
import {
  cancelOrder,
  receiveCash,
  setCouponActive,
  showProducts,
  syncNow,
  takeOffline,
} from "@/app/(platform)/actions";
import { formatNumber } from "@/i18n/format";
import { getPlatformText, type PlatformError } from "@/i18n/platform";
import { fill } from "@/i18n/shop";
import type { ChoiceFilter } from "@/lib/catalog";

type Result = { error: PlatformError } | { ok: true };
type Props = {
  lang: Language;
  label: string;
  confirmText?: string;
  doneText?: string;
  run: () => Promise<Result>;
};

/** Button for one action, which shows that it is running and what came of it. */
function ActionButton({ lang, label, confirmText, doneText, run }: Props) {
  const t = getPlatformText(lang);
  const [result, setResult] = useState<Result | null>(null);
  const [isPending, start] = useTransition();
  return (
    <div>
      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          if (confirmText && !confirm(confirmText)) return;
          start(async () => setResult(await run()));
        }}
        className="khata-button-plain"
      >
        {isPending ? t.wait : label}
      </button>
      {result && !isPending && (
        <p role="status" className="mt-2 font-medium">
          {"error" in result ? (
            <span className="text-khata">{t.errors[result.error]}</span>
          ) : (
            doneText
          )}
        </p>
      )}
    </div>
  );
}

type SiteProps = { siteId: string; lang: Language };
type OrderProps = SiteProps & { orderId: string };

export function SyncButton({ siteId, lang }: SiteProps) {
  const t = getPlatformText(lang);
  return (
    <ActionButton lang={lang} label={t.syncNow} doneText={t.synced} run={() => syncNow(siteId)} />
  );
}

type ShowAllProps = SiteProps & { filter: ChoiceFilter; count: number; isShown: boolean };

/** Shows or hides every product of the current search, not only those on this page. */
export function ShowAllButton({ siteId, lang, filter, count, isShown }: ShowAllProps) {
  const t = getPlatformText(lang);
  const values = { count: formatNumber(count, lang) };
  return (
    <ActionButton
      lang={lang}
      label={fill(isShown ? t.showAll : t.hideAll, values)}
      confirmText={fill(isShown ? t.showAllConfirm : t.hideAllConfirm, values)}
      run={() => showProducts(siteId, filter, isShown)}
    />
  );
}

export function OfflineButton({ siteId, lang }: SiteProps) {
  const t = getPlatformText(lang);
  return <ActionButton lang={lang} label={t.takeOffline} run={() => takeOffline(siteId)} />;
}

export function CashButton({ siteId, orderId, lang }: OrderProps) {
  const t = getPlatformText(lang);
  return (
    <ActionButton lang={lang} label={t.cashReceived} run={() => receiveCash(siteId, orderId)} />
  );
}

type CouponProps = { lang: Language; couponId: string; isActive: boolean };

export function CouponSwitch({ lang, couponId, isActive }: CouponProps) {
  const t = getPlatformText(lang);
  return (
    <ActionButton
      lang={lang}
      label={isActive ? t.couponTurnOff : t.couponTurnOn}
      run={() => setCouponActive(couponId, !isActive)}
    />
  );
}

export function CancelButton({ siteId, orderId, lang }: OrderProps) {
  const t = getPlatformText(lang);
  return (
    <ActionButton
      lang={lang}
      label={t.cancelOrder}
      confirmText={t.cancelConfirm}
      run={() => cancelOrder(siteId, orderId)}
    />
  );
}

"use client";

import type { Language } from "@prisma/client";
import { useState, useTransition } from "react";
import { saveOnlineBranch } from "@/app/(platform)/actions";
import { getPlatformText, type PlatformError } from "@/i18n/platform";

type Props = { lang: Language; current: string; branches: { id: string; name: string }[] };

/** Chooses the ERP branch that serves the online orders of every shop of this business. */
export function OnlineBranchForm({ lang, current, branches }: Props) {
  const t = getPlatformText(lang);
  const [branchId, setBranchId] = useState(current);
  const [result, setResult] = useState<{ error: PlatformError } | { ok: true } | null>(null);
  const [isPending, start] = useTransition();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!confirm(t.onlineBranchConfirm)) return;
        start(async () => setResult(await saveOnlineBranch(branchId)));
      }}
      className="space-y-4 rounded-lg bg-white p-6"
    >
      <label className="block font-medium">
        {t.onlineBranch}
        <select
          value={branchId}
          disabled={isPending}
          onChange={(event) => {
            setBranchId(event.target.value);
            setResult(null);
          }}
          className="khata-input mt-1"
        >
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
        <span className="mt-1 block text-sm font-normal text-ink/70">{t.onlineBranchHint}</span>
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={isPending || branchId === current} className="khata-button">
          {isPending ? t.wait : t.save}
        </button>
        <p role="status" className="font-medium">
          {result &&
            !isPending &&
            ("error" in result ? (
              <span className="text-khata">{t.errors[result.error]}</span>
            ) : (
              t.saved
            ))}
        </p>
      </div>
    </form>
  );
}

"use client";

import type { Language } from "@prisma/client";
import { useState, useTransition } from "react";
import { savePolicies } from "@/app/(platform)/actions";
import { getPlatformText, type PlatformError } from "@/i18n/platform";
import { MAX_POLICY_LENGTH, POLICY_IDS, type Policies } from "@/lib/policies";

type Props = {
  siteId: string;
  lang: Language;
  /** False while the texts are only suggestions that no customer sees */
  isSaved: boolean;
  policies: Policies;
};

export function PoliciesForm({ siteId, lang, isSaved, policies }: Props) {
  const t = getPlatformText(lang);
  const [texts, setTexts] = useState(policies);
  const [result, setResult] = useState<{ error: PlatformError } | { ok: true } | null>(null);
  const [isPending, start] = useTransition();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        start(async () => setResult(await savePolicies(siteId, texts)));
      }}
      className="max-w-3xl space-y-6"
    >
      <div className="max-w-prose space-y-2">
        <p>{t.policiesHint}</p>
        {!isSaved && <p className="font-semibold">{t.policiesNotSaved}</p>}
      </div>
      <div className="space-y-6 rounded-lg bg-white p-6">
        {POLICY_IDS.map((id) => (
          <label key={id} className="block font-medium">
            {t.policyNames[id]}
            <textarea
              rows={12}
              maxLength={MAX_POLICY_LENGTH}
              value={texts[id]}
              onChange={(event) => {
                setTexts({ ...texts, [id]: event.target.value });
                setResult(null);
              }}
              className="khata-input mt-1 font-normal"
            />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={isPending} className="khata-button">
          {isPending ? t.wait : isSaved ? t.save : t.publishPolicies}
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

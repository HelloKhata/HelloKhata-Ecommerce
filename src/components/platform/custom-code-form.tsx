"use client";

import type { Language } from "@prisma/client";
import { useState, useTransition } from "react";
import { saveCustomCode } from "@/app/(platform)/actions";
import { getPlatformText, type PlatformError } from "@/i18n/platform";
import { CODE_PLACES, MAX_CODE_LENGTH, type CustomCode } from "@/lib/custom-code";

type Props = { siteId: string; lang: Language; saved: CustomCode };

export function CustomCodeForm({ siteId, lang, saved }: Props) {
  const t = getPlatformText(lang);
  const [code, setCode] = useState(saved);
  const [result, setResult] = useState<{ error: PlatformError } | { ok: true } | null>(null);
  const [isPending, start] = useTransition();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        start(async () => setResult(await saveCustomCode(siteId, code)));
      }}
      className="max-w-3xl space-y-6"
    >
      <div className="max-w-prose space-y-2">
        <p>{t.customCodeHint}</p>
        <p className="font-semibold">{t.customCodeWarning}</p>
      </div>
      <div className="space-y-6 rounded-lg bg-white p-6">
        {CODE_PLACES.map((place) => (
          <div key={place}>
            <label htmlFor={`code-${place}`} className="font-medium">
              {t.codePlaces[place][0]}
            </label>
            <p id={`code-${place}-hint`} className="text-sm text-ink/70">
              {t.codePlaces[place][1]}
            </p>
            <textarea
              id={`code-${place}`}
              aria-describedby={`code-${place}-hint`}
              rows={8}
              maxLength={MAX_CODE_LENGTH}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              value={code[place]}
              onChange={(event) => {
                setCode({ ...code, [place]: event.target.value });
                setResult(null);
              }}
              className="khata-input mt-1 font-mono text-sm"
            />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={isPending} className="khata-button">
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

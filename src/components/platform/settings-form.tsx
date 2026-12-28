"use client";

import type { Language } from "@prisma/client";
import { useState, useTransition } from "react";
import { saveSettings } from "@/app/(platform)/actions";
import { getPlatformText, type PlatformError } from "@/i18n/platform";
import type { DeliveryZone } from "@/lib/design";

type Props = {
  siteId: string;
  lang: Language;
  currency: string;
  saved: { name: string; language: Language; zones: DeliveryZone[] };
};

const MAX_ZONES = 6;

export function SettingsForm({ siteId, lang, currency, saved }: Props) {
  const t = getPlatformText(lang);
  const [name, setName] = useState(saved.name);
  const [language, setLanguage] = useState(saved.language);
  const [zones, setZones] = useState(
    saved.zones.map((zone) => ({
      key: zone.id,
      id: zone.id as string | null,
      name: zone.name,
      fee: String(zone.fee),
    })),
  );
  const [nextKey, setNextKey] = useState(0);
  const [result, setResult] = useState<{ error: PlatformError } | { ok: true } | null>(null);
  const [isPending, start] = useTransition();

  const changeZone = (key: string, part: { name?: string; fee?: string }) =>
    setZones(zones.map((zone) => (zone.key === key ? { ...zone, ...part } : zone)));

  return (
    <form
      onChange={() => setResult(null)}
      onSubmit={(event) => {
        event.preventDefault();
        start(async () =>
          setResult(
            await saveSettings(siteId, {
              name,
              language,
              zones: zones.map((zone) => ({ id: zone.id, name: zone.name, fee: Number(zone.fee) })),
            }),
          ),
        );
      }}
      className="space-y-6 rounded-lg bg-white p-6"
    >
      <label className="block font-medium">
        {t.siteName}
        <input
          required
          minLength={2}
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="khata-input mt-1"
        />
      </label>
      <label className="block font-medium">
        {t.language}
        <select
          value={language}
          onChange={(event) => setLanguage(event.target.value === "en" ? "en" : "bn")}
          className="khata-input mt-1"
        >
          <option value="bn">বাংলা</option>
          <option value="en">English</option>
        </select>
        <span className="mt-1 block text-sm font-normal text-ink/70">{t.languageHint}</span>
      </label>
      <fieldset>
        <legend className="font-medium">{t.zones}</legend>
        <p className="mb-2 text-sm text-ink/70">{t.zonesHint}</p>
        <ul className="space-y-2">
          {zones.map((zone) => (
            <li key={zone.key} className="flex gap-2">
              <input
                aria-label={t.zoneName}
                placeholder={t.zoneName}
                required
                maxLength={60}
                value={zone.name}
                onChange={(event) => changeZone(zone.key, { name: event.target.value })}
                className="khata-input min-w-0 flex-1"
              />
              <input
                aria-label={`${t.zoneFee} (${currency})`}
                placeholder={currency}
                type="number"
                required
                min={0}
                max={100000}
                step={0.01}
                value={zone.fee}
                onChange={(event) => changeZone(zone.key, { fee: event.target.value })}
                className="khata-input w-24 shrink-0"
              />
              <button
                type="button"
                aria-label={`${t.remove}: ${zone.name}`}
                disabled={zones.length === 1}
                onClick={() => setZones(zones.filter(({ key }) => key !== zone.key))}
                className="px-2 underline underline-offset-4 disabled:opacity-30"
              >
                {t.remove}
              </button>
            </li>
          ))}
        </ul>
        {zones.length < MAX_ZONES && (
          <button
            type="button"
            onClick={() => {
              setZones([...zones, { key: `new-${nextKey}`, id: null, name: "", fee: "" }]);
              setNextKey(nextKey + 1);
            }}
            className="mt-2 min-h-11 font-semibold underline underline-offset-4"
          >
            {t.addZone}
          </button>
        )}
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={isPending} className="khata-button">
          {isPending ? t.wait : t.save}
        </button>
        <p role="status" className="font-medium">
          {result &&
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

import type { Language } from "@prisma/client";

const locale = (lang: Language) => (lang === "bn" ? "bn-BD" : "en-BD");

export function formatMoney(amount: number, currency: string, lang: Language): string {
  return new Intl.NumberFormat(locale(lang), {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export const formatNumber = (value: number, lang: Language) =>
  new Intl.NumberFormat(locale(lang), { maximumFractionDigits: 3 }).format(value);

/** Formats a day such as 2026-12-31, which has no time and so no time zone. */
export const formatDay = (day: string, lang: Language) =>
  new Intl.DateTimeFormat(locale(lang), { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(day),
  );

export const formatDate = (value: string | Date, lang: Language) =>
  new Intl.DateTimeFormat(locale(lang), {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(new Date(value));

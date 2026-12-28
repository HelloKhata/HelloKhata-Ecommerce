"use client";

import type { Language } from "@prisma/client";
import { createContext, useContext, type ReactNode } from "react";

const LanguageContext = createContext<Language>("bn");

/** Tells error pages the language: they get no props, and `<html lang>` may not be set yet. */
export function LanguageProvider({ lang, children }: { lang: Language; children: ReactNode }) {
  return <LanguageContext value={lang}>{children}</LanguageContext>;
}

export const useLanguage = () => useContext(LanguageContext);

"use client";

import type { Language } from "@prisma/client";
import { useActionState, useState } from "react";
import { createSiteAction } from "@/app/(platform)/actions";
import { submitTo } from "@/components/submit";
import { getPlatformText } from "@/i18n/platform";

type Props = { lang: Language; rootDomain: string; branches: { id: string; name: string }[] };

const toSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

export function NewSiteForm({ lang, rootDomain, branches }: Props) {
  const t = getPlatformText(lang);
  const [name, setName] = useState("");
  // Follows the name until the merchant types an address
  const [slug, setSlug] = useState<string | null>(null);
  const [branchId, setBranchId] = useState(branches[0]?.id);
  const [language, setLanguage] = useState<string>(lang);
  const [state, action, isPending] = useActionState(createSiteAction, null);
  return (
    <form onSubmit={submitTo(action)} className="space-y-6 rounded-lg bg-white p-6">
      <label className="block font-medium">
        {t.siteName}
        <input
          name="name"
          required
          minLength={2}
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="khata-input mt-1"
        />
      </label>
      <label className="block font-medium">
        {t.address}
        <span className="mt-1 flex items-center gap-2">
          <input
            name="slug"
            required
            pattern="[a-z0-9][a-z0-9\-]{1,38}[a-z0-9]"
            title={t.addressHint}
            autoCapitalize="none"
            spellCheck={false}
            value={slug ?? toSlug(name)}
            onChange={(event) => setSlug(event.target.value.toLowerCase())}
            className="khata-input min-w-0 flex-1"
          />
          <span className="font-normal">.{rootDomain}</span>
        </span>
        <span className="mt-1 block text-sm font-normal text-ink/70">{t.addressHint}</span>
      </label>
      <label className="block font-medium">
        {t.branch}
        <select
          name="branchId"
          required
          value={branchId}
          onChange={(event) => setBranchId(event.target.value)}
          className="khata-input mt-1"
        >
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
        <span className="mt-1 block text-sm font-normal text-ink/70">{t.branchHint}</span>
      </label>
      <label className="block font-medium">
        {t.language}
        <select
          name="language"
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          className="khata-input mt-1"
        >
          <option value="bn">বাংলা</option>
          <option value="en">English</option>
        </select>
        <span className="mt-1 block text-sm font-normal text-ink/70">{t.languageHint}</span>
      </label>
      <p role="alert" className="font-medium text-khata">
        {state && !isPending && t.errors[state.error]}
      </p>
      <button disabled={isPending} className="khata-button w-full">
        {isPending ? t.creating : t.create}
      </button>
    </form>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/platform/header";
import { RegisterForm, type BusinessType } from "@/components/platform/auth-forms";
import { getPlatformText } from "@/i18n/platform";
import { env } from "@/lib/env";
import { callPublic, ErpError } from "@/lib/erp";
import { findMerchant, getPlatformLanguage } from "@/lib/merchant";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).register };
}

export default async function RegisterPage() {
  if (await findMerchant()) redirect("/dashboard");
  const lang = await getPlatformLanguage();
  const t = getPlatformText(lang);
  const types = await callPublic<BusinessType[]>("/auth/business-types").catch((error) => {
    if (error instanceof ErpError) return null;
    throw error;
  });
  return (
    <>
      <Header />
      <main className="mx-auto max-w-md px-4 py-12">
        <h1 className="text-3xl font-bold">{t.register}</h1>
        <p className="mt-2 mb-6">{t.registerHint}</p>
        {types ? (
          <RegisterForm
            lang={lang}
            erpUrl={env().ERP_URL}
            // Basic-shop accounts use a smaller product without websites
            types={types.filter(({ value }) => value !== "basic-shop")}
          />
        ) : (
          <p role="alert" className="font-medium text-khata">
            {t.errors.unavailable}
          </p>
        )}
        <p className="mt-8">
          {t.hasAccount}{" "}
          <Link href="/login" className="font-semibold underline underline-offset-4">
            {t.login}
          </Link>
        </p>
      </main>
    </>
  );
}

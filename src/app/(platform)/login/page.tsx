import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/platform/header";
import { LoginForm } from "@/components/platform/auth-forms";
import { getPlatformText } from "@/i18n/platform";
import { env } from "@/lib/env";
import { findMerchant, getPlatformLanguage } from "@/lib/merchant";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).login };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await findMerchant()) redirect("/dashboard");
  const lang = await getPlatformLanguage();
  const t = getPlatformText(lang);
  // Set by `/connect` when signing in from the ERP failed
  const { error } = await searchParams;
  const message = Object.entries(t.errors).find(([key]) => key === error)?.[1];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-md px-4 py-12">
        <h1 className="text-3xl font-bold">{t.login}</h1>
        <p className="mt-2 mb-6">{t.loginHint}</p>
        {message && (
          <p role="alert" className="mb-6 font-medium text-khata">
            {message}
          </p>
        )}
        <LoginForm lang={lang} erpUrl={env().ERP_URL} />
        <p className="mt-8">
          {t.noAccount}{" "}
          <Link href="/register" className="font-semibold underline underline-offset-4">
            {t.register}
          </Link>
        </p>
      </main>
    </>
  );
}

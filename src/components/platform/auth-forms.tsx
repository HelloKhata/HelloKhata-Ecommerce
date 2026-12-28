"use client";

import type { Language } from "@prisma/client";
import { useState, useTransition, type ReactNode } from "react";
import { signIn } from "@/app/(platform)/actions";
import { getPlatformText, type PlatformError } from "@/i18n/platform";
import { fill } from "@/i18n/shop";
import { normalizePhone } from "@/lib/phone";

export type BusinessType = { value: string; labelEn: string; labelBn: string };

type Props = { lang: Language; erpUrl: string };

/**
 * Calls the ERP's sign-in endpoints from the browser. Besides keeping passwords away from our
 * server, this lets the ERP limit attempts per visitor and not for the whole platform.
 */
async function callErp<T>(erpUrl: string, path: string, body: object) {
  try {
    const response = await fetch(`${erpUrl}/api/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      // The ERP's own cookies are not wanted here
      credentials: "omit",
    });
    if (response.ok) return { data: (await response.json()) as T };
    return { status: response.status };
  } catch {
    return { status: 0 };
  }
}

function toError(status: number, refused: PlatformError): PlatformError {
  if (status === 429) return "tooMany";
  if (status === 403) return "permission";
  return status >= 400 && status < 500 ? refused : "unavailable";
}

export function LoginForm({ lang, erpUrl }: Props) {
  const t = getPlatformText(lang);
  const [error, setError] = useState<PlatformError | null>(null);
  const [isPending, start] = useTransition();

  const submit = (form: FormData) =>
    start(async () => {
      const phone = normalizePhone(String(form.get("phone")));
      if (!phone) return setError("phone");
      const result = await callErp<{ accessToken: string }>(erpUrl, "signin", {
        phone,
        password: form.get("password"),
      });
      if (!result.data) return setError(toError(result.status, "login"));
      const failure = await signIn(result.data.accessToken);
      setError(failure?.error ?? null);
    });

  return (
    <Fields onSubmit={submit} error={error && t.errors[error]}>
      <Field label={t.phone} name="phone" type="tel" autoComplete="username" maxLength={20} />
      <Field label={t.password} name="password" type="password" autoComplete="current-password" />
      <button disabled={isPending} className="khata-button w-full">
        {isPending ? t.wait : t.login}
      </button>
    </Fields>
  );
}

export function RegisterForm({ lang, erpUrl, types }: Props & { types: BusinessType[] }) {
  const t = getPlatformText(lang);
  const [error, setError] = useState<PlatformError | null>(null);
  const [pending, setPending] = useState<{ registrationId: string; phone: string } | null>(null);
  const [isResent, setIsResent] = useState(false);
  const [isPending, start] = useTransition();

  const register = (form: FormData) =>
    start(async () => {
      const phone = normalizePhone(String(form.get("phone")));
      if (!phone) return setError("phone");
      const result = await callErp<{ data: { registrationId: string } }>(erpUrl, "register", {
        ...Object.fromEntries(form),
        phone,
      });
      if (!result.data) return setError(toError(result.status, "registered"));
      setError(null);
      setPending({ registrationId: result.data.data.registrationId, phone });
    });

  const verify = (form: FormData) =>
    start(async () => {
      const result = await callErp<{ accessToken: string }>(erpUrl, "verify-otp", {
        registrationId: pending?.registrationId,
        code: String(form.get("code")).trim(),
      });
      if (!result.data) return setError(toError(result.status, "code"));
      const failure = await signIn(result.data.accessToken);
      setError(failure?.error ?? null);
    });

  const resend = () =>
    start(async () => {
      const { registrationId } = pending!;
      const result = await callErp(erpUrl, "resend-otp", { registrationId });
      setIsResent(Boolean(result.data));
      setError(result.data ? null : toError(result.status ?? 0, "tooMany"));
    });

  if (pending)
    return (
      <Fields key="verify" onSubmit={verify} error={error && t.errors[error]}>
        <p>{fill(t.codeSent, { phone: pending.phone })}</p>
        <Field
          label={t.code}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
        />
        <button disabled={isPending} className="khata-button w-full">
          {isPending ? t.wait : t.verify}
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={resend}
          className="min-h-11 underline underline-offset-4"
        >
          {t.resend}
        </button>
        <p role="status">{isResent && t.resent}</p>
      </Fields>
    );
  return (
    <Fields key="register" onSubmit={register} error={error && t.errors[error]}>
      <Field label={t.yourName} name="name" autoComplete="name" maxLength={100} />
      <Field label={t.businessName} name="businessName" maxLength={100} />
      <label className="block font-medium">
        {t.businessType}
        <select name="businessType" className="khata-input mt-1" defaultValue={types[0]?.value}>
          {types.map((type) => (
            <option key={type.value} value={type.value}>
              {lang === "bn" ? type.labelBn : type.labelEn}
            </option>
          ))}
        </select>
      </label>
      <Field label={t.phone} name="phone" type="tel" autoComplete="username" maxLength={20} />
      <Field
        label={t.password}
        hint={t.passwordHint}
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
      />
      <button disabled={isPending} className="khata-button w-full">
        {isPending ? t.wait : t.register}
      </button>
    </Fields>
  );
}

type FieldsProps = {
  onSubmit: (form: FormData) => void;
  error: string | null;
  children: ReactNode;
};

/** `onSubmit` instead of `action`, because React empties a form after its action. */
function Fields({ onSubmit, error, children }: FieldsProps) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(new FormData(event.currentTarget));
      }}
      className="space-y-4"
    >
      {children}
      <p role="alert" className="font-medium text-khata">
        {error}
      </p>
    </form>
  );
}

type FieldProps = { label: string; hint?: string } & React.ComponentProps<"input">;

function Field({ label, hint, ...input }: FieldProps) {
  return (
    <label className="block font-medium">
      {label}
      <input required {...input} className="khata-input mt-1" />
      {hint && <span className="mt-1 block text-sm font-normal text-ink/70">{hint}</span>}
    </label>
  );
}

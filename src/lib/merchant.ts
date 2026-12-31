import "server-only";
import type { Language, Site } from "@prisma/client";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import type { PlatformError } from "@/i18n/platform";
import { decrypt, encrypt, randomToken, sha256 } from "./crypto";
import { db } from "./db";
import { callAsMerchant, ErpError } from "./erp";

const isProduction = process.env.NODE_ENV === "production";
/**
 * Merchants run their own scripts on their shop's subdomain, and a subdomain can set cookies for
 * the whole domain. Browsers refuse that for names with `__Host-`, so no shop can plant its own
 * session here and make another merchant work in the wrong account.
 */
const SESSION_COOKIE = isProduction ? "__Host-session" : "session";
/** Clears the cookie first: `/login` sends signed-in merchants back to the dashboard. */
const SESSION_ENDED = "/session-ended";
export const PLATFORM_LANGUAGE_COOKIE = "lang";

export type Merchant = { businessId: string; userName: string; token: string };

type ErpClient = { client_id: string; revoked_at: string | null };

const claimsSchema = z.object({
  businessId: z.string().min(1),
  username: z.string().nullish(),
  phone: z.string().nullish(),
  exp: z.number(),
});

/**
 * Starts a dashboard session with an ERP access token from the merchant's browser.
 *
 * @throws {ErpError} When the ERP rejects the token or the user may not manage websites.
 */
export async function startSession(token: string): Promise<void> {
  // The ERP checks the signature and permission; only then can the content be trusted
  await callAsMerchant<ErpClient[]>(token, "GET", "/v1/api-clients");
  const claims = claimsSchema.parse(
    JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")),
  );
  const id = randomToken();
  const expiresAt = new Date(claims.exp * 1000);
  await db().session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db().session.create({
    data: {
      id: sha256(id),
      businessId: claims.businessId,
      userName: claims.username || claims.phone || "",
      erpToken: encrypt(token),
      expiresAt,
    },
  });
  (await cookies()).set(SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const id = store.get(SESSION_COOKIE)?.value;
  if (id) await db().session.deleteMany({ where: { id: sha256(id) } });
  // Browsers ignore a change to a `__Host-` cookie that is not marked as secure
  store.delete({ name: SESSION_COOKIE, secure: isProduction });
}

export const findMerchant = cache(async (): Promise<Merchant | null> => {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = id && (await db().session.findUnique({ where: { id: sha256(id) } }));
  if (!session || session.expiresAt < new Date()) return null;
  return {
    businessId: session.businessId,
    userName: session.userName,
    token: decrypt(session.erpToken),
  };
});

export async function requireMerchant(): Promise<Merchant> {
  return (await findMerchant()) ?? redirect("/login");
}

/**
 * Lists the sites this user may manage. The ERP decides on every request, so a user who loses
 * the permission, or a website that is disconnected in the ERP, disappears here at once.
 */
export const getMySites = cache(async (): Promise<Site[]> => {
  const { token, businessId } = await requireMerchant();
  const clients = await callAsMerchant<ErpClient[]>(token, "GET", "/v1/api-clients").catch(
    (error) => {
      if (error instanceof ErpError && error.status === 401) redirect(SESSION_ENDED);
      throw error;
    },
  );
  const allowed = clients.filter((client) => !client.revoked_at).map(({ client_id }) => client_id);
  return db().site.findMany({
    where: { businessId, clientId: { in: allowed } },
    orderBy: { createdAt: "asc" },
  });
});

/** The single check that a site belongs to the signed-in merchant. */
export async function getMySite(id: string): Promise<Site> {
  return (await getMySites()).find((site) => site.id === id) ?? notFound();
}

/**
 * Like `getMySite`, for changes. Seeing websites and changing them are separate permissions in
 * the ERP; renaming the client to its own name asks the ERP whether the user has the second.
 *
 * @throws {ErpError} When the user may not change it.
 */
export async function getEditableSite(id: string, name?: string): Promise<Site> {
  const [site, { token }] = await Promise.all([getMySite(id), requireMerchant()]);
  await callAsMerchant(token, "PATCH", `/v1/api-clients/${site.clientId}`, {
    name: name ?? site.name,
  });
  return site;
}

export const getPlatformLanguage = cache(async (): Promise<Language> =>
  (await cookies()).get(PLATFORM_LANGUAGE_COOKIE)?.value === "en" ? "en" : "bn",
);

/** Turns a failed ERP call into a text for the merchant. */
export function toPlatformError(error: unknown): PlatformError {
  if (!(error instanceof ErpError)) throw error;
  if (error.status === 401) redirect(SESSION_ENDED);
  if (error.status === 403) return "permission";
  return error.isTemporary ? "unavailable" : "refused";
}

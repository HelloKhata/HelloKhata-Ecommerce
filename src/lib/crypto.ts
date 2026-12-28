import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { env } from "./env";

const key = () => Buffer.from(env().APP_KEY, "base64");

/** Encrypts a value for the database with AES-256-GCM. */
export function encrypt(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

export function decrypt(value: string): string {
  const bytes = Buffer.from(value, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key(), bytes.subarray(0, 12));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8");
}

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export const randomToken = () => randomBytes(32).toString("base64url");

const PREVIEW_MS = 60 * 60 * 1000;

const signPreview = (siteId: string, endsAt: string) =>
  createHmac("sha256", key()).update(`preview:${siteId}:${endsAt}`).digest("base64url");

/** Lets whoever holds it see a site's draft design for an hour. */
export function createPreviewToken(siteId: string): string {
  const endsAt = String(Date.now() + PREVIEW_MS);
  return `${endsAt}.${signPreview(siteId, endsAt)}`;
}

export function isPreviewToken(siteId: string, token: string | undefined): boolean {
  const [endsAt, signature] = token?.split(".") ?? [];
  if (!endsAt || !signature || !(Number(endsAt) > Date.now())) return false;
  const expected = Buffer.from(signPreview(siteId, endsAt));
  const actual = Buffer.from(signature);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

import { z } from "zod";
import type { PlatformError } from "@/i18n/platform";
import { env } from "@/lib/env";
import { ErpError, exchangeShopCode } from "@/lib/erp";
import { isFromErp } from "@/lib/hosts";
import { endSession, startSession } from "@/lib/merchant";

/** `redirect()` would answer with 307, which makes the browser repeat the POST. */
const goTo = (path: string) => new Response(null, { status: 303, headers: { Location: path } });

const fail = (error: PlatformError) => goTo(`/login?error=${error}`);

/**
 * Signs in a merchant who clicked the shop button in the ERP. The ERP's page posts a one-time
 * code here, so no token or code ends up in an address, a log or the browser history.
 */
export async function POST(request: Request) {
  // Another website could post its own code here and make a merchant work in the wrong account
  const { ERP_APP_URL, ROOT_DOMAIN } = env();
  if (!isFromErp(request.headers.get("origin"), ERP_APP_URL, ROOT_DOMAIN)) return fail("connect");

  // Whoever used this browser before must not stay signed in, even if the code is refused
  await endSession();
  const form = await request.formData().catch(() => null);
  const code = z.string().max(100).safeParse(form?.get("code"));
  if (!code.success) return fail("connect");
  try {
    await startSession(await exchangeShopCode(code.data));
  } catch (error) {
    if (!(error instanceof ErpError)) throw error;
    if (error.status === 403) return fail("permission");
    return fail(error.isTemporary ? "unavailable" : "connect");
  }
  return goTo("/dashboard");
}

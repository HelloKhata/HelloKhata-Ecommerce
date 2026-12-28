import "server-only";
import { randomUUID } from "node:crypto";
import { Prisma, type Language } from "@prisma/client";
import { getPlatformText, type PlatformError } from "@/i18n/platform";
import { syncCatalog } from "./catalog";
import { encrypt } from "./crypto";
import { db } from "./db";
import { DEFAULT_DESIGN, type DeliveryZone } from "./design";
import { callAsMerchant, callAsSite, ErpError } from "./erp";
import { toPlatformError, type Merchant } from "./merchant";
import { env } from "./env";
import { shopUrl } from "./hosts";

type NewSite = { name: string; slug: string; branchId: string; language: Language };

/** Usual delivery fees in Bangladesh, as a starting point. */
const DEFAULT_FEES = [60, 120];

/**
 * Creates a website: gets it access to the ERP, registers its store and copies the products.
 * The merchant never sees the client secret.
 */
export async function createSite(
  merchant: Merchant,
  input: NewSite,
): Promise<{ id: string } | { error: PlatformError }> {
  // Step 1: Refuse a taken address before anything is created in the ERP
  if (await db().site.findUnique({ where: { slug: input.slug } })) return { error: "slugTaken" };

  // Step 2: Create access for one branch. The ERP checks that this user may do that
  let client: { client_id: string; client_secret: string };
  let currency: string;
  try {
    ({ currency } = await callAsMerchant<{ currency: string }>(
      merchant.token,
      "GET",
      "/settings/profile/business",
    ));
    client = await callAsMerchant(merchant.token, "POST", "/v1/api-clients", {
      name: input.name,
      branch_id: input.branchId,
    });
  } catch (error) {
    return { error: toPlatformError(error) };
  }

  try {
    // Step 3: Register the store and save the site
    const address = shopUrl(input.slug, env().ROOT_DOMAIN);
    const credentials = {
      clientId: client.client_id,
      clientSecret: encrypt(client.client_secret),
    };
    const { data: store } = await callAsSite<{ store_id: string }>(credentials, "POST", "/stores", {
      external_store_id: input.slug,
      name: input.name,
      currency,
      // The ERP accepts no localhost address, which is all there is in development
      ...(address.startsWith("https") && { website_url: address }),
    });
    const zones: DeliveryZone[] = getPlatformText(input.language).defaultZones.map(
      (name, index) => ({ id: randomUUID(), name, fee: DEFAULT_FEES[index] }),
    );
    const site = await db().site.create({
      data: {
        ...input,
        ...credentials,
        businessId: merchant.businessId,
        currency,
        storeId: store.store_id,
        draft: DEFAULT_DESIGN,
        deliveryZones: zones,
      },
    });

    // Step 4: Copy the products. If this fails, the first visit tries again
    await syncCatalog(site).catch((error) => {
      if (!(error instanceof ErpError)) throw error;
      console.error(`First sync of ${site.slug}:`, error.message);
    });
    return { id: site.id };
  } catch (error) {
    // Without a saved site the access is useless, so it must not stay open
    await callAsMerchant(merchant.token, "DELETE", `/v1/api-clients/${client.client_id}`).catch(
      (failure) => console.error(`Client ${client.client_id} was not removed:`, failure),
    );
    // Two merchants chose the same address at the same moment
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
      return { error: "slugTaken" };
    return { error: toPlatformError(error) };
  }
}

import { redirect } from "next/navigation";
import { createPreviewToken } from "@/lib/crypto";
import { env } from "@/lib/env";
import { shopUrl } from "@/lib/hosts";
import { getMySite } from "@/lib/merchant";

/** Opens the shop with the draft design. The token proves to the shop's domain who asked. */
export async function GET(_: Request, { params }: RouteContext<"/dashboard/[id]/preview">) {
  const site = await getMySite((await params).id);
  redirect(`${shopUrl(site.slug, env().ROOT_DOMAIN)}/preview?token=${createPreviewToken(site.id)}`);
}

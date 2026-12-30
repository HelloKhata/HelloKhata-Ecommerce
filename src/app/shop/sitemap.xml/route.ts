import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { shopUrl } from "@/lib/hosts";
import { listPolicies, readPolicies } from "@/lib/policies";
import { findSite } from "@/lib/shop";

/** Most addresses a sitemap may contain. */
const LIMIT = 50_000;

export async function GET() {
  const site = await findSite();
  if (!site?.live) return new Response(null, { status: 404 });
  const root = shopUrl(site.slug, env().ROOT_DOMAIN);
  const policies = listPolicies(readPolicies(site.policies));
  const products = await db().product.findMany({
    where: { siteId: site.id, isShown: true },
    select: { sku: true },
    orderBy: { sku: "asc" },
    take: LIMIT - 2 - policies.length,
  });
  // encodeURIComponent leaves ' as it is, which is allowed here; & and < are encoded
  const urls = [
    "",
    "/products",
    ...policies.map((id) => `/policies/${id}`),
    ...products.map(({ sku }) => `/products/${encodeURIComponent(sku)}`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((path) => `<url><loc>${root}${path}</loc></url>`).join("\n")}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml" } });
}

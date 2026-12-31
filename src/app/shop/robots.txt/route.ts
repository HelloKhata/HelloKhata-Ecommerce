import { env } from "@/lib/env";
import { shopUrl } from "@/lib/hosts";
import { findSite } from "@/lib/shop";

export async function GET() {
  const site = await findSite();
  const text = site?.live
    ? `User-agent: *\nDisallow: /cart\nDisallow: /checkout\nDisallow: /order/\nDisallow: /wishlist\nSitemap: ${shopUrl(site.slug, env().ROOT_DOMAIN)}/sitemap.xml\n`
    : "User-agent: *\nDisallow: /\n";
  return new Response(text, { headers: { "Content-Type": "text/plain" } });
}

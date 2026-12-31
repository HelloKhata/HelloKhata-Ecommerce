import "server-only";
import type { Language, Site } from "@prisma/client";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getShopText, type ShopText } from "@/i18n/shop";
import { readCart } from "./cart-cookie";
import { findCategories, refreshCatalog, type Category } from "./catalog";
import { isPreviewToken } from "./crypto";
import { db } from "./db";
import { DEFAULT_DESIGN, designSchema, type DeliveryZone, type Design } from "./design";
import { env } from "./env";
import { parseHost, shopUrl } from "./hosts";
import { listPolicies, readPolicies, type PolicyId } from "./policies";
import { readWishlist } from "./wishlist";

export const PREVIEW_COOKIE = "preview";
export const LANGUAGE_COOKIE = "lang";

/** What themes and pages need to show a shop. Holds no secrets. */
export type Shop = {
  id: string;
  /** Public address, without a slash at the end */
  url: string;
  name: string;
  currency: string;
  lang: Language;
  t: ShopText;
  design: Design;
  /** Policy pages that exist */
  policies: PolicyId[];
  isPreview: boolean;
  categories: Category[];
  cartCount: number;
  /** SKUs the visitor saved */
  wishlist: string[];
};

/** Finds the site of the current domain. Always from the domain, never from what a visitor sends. */
export const findSite = cache(async (): Promise<Site | null> => {
  const host = parseHost((await headers()).get("host"), env().ROOT_DOMAIN);
  if (host.kind !== "shop") return null;
  return db().site.findUnique({ where: { slug: host.slug } });
});

export const getSite = async (): Promise<Site> => (await findSite()) ?? notFound();

/** Adds defaults for settings that did not exist yet when the design was saved. */
export function readDesign(saved: unknown): Design {
  const merged = { ...DEFAULT_DESIGN, ...(saved as object | null) };
  return designSchema.catch(DEFAULT_DESIGN).parse(merged);
}

export const readZones = (site: Site) => site.deliveryZones as DeliveryZone[];

export const isPreview = cache(async () =>
  isPreviewToken((await getSite()).id, (await cookies()).get(PREVIEW_COOKIE)?.value),
);

export const getLanguage = cache(async (): Promise<Language> => {
  const chosen = (await cookies()).get(LANGUAGE_COOKIE)?.value;
  return chosen === "bn" || chosen === "en" ? chosen : (await getSite()).language;
});

/** Loads the shop, or null when it is not published and the visitor has no preview link. */
export const getShop = cache(async (): Promise<Shop | null> => {
  const [site, preview, lang] = await Promise.all([getSite(), isPreview(), getLanguage()]);
  const saved = preview ? site.draft : site.live;
  if (!saved) return null;
  await refreshCatalog(site);
  const [categories, cart, wishlist] = await Promise.all([
    findCategories(site.id),
    readCart(),
    readWishlist(site.id),
  ]);
  return {
    id: site.id,
    url: shopUrl(site.slug, env().ROOT_DOMAIN),
    name: site.name,
    currency: site.currency,
    lang,
    t: getShopText(lang),
    design: readDesign(saved),
    policies: listPolicies(readPolicies(site.policies)),
    isPreview: preview,
    categories,
    cartCount: cart.length,
    wishlist,
  };
});

/** For pages below the layout, which already shows "opening soon" for an unpublished shop. */
export async function requireShop(): Promise<Shop> {
  return (await getShop()) ?? notFound();
}

export const categoryName = (category: Category, lang: Language) =>
  (lang === "bn" && category.nameBn) || category.name;

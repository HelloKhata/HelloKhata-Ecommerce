import "server-only";
import { Prisma, type Site } from "@prisma/client";
import { after } from "next/server";
import { db } from "./db";
import { callAsSite, ErpError, type ErpProduct } from "./erp";

const CHECK_EVERY_MS = 60_000;
/** Beyond this age a visitor waits for the sync instead of seeing old prices. */
const TOO_OLD_MS = 15 * 60_000;
/** Changes saved while the previous sync was running, or with a slightly different clock. */
const OVERLAP_MS = 5 * 60_000;
export const PAGE_SIZE = 24;
const CHOICES_PAGE_SIZE = 50;

/**
 * Copies products that changed in the ERP since the last sync, or all of them the first time.
 * Whether a product is shown in the shop is the merchant's choice and stays as it is.
 */
export async function syncCatalog(site: Site): Promise<void> {
  const startedAt = new Date();
  const since = site.catalogSyncedAt
    ? `&updated_since=${new Date(site.catalogSyncedAt.getTime() - OVERLAP_MS).toISOString()}`
    : "";
  for (let page = 1; ; page++) {
    const { data, meta } = await callAsSite<ErpProduct[]>(
      site,
      "GET",
      `/products?page=${page}&limit=100${since}`,
    );
    await db().$transaction(data.map((product) => saveProduct(site.id, product)));
    if (page >= meta.total_pages) break;
  }
  await db().site.update({ where: { id: site.id }, data: { catalogSyncedAt: startedAt } });
}

function saveProduct(siteId: string, product: ErpProduct) {
  if (product.deleted) return db().product.deleteMany({ where: { siteId, sku: product.sku } });
  const { sku } = product;
  const data = {
    name: product.name,
    description: product.description,
    brand: product.brand,
    categoryId: product.category?.category_id ?? null,
    categoryName: product.category?.name ?? null,
    categoryNameBn: product.category?.name_bn ?? null,
    unit: product.unit?.symbol ?? null,
    allowDecimal: product.unit?.allow_decimal ?? false,
    price: product.price,
    taxRate: product.tax_rate,
    stock: product.stock,
    image: product.images[0] ?? null,
    erpUpdatedAt: new Date(product.updated_at),
  };
  return db().product.upsert({
    where: { siteId_sku: { siteId, sku } },
    update: data,
    create: { ...data, siteId, sku },
  });
}

/**
 * Keeps the copy fresh while people visit the shop. Usually the sync runs after the page has
 * been sent, so nobody waits for it.
 */
export async function refreshCatalog(site: Site): Promise<void> {
  const now = Date.now();
  if (site.catalogCheckedAt && now - site.catalogCheckedAt.getTime() < CHECK_EVERY_MS) return;
  // Of many simultaneous visitors, only the one whose update succeeds starts the sync
  const { count } = await db().site.updateMany({
    where: { id: site.id, catalogCheckedAt: site.catalogCheckedAt },
    data: { catalogCheckedAt: new Date(now) },
  });
  if (count === 0) return;
  const sync = () =>
    syncCatalog(site).catch((error) => {
      if (!(error instanceof ErpError)) throw error;
      // The old copy stays usable, and the next visitor after a minute tries again
      console.error(`Catalogue of ${site.slug} was not updated:`, error.message);
    });
  if (!site.catalogSyncedAt || now - site.catalogSyncedAt.getTime() > TOO_OLD_MS) await sync();
  else after(sync);
}

export const SORTS = ["name", "price-low", "price-high"] as const;
export type Sort = (typeof SORTS)[number];

const ORDER: Record<Sort, Prisma.ProductOrderByWithRelationInput> = {
  name: { name: "asc" },
  "price-low": { price: "asc" },
  "price-high": { price: "desc" },
};

export type ProductFilter = { search: string; categoryId: string; sort: Sort; page: number };

function matching(
  siteId: string,
  { search, categoryId }: Pick<ProductFilter, "search" | "categoryId">,
): Prisma.ProductWhereInput {
  const contains = {
    // Prisma passes % and _ on as wildcards
    contains: search.replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive" as const,
  };
  return {
    siteId,
    ...(categoryId && { categoryId }),
    ...(search && { OR: [{ name: contains }, { brand: contains }, { sku: contains }] }),
  };
}

/** Products that customers see. */
export async function findProducts(siteId: string, filter: ProductFilter) {
  const where = { ...matching(siteId, filter), isShown: true };
  const [products, total] = await Promise.all([
    db().product.findMany({
      where,
      orderBy: [ORDER[filter.sort], { id: "asc" }],
      skip: (filter.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db().product.count({ where }),
  ]);
  return { products, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Products for the home page or next to a product: available ones with a picture first. */
export async function findHighlights(
  siteId: string,
  take: number,
  like?: { id: string; categoryId: string | null },
) {
  const where: Prisma.ProductWhereInput = {
    siteId,
    isShown: true,
    stock: { gt: 0 },
    ...(like && { id: { not: like.id }, categoryId: like.categoryId }),
  };
  return db().product.findMany({
    where,
    orderBy: [{ image: { sort: "asc", nulls: "last" } }, { erpUpdatedAt: "desc" }, { id: "asc" }],
    take,
  });
}

export const findProduct = (siteId: string, sku: string) =>
  db().product.findUnique({ where: { siteId_sku: { siteId, sku }, isShown: true } });

export type Category = { id: string; name: string; nameBn: string | null };

/** Categories of the products that customers see, or with `all` of every product. */
export async function findCategories(siteId: string, all = false): Promise<Category[]> {
  const rows = await db().product.findMany({
    where: { siteId, categoryId: { not: null }, ...(!all && { isShown: true }) },
    distinct: ["categoryId"],
    orderBy: [{ categoryId: "asc" }, { erpUpdatedAt: "desc" }],
    select: { categoryId: true, categoryName: true, categoryNameBn: true },
  });
  return rows
    .map((row) => ({ id: row.categoryId!, name: row.categoryName!, nameBn: row.categoryNameBn }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export const VISIBILITIES = ["all", "shown", "hidden"] as const;
export type Visibility = (typeof VISIBILITIES)[number];

/** What the merchant filters by when choosing products. */
export type ChoiceFilter = Pick<ProductFilter, "search" | "categoryId"> & {
  visibility: Visibility;
};

const choosable = (siteId: string, filter: ChoiceFilter): Prisma.ProductWhereInput => ({
  ...matching(siteId, filter),
  ...(filter.visibility !== "all" && { isShown: filter.visibility === "shown" }),
});

/** All products of the online branch, for the merchant to choose from. */
export async function findChoices(siteId: string, filter: ChoiceFilter, page: number) {
  const where = choosable(siteId, filter);
  const [products, total] = await Promise.all([
    db().product.findMany({
      where,
      orderBy: [{ name: "asc" }, { id: "asc" }],
      skip: (page - 1) * CHOICES_PAGE_SIZE,
      take: CHOICES_PAGE_SIZE,
    }),
    db().product.count({ where }),
  ]);
  return { products, total, pages: Math.max(1, Math.ceil(total / CHOICES_PAGE_SIZE)) };
}

/** Shows or hides one product, or every product that matches a filter. */
export async function setShown(
  siteId: string,
  target: { productId: string } | ChoiceFilter,
  isShown: boolean,
): Promise<void> {
  await db().product.updateMany({
    where: "productId" in target ? { siteId, id: target.productId } : choosable(siteId, target),
    data: { isShown },
  });
}

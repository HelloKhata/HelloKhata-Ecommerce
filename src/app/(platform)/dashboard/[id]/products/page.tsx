import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ShowAllButton, SyncButton } from "@/components/platform/action-button";
import { ProductChoice } from "@/components/platform/product-choice";
import { ProductImage } from "@/components/shop/product-image";
import { formatMoney, formatNumber } from "@/i18n/format";
import { getPlatformText } from "@/i18n/platform";
import { fill } from "@/i18n/shop";
import {
  findCategories,
  findChoices,
  refreshCatalog,
  VISIBILITIES,
  type ChoiceFilter,
} from "@/lib/catalog";
import { getMySite, getPlatformLanguage } from "@/lib/merchant";
import { categoryName } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getPlatformText(await getPlatformLanguage()).products };
}

export default async function ChooseProductsPage({
  params,
  searchParams,
}: PageProps<"/dashboard/[id]/products">) {
  const [site, lang, query] = await Promise.all([
    getMySite((await params).id),
    getPlatformLanguage(),
    searchParams,
  ]);
  const t = getPlatformText(lang);
  const read = (name: string) => {
    const value = query[name];
    return typeof value === "string" ? value : "";
  };
  const filter: ChoiceFilter = {
    search: read("q").trim().slice(0, 80),
    categoryId: read("category").slice(0, 60),
    visibility: VISIBILITIES.find((value) => value === read("show")) ?? "all",
  };
  const page = Math.min(10_000, Math.max(1, Math.trunc(Number(read("page"))) || 1));

  // An unpublished shop has no visitors who would keep the copy fresh
  await refreshCatalog(site);
  const [{ products, total, pages }, categories] = await Promise.all([
    findChoices(site.id, filter, page),
    findCategories(site.id, true),
  ]);
  const isFiltered = Boolean(filter.search || filter.categoryId || filter.visibility !== "all");
  const pageLink = (number: number) =>
    `?${new URLSearchParams({
      q: filter.search,
      category: filter.categoryId,
      show: filter.visibility,
      page: String(number),
    })}`;
  const link = "min-h-11 font-semibold underline underline-offset-4";

  return (
    <>
      <p className="mb-6 max-w-prose">{t.chooseHint}</p>
      <Form
        action=""
        // Shows the values of the address again after "back"
        key={JSON.stringify(filter)}
        className="grid gap-4 rounded-lg bg-white p-5 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto] lg:items-end"
      >
        <label className="block font-medium">
          {t.search}
          <input
            type="search"
            name="q"
            defaultValue={filter.search}
            placeholder={t.searchHint}
            maxLength={80}
            className="khata-input mt-1 h-11"
          />
        </label>
        <label className="block font-medium">
          {t.category}
          <select
            name="category"
            defaultValue={filter.categoryId}
            className="khata-input mt-1 h-11"
          >
            <option value="">{t.allCategories}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {categoryName(category, lang)}
              </option>
            ))}
          </select>
        </label>
        <label className="block font-medium">
          {t.onWebsite}
          <select name="show" defaultValue={filter.visibility} className="khata-input mt-1 h-11">
            {VISIBILITIES.map((value) => (
              <option key={value} value={value}>
                {t.visibility[value]}
              </option>
            ))}
          </select>
        </label>
        <button className="khata-button">{t.filter}</button>
      </Form>

      {total === 0 ? (
        <p className="mt-6 max-w-prose">{isFiltered ? t.noneFound : t.noProductsHint}</p>
      ) : (
        <>
          <div className="mt-6 mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold">{fill(t.found, { count: formatNumber(total, lang) })}</p>
            <div className="flex flex-wrap gap-2">
              {[true, false].map((isShown) => (
                <ShowAllButton
                  key={String(isShown)}
                  siteId={site.id}
                  lang={lang}
                  filter={filter}
                  count={total}
                  isShown={isShown}
                />
              ))}
            </div>
          </div>
          <ul className="divide-y divide-rule overflow-hidden rounded-lg bg-white">
            {products.map((product) => (
              <li key={product.id}>
                <ProductChoice
                  siteId={site.id}
                  productId={product.id}
                  lang={lang}
                  isShown={product.isShown}
                >
                  {product.image ? (
                    <ProductImage
                      product={product}
                      sizes="48px"
                      className="size-12 shrink-0 rounded-md"
                    />
                  ) : (
                    <span className="size-12 shrink-0 rounded-md bg-page" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold break-words">{product.name}</span>
                    <span className="block text-sm text-ink/70">
                      {product.sku} ·{" "}
                      {product.stock > 0
                        ? fill(t.inStock, { count: formatNumber(product.stock, lang) })
                        : t.soldOut}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold">
                    {formatMoney(product.price, site.currency, lang)}
                  </span>
                </ProductChoice>
              </li>
            ))}
          </ul>
        </>
      )}
      {pages > 1 && (
        <nav className="mt-6 flex justify-between">
          {page > 1 ? (
            <Link href={pageLink(page - 1)} className={link}>
              {t.previous}
            </Link>
          ) : (
            <span />
          )}
          {page < pages && (
            <Link href={pageLink(page + 1)} className={link}>
              {t.next}
            </Link>
          )}
        </nav>
      )}
      <div className="mt-6">
        <SyncButton siteId={site.id} lang={lang} />
      </div>
    </>
  );
}

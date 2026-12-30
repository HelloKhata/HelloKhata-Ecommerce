import type { Metadata } from "next";
import { listUrl } from "@/components/shop/parts";
import { findProducts, SORTS, type ProductFilter } from "@/lib/catalog";
import { categoryName, requireShop } from "@/lib/shop";
import { THEMES } from "@/themes";

type Props = PageProps<"/shop/products">;

async function readFilter(searchParams: Props["searchParams"]): Promise<ProductFilter> {
  const query = await searchParams;
  const read = (name: string) => {
    const value = query[name];
    return typeof value === "string" ? value : "";
  };
  return {
    search: read("q").trim().slice(0, 80),
    categoryId: read("category").slice(0, 60),
    sort: SORTS.find((sort) => sort === read("sort")) ?? "name",
    page: Math.min(10_000, Math.max(1, Math.trunc(Number(read("page"))) || 1)),
  };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [shop, filter] = await Promise.all([requireShop(), readFilter(searchParams)]);
  const category = shop.categories.find(({ id }) => id === filter.categoryId);
  return {
    title: category ? categoryName(category, shop.lang) : shop.t.allProducts,
    // The same products in another order are not another page for Google
    alternates: { canonical: listUrl({ ...filter, sort: "name" }) },
    ...(filter.search && { robots: { index: false } }),
  };
}

export default async function ProductsPage({ searchParams }: Props) {
  const [shop, filter] = await Promise.all([requireShop(), readFilter(searchParams)]);
  const { products, pages } = await findProducts(shop.id, filter);
  const { ProductList } = THEMES[shop.design.theme];
  return (
    <ProductList
      shop={shop}
      products={products}
      filter={filter}
      category={shop.categories.find(({ id }) => id === filter.categoryId)}
      pages={pages}
    />
  );
}

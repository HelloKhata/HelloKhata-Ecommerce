import type { Product } from "@prisma/client";
import type { ReactNode } from "react";
import type { Category, ProductFilter } from "@/lib/catalog";
import type { Shop } from "@/lib/shop";

export type LayoutProps = { shop: Shop; children: ReactNode };

export type HomeProps = { shop: Shop; products: Product[] };

export type ProductListProps = {
  shop: Shop;
  products: Product[];
  filter: ProductFilter;
  category: Category | undefined;
  pages: number;
};

export type ProductPageProps = { shop: Shop; product: Product; related: Product[] };

/**
 * A theme only decides how pages look. Prices, cart, checkout and order tracking are shared
 * code outside the themes, so a theme cannot break them.
 *
 * To add one: create a folder with these four components, add its ID to `THEME_IDS`, register
 * it in `themes/index.ts` and describe it in `i18n/platform.ts`.
 */
export type Theme = {
  /** Corner radius of buttons and fields on shared pages */
  radius: string;
  Layout: (props: LayoutProps) => ReactNode;
  Home: (props: HomeProps) => ReactNode;
  ProductList: (props: ProductListProps) => ReactNode;
  ProductPage: (props: ProductPageProps) => ReactNode;
};

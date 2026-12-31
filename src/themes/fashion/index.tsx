import type { Product } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";
import { AddToCart } from "@/components/shop/add-to-cart";
import {
  CartLink,
  ContactDetails,
  LanguageSwitch,
  listUrl,
  Logo,
  NoProducts,
  Pagination,
  PolicyLinks,
  SearchForm,
  SortLinks,
} from "@/components/shop/parts";
import { Price, PriceNote, StockNote } from "@/components/shop/price";
import { ProductImage } from "@/components/shop/product-image";
import { AskAboutProduct } from "@/components/shop/whatsapp";
import { WishButton, WishlistLink } from "@/components/shop/wishlist";
import type { SectionId } from "@/lib/design";
import { categoryName, type Shop } from "@/lib/shop";
import type { HomeProps, LayoutProps, ProductListProps, ProductPageProps, Theme } from "../types";

/** Fashion: a lookbook. Tall pictures fill the page, and text stays out of the way. */

const EDGE = "px-4 md:px-10";

function Layout({ shop, children }: LayoutProps) {
  const { t, design, lang } = shop;
  return (
    <div className="flex min-h-dvh flex-col bg-white text-neutral-950">
      {design.announcement && (
        <p className={`${EDGE} border-b border-neutral-200 py-2 text-center text-sm`}>
          {design.announcement}
        </p>
      )}
      <header className={`${EDGE} relative grid grid-cols-[1fr_auto_1fr] items-center py-4`}>
        <details className="group">
          <summary className="inline-flex min-h-11 list-none items-center underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
            {t.menu}
          </summary>
          <div
            className={`${EDGE} absolute inset-x-0 top-full z-20 grid gap-8 border-b border-neutral-950 bg-white py-8 md:grid-cols-2`}
          >
            <nav aria-label={t.categories} className="flex flex-col gap-2 text-2xl md:text-3xl">
              <Link href="/products" className="hover:text-primary">
                {t.allProducts}
              </Link>
              {shop.categories.map((category) => (
                <Link
                  key={category.id}
                  href={listUrl({ categoryId: category.id })}
                  className="hover:text-primary"
                >
                  {categoryName(category, lang)}
                </Link>
              ))}
            </nav>
            <div className="max-w-md space-y-4">
              <SearchForm shop={shop} />
              <Link href="/track" className="block underline underline-offset-4">
                {t.trackOrder}
              </Link>
            </div>
          </div>
        </details>
        <Logo
          shop={shop}
          className="max-w-[45vw] text-center text-2xl leading-none font-semibold md:text-4xl"
        />
        <div className="flex items-center justify-end gap-5">
          <div className="hidden sm:block">
            <LanguageSwitch shop={shop} />
          </div>
          <WishlistLink count={shop.wishlist.length} />
          <CartLink shop={shop} />
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer
        className={`${EDGE} mt-24 grid gap-10 border-t border-neutral-950 py-12 md:grid-cols-[2fr_1fr_1fr]`}
      >
        <div>
          <p className="text-3xl font-semibold md:text-5xl">{shop.name}</p>
          <p className="mt-3 text-neutral-600">{design.tagline}</p>
        </div>
        <ContactDetails shop={shop} />
        <div>
          <Link href="/track" className="underline-offset-4 hover:underline">
            {t.trackOrder}
          </Link>
          <PolicyLinks shop={shop} />
          <LanguageSwitch shop={shop} />
        </div>
      </footer>
    </div>
  );
}

function ProductCard({ shop, product }: { shop: Shop; product: Product }) {
  return (
    <div className="relative">
      <Link href={`/products/${encodeURIComponent(product.sku)}`} className="group block">
        <ProductImage
          product={product}
          sizes="(min-width: 768px) 33vw, 50vw"
          className="aspect-[3/4]"
        />
        <span className="mt-3 flex flex-col justify-between gap-x-4 px-1 md:flex-row">
          <span className="underline-offset-4 group-hover:underline">{product.name}</span>
          <span className="shrink-0 font-semibold">
            <Price shop={shop} product={product} />
          </span>
        </span>
        {product.stock <= 0 && (
          <span className="px-1 text-sm">
            <StockNote shop={shop} product={product} />
          </span>
        )}
      </Link>
      {/* Beside the link, because a button inside a link is not valid HTML */}
      <WishButton
        sku={product.sku}
        isWished={shop.wishlist.includes(product.sku)}
        className="absolute top-2 right-2"
      />
    </div>
  );
}

const Grid = ({ shop, products }: HomeProps) => (
  <div className="grid grid-cols-2 gap-x-1 gap-y-10 md:grid-cols-3">
    {products.map((product) => (
      <ProductCard key={product.id} shop={shop} product={product} />
    ))}
  </div>
);

function Home({ shop, products }: HomeProps) {
  const { t, design, lang } = shop;
  const { banner } = design;
  const sections: Record<SectionId, () => React.ReactNode> = {
    banner: () => (
      <section
        className={`${EDGE} relative flex min-h-[70svh] flex-col justify-end py-10 md:min-h-[80svh] ${
          banner.imageId ? "text-white" : "bg-tint"
        }`}
      >
        {banner.imageId && (
          <>
            <Image
              src={`/media/${banner.imageId}`}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            {/* Keeps the white text readable on a light picture */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-black/10" />
          </>
        )}
        <div className="relative">
          <h1 className="max-w-4xl text-5xl leading-[1.05] font-semibold text-balance md:text-8xl">
            {banner.title || shop.name}
          </h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link href="/products" className="shop-button px-8">
              {t.startShopping}
            </Link>
            <p className="max-w-md text-lg">{banner.text || design.tagline}</p>
          </div>
        </div>
      </section>
    ),
    categories: () =>
      shop.categories.length > 0 && (
        <section className={`${EDGE} pt-20`}>
          <h2 className="sr-only">{t.categories}</h2>
          <ul className="border-t border-neutral-950">
            {shop.categories.map((category) => (
              <li key={category.id} className="border-b border-neutral-300">
                <Link
                  href={listUrl({ categoryId: category.id })}
                  className="block py-4 text-3xl font-semibold transition-colors hover:text-primary md:text-5xl"
                >
                  {categoryName(category, lang)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ),
    products: () => (
      <section className="pt-20">
        <h2 className={`${EDGE} mb-6 text-3xl font-semibold md:text-5xl`}>{t.products}</h2>
        <Grid shop={shop} products={products} />
        <p className="mt-12 text-center">
          <Link href="/products" className="text-lg underline underline-offset-8">
            {t.showAll}
          </Link>
        </p>
      </section>
    ),
    about: () =>
      design.about && (
        <section className={`${EDGE} grid gap-6 pt-24 md:grid-cols-[1fr_2fr]`}>
          <h2 className="font-semibold">{t.about}</h2>
          <p className="max-w-3xl text-xl leading-relaxed whitespace-pre-line md:text-2xl">
            {design.about}
          </p>
        </section>
      ),
  };
  return design.sections.map(({ id, visible }) => visible && <div key={id}>{sections[id]()}</div>);
}

function ProductList({ shop, products, filter, category, pages }: ProductListProps) {
  const { t, lang } = shop;
  return (
    <div className="pt-8">
      <div className={`${EDGE} mb-8`}>
        <h1 className="mb-4 text-4xl font-semibold md:text-7xl">
          {filter.search
            ? `“${filter.search}”`
            : category
              ? categoryName(category, lang)
              : t.allProducts}
        </h1>
        <SortLinks shop={shop} filter={filter} />
      </div>
      {products.length ? <Grid shop={shop} products={products} /> : <NoProducts shop={shop} />}
      <Pagination shop={shop} filter={filter} pages={pages} />
    </div>
  );
}

function ProductPage({ shop, product, related }: ProductPageProps) {
  const { lang, t } = shop;
  return (
    <>
      <div className="grid md:grid-cols-[3fr_2fr]">
        <ProductImage
          product={product}
          priority
          sizes="(min-width: 768px) 60vw, 100vw"
          className="aspect-[4/5]"
        />
        <div className={`${EDGE} py-8 md:sticky md:top-0 md:self-start md:py-16`}>
          {product.brand && <p className="mb-2">{product.brand}</p>}
          <h1 className="text-3xl leading-tight font-semibold text-balance md:text-5xl wrap-anywhere">
            {product.name}
          </h1>
          <p className="mt-4 text-2xl">
            <Price shop={shop} product={product} />
          </p>
          <p className="mb-6 text-sm text-neutral-600">
            <PriceNote shop={shop} product={product} />
          </p>
          <AddToCart
            sku={product.sku}
            lang={lang}
            stock={product.stock}
            allowDecimal={product.allowDecimal}
          />
          <p className="mt-2 text-sm">
            <StockNote shop={shop} product={product} />
          </p>
          <WishButton
            sku={product.sku}
            isWished={shop.wishlist.includes(product.sku)}
            withLabel
            className="mt-2"
          />
          <AskAboutProduct shop={shop} product={product} />
          {product.description && (
            <p className="mt-8 leading-relaxed whitespace-pre-line">{product.description}</p>
          )}
        </div>
      </div>
      {related.length > 0 && (
        <section className="pt-20">
          <h2 className={`${EDGE} mb-6 text-3xl font-semibold`}>{t.related}</h2>
          <Grid shop={shop} products={related} />
        </section>
      )}
    </>
  );
}

export const fashion: Theme = { radius: "0px", Layout, Home, ProductList, ProductPage };

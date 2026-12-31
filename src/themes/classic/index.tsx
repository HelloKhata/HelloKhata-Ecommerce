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

/** Classic: a well-organised shop floor. Search and categories come first. */

const CONTAINER = "mx-auto w-full max-w-6xl px-4";

function Layout({ shop, children }: LayoutProps) {
  const { t, design, lang } = shop;
  return (
    <div className="flex min-h-dvh flex-col bg-white text-neutral-900">
      {design.announcement && (
        <p className="bg-primary px-4 py-2 text-center text-sm text-on-primary">
          {design.announcement}
        </p>
      )}
      <header className="border-b border-neutral-200">
        <div className={`${CONTAINER} flex flex-wrap items-center gap-x-6 gap-y-2 py-3`}>
          <Logo shop={shop} className="mr-auto text-2xl leading-tight font-bold" />
          <SearchForm
            shop={shop}
            className="order-last w-full md:order-none md:max-w-md md:flex-1"
          />
          <div className="flex items-center gap-4 text-sm md:gap-5">
            <Link href="/track" className="hidden py-3 underline-offset-4 hover:underline sm:block">
              {t.trackOrder}
            </Link>
            <LanguageSwitch shop={shop} />
            <WishlistLink count={shop.wishlist.length} />
            <CartLink shop={shop} className="font-semibold" />
          </div>
        </div>
        <nav aria-label={t.categories} className="border-t border-neutral-200">
          <div className={`${CONTAINER} flex gap-6 overflow-x-auto text-sm whitespace-nowrap`}>
            <Link href="/products" className="py-3 font-semibold hover:text-primary">
              {t.allProducts}
            </Link>
            {shop.categories.map((category) => (
              <Link
                key={category.id}
                href={listUrl({ categoryId: category.id })}
                className="py-3 hover:text-primary"
              >
                {categoryName(category, lang)}
              </Link>
            ))}
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-16 border-t border-neutral-200 bg-neutral-50 py-10 text-sm">
        <div className={`${CONTAINER} grid gap-8 sm:grid-cols-3`}>
          <div>
            <p className="text-base font-bold">{shop.name}</p>
            <p className="mt-1 text-neutral-600">{design.tagline}</p>
          </div>
          <ContactDetails shop={shop} />
          <div>
            <Link href="/track" className="inline-block py-1 underline-offset-4 hover:underline">
              {t.trackOrder}
            </Link>
            <PolicyLinks shop={shop} />
          </div>
        </div>
      </footer>
    </div>
  );
}

function ProductCard({ shop, product }: { shop: Shop; product: Product }) {
  return (
    <div className="relative">
      <Link
        href={`/products/${encodeURIComponent(product.sku)}`}
        className="group flex h-full flex-col overflow-hidden rounded-shop border border-neutral-200 transition-colors hover:border-primary"
      >
        <ProductImage
          product={product}
          sizes="(min-width: 1024px) 270px, 50vw"
          className="aspect-square"
        />
        <span className="flex flex-1 flex-col p-3">
          <span className="line-clamp-2 font-medium group-hover:underline">{product.name}</span>
          <span className="mt-auto pt-2 text-lg font-bold">
            <Price shop={shop} product={product} />
          </span>
          <span className="text-xs text-neutral-600">
            {product.stock > 0 ? (
              <PriceNote shop={shop} product={product} />
            ) : (
              <StockNote shop={shop} product={product} />
            )}
          </span>
        </span>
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
  <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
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
      <section className="bg-primary text-on-primary">
        <div className={`${CONTAINER} grid items-center gap-8 py-10 md:grid-cols-2 md:py-14`}>
          <div>
            <h1 className="max-w-lg text-4xl leading-tight font-bold text-balance md:text-5xl">
              {banner.title || shop.name}
            </h1>
            {(banner.text || design.tagline) && (
              <p className="mt-3 max-w-md text-lg">{banner.text || design.tagline}</p>
            )}
            <Link
              href="/products"
              className="mt-6 inline-flex min-h-11 items-center rounded-shop bg-on-primary px-6 font-semibold text-primary"
            >
              {t.startShopping}
            </Link>
          </div>
          {banner.imageId && (
            <div className="relative aspect-[3/2] overflow-hidden rounded-shop">
              <Image
                src={`/media/${banner.imageId}`}
                alt=""
                fill
                priority
                sizes="(min-width: 768px) 560px, 100vw"
                className="object-cover"
              />
            </div>
          )}
        </div>
      </section>
    ),
    categories: () =>
      shop.categories.length > 0 && (
        <section className={`${CONTAINER} pt-12`}>
          <h2 className="mb-4 text-2xl font-bold">{t.categories}</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {shop.categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={listUrl({ categoryId: category.id })}
                  className="flex h-full min-h-16 items-center rounded-shop bg-tint px-4 py-3 font-semibold hover:underline"
                >
                  {categoryName(category, lang)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ),
    products: () => (
      <section className={`${CONTAINER} pt-12`}>
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="text-2xl font-bold">{t.products}</h2>
          <Link href="/products" className="font-semibold underline underline-offset-4">
            {t.showAll}
          </Link>
        </div>
        <Grid shop={shop} products={products} />
      </section>
    ),
    about: () =>
      design.about && (
        <section className={`${CONTAINER} pt-12`}>
          <h2 className="mb-3 text-2xl font-bold">{t.about}</h2>
          <p className="max-w-2xl leading-relaxed whitespace-pre-line">{design.about}</p>
        </section>
      ),
  };
  return design.sections.map(({ id, visible }) => visible && <div key={id}>{sections[id]()}</div>);
}

function ProductList({ shop, products, filter, category, pages }: ProductListProps) {
  const { t, lang } = shop;
  return (
    <div className={`${CONTAINER} pt-8`}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <h1 className="text-3xl font-bold">
          {filter.search
            ? `${t.searchResults} “${filter.search}”`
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
  const { t, lang } = shop;
  const category = shop.categories.find(({ id }) => id === product.categoryId);
  return (
    <div className={`${CONTAINER} pt-6`}>
      <nav className="mb-5 text-sm text-neutral-600">
        <Link href="/products" className="hover:underline">
          {t.allProducts}
        </Link>
        {category && (
          <>
            {" / "}
            <Link href={listUrl({ categoryId: category.id })} className="hover:underline">
              {categoryName(category, lang)}
            </Link>
          </>
        )}
      </nav>
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        <ProductImage
          product={product}
          priority
          sizes="(min-width: 768px) 540px, 100vw"
          className="aspect-square rounded-shop"
        />
        <div>
          <h1 className="text-3xl leading-tight font-bold text-balance wrap-anywhere">
            {product.name}
          </h1>
          <p className="mt-4 text-3xl font-bold">
            <Price shop={shop} product={product} />
          </p>
          <p className="mt-1 text-sm text-neutral-600">
            <PriceNote shop={shop} product={product} />
          </p>
          <p className="my-5 font-medium">
            <StockNote shop={shop} product={product} />
          </p>
          <AddToCart
            sku={product.sku}
            lang={lang}
            stock={product.stock}
            allowDecimal={product.allowDecimal}
          />
          <WishButton
            sku={product.sku}
            isWished={shop.wishlist.includes(product.sku)}
            withLabel
            className="mt-2"
          />
          <AskAboutProduct shop={shop} product={product} />
          {product.description && (
            <p className="mt-6 border-t border-neutral-200 pt-6 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          )}
          <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
            {product.brand && (
              <>
                <dt className="text-neutral-600">{t.brand}</dt>
                <dd>{product.brand}</dd>
              </>
            )}
            <dt className="text-neutral-600">{t.sku}</dt>
            <dd>{product.sku}</dd>
          </dl>
        </div>
      </div>
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-4 text-2xl font-bold">{t.related}</h2>
          <Grid shop={shop} products={related} />
        </section>
      )}
    </div>
  );
}

export const classic: Theme = { radius: "8px", Layout, Home, ProductList, ProductPage };

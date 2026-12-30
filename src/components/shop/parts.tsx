import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { setLanguage } from "@/app/shop/actions";
import { formatNumber } from "@/i18n/format";
import { SORTS, type ProductFilter } from "@/lib/catalog";
import type { Shop } from "@/lib/shop";

/** The shop's logo, or its name when there is none. */
export function Logo({ shop, className = "" }: { shop: Shop; className?: string }) {
  const { logoId } = shop.design;
  return (
    <Link href="/" className={className}>
      {logoId ? (
        <Image
          src={`/media/${logoId}`}
          alt={shop.name}
          width={200}
          height={56}
          loading="eager"
          className="h-12 w-auto max-w-48 object-contain"
        />
      ) : (
        shop.name
      )}
    </Link>
  );
}

export function SearchForm({ shop: { t }, className = "" }: { shop: Shop; className?: string }) {
  return (
    <Form action="/products" role="search" className={`flex ${className}`}>
      <input
        type="search"
        name="q"
        required
        maxLength={80}
        aria-label={t.searchPlaceholder}
        placeholder={t.searchPlaceholder}
        className="shop-input min-w-0 flex-1 rounded-r-none border-r-0"
      />
      <button className="shop-button rounded-l-none px-4">{t.search}</button>
    </Form>
  );
}

export function CartLink({ shop, className = "" }: { shop: Shop; className?: string }) {
  return (
    <Link href="/cart" className={`inline-flex min-h-11 items-center gap-2 ${className}`}>
      {shop.t.cart}
      <span className="min-w-6 rounded-full bg-primary px-1.5 text-center text-sm font-bold text-on-primary">
        {formatNumber(shop.cartCount, shop.lang)}
      </span>
    </Link>
  );
}

export function LanguageSwitch({ shop: { lang } }: { shop: Shop }) {
  const other = lang === "bn" ? "en" : "bn";
  return (
    <form action={setLanguage.bind(null, other)}>
      <button lang={other} className="min-h-11 underline-offset-4 hover:underline">
        {other === "bn" ? "বাংলা" : "English"}
      </button>
    </form>
  );
}

export function ContactDetails({ shop: { t, design } }: { shop: Shop }) {
  const { phone, email, address } = design.contact;
  if (!phone && !email && !address && !design.facebook && !design.instagram) return null;
  const link = "underline-offset-4 hover:underline";
  return (
    <address className="space-y-1 not-italic">
      <h2 className="mb-2 font-bold">{t.contact}</h2>
      {phone && (
        <p>
          <a href={`tel:${phone}`} className={link}>
            {phone}
          </a>
        </p>
      )}
      {email && (
        <p>
          <a href={`mailto:${email}`} className={link}>
            {email}
          </a>
        </p>
      )}
      {address && <p>{address}</p>}
      <p className="flex gap-4">
        {design.facebook && (
          <a href={design.facebook} rel="noopener" className={link}>
            Facebook
          </a>
        )}
        {design.instagram && (
          <a href={design.instagram} rel="noopener" className={link}>
            Instagram
          </a>
        )}
      </p>
    </address>
  );
}

export function PolicyLinks({ shop: { t, policies } }: { shop: Shop }) {
  if (policies.length === 0) return null;
  return (
    <nav aria-label={t.policies}>
      <ul>
        {policies.map((id) => (
          <li key={id}>
            <Link
              href={`/policies/${id}`}
              className="inline-block py-1 underline-offset-4 hover:underline"
            >
              {t.policyNames[id]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Address of the product list with some filters changed. */
export function listUrl(filter: Partial<ProductFilter>): string {
  const query = new URLSearchParams();
  if (filter.search) query.set("q", filter.search);
  if (filter.categoryId) query.set("category", filter.categoryId);
  if (filter.sort && filter.sort !== "name") query.set("sort", filter.sort);
  if (filter.page && filter.page > 1) query.set("page", String(filter.page));
  return query.size ? `/products?${query}` : "/products";
}

type FilterProps = { shop: Shop; filter: ProductFilter };

export function SortLinks({ shop: { t }, filter }: FilterProps) {
  const labels = { name: t.sortName, "price-low": t.sortPriceLow, "price-high": t.sortPriceHigh };
  return (
    <nav aria-label={t.sort} className="flex flex-wrap items-center gap-x-4 text-sm">
      <span className="text-neutral-600">{t.sort}:</span>
      {SORTS.map((sort) => (
        <Link
          key={sort}
          href={listUrl({ ...filter, sort, page: 1 })}
          aria-current={sort === filter.sort}
          className="py-2 underline-offset-4 hover:underline aria-[current=true]:font-bold aria-[current=true]:underline"
        >
          {labels[sort]}
        </Link>
      ))}
    </nav>
  );
}

export function Pagination({ shop: { t, lang }, filter, pages }: FilterProps & { pages: number }) {
  if (pages <= 1) return null;
  const link = "py-3 font-semibold underline underline-offset-4";
  return (
    <nav aria-label={t.page} className="mt-10 flex items-center justify-center gap-6">
      {filter.page > 1 && (
        <Link href={listUrl({ ...filter, page: filter.page - 1 })} className={link}>
          {t.previous}
        </Link>
      )}
      <span>
        {formatNumber(filter.page, lang)} / {formatNumber(pages, lang)}
      </span>
      {filter.page < pages && (
        <Link href={listUrl({ ...filter, page: filter.page + 1 })} className={link}>
          {t.next}
        </Link>
      )}
    </nav>
  );
}

export function NoProducts({ shop: { t } }: { shop: Shop }) {
  return (
    <div className="py-16 text-center">
      <p className="mb-6 text-lg">{t.noProducts}</p>
      <Link href="/products" className="shop-button">
        {t.showAll}
      </Link>
    </div>
  );
}

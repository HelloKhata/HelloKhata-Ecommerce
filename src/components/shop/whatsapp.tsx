import type { Product } from "@prisma/client";
import { fill } from "@/i18n/shop";
import { whatsAppUrl } from "@/lib/phone";
import type { Shop } from "@/lib/shop";

/** Stays in the corner of every page. Shows nothing when the merchant gave no number. */
export function WhatsAppButton({ shop }: { shop: Shop }) {
  const url = whatsAppUrl(shop.design.whatsapp);
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener"
      className="fixed right-4 bottom-4 z-20 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#075e54] px-5 font-semibold text-white shadow-lg hover:bg-[#054c44]"
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5"
      >
        <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5Z" />
      </svg>
      WhatsApp
    </a>
  );
}

/** Opens a chat that already names the product, so the merchant knows what is meant. */
export function AskAboutProduct({ shop, product }: { shop: Shop; product: Product }) {
  const { t, design, url } = shop;
  const link = whatsAppUrl(
    design.whatsapp,
    `${fill(t.whatsAppQuestion, { product: product.name })}\n${url}/products/${encodeURIComponent(product.sku)}`,
  );
  if (!link) return null;
  return (
    <p className="mt-3">
      <a
        href={link}
        target="_blank"
        rel="noopener"
        className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
      >
        {t.askOnWhatsApp}
      </a>
    </p>
  );
}

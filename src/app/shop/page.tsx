import type { Metadata } from "next";
import { findHighlights } from "@/lib/catalog";
import { requireShop } from "@/lib/shop";
import { THEMES } from "@/themes";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const shop = await requireShop();
  const { Home } = THEMES[shop.design.theme];
  return <Home shop={shop} products={await findHighlights(shop.id, 12)} />;
}

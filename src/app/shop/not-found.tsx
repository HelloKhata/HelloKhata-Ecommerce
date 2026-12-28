import Link from "next/link";
import { findSite, getShop } from "@/lib/shop";

export default async function ShopNotFound() {
  // Without a shop, the layout shows its own message
  const shop = (await findSite()) && (await getShop());
  if (!shop) return null;
  return (
    <div className="px-4 py-20 text-center">
      <h1 className="mb-6 text-2xl font-bold">{shop.t.notFound}</h1>
      <Link href="/" className="shop-button">
        {shop.t.backHome}
      </Link>
    </div>
  );
}

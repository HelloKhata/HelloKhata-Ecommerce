import type { Metadata } from "next";
import { TrackForm } from "@/components/shop/track-form";
import { requireShop } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await requireShop()).t.trackOrder };
}

export default async function TrackPage() {
  const { t, lang } = await requireShop();
  return (
    <div className="mx-auto max-w-md px-4 pt-10">
      <h1 className="mb-2 text-3xl font-bold">{t.trackOrder}</h1>
      <p className="mb-6 text-neutral-600">{t.trackHint}</p>
      <TrackForm lang={lang} />
    </div>
  );
}

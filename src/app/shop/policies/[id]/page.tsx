import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listPolicies, readPolicies } from "@/lib/policies";
import { getSite, requireShop } from "@/lib/shop";

type Props = PageProps<"/shop/policies/[id]">;

async function load({ params }: Props) {
  const [shop, site, { id }] = await Promise.all([requireShop(), getSite(), params]);
  const policies = readPolicies(site.policies);
  const policy = listPolicies(policies).find((entry) => entry === id) ?? notFound();
  return { id: policy, title: shop.t.policyNames[policy], text: policies![policy] };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { id, title, text } = await load(props);
  return { title, description: text.slice(0, 160), alternates: { canonical: `/policies/${id}` } };
}

export default async function PolicyPage(props: Props) {
  const { title, text } = await load(props);
  return (
    <article className="mx-auto max-w-3xl px-4 pt-8">
      <h1 className="mb-6 text-3xl font-bold">{title}</h1>
      <p className="leading-relaxed break-words whitespace-pre-line">{text}</p>
    </article>
  );
}

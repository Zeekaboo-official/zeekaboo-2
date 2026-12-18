// One curated collection (/collections/<slug>): the shop list with the collection's filters applied (and further
// filters on top). Unknown collections → 404.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBoot } from "@/lib/server-api";
import { pathWithQuery, seoMetadata, SeoTags } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { ShopPage } from "@/components/shop/catalog/ShopPage";
import type { Params } from "@/components/shop/catalog/shop-state";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<Params> };
const find = (slug: string) => SITE.collections.find((c) => c.slug === slug);

export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const { slug } = await params;
  if (!find(slug)) return { title: { absolute: "Zeekaboo | Page not found" }, robots: { index: false, follow: true } };
  return seoMetadata(pathWithQuery("/collections/" + slug, await searchParams));
}

export default async function CollectionPage({ params, searchParams }: P) {
  const { slug } = await params;
  const c = find(slug);
  const boot = await getBoot();
  if (!c || (c.needsSale && !boot.hasOffers)) notFound();
  const sp = await searchParams;
  const merged: Params = { ...Object.fromEntries(new URLSearchParams(c.query)), ...sp };
  return (
    <>
      <SeoTags path={pathWithQuery("/collections/" + slug, sp)} />
      <ShopPage sp={merged} collection={{ slug: c.slug, title: c.title, line: c.line, tint: c.tint }} />
    </>
  );
}

// Curated collections (/collections): each card opens a real, filtered list of toys. Defined in src/lib/collections.json.
import type { Metadata } from "next";
import { getBoot } from "@/lib/server-api";
import { seoMetadata, SeoTags } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { tint } from "@/lib/brand";
import { Icon } from "@/components/ui/Icon";
import { BrandIcon } from "@/components/ui/Logo";
import { Breadcrumbs, cn } from "@/components/ui/primitives";

export async function generateMetadata(): Promise<Metadata> { return seoMetadata("/collections"); }

export default async function CollectionsPage() {
  const boot = await getBoot();
  const list = SITE.collections.filter((c) => !c.needsSale || boot.hasOffers);
  return (
    <>
      <SeoTags path="/collections" />
      <div className="container-page pt-6">
        <Breadcrumbs items={[["Home", "/"], ["Collections"]]} />
        <div className="mt-5 max-w-2xl">
          <p className="eyebrow">Collections</p>
          <h1 className="mt-3 text-[40px] md:text-[58px]">Curated for every kind of play</h1>
          <p className="mt-3 text-lg text-ink-3">Hand-picked starting points – each one is a live list of toys you can filter further.</p>
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((c, i) => {
            const t = tint(c.tint);
            return (
              <li key={c.slug} className={cn(i === 0 && "sm:col-span-2 lg:row-span-2")}>
                <a href={`/collections/${c.slug}`} className={cn("group relative flex h-full min-h-[220px] flex-col justify-between overflow-hidden rounded-card p-6 transition-transform hover:-translate-y-1", t.bg, i === 0 && "lg:min-h-[460px] lg:p-10")}>
                  <span aria-hidden="true" className={cn("blob absolute -bottom-16 -right-12 size-48 opacity-70", t.solid, i === 0 && "lg:size-80")} />
                  {i === 0 && <BrandIcon className="absolute bottom-10 right-10 hidden size-32 -rotate-6 lg:block" bg="#141A3A" edge="#FFC93C" sclera="#FFF8EF" />}
                  <span className="relative"><span className={cn("block font-display font-extrabold text-ink", i === 0 ? "text-[34px] lg:text-[48px]" : "text-[24px]")}>{c.title}</span><span className="mt-2 block max-w-sm text-[15px] text-ink-2">{c.line}</span></span>
                  <span className="relative mt-6 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink transition-colors group-hover:bg-ink group-hover:text-white">Explore <Icon name="arrowR" size={15} /></span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

// All brands with toys in the shop: /brands (brands are added in Admin → Brands). Grouped A–Z, featured brands first.
import type { Metadata } from "next";
import { getBrands } from "@/lib/server-api";
import { seoMetadata, SeoTags } from "@/lib/seo";
import { url } from "@/lib/addresses";
import { Breadcrumbs, ButtonLink, EmptyState } from "@/components/ui/primitives";
import type { Brand } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> { return seoMetadata("/brands"); }

function Mark({ b, big }: { b: Brand; big?: boolean }) {
  return b.logo
    ? <img src={b.logo} alt="" loading="lazy" className={big ? "max-h-14 max-w-[70%] object-contain" : "size-8 object-contain"} />
    : <span aria-hidden="true" className={big ? "font-display text-3xl text-ink-2" : "font-display text-lg text-ink-2"}>{b.name.slice(0, 1)}</span>;
}

export default async function BrandsPage() {
  const brands = (await getBrands().catch(() => [] as Brand[])).sort((a, b) => a.name.localeCompare(b.name));
  const featured = brands.filter((b) => b.featured);
  const groups = new Map<string, Brand[]>();
  for (const b of brands) { const k = /^[a-z]/i.test(b.name) ? b.name[0].toUpperCase() : "#"; groups.set(k, [...(groups.get(k) || []), b]); }
  return (
    <>
      <SeoTags path="/brands" />
      <div className="container-page py-8 md:py-12">
        <Breadcrumbs items={[["Home", "/"], ["Brands"]]} />
        <h1 className="mt-4 text-[34px] leading-tight md:text-[44px]">Shop by brand</h1>
        <p className="mt-2 max-w-xl text-[15px] text-ink-3">{brands.length ? `${brands.length} ${brands.length === 1 ? "brand" : "brands"} of toys, games and gifts.` : "Brands will appear here once toys are added to them."}</p>

        {!brands.length && <EmptyState icon="tag" title="No brands yet"><ButtonLink href="/shop">Browse all toys</ButtonLink></EmptyState>}

        {featured.length > 0 && (
          <section aria-labelledby="fb" className="mt-10">
            <h2 id="fb" className="eyebrow mb-4">Featured brands</h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {featured.map((b) => (
                <li key={b.slug}>
                  <a href={url.brand(b.slug)} className="group flex h-full flex-col items-center justify-center gap-3 rounded-card border border-line bg-surface p-5 text-center transition-colors hover:border-ink">
                    <span className="flex h-16 w-full items-center justify-center"><Mark b={b} big /></span>
                    <span className="text-sm font-medium">{b.name}</span>
                    <span className="text-xs text-ink-3">{b.count} {b.count === 1 ? "toy" : "toys"}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {brands.length > 0 && (
          <section aria-labelledby="az" className="mt-12">
            <h2 id="az" className="eyebrow mb-4">All brands A–Z</h2>
            <nav aria-label="Jump to letter" className="no-scrollbar mb-6 flex gap-1 overflow-x-auto border-b border-line pb-3">
              {[...groups.keys()].map((k) => <a key={k} href={"#l-" + k} className="grid size-9 shrink-0 place-items-center rounded-field text-sm text-ink-2 hover:bg-sand">{k}</a>)}
            </nav>
            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {[...groups.entries()].map(([k, list]) => (
                <div key={k} id={"l-" + k} className="scroll-mt-32">
                  <h3 className="mb-2 font-display text-2xl">{k}</h3>
                  <ul className="space-y-1">
                    {list.map((b) => (
                      <li key={b.slug}><a href={url.brand(b.slug)} className="flex items-baseline justify-between gap-3 rounded-field py-1.5 text-[15px] hover:text-berry"><span>{b.name}</span><span className="text-xs tabular-nums text-ink-3">{b.count}</span></a></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

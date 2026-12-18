// The frame of a product list page (Shop all, search, category, brand): breadcrumbs, title and introduction, then the
// filters and results. The list (and the filter choices) are drawn on the server.
import { getBoot, getProducts } from "@/lib/server-api";
import type { Brand, Category, ProductList } from "@/lib/types";
import { Breadcrumbs, cn } from "@/components/ui/primitives";
import { TINTS, tint, tintFor } from "@/lib/brand";
import { ShopView } from "./ShopView";
import { apiQuery, readState, titleOf, type Params } from "./shop-state";

export async function ShopPage({ sp, category, brand, collection }: { sp: Params; category?: Category; brand?: Omit<Brand, "featured">; collection?: { slug: string; title: string; line: string; tint: number } }) {
  const boot = await getBoot();
  const state = readState(sp, boot.categories, boot.hasSales, Boolean(category), Boolean(brand));
  const page = Math.max(1, Math.min(500, parseInt(String(Array.isArray(sp.page) ? sp.page[0] : sp.page || "1"), 10) || 1));
  let first: ProductList | null = null; let error = "";
  try { first = await getProducts(apiQuery(state, page, category?.slug, brand?.slug, true)); } catch (e) { error = e instanceof Error ? e.message : ""; console.error("Product list:", e); }
  const sub = category && state.subs.length === 1 ? first?.facets?.subcategories.find((x) => x.slug === state.subs[0]) : undefined;
  const title = collection ? collection.title : sub ? sub.name : category ? category.name : brand ? brand.name : titleOf(state);
  const base = collection ? "/collections/" + collection.slug : category ? "/category/" + encodeURIComponent(category.slug) : brand ? "/brand/" + encodeURIComponent(brand.slug) : "/shop";
  const crumbs: [string, string?][] = category
    ? (sub ? [["Home", "/"], ["Shop", "/shop"], [category.name, base], [sub.name]] : [["Home", "/"], ["Shop", "/shop"], [category.name]])
    : brand ? [["Home", "/"], ["Brands", "/brands"], [brand.name]] : collection ? [["Home", "/"], ["Collections", "/collections"], [collection.title]] : [["Home", "/"], [title === "All toys" ? "Shop" : title]];
  const lead = collection?.line || category?.description || (brand ? brand.description || `${brand.count} ${brand.count === 1 ? "toy" : "toys"} from ${brand.name}.` : !state.q ? "Thoughtfully chosen toys, games and gifts for every age – delivered across Pakistan." : "");
  const t = collection ? tint(collection.tint) : category ? tintFor(category.slug) : brand ? TINTS[4] : TINTS[0];
  const cover = category ? (category.image || category.cover?.large || null) : null;
  const total = first?.total;
  const subs = category && !sub ? (category.subs || []).slice(0, 10) : [];
  return (
    <div className="container-page pt-6">
      <Breadcrumbs items={crumbs} />
      <div className={cn("relative mb-10 mt-5 overflow-hidden rounded-[32px] px-6 py-9 sm:px-10 sm:py-12", t.bg)}>
        <span aria-hidden="true" className="blob absolute -right-16 -top-24 size-72 bg-white/40" />
        <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div className="max-w-2xl">
            <p className={cn("text-xs font-bold uppercase tracking-[0.16em]", t.text)}>{collection ? "Collection" : category ? "Category" : brand ? "Brand" : state.q ? "Search" : "Shop"}{typeof total === "number" && ` · ${total.toLocaleString("en-US")} ${total === 1 ? "toy" : "toys"}`}</p>
            <h1 className="mt-3 text-[38px] md:text-[56px]">{title}</h1>
            {lead && <p className="mt-3 text-base leading-relaxed text-ink-2 md:text-lg">{lead}</p>}
            {subs.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2" aria-label={`Types of ${category?.name}`}>
                {subs.map((x) => <li key={x.slug}><a href={`${base}?sub=${encodeURIComponent(x.slug)}`} className="block rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-white">{x.name} <span className="font-normal text-ink-3">{x.count}</span></a></li>)}
              </ul>
            )}
          </div>
          {cover && <span className="hidden size-48 overflow-hidden rounded-full border-[8px] border-white/80 shadow-pop md:block lg:size-60"><img src={cover} alt="" className="size-full object-cover" /></span>}
          {brand?.logo && <span className="hidden rounded-3xl bg-white p-6 shadow-lift sm:block"><img src={brand.logo} alt="" width={160} height={80} className="max-h-20 w-auto object-contain" /></span>}
        </div>
      </div>
      <ShopView state={state} base={base} page={page} category={category || null} brand={brand ? { slug: brand.slug, name: brand.name } : null} categories={boot.categories} hasSales={boot.hasSales} first={first} error={error} />
    </div>
  );
}

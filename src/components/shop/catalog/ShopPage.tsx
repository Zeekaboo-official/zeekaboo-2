// The frame of a product list page (Shop all, search, category, brand): breadcrumbs, title and introduction, then the
// filters and results. The list (and the filter choices) are drawn on the server.
import { getBoot, getProducts } from "@/lib/server-api";
import type { Brand, Category, ProductList } from "@/lib/types";
import { Breadcrumbs } from "@/components/ui/primitives";
import { ShopView } from "./ShopView";
import { apiQuery, readState, titleOf, type Params } from "./shop-state";

export async function ShopPage({ sp, category, brand }: { sp: Params; category?: Category; brand?: Omit<Brand, "featured"> }) {
  const boot = await getBoot();
  const state = readState(sp, boot.categories, boot.hasSales, Boolean(category), Boolean(brand));
  const page = Math.max(1, Math.min(500, parseInt(String(Array.isArray(sp.page) ? sp.page[0] : sp.page || "1"), 10) || 1));
  let first: ProductList | null = null; let error = "";
  try { first = await getProducts(apiQuery(state, page, category?.slug, brand?.slug, true)); } catch (e) { error = e instanceof Error ? e.message : ""; console.error("Product list:", e); }
  const sub = category && state.subs.length === 1 ? first?.facets?.subcategories.find((x) => x.slug === state.subs[0]) : undefined;
  const title = sub ? sub.name : category ? category.name : brand ? brand.name : titleOf(state);
  const base = category ? "/category/" + encodeURIComponent(category.slug) : brand ? "/brand/" + encodeURIComponent(brand.slug) : "/shop";
  const crumbs: [string, string?][] = category
    ? (sub ? [["Home", "/"], ["Shop", "/shop"], [category.name, base], [sub.name]] : [["Home", "/"], ["Shop", "/shop"], [category.name]])
    : brand ? [["Home", "/"], ["Brands", "/brands"], [brand.name]] : [["Home", "/"], [title === "All toys" ? "Shop" : title]];
  const lead = category?.description || (brand ? brand.description || `${brand.count} ${brand.count === 1 ? "toy" : "toys"} from ${brand.name}.` : !state.q ? "Thoughtfully chosen toys, games and gifts for every age – delivered across Pakistan." : "");
  return (
    <div className="container-page pt-6">
      <Breadcrumbs items={crumbs} />
      <div className="mb-10 mt-6 flex items-end justify-between gap-6 border-b border-line pb-8">
        <div className="max-w-2xl">
          {brand && <p className="eyebrow mb-3">Brand</p>}
          <h1 className="text-[34px] leading-tight md:text-[44px]">{title}</h1>
          {lead && <p className="mt-3 text-[15px] leading-relaxed text-ink-3">{lead}</p>}
        </div>
        {brand?.logo && <img src={brand.logo} alt="" width={140} height={70} className="hidden max-h-16 w-auto object-contain sm:block" />}
      </div>
      <ShopView state={state} base={base} page={page} category={category || null} brand={brand ? { slug: brand.slug, name: brand.name } : null} categories={boot.categories} hasSales={boot.hasSales} first={first} error={error} />
    </div>
  );
}

// The product card used in every list (home, shop, category, brand, search, wishlist, related…): photo on a soft
// stage in the category's colour (second photo on hover), offer / new / low-stock badges, wishlist heart, quick view,
// brand, name, age, real rating (only when there are reviews), price and a quick "add to bag".
import type { Product } from "@/lib/types";
import { ageText, percentOff } from "@/lib/format";
import { url } from "@/lib/addresses";
import { tintFor } from "@/lib/brand";
import { Stars, cn } from "@/components/ui/primitives";
import { ProductImage } from "./ProductImage";
import { QuickAdd } from "./QuickAdd";
import { QuickViewButton } from "./QuickView";
import { WishButton } from "./WishButton";

const LOW = 5;

export function ProductCard({ p, eager = false, className }: { p: Product; eager?: boolean; className?: string }) {
  const img = p.images?.[0]; const img2 = p.images?.[1];
  const off = percentOff(p);
  const href = url.product(p.slug);
  const out = p.stock <= 0;
  const low = !out && p.stock <= LOW;
  const v = p.variants;
  const t = tintFor(p.category?.slug);
  const price = v ? v.min : p.price;
  return (
    <article className={cn("group relative flex flex-col rounded-card bg-surface p-2 shadow-lift transition-all duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1 hover:shadow-pop", className)}>
      <div className={cn("relative aspect-square overflow-hidden rounded-media", t.bg)}>
        <a href={href} tabIndex={-1} aria-hidden="true" className="block size-full">
          <ProductImage image={img} alt={p.name} artName={p.art} eager={eager} label={false}
            className={cn(img ? "" : "bg-transparent", out && "opacity-60")}
            imgClassName="transition-transform duration-700 ease-[var(--ease-out-soft)] group-hover:scale-[1.06]" />
          {img2 && <img src={img2.small} alt="" loading="lazy" decoding="async" width={600} height={600} className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
        </a>
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {out ? <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-white">Sold out</span>
            : off > 0 ? <span className="rounded-full bg-coral px-2.5 py-1 text-[11px] font-extrabold text-ink">−{off}%</span>
            : p.badge === "New" ? <span className="rounded-full bg-mint px-2.5 py-1 text-[11px] font-bold text-ink">New</span> : null}
          {low && <span className="rounded-full bg-sun px-2.5 py-1 text-[11px] font-bold text-ink">Only {p.stock} left</span>}
        </div>
        <WishButton p={p} className="absolute right-2.5 top-2.5 z-10 grid size-10 place-items-center rounded-full bg-white/95 text-ink shadow-lift transition-transform hover:scale-110 hover:text-coral-ink aria-pressed:text-coral-ink" />
        <QuickViewButton slug={p.slug} name={p.name}
          className="absolute bottom-2.5 left-1/2 z-10 hidden -translate-x-1/2 translate-y-2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/95 px-4 py-2 text-[13px] font-semibold text-ink opacity-0 shadow-lift transition-all duration-200 hover:text-cobalt group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 lg:flex" />
      </div>
      <div className="flex flex-1 flex-col px-2 pb-2 pt-3">
        <p className={cn("truncate text-[11px] font-bold uppercase tracking-[0.12em]", t.text)}>
          {p.brand ? p.brand.name : p.subcategory ? p.subcategory.name : p.category ? p.category.name : "\u00a0"}
        </p>
        <h3 className="mt-1 font-display text-[16px] font-bold leading-snug tracking-[-0.01em] text-ink sm:text-[17px]">
          <a href={href} className="line-clamp-2 after:absolute after:inset-0 after:rounded-card after:content-[''] hover:text-cobalt">{p.name}</a>
        </h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-3">
          {p.ages?.length > 0 && <span className="rounded-full bg-canvas px-2 py-0.5 font-medium text-ink-2">Ages {ageText(p.ages).replace(/ yrs/g, "")}</span>}
          {p.rating && p.rating.count > 0 && <span className="flex items-center gap-1"><Stars value={p.rating.average} size={12} /><span>({p.rating.count})</span></span>}
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <p className="flex flex-wrap items-baseline gap-x-1.5">
            {v && v.min !== v.max && <span className="text-xs text-ink-3">From</span>}
            <span className={cn("font-display text-[19px] font-extrabold tabular-nums tracking-tight", off > 0 && !v ? "text-coral-ink" : "text-ink")}>Rs {Math.round(price).toLocaleString("en-US")}</span>
            {off > 0 && !v && <s className="text-[13px] text-ink-4 tabular-nums" aria-label={`was Rs ${p.compare_at}`}>Rs {Math.round(p.compare_at || 0).toLocaleString("en-US")}</s>}
          </p>
          {!out && <QuickAdd p={p} className="relative z-10 shrink-0" />}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ items, eagerCount = 0, className }: { items: Product[]; eagerCount?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4", className)}>
      {items.map((p, i) => <ProductCard key={p.id} p={p} eager={i < eagerCount} />)}
    </div>
  );
}
